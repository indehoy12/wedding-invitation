// Server uji lokal: menyajikan public/ + /api dengan handler asli dan Firestore tiruan (tanpa Firebase asli).
// Pustaka CDN dialihkan ke node_modules lewat page.route di spec; Firebase Auth diganti stub (lihat stub-firebase.js).
const http=require('http'),fs=require('fs'),path=require('path'),H=require('../harness'),PUB=path.join(__dirname,'../../public');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.woff2':'font/woff2'};
exports.start=async(port=4173)=>{await H.seed();const srv=http.createServer(async(q,r)=>{try{let u=new URL(q.url,'http://x').pathname;
if(u.startsWith('/api/')){const b=await new Promise(res=>{let d='';q.on('data',c=>d+=c);q.on('end',()=>res(d))});const x=await require('../../netlify/functions/api').handler({path:u,httpMethod:q.method,headers:{...q.headers,'x-nf-client-connection-ip':'127.0.0.1'},body:b||undefined});r.writeHead(x.statusCode,x.headers);return r.end(x.body)}
if(u.startsWith('/u/'))u='/u.html';else if(u.startsWith('/c/'))u='/c.html';let f=path.join(PUB,u==='/'?'index.html':u);if(!f.startsWith(PUB)||!fs.existsSync(f)){r.writeHead(404);return r.end('404')}
r.writeHead(200,{'content-type':types[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f))}catch(e){r.writeHead(500);r.end(String(e))}});
await new Promise(ok=>srv.listen(port,ok));return{srv,H,url:'http://localhost:'+port}};
if(require.main===module)exports.start().then(s=>console.log('Server uji di',s.url));
