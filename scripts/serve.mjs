import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
const root=resolve('.'),port=Number(process.env.PORT??4173);
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png'};
createServer(async(req,res)=>{
  try{
    let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if(path==='/')path='/releases/v11.0.0/SINYAL09_V11_ADAY_OYUNU.html';
    const file=resolve(root,'.'+path);
    if(!file.startsWith(root+sep)||path.split('/').some(p=>p.startsWith('.'))){res.writeHead(403);res.end();return;}
    if(!(await stat(file)).isFile())throw new Error('not a file');
    res.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Cache-Control':'no-store'});
    res.end(await readFile(file));
  }catch{res.writeHead(404);res.end('Dosya bulunamadı. Önce npm run build çalıştırın.');}
}).listen(port,'127.0.0.1',()=>console.log(`SİNYAL 09: http://127.0.0.1:${port}`));
