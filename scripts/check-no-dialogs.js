// UAT-12: gagal bila ada alert/confirm/prompt bawaan browser
const fs=require('fs'),p=require('path');let bad=0;
(function w(d){for(const f of fs.readdirSync(d)){const x=p.join(d,f);if(fs.statSync(x).isDirectory())w(x);else if(/\.(js|html)$/.test(f)){
fs.readFileSync(x,'utf8').split('\n').forEach((l,i)=>{if(/(^|[^.\w])(alert|confirm|prompt)\s*\(/.test(l)){console.log(x+':'+(i+1)+' '+l.trim());bad++}})}}})('public');
process.exit(bad?1:0);
