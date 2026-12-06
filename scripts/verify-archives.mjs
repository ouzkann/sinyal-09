import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const files=JSON.parse((await readFile(new URL('../docs/archive-manifest.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''));
for(const file of files){
  const data=await readFile(new URL('../'+file.path,import.meta.url));
  if(createHash('sha256').update(data).digest('hex')!==file.sha256) throw new Error('Archive changed: '+file.path);
}
console.log(`${files.length} original files: SHA-256 verified`);
