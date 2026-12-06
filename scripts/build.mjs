import {build} from 'esbuild';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const out=new URL('../releases/v11.0.0/',import.meta.url);
await mkdir(out,{recursive:true});
for(const [entry,name] of [['game','SINYAL09_V11_ADAY_OYUNU.html'],['hr','SINYAL09_V11_IK_PANELI.html']]){
  const js=await build({entryPoints:[`src/${entry}.js`],bundle:true,format:'iife',target:'es2022',write:false,minify:false,legalComments:'none'});
  let html=await readFile(`src/${entry}.html`,'utf8');
  const css=await readFile(`src/${entry}.css`,'utf8');
  html=html.replace('<!-- STYLE -->',`<style>${css}</style>`).replace('<!-- SCRIPT -->',`<script>${js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')}</script>`);
  await writeFile(new URL(name,out),html);
  console.log(`${name}: ${Buffer.byteLength(html)} bytes; no runtime dependencies`);
}
