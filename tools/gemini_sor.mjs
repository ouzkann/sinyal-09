#!/usr/bin/env node
/**
 * Sinyal 09 · Elle tetiklenen Gemini sorgu akışı (GitHub Actions: gemini_sor.yml).
 * Bulut thread'leri yerel Gemini MCP sunucusuna ulaşamadığı için `ask_gemini`,
 * `analyze_documents` (metin/PDF/görsel) ve `list_gemini_models` özelliklerini
 * ve maker-checker kurallarını burada taşır. Bağımlılık yok: yalnız Node 20+ yerleşikleri.
 *
 * Girdiler ortam değişkeniyle gelir (komut satırı enjeksiyonu olmasın diye):
 *   SOR_MOD (sor|modeller|gorsel), SOR_PROMPT, SOR_RUBRIC (RUBRIC_CODE|RUBRIC_PLAN|RUBRIC_DOC|""),
 *   SOR_DOSYALAR (virgül/satır ayraçlı repo yolları, en çok 10), SOR_MODEL, SOR_THINKING,
 *   SOR_GOOGLE_SEARCH (true|false), SOR_URLS, SOR_MAX_TOKENS, SOR_KURU (true: API'ye gitme)
 *   gorsel modu: SOR_PROMPT, SOR_DOSYALAR (en çok 4 referans görsel), SOR_MODEL, SOR_GORSEL_ADI
 * Çıktı: cikti/gemini_sor/sonuc.md + sonuc.json, step summary; gorsel modunda cikti/gemini_sor/gorsel/*.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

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
const OFIS_UZANTI = new Set(['.docx', '.xlsx', '.xls', '.pptx', '.doc', '.ppt']);

function ozet(md) {
  if (SUMMARY_FILE) appendFileSync(SUMMARY_FILE, md + '\n', 'utf8');
  console.log(md);
}

function listeyeCevir(s) {
  return s.split(/[\n,]+/).map((x) => x.trim()).filter(Boolean);
}

/** Yalnız repo içindeki dosyalar; üst dizine kaçış ve sembolik bağ ile dışarı çıkış reddedilir. */
function dosyaOku(rel) {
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
    throw new Error(`${rel}: Office dosyaları bu akışta desteklenmiyor (kapsam dışı). PDF'e ya da .md/.csv'ye dönüştürüp ekleyin.`);
  }
  if (IKILI_MIME[ext]) {
    return { rel, part: { inlineData: { mimeType: IKILI_MIME[ext], data: readFileSync(gercek).toString('base64') } }, bayt: st.size };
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
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY },
    body: JSON.stringify(govde),
  });
  if (!res.ok) {
    const t = await res.text();
    const e = new Error(`Gemini API HTTP ${res.status}: ${t.slice(0, 600)}`);
    e.status = res.status;
    throw e;
  }
  return res.json();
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
  const okunan = girdiler.map(dosyaOku);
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

  if (mod === 'gorsel') {
    await gorselUret();
    return;
  }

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

  const okunan = dosyalar.map(dosyaOku);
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
      if (e.status === 429 || e.status === 402) e.message += '\nKota/bütçe hatası: çağrıyı tekrarlamayın.';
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
