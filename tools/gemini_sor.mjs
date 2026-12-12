#!/usr/bin/env node
/**
 * Sinyal 09 · Elle tetiklenen Gemini sorgu akışı (GitHub Actions: gemini_sor.yml).
 * Bulut thread'leri yerel Gemini MCP sunucusuna ulaşamadığı için `ask_gemini`,
 * `analyze_documents` (metin/PDF/görsel) ve `list_gemini_models` özelliklerini
 * ve maker-checker kurallarını burada taşır. Bağımlılık yok: yalnız Node 20+ yerleşikleri.
 *
 * Girdiler ortam değişkeniyle gelir (komut satırı enjeksiyonu olmasın diye):
 *   SOR_MOD (sor|modeller|gorsel|ses|tts|kullanim|gemini_kod), SOR_PROMPT, SOR_RUBRIC (RUBRIC_CODE|RUBRIC_PLAN|RUBRIC_DOC|""),
 *   SOR_DOSYALAR (virgül/satır ayraçlı repo yolları, en çok 10), SOR_MODEL, SOR_THINKING,
 *   SOR_GOOGLE_SEARCH (true|false), SOR_URLS, SOR_MAX_TOKENS, SOR_KURU (true: API'ye gitme)
 *   gorsel modu: SOR_PROMPT, SOR_DOSYALAR (en çok 4 referans görsel), SOR_MODEL, SOR_GORSEL_ADI
 * Çıktı: cikti/gemini_sor/sonuc.md + sonuc.json, step summary; gorsel modunda cikti/gemini_sor/gorsel/*.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { callGemini } from './gemini_yeniden.mjs';

const env = (k, d = '') => (process.env[k] ?? d).toString();
const API_KEY = env('GEMINI_API_KEY');
const GH_TOKEN = env('GITHUB_TOKEN');
const REPO = env('GITHUB_REPOSITORY');
const SUMMARY_FILE = env('GITHUB_STEP_SUMMARY');
const KURU = env('SOR_KURU') === 'true';
const OUT_DIR = 'cikti/gemini_sor';

const VARSAYILAN_MODEL = 'gemini-3.5-flash-lite';
const GUNLUK_SINIR = Number(env('GEMINI_GUNLUK_SINIR', '30')) || 30;
const MAX_DOSYA = 10;
const MAX_DOSYA_MB = Number(env('GEMINI_MAX_DOSYA_MB', '20')) || 20;
const MAX_URL = 20;
const MAX_GORSEL_GIRDI = 4;
const GORSEL_GUNLUK_SINIR = Number(env('GEMINI_GORSEL_GUNLUK_SINIR', '15')) || 15;
const VARSAYILAN_GORSEL_MODEL = 'gemini-3.1-flash-image';
const VARSAYILAN_MAX_TOKEN = 4096;

// 2.5 ailesi thinkingBudget, 3.x ailesi thinkingLevel kullanır.
const BUTCE = { off: 0, low: 1024, medium: 8192, high: 24576 };
const SEVIYE_3 = { off: 'minimal', low: 'low', medium: 'medium', high: 'high' };

const CHECKER_SYSTEM =
  "Katı bir denetçisin. Her kriteri yalnızca PASS veya FAIL olarak işaretle; puan (7/10 gibi), övgü veya giriş yazma. Çıktı formatı: her madde için '[PASS|FAIL] Kriter: (FAIL ise tek cümlelik somut neden ve hedef düzeltme)', en sonda 'GENEL KARAR: PASS' (tümü PASS ise) veya 'GENEL KARAR: FAIL'.";

const RUBRICS = {
  RUBRIC_CODE: [
    '[K1] İşlevsel Doğruluk: İstenen tüm gereksinimler ve girdi/çıktı sözleşmeleri eksiksiz karşılanıyor; açık mantık hatası veya kırık referans yok.',
    '[K2] Kenar Durumlar ve Hata Yönetimi: Boş/geçersiz girdi, sınır değerler, zaman aşımı ve dosya/ağ hataları çökmeden güvenli biçimde yönetiliyor.',
    '[K3] Güvenlik ve Kaynak Hijyeni: Gizli anahtar sızıntısı, enjeksiyon riski, kontrolsüz erişim veya temizlenmeyen geçici dosya/bellek kaynağı yok.',
    '[K4] Kapsam ve Sade Yapı: Gereksiz bağımlılık, ölü kod veya görev dışı yan etki yok; mevcut kod tabanıyla tutarlı.',
  ],
  RUBRIC_PLAN: [
    '[P1] Hedef ve Kapsam Sınırı: Çözülen problem, başarı ölçütü ve kapsam dışı bırakılanlar belirsizlik bırakmadan tanımlı.',
    '[P2] Teknik Uygulanabilirlik: Seçilen araçlar, API/kota sınırları, veri akışı ve önkoşullar birbiriyle çelişmiyor.',
    '[P3] Risk ve Geri Dönüş: Kritik darboğazlar veya tek arıza noktaları belirlenmiş; başarısızlık durumunda geri dönüş (rollback) veya B planı var.',
    '[P4] Sıralama ve Doğrulama: Adımlar bağımlılık sırasına göre dizili ve her kritik adımın somut bir doğrulama ölçütü var.',
  ],
  RUBRIC_DOC: [
    '[M1] Amaç, Kitle ve Ton: İstenen dil, ton ve hedef kitle korunmuş; gereksiz dolgu, tekrar veya çelişkili ifade yok.',
    '[M2] Olgusal ve İç Tutarlılık: Sayılar, tarihler, terimler ve referanslar verilen kaynakla ve kendi içinde tutarlı; uydurma veri yok.',
    '[M3] Yapı ve Taranabilirlik: Ana mesaj başta net; başlık, liste veya tablo hiyerarşisi metni hızlı okunabilir kılıyor.',
    '[M4] Eksiksizlik ve Aksiyon: İstenen tüm başlıklar kapsanmış; okuyucunun atacağı adım veya karar noktası açık.',
  ],
};

const METIN_UZANTI = new Set(['.txt', '.md', '.csv', '.json', '.html', '.htm', '.xml', '.js', '.mjs', '.ts', '.py', '.sql', '.log', '.yml', '.yaml', '.toml', '.css', '.sh']);
const IKILI_MIME = { '.pdf': 'application/pdf', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif' };
const SES_MIME = { '.mp3': 'audio/mp3', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.flac': 'audio/flac', '.aac': 'audio/aac', '.webm': 'audio/webm' };
const OFIS_UZANTI = new Set(['.docx', '.xlsx', '.xls', '.pptx', '.doc', '.ppt']);

function ozet(md) {
  if (SUMMARY_FILE) appendFileSync(SUMMARY_FILE, md + '\n', 'utf8');
  console.log(md);
}

function listeyeCevir(s) {
  return s.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean);
}

/** Office dönüşümü için paketleri yalnız akış içinde, geçici dizine kurar (repo package.json değişmez). */
let _ofis = null;
function ofisPaketleri() {
  if (_ofis) return _ofis;
  const dir = mkdtempSync(path.join(os.tmpdir(), 'sor_deps_'));
  writeFileSync(path.join(dir, 'package.json'), '{"name":"sor-deps","private":true}');
  const r = spawnSync('npm', ['i', '--no-audit', '--no-fund', '--silent', 'mammoth', 'xlsx', 'jszip'], { cwd: dir, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`Office paketleri kurulamadı: ${(r.stderr || '').slice(0, 300)}`);
  const req = createRequire(path.join(dir, 'x.js'));
  _ofis = { mammoth: req('mammoth'), XLSX: req('xlsx'), JSZip: req('jszip') };
  return _ofis;
}

function xmlMetin(xml) {
  const dec = (t) => t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
  return (xml.match(/<a:p\b[^>]*>[\s\S]*?<\/a:p>/g) || [])
    .map((p) => [...p.matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)].map((m) => dec(m[1])).join('').trim())
    .filter(Boolean)
    .join('\n');
}

async function ofisMetni(gercek, ext) {
  const { mammoth, XLSX, JSZip } = ofisPaketleri();
  if (ext === '.docx') return ((await mammoth.extractRawText({ path: gercek })).value || '').trim();
  if (ext === '.xlsx' || ext === '.xls') {
    const wb = XLSX.read(readFileSync(gercek), { type: 'buffer' });
    return wb.SheetNames.map((n) => `=== Sayfa: ${n} ===\n${XLSX.utils.sheet_to_csv(wb.Sheets[n], { blankrows: false }).trim() || '(Boş sayfa)'}`).join('\n\n');
  }
  if (ext === '.pptx') {
    const zip = await JSZip.loadAsync(readFileSync(gercek));
    const slaytlar = Object.keys(zip.files).map((n) => { const m = /^ppt\/slides\/slide(\d+)\.xml$/.exec(n); return m ? { n, i: +m[1] } : null; }).filter(Boolean).sort((a, b) => a.i - b.i);
    const out = [];
    for (const sl of slaytlar) {
      const not = zip.files[`ppt/notesSlides/notesSlide${sl.i}.xml`];
      out.push(`=== Slayt ${sl.i} ===\n${xmlMetin(await zip.files[sl.n].async('string')) || '(Metin yok)'}${not ? `\n[Notlar]\n${xmlMetin(await not.async('string'))}` : ''}`);
    }
    return out.join('\n\n');
  }
  throw new Error(`Eski ikili Office formatı desteklenmiyor (${ext}); .docx/.xlsx/.pptx ya da PDF kullanın.`);
}

/** Yalnız repo içindeki dosyalar; üst dizine kaçış ve sembolik bağ ile dışarı çıkış reddedilir. */
async function dosyaOku(rel) {
  const kok = realpathSync(process.cwd());
  const tam = path.resolve(kok, rel);
  if (!existsSync(tam)) throw new Error(`Dosya bulunamadı: ${rel}`);
  const gercek = realpathSync(tam);
  if (gercek !== kok && !gercek.startsWith(kok + path.sep)) throw new Error(`Repo dışı yol reddedildi: ${rel}`);
  if (gercek.split(path.sep).includes('.git')) throw new Error(`.git içi okunamaz: ${rel}`);
  const st = statSync(gercek);
  if (!st.isFile()) throw new Error(`Dosya değil: ${rel}`);
  const mb = st.size / 1048576;
  if (mb > MAX_DOSYA_MB) throw new Error(`${rel} yerel sınırı (${MAX_DOSYA_MB} MB) aşıyor (${mb.toFixed(1)} MB)`);
  const ext = path.extname(gercek).toLowerCase();
  if (OFIS_UZANTI.has(ext)) {
    const metin = await ofisMetni(gercek, ext);
    if (!metin) throw new Error(`${rel}: okunabilir metin çıkarılamadı (görsel ağırlıklıysa PDF'e çevirin).`);
    return { rel, part: { text: `=== Dosya (Office → metin): ${rel} ===\n${metin}` }, bayt: st.size };
  }
  const mime = IKILI_MIME[ext] || SES_MIME[ext];
  if (mime) {
    return { rel, part: { inlineData: { mimeType: mime, data: readFileSync(gercek).toString('base64') } }, bayt: st.size };
  }
  if (METIN_UZANTI.has(ext) || ext === '') {
    return { rel, part: { text: `=== Dosya: ${rel} ===\n${readFileSync(gercek, 'utf8')}` }, bayt: st.size };
  }
  throw new Error(`${rel}: desteklenmeyen uzantı (${ext}).`);
}

async function gunlukSinirKontrol() {
  if (!GH_TOKEN || !REPO) return { not: 'GitHub bilgisi yok, günlük sınır denetlenmedi.' };
  const bugun = new Date().toISOString().slice(0, 10);
  try {
    const res = await fetch(
      `https://api.github.com/repos/${REPO}/actions/workflows/gemini_sor.yml/runs?created=>=${bugun}&per_page=1`,
      { headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${GH_TOKEN}`, 'X-GitHub-Api-Version': '2022-11-28' } },
    );
    if (!res.ok) return { not: `Günlük sınır denetlenemedi (HTTP ${res.status}); devam edildi.` };
    const n = (await res.json()).total_count ?? 0; // bu koşu da sayılır
    if (n > GUNLUK_SINIR) return { asildi: true, n };
    return { n, not: `Bugünkü koşu: ${n}/${GUNLUK_SINIR}` };
  } catch (e) {
    return { not: `Günlük sınır denetlenemedi (${e.message}); devam edildi.` };
  }
}

function thinkingConfig(model, level) {
  const pro = model.includes('pro');
  const l = level || (pro ? 'medium' : 'low');
  if (/^gemini-3/.test(model)) return { cfg: { thinkingLevel: SEVIYE_3[l] }, etiket: `${l} (${SEVIYE_3[l]})` };
  let b = BUTCE[l];
  if (pro && b === 0) b = 128;
  return { cfg: { thinkingBudget: b }, etiket: `${l} (${b})` };
}

async function gemini(model, govde) {
  // 503 retry (5/10/20 s) and free-tier model fallback live in tools/gemini_yeniden.mjs; 402/429 still stop without retry.
  try {
    const { data, model: kullanilan } = await callGemini({ model, body: govde, apiKey: API_KEY, log: (m) => { console.log(m); if (SUMMARY_FILE) appendFileSync(SUMMARY_FILE, `- ${m}\n`, 'utf8'); } });
    if (kullanilan !== model) { const m = `Answered by fallback model: ${kullanilan} (requested ${model})`; console.log(m); if (SUMMARY_FILE) appendFileSync(SUMMARY_FILE, `- ${m}\n`, 'utf8'); }
    return data;
  } catch (e) {
    let ek = '';
    if (e.status === 429 || e.status === 402) ek = '\n\n**DURDU:** ücretsiz kota doldu ya da bu model ücretli (kart bağlı değil, ücretli kullanım yok). Çağrı tekrarlanmaz; başka (ücretsiz) bir modeli `mod=modeller` listesinden seçip yeni koşu açın ya da işi Gemini olmadan sürdürün.';
    e.message += ek;
    throw e;
  }
}

function kaydet(md, json) {
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(path.join(OUT_DIR, 'sonuc.md'), md, 'utf8');
  writeFileSync(path.join(OUT_DIR, 'sonuc.json'), JSON.stringify(json, null, 2), 'utf8');
}

async function modelleriListele() {
  const gruplar = { text: [], image: [], tts: [] };
  let token = '';
  do {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?pageSize=100${token ? `&pageToken=${token}` : ''}`, {
      headers: { 'x-goog-api-key': API_KEY },
    });
    if (!res.ok) throw new Error(`Model listesi HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const d = await res.json();
    for (const m of d.models || []) {
      const ad = (m.name || '').replace(/^models\//, '');
      const eylem = m.supportedGenerationMethods || [];
      if (eylem.length && !eylem.includes('generateContent') && !eylem.includes('predict')) continue;
      const t = `${ad} ${m.displayName || ''} ${m.description || ''}`.toLowerCase();
      const tur = t.includes('tts') ? 'tts' : t.includes('image') || t.includes('imagen') ? 'image' : 'text';
      gruplar[tur].push(`- ${ad}${m.displayName ? ` (${m.displayName})` : ''}${m.inputTokenLimit ? ` | in:${m.inputTokenLimit} / out:${m.outputTokenLimit}` : ''}`);
    }
    token = d.nextPageToken || '';
  } while (token);
  const baslik = { text: 'Metin / Çok Modlu', image: 'Görsel', tts: 'Ses (TTS)' };
  return Object.entries(gruplar)
    .filter(([, v]) => v.length)
    .map(([k, v]) => `### ${baslik[k]} (${v.length})\n${v.sort().join('\n')}`)
    .join('\n\n');
}

/** Bugün üretilmiş görsel dalı sayısı (dal adı: gemini-gorsel/YYYY-MM-DD-<koşu>). */
async function gorselGunlukKontrol() {
  if (!GH_TOKEN || !REPO) return { n: 0, not: 'GitHub bilgisi yok, görsel sınırı denetlenmedi.' };
  const bugun = new Date().toISOString().slice(0, 10);
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/git/matching-refs/heads/gemini-gorsel/${bugun}`, {
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${GH_TOKEN}`, 'X-GitHub-Api-Version': '2022-11-28' },
    });
    if (!res.ok) return { n: 0, not: `Görsel sınırı denetlenemedi (HTTP ${res.status}); devam edildi.` };
    const n = (await res.json()).length;
    return { n, asildi: n >= GORSEL_GUNLUK_SINIR };
  } catch (e) {
    return { n: 0, not: `Görsel sınırı denetlenemedi (${e.message}); devam edildi.` };
  }
}

/** Modelin bu anahtarla erişilebilir olduğunu (0 kota) doğrular; yoksa görsel modeli adaylarını sayar. */
async function modelVarMi(model) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}`, {
    headers: { 'x-goog-api-key': API_KEY },
  });
  if (r.ok) return;
  const l = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': API_KEY } });
  const adaylar = l.ok ? ((await l.json()).models || []).map((m) => m.name.replace(/^models\//, '')).filter((n) => /image|imagen/i.test(n)) : [];
  throw new Error(`Görsel modeli erişilemiyor: ${model} (HTTP ${r.status}). Erişilebilir görsel modelleri: ${adaylar.join(', ') || '(liste alınamadı; mod=modeller deneyin)'}`);
}

async function gorselUret() {
  const prompt = env('SOR_PROMPT').trim();
  if (!prompt) throw new Error('prompt boş.');
  const model = env('SOR_MODEL').trim() || VARSAYILAN_GORSEL_MODEL;
  const girdiler = listeyeCevir(env('SOR_DOSYALAR'));
  if (girdiler.length > MAX_GORSEL_GIRDI) throw new Error(`En fazla ${MAX_GORSEL_GIRDI} girdi görseli verilebilir (${girdiler.length}).`);
  const okunan = await Promise.all(girdiler.map(dosyaOku));
  for (const o of okunan) {
    if (!/^image\/(png|jpeg|webp)$/.test(o.part.inlineData?.mimeType || '')) throw new Error(`${o.rel}: girdi png/jpg/webp olmalı.`);
  }
  const ad = (env('SOR_GORSEL_ADI').trim() || 'gorsel').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);

  if (!KURU) {
    const g = await gorselGunlukKontrol();
    if (g.asildi) throw new Error(`Günlük görsel sınırı doldu (${g.n}/${GORSEL_GUNLUK_SINIR}). Tekrarlama; yarın dene ya da başka yolla (Magnific) üret.`);
    await modelVarMi(model);
  }

  const govde = {
    contents: [{ role: 'user', parts: [{ text: prompt }, ...okunan.map((o) => o.part)] }],
    generationConfig: { responseModalities: ['TEXT', 'IMAGE'] },
  };
  if (KURU) { console.log(JSON.stringify({ model, ad, girdi: girdiler }, null, 2)); return; }

  const veri = await gemini(model, govde);
  const parcalar = veri?.candidates?.[0]?.content?.parts || [];
  const kayitlar = [];
  const notlar = [];
  mkdirSync(path.join(OUT_DIR, 'gorsel'), { recursive: true });
  for (const p of parcalar) {
    if (p.text) notlar.push(p.text);
    const d = p.inlineData || p.inline_data;
    if (d?.data) {
      const mime = d.mimeType || d.mime_type || 'image/png';
      const ext = mime.includes('jpeg') ? '.jpg' : mime.includes('webp') ? '.webp' : '.png';
      const dosya = `${ad}_${kayitlar.length + 1}${ext}`;
      writeFileSync(path.join(OUT_DIR, 'gorsel', dosya), Buffer.from(d.data, 'base64'));
      kayitlar.push(dosya);
    }
  }
  if (!kayitlar.length) throw new Error(`Model görsel döndürmedi. ${notlar.join(' ').slice(0, 400)}`);
  const u = veri.usageMetadata || {};
  const md = `### Gemini görsel: ${kayitlar.length} dosya\n\n${kayitlar.map((k) => `- \`${k}\``).join('\n')}\n\n${notlar.join('\n')}\n\n_Model: \`${model}\` · Girdi görseli: ${okunan.length} · Giriş: ${u.promptTokenCount ?? '?'} · Çıkış: ${u.candidatesTokenCount ?? '?'}_`;
  kaydet(md, { mod: 'gorsel', model, dosyalar: kayitlar, girdiler, prompt, usage: u });
  ozet(md);
}

function wavYap(pcm, mime = '') {
  if (mime.toLowerCase().includes('wav') || pcm.subarray(0, 4).toString('ascii') === 'RIFF') return pcm;
  const hz = /rate=(\d+)/i.exec(mime);
  const rate = hz ? Number(hz[1]) : 24000;
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVE', 8); h.write('fmt ', 12);
  h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24);
  h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}

async function sesIsle() {
  const dosya = listeyeCevir(env('SOR_DOSYALAR'));
  if (dosya.length !== 1) throw new Error('mod=ses için dosyalar alanına tam 1 ses dosyası yazın (mp3, wav, m4a, ogg, flac, aac, webm).');
  const o = await dosyaOku(dosya[0]);
  if (!o.part.inlineData || !o.part.inlineData.mimeType.startsWith('audio/')) throw new Error(`${dosya[0]}: ses dosyası değil.`);
  const model = env('SOR_MODEL').trim() || VARSAYILAN_MODEL;
  const prompt = env('SOR_PROMPT').trim() || 'Bu ses kaydını konuşmacıları ayırarak tam olarak yazıya dök, ardından temel noktaları ve aksiyonları madde madde özetle.';
  const veri = await gemini(model, { contents: [{ role: 'user', parts: [o.part, { text: prompt }] }], generationConfig: { maxOutputTokens: Number(env('SOR_MAX_TOKENS')) || 8192 } });
  const metin = (veri?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
  if (!metin) throw new Error('Boş yanıt.');
  const u = veri.usageMetadata || {};
  const md = `${metin}\n\n---\n_Model: \`${model}\` · Ses: ${dosya[0]} · Giriş: ${u.promptTokenCount ?? '?'} · Çıkış: ${u.candidatesTokenCount ?? '?'}_`;
  kaydet(md, { mod: 'ses', model, usage: u, metin });
  ozet(md);
}

async function ttsUret() {
  const metin = env('SOR_PROMPT').trim();
  if (!metin) throw new Error('prompt (seslendirilecek metin) boş.');
  const model = env('SOR_MODEL').trim() || 'gemini-2.5-flash-preview-tts';
  const ses = env('SOR_SES').trim() || 'Kore';
  const konus = listeyeCevir(env('SOR_KONUSMACILAR')).map((x) => x.split('=').map((y) => y.trim()));
  let speechConfig;
  if (konus.length) {
    if (konus.length !== 2 || konus.some((k) => k.length !== 2 || !k[0] || !k[1])) throw new Error('konusmacilar tam 2 çift olmalı: "Ad1=Ses1,Ad2=Ses2" (metindeki "Ad1: ..." etiketleriyle birebir).');
    speechConfig = { multiSpeakerVoiceConfig: { speakerVoiceConfigs: konus.map(([speaker, v]) => ({ speaker, voiceConfig: { prebuiltVoiceConfig: { voiceName: v } } })) } };
  } else {
    speechConfig = { voiceConfig: { prebuiltVoiceConfig: { voiceName: ses } } };
  }
  const adMd = (env('SOR_GORSEL_ADI').trim() || 'ses').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
  if (KURU) { console.log(JSON.stringify({ model, speechConfig }, null, 2)); return; }
  const veri = await gemini(model, { contents: [{ role: 'user', parts: [{ text: metin }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig } });
  const parca = (veri?.candidates?.[0]?.content?.parts || []).find((p) => (p.inlineData || p.inline_data)?.data);
  const d = parca && (parca.inlineData || parca.inline_data);
  if (!d) throw new Error('Model ses döndürmedi (model/ses/konuşmacı etiketlerini kontrol edin).');
  mkdirSync(path.join(OUT_DIR, 'gorsel'), { recursive: true });
  const dosya = `${adMd}.wav`;
  writeFileSync(path.join(OUT_DIR, 'gorsel', dosya), wavYap(Buffer.from(d.data, 'base64'), d.mimeType || d.mime_type || ''));
  const md = `### Gemini TTS: \`${dosya}\`\n\n_Model: \`${model}\` · ${konus.length ? `Diyalog: ${konus.map((k) => k.join('=')).join(' & ')}` : `Ses: ${ses}`}_`;
  kaydet(md, { mod: 'tts', model, dosyalar: [dosya] });
  ozet(md);
}

async function kullanimRaporu() {
  if (!GH_TOKEN || !REPO) throw new Error('GitHub bilgisi yok.');
  const h = { Accept: 'application/vnd.github+json', Authorization: `Bearer ${GH_TOKEN}`, 'X-GitHub-Api-Version': '2022-11-28' };
  const gun = Math.min(30, Math.max(1, Number(env('SOR_GUN')) || 7));
  const bas = new Date(Date.now() - (gun - 1) * 864e5).toISOString().slice(0, 10);
  const sayac = {};
  for (let sayfa = 1; sayfa <= 5; sayfa++) {
    const r = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/gemini_sor.yml/runs?created=>=${bas}&per_page=100&page=${sayfa}`, { headers: h });
    if (!r.ok) throw new Error(`Koşu listesi HTTP ${r.status}`);
    const d = await r.json();
    for (const k of d.workflow_runs || []) sayac[k.created_at.slice(0, 10)] = (sayac[k.created_at.slice(0, 10)] || 0) + 1;
    if ((d.workflow_runs || []).length < 100) break;
  }
  const bugun = new Date().toISOString().slice(0, 10);
  const g = await gorselGunlukKontrol();
  const satirlar = Object.keys(sayac).sort().map((k) => `- ${k}: ${sayac[k]} koşu`);
  const md = `### Gemini kullanım raporu (son ${gun} gün)\n\n${satirlar.join('\n') || '(koşu yok)'}\n\n- Bugünkü koşu: ${sayac[bugun] || 0}/${GUNLUK_SINIR}\n- Bugünkü görsel/ses dalı: ${g.n}/${GORSEL_GUNLUK_SINIR}\n\n_Not: token ve USD ölçülmez; yalnız ücretsiz kota kullanılır. Kota ayrıntısı: https://aistudio.google.com/rate-limit_`;
  kaydet(md, { mod: 'kullanim', sayac });
  ozet(md);
}

const KOD_SISTEM = `Sen bir yazılım geliştiricisisin. Verilen görevi, verilen dosyalarda yapılacak değişiklik olarak üret.
ÇIKTI BİÇİMİ (satır numarası ya da diff kullanma; yalnız şu bloklar, her değişiklik için bir blok):
=== DOSYA: repo/içi/yol.js ===
<<<<<<< ARA
(dosyada BİREBİR geçen, tek bir yerde eşleşecek kadar uzun mevcut metin; yeni dosya için boş bırak)
=======
(yerine yazılacak yeni metin)
>>>>>>> DEĞİŞTİR
Kurallar: ARA metni dosyadakiyle boşluk ve girinti dahil birebir aynı olmalı ve dosyada tam bir kez geçmeli. Bir dosyada birden çok blok olabilir. Blokların dışında en çok iki cümle açıklama yaz. Görev dışı değişiklik yapma, bağımlılık ekleme, yalnız verilen ya da yeni oluşturulan dosyalara dokun.`;

/** Blokları ayrıştırıp çalışma ağacına uygular. Hata varsa açıklayıcı bir metin döner (ve hiçbir şey yazmaz). */
function bloklariUygula(metin) {
  const kok = realpathSync(process.cwd());
  const blok = /=== DOSYA:\s*(.+?)\s*===\s*\n<<<<<<< ARA\n([\s\S]*?)\n?=======\n([\s\S]*?)\n?>>>>>>> DEĞİŞTİR/g;
  const degisim = new Map(); // yol -> içerik
  let n = 0;
  for (const m of metin.matchAll(blok)) {
    n++;
    const rel = m[1].replace(/^`|`$/g, '');
    const tam = path.resolve(kok, rel);
    if (tam !== kok && !tam.startsWith(kok + path.sep)) return `Repo dışı yol: ${rel}`;
    if (rel.split('/').includes('.git') || rel.startsWith('.github/')) return `Bu yola yazılamaz: ${rel}`;
    let icerik = degisim.has(rel) ? degisim.get(rel) : existsSync(tam) ? readFileSync(tam, 'utf8') : null;
    const ara = m[2];
    if (!ara.trim()) {
      if (icerik !== null && existsSync(tam) && !degisim.has(rel)) return `${rel}: dosya var, ARA boş olamaz.`;
      icerik = (icerik || '') + m[3] + '\n';
    } else {
      if (icerik === null) return `${rel}: dosya yok.`;
      const say = icerik.split(ara).length - 1;
      if (say !== 1) return `${rel}: ARA metni ${say} yerde eşleşti (tam 1 olmalı). ARA metni:\n${ara.slice(0, 300)}`;
      icerik = icerik.replace(ara, () => m[3]);
    }
    degisim.set(rel, icerik);
  }
  if (!n) return 'Yanıtta hiç "=== DOSYA: ... ===" bloğu bulunamadı.';
  for (const [rel, icerik] of degisim) {
    const tam = path.resolve(kok, rel);
    mkdirSync(path.dirname(tam), { recursive: true });
    writeFileSync(tam, icerik, 'utf8');
  }
  return '';
}

function sh(cmd, args, opt = {}) {
  return spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024, ...opt });
}

async function kodUret() {
  const gorev = env('SOR_PROMPT').trim();
  if (!gorev) throw new Error('prompt (görev) boş.');
  const dosyalar = listeyeCevir(env('SOR_DOSYALAR'));
  if (dosyalar.length > MAX_DOSYA) throw new Error(`En fazla ${MAX_DOSYA} dosya verilebilir.`);
  const model = env('SOR_MODEL').trim() || VARSAYILAN_MODEL;
  const okunan = await Promise.all(dosyalar.map(dosyaOku));
  const sistem = { parts: [{ text: KOD_SISTEM }] };
  const mesajlar = [{ role: 'user', parts: [{ text: `GÖREV:\n${gorev}\n\nİlgili dosyalar aşağıda.` }, ...okunan.map((o) => o.part)] }];
  const gunluk = [];
  const MAX_TUR = 3; // ilk deneme + en çok 2 düzeltme turu
  let basarili = false;
  for (let tur = 1; tur <= MAX_TUR; tur++) {
    const veri = await gemini(model, { system_instruction: sistem, contents: mesajlar, generationConfig: { temperature: 0.2, maxOutputTokens: 16384 } });
    const yanit = (veri?.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('');
    if (!yanit) throw new Error('Boş yanıt.');
    mesajlar.push({ role: 'model', parts: [{ text: yanit }] });
    let hata = bloklariUygula(yanit);
    if (hata) {
      hata = `Değişiklik uygulanamadı: ${hata}`;
    } else {
      const t = sh('npm', ['test'], { timeout: 300000 });
      if (t.status !== 0) {
        hata = `npm test kırmızı:\n${((t.stdout || '') + (t.stderr || '')).split('\n').slice(-40).join('\n').slice(0, 2500)}`;
        sh('git', ['checkout', '--', '.']);
        sh('git', ['clean', '-fdq']);
      }
    }
    gunluk.push({ tur, durum: hata ? 'basarisiz' : 'gecti', hata: hata.slice(0, 1600) });
    if (!hata) { basarili = true; break; }
    if (tur < MAX_TUR) mesajlar.push({ role: 'user', parts: [{ text: `Önceki değişiklik geri alındı (dosyalar özgün durumda). Düzeltilmiş TÜM blokları yeniden ver.\n\n${hata}` }] });
  }
  mkdirSync(OUT_DIR, { recursive: true });
  const fark = sh('git', ['diff', '--no-color']).stdout || '';
  writeFileSync(path.join(OUT_DIR, 'kod.diff'), fark);
  const md = `### Gemini kod: ${basarili ? 'değişiklik uygulandı, `npm test` yeşil' : `BAŞARISIZ (${MAX_TUR} turda düzelmedi)`}\n\nTurlar:\n${gunluk.map((g) => `- Tur ${g.tur}: ${g.durum}${g.hata ? `\n\n\`\`\`\n${g.hata}\n\`\`\`` : ''}`).join('\n')}\n\n${basarili ? `Fark:\n\n\`\`\`diff\n${fark.slice(0, 6000)}\n\`\`\`\n\n` : ''}_Model: \`${model}\`_`;
  kaydet(md, { mod: 'gemini_kod', basarili, gunluk });
  writeFileSync(path.join(OUT_DIR, 'kod_basarili'), basarili ? '1' : '0');
  ozet(md);
  if (!basarili) process.exitCode = 1;
}

async function main() {
  const mod = env('SOR_MOD', 'sor');
  if (!API_KEY && !KURU) {
    ozet('### Gemini Sor Atlandı\n`GEMINI_API_KEY` gizli anahtarı tanımlı değil (Settings → Secrets and variables → Actions).');
    process.exit(1);
  }

  const sinir = KURU ? { not: 'kuru koşu' } : await gunlukSinirKontrol();
  if (sinir.asildi) {
    ozet(`### Gemini Sor Durdu: günlük sınır\nBugün ${sinir.n} koşu yapıldı (sınır ${GUNLUK_SINIR}). Çağrı yapılmadı; işi Gemini olmadan sürdürün ya da yarın deneyin. Sınır \`GEMINI_GUNLUK_SINIR\` ile değişir.`);
    process.exit(1);
  }

  if (mod === 'gorsel') { await gorselUret(); return; }
  if (mod === 'ses') { await sesIsle(); return; }
  if (mod === 'tts') { await ttsUret(); return; }
  if (mod === 'kullanim') { await kullanimRaporu(); return; }
  if (mod === 'gemini_kod') { await kodUret(); return; }

  if (mod === 'modeller') {
    const liste = await modelleriListele();
    const md = `### Erişilebilir Gemini modelleri\n\n${liste}\n\n_${sinir.not || ''}_`;
    kaydet(md, { mod, liste });
    ozet(md);
    return;
  }

  const prompt = env('SOR_PROMPT').trim();
  if (!prompt) throw new Error('prompt boş.');
  const rubric = env('SOR_RUBRIC').trim();
  if (rubric && rubric !== 'yok' && !RUBRICS[rubric]) throw new Error(`Bilinmeyen rubric: ${rubric}`);
  const model = env('SOR_MODEL').trim() || VARSAYILAN_MODEL;
  const dosyalar = listeyeCevir(env('SOR_DOSYALAR'));
  if (dosyalar.length > MAX_DOSYA) throw new Error(`En fazla ${MAX_DOSYA} dosya verilebilir (${dosyalar.length}).`);
  const urls = listeyeCevir(env('SOR_URLS'));
  if (urls.length > MAX_URL) throw new Error(`En fazla ${MAX_URL} URL verilebilir.`);
  for (const u of urls) if (!/^https:\/\//.test(u)) throw new Error(`URL https:// ile başlamalı: ${u}`);
  const arama = env('SOR_GOOGLE_SEARCH') === 'true';
  const maxTok = Number(env('SOR_MAX_TOKENS')) > 0 ? Number(env('SOR_MAX_TOKENS')) : VARSAYILAN_MAX_TOKEN;

  const okunan = await Promise.all(dosyalar.map(dosyaOku));
  const { cfg: dusunme, etiket: dusunmeEtiket } = thinkingConfig(model, env('SOR_THINKING').trim());

  let kullaniciMetni = prompt;
  const rubricAktif = rubric && rubric !== 'yok';
  if (rubricAktif) {
    kullaniciMetni = `Aşağıdaki kriterlere göre denetle:\n${RUBRICS[rubric].join('\n')}\n\nDenetlenecek içerik / bağlam:\n${prompt}`;
  }
  if (urls.length) kullaniciMetni += `\n\nİncelenecek URL'ler:\n${urls.join('\n')}`;

  const araclar = [];
  if (arama) araclar.push({ googleSearch: {} });
  if (urls.length) araclar.push({ urlContext: {} });

  const govde = {
    contents: [{ role: 'user', parts: [{ text: kullaniciMetni }, ...okunan.map((o) => o.part)] }],
    generationConfig: {
      temperature: rubricAktif ? 0.1 : Number(env('SOR_TEMPERATURE')) || 0.3,
      maxOutputTokens: maxTok,
      thinkingConfig: dusunme,
    },
    ...(rubricAktif ? { system_instruction: { parts: [{ text: CHECKER_SYSTEM }] } } : {}),
    ...(araclar.length ? { tools: araclar } : {}),
  };

  if (KURU) {
    const kopya = JSON.parse(JSON.stringify(govde));
    for (const c of kopya.contents) for (const p of c.parts) if (p.inlineData) p.inlineData.data = `<${p.inlineData.data.length} b64>`;
    kaydet('kuru koşu', { model, govde: kopya });
    console.log(JSON.stringify({ model, govde: kopya }, null, 2));
    return;
  }

  let veri;
  try {
    veri = await gemini(model, govde);
  } catch (e) {
    // Model bu düşünme ayarını tanımıyorsa ayarsız bir kez daha dene (aynı sorgu, yeni tur sayılmaz).
    if (e.status === 400 && /thinking/i.test(e.message)) {
      delete govde.generationConfig.thinkingConfig;
      veri = await gemini(model, govde);
    } else {
      if (e.status === 404) e.message += '\nModel adı geçersiz olabilir: mod=modeller ile güncel adları listeleyin.';
      throw e;
    }
  }

  const aday = veri?.candidates?.[0];
  const metin = (aday?.content?.parts || []).map((p) => p.text || '').join('');
  if (!metin) throw new Error(`Boş yanıt (finishReason: ${aday?.finishReason ?? '?'}).`);
  const u = veri.usageMetadata || {};
  const kaynaklar = [...new Set((aday?.groundingMetadata?.groundingChunks || []).filter((c) => c.web?.uri).map((c) => `- ${c.web.title || c.web.uri}: ${c.web.uri}`))];
  const urlMeta = (aday?.urlContextMetadata?.urlMetadata || []).map((x) => `- ${x.retrievedUrl} (${x.urlRetrievalStatus || 'OK'})`);

  let md = `${metin}`;
  if (urlMeta.length) md += `\n\n---\n**Okunan sayfalar:**\n${urlMeta.join('\n')}`;
  if (kaynaklar.length) md += `\n\n---\n**Kaynaklar (Google Search):**\n${kaynaklar.join('\n')}`;
  const bayrak = [rubricAktif ? `Rubric: ${rubric}` : '', arama ? 'Search: ON' : '', urls.length ? 'URL Context: ON' : '', okunan.length ? `Dosya: ${okunan.length}` : ''].filter(Boolean);
  md += `\n\n---\n_Model: \`${model}\` · Thinking: ${dusunmeEtiket} · Giriş: ${u.promptTokenCount ?? '?'} · Çıkış: ${u.candidatesTokenCount ?? '?'} · Düşünme: ${u.thoughtsTokenCount ?? 0}${bayrak.length ? ` · ${bayrak.join(' · ')}` : ''}${sinir.not ? ` · ${sinir.not}` : ''}_`;

  let karar = null;
  if (rubricAktif) {
    const m = /GENEL KARAR:\s*(PASS|FAIL)/i.exec(metin);
    karar = m ? m[1].toUpperCase() : 'BELİRSİZ';
  }
  kaydet(md, { model, rubric: rubricAktif ? rubric : null, karar, dosyalar, urls, usage: u, metin });
  ozet(md);
  if (karar) console.log(`GENEL KARAR: ${karar}`);
}

main().catch((e) => {
  const md = `### Gemini Sor Hatası\n\n${e.message}`;
  try { kaydet(md, { hata: e.message }); } catch { /* yoksay */ }
  ozet(md);
  process.exit(1);
});
