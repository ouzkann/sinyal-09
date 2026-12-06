// Kullanım: node tools/esdeger.mjs . <dosya_yolu>   (biçim/ad değişikliğinin davranışı değiştirmediğinin kanıtı)
// HEAD'deki sürümle çalışma kopyasını terser (build ile aynı ayarlar) ile sıkıştırıp karşılaştırır.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const [rootArg, rel] = process.argv.slice(2);
const root = path.resolve(rootArg);
const require = createRequire(path.join(root, 'package.json'));
const { minify } = require('terser');
const relPosix = rel.replace(/\\/g, '/');
const eski = execFileSync('git', ['-C', root, 'show', 'HEAD:' + relPosix], { encoding: 'utf8', maxBuffer: 1 << 26 });
const yeni = readFileSync(path.join(root, rel), 'utf8');
const opt = { compress: true, mangle: true, ecma: 2020 };
const a = (await minify(eski, opt)).code;
const b1 = (await minify(yeni, opt)).code;
// kurtarma dosyası zaten bir kez sıkıştırılmış: okunur sürümü iki kez sıkıştırıp da karşılaştır
const b2 = (await minify(b1, opt)).code;
const b = a === b1 ? b1 : b2;
if (a === b) {
  console.log(`AYNI  ${relPosix}  (${a.length} bayt${a === b1 ? '' : ', iki geçiş'})`);
} else {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  console.log(`FARKLI ${relPosix}  ilk fark @${i}`);
  console.log('eski: ' + a.slice(Math.max(0, i - 150), i + 150));
  console.log('yeni: ' + b.slice(Math.max(0, i - 150), i + 150));
  process.exit(1);
}
