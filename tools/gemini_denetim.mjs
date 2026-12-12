#!/usr/bin/env node
/**
 * Sinyal 09 · Otomatik Gemini API kod/mimari denetçisi (GitHub Actions).
 * Bağımlılık yok: yalnızca Node 20+ yerleşik modülleri.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';

const API_KEY = process.env.GEMINI_API_KEY || '';
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const GH_TOKEN = process.env.GITHUB_TOKEN || '';
const REPO = process.env.GITHUB_REPOSITORY || '';
const EVENT = process.env.GITHUB_EVENT_NAME || '';
const SHA = process.env.GITHUB_SHA || '';
const PR_NUM = process.env.PR_NUMBER || '';
const SUMMARY_FILE = process.env.GITHUB_STEP_SUMMARY || '';

const MARKER = '<!-- sinyal09-gemini-denetim -->';
const MAX_DIFF_CHARS = 55000;
const MAX_DURUM_CHARS = 4500;

const EXCLUDE = [
  ':!assets/images.js',
  ':!assets/gorseller/**',
  ':!docs/karar/**',
  ':!tests/referans/**',
  ':!*.webp',
  ':!*.png',
  ':!*.jpg',
  ':!*.jpeg',
  ':!*.gif',
  ':!*.npy',
  ':!package-lock.json',
  ':!skills-lock.json',
];

function writeSummary(md) {
  if (SUMMARY_FILE) appendFileSync(SUMMARY_FILE, md + '\n', 'utf8');
  console.log(md);
}

function git(args) {
  return execFileSync('git', args, {
    encoding: 'utf8',
    maxBuffer: 25 * 1024 * 1024,
  }).trim();
}

async function callGemini(systemPrompt, userPrompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': API_KEY,
    },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 2048,
      },
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API HTTP ${res.status}: ${errText.slice(0, 500)}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  if (!text) throw new Error('Gemini API boş yanıt döndürdü.');
  const usage = data?.usageMetadata || {};
  return { text, usage };
}

async function ghApi(path, method = 'GET', body = null) {
  const res = await fetch(`https://api.github.com${path}`, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${GH_TOKEN}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`GitHub API ${method} ${path} HTTP ${res.status}: ${err.slice(0, 300)}`);
  }
  return res.json();
}

async function publishComment(markdown) {
  if (!GH_TOKEN || !REPO) return;
  const body = `${MARKER}\n${markdown}`;
  if (PR_NUM) {
    const comments = await ghApi(`/repos/${REPO}/issues/${PR_NUM}/comments?per_page=100`);
    const prev = comments.find((c) => typeof c.body === 'string' && c.body.includes(MARKER));
    if (prev) {
      await ghApi(`/repos/${REPO}/issues/comments/${prev.id}`, 'PATCH', { body });
    } else {
      await ghApi(`/repos/${REPO}/issues/${PR_NUM}/comments`, 'POST', { body });
    }
  } else if (SHA) {
    await ghApi(`/repos/${REPO}/commits/${SHA}/comments`, 'POST', { body });
  }
}

async function main() {
  if (!API_KEY) {
    writeSummary('### Gemini Denetim Atlandı\n`GEMINI_API_KEY` gizli anahtarı tanımlı değil. Settings → Secrets and variables → Actions altından ekleyin.');
    return;
  }

  let stat = '';
  let diff = '';
  try {
    stat = git(['diff', '--stat', 'HEAD~1', 'HEAD']);
    diff = git(['diff', '--unified=3', 'HEAD~1', 'HEAD', '--', '.', ...EXCLUDE]);
  } catch (e) {
    writeSummary(`### Gemini Denetim Atlandı\nGit farkı alınamadı (${e.message}).`);
    return;
  }

  if (!diff) {
    writeSummary(`### Gemini Denetim: Kod Farkı Yok\nYalnızca filtrelenmiş görsel/kilit dosyaları değişmiş.\n\n\`\`\`\n${stat}\n\`\`\``);
    return;
  }

  const truncated = diff.length > MAX_DIFF_CHARS;
  const diffBody = truncated ? diff.slice(0, MAX_DIFF_CHARS) + '\n\n... [FARK KIRPILDI]' : diff;
  const durum = existsSync('docs/DURUM.md')
    ? readFileSync('docs/DURUM.md', 'utf8').slice(0, MAX_DURUM_CHARS)
    : '';
  const commitMsg = git(['log', '-1', '--pretty=%s%n%b']);

  const systemPrompt = `Sen Sinyal 09 (2B tarayıcı tabanlı durumsal yargı oyunu) reposunun kıdemli mimari ve kod denetçisisin.
Yalnızca verilen git diff'i incele; gereksiz övgü veya dolgu yazma. Türkçe yanıt ver.

Denetim kriterlerin (Sinyal 09 değişmezleri):
1. Mantık / Görüntü ayrımı: core/ altında DOM veya Canvas erişimi olmamalı; view/2d/ altında oyun/ölçüm kararı olmamalı.
2. Kayıt / Tekrar oynatma güvenliği: core/director.js ve core/rules.js içinde ham setTimeout/setInterval kullanılmamalı (Core.wait / Timers şart); görüntü olayları yalnızca EventLog.recordExternal ile yazılmalı.
3. Görsel regresyon ve performans: Zamana bağlı yeni görsel durum eklendiyse tests/gorsel_regresyon.py (SABITLE) güncellenmiş mi? Her karede gereksiz tuval/önbellek şişmesi (drawFrontLit, characters.js cache) var mı?
4. Site paketi ve ölçüm güvenliği: Site paketine (PAKET_DISI) rules.js, gelistirici.js, *_eski.webp veya ölçüm amacını açık eden yeni adlar sızıyor mu?
5. Akış ve kilitlenme riskleri: overlay/D.busy çakışması, çözülmemiş Promise/await, tanımsız referans veya kenar durum hataları.

Çıktı biçimi (birebir uy):
## Karar: PASS | FAIL
**Özet:** (1-2 cümle)

### Kritik Bulgular (FAIL nedeni)
- [Dosya:bölüm] Sorun ve somut düzeltme (yoksa "Yok.")

### İyileştirme Önerileri (Bloklayıcı değil)
- [Dosya:bölüm] Kısa öneri (en fazla 3 madde; yoksa "Yok.")

### Claude'a İletilecek Düzeltme Notu
(FAIL ise Claude'un doğrudan uygulayabileceği kısa madde listesi; PASS ise "Ek işlem gerekmiyor.")`;

  const userPrompt = `Olay: ${EVENT} | Commit: ${SHA.slice(0, 7)}
Commit mesajı:
${commitMsg}

Değişen dosyalar (tümü):
${stat}

docs/DURUM.md özeti:
${durum}

Filtrelenmiş kod farkı (assets/images.js ve görseller hariç):
\`\`\`diff
${diffBody}
\`\`\``;

  const { text, usage } = await callGemini(systemPrompt, userPrompt);
  const metaLine = `_Model: \`${MODEL}\` · Giriş: ${usage.promptTokenCount ?? '?'} · Çıkış: ${usage.candidatesTokenCount ?? '?'} token${truncated ? ' · Fark kırpıldı' : ''}_`;
  const report = `${text}\n\n---\n${metaLine}`;

  writeSummary(report);
  try {
    await publishComment(report);
  } catch (e) {
    console.warn('GitHub yorumu yazılamadı (özet yine de kaydedildi):', e.message);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});