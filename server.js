import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
const root = path.resolve('public');
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json'};
http.createServer((req,res)=>{
  const url = req.url.split('?')[0];
  const file = url==='/vendor/three.js' ? path.resolve('node_modules/three/build/three.module.js')
    : path.join(root, path.normalize(url==='/'?'/index.html':url));
  if(!file.startsWith(root) && url!=='/vendor/three.js'){res.writeHead(403);return res.end();}
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404);return res.end('Bulunamadi');}
    const h={'Content-Type':types[path.extname(file)]||'application/octet-stream'};
    if((req.headers['accept-encoding']||'').includes('gzip')){data=zlib.gzipSync(data);h['Content-Encoding']='gzip';}
    res.writeHead(200,h);res.end(data);
  });
}).listen(process.env.PORT||3000,()=>console.log('Konak Walk hazir: '+(process.env.PORT||3000)));
