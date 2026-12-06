// Harness UI tanpa browser: jsdom + skrip klien asli + handler API asli + Firestore tiruan.
// Menangkap galat runtime (variabel tak terdefinisi, template rusak, alur klik) tetapi TIDAK menilai tampilan visual.
process.env.FIREBASE_SERVICE_ACCOUNT='{}';process.env.TOKEN_SECRET='rahasia-uji';process.env.STORAGE_BUCKET='bucket-uji';process.env.EVENT_ID='uji';
const fs=require('fs'),path=require('path'),Module=require('module'),{JSDOM}=require('jsdom'),{fakeAdmin}=require('./fake-admin');
const F=fakeAdmin(),orig=Module._load;Module._load=function(r,...x){return r==='firebase-admin'?F.admin:orig.call(this,r,...x)};
const{handler}=require('../netlify/functions/api');
const W=[];const closeAll=()=>{while(W.length)try{W.pop().close()}catch{}};const PUB=path.join(__dirname,'..','public');let ipn=0;
const call=async(method,p,body,who,ip)=>{const h={'x-nf-client-connection-ip':ip||'10.1.0.'+(++ipn)};if(who)h.authorization='Bearer tok:'+who;const r=await handler({path:'/api/'+p,httpMethod:method,headers:h,body:body?JSON.stringify(body):undefined});return{s:r.statusCode,b:JSON.parse(r.body)}};
const ADM='adm1:admin',U1='ush1:usher';
async function seed(){const db=F.admin.firestore();await db.doc('staff/adm1').set({name:'Admin',role:'admin',active:true});await db.doc('staff/ush1').set({name:'Usher Satu',role:'usher',active:true});
await call('POST','event',{groom:{short:'Adi',full:'Adi Nugraha',child:'',parents:''},bride:{short:'Sari',full:'Sari Putri',child:'',parents:''},events:[{title:'Akad',dt:'2026-12-20T08:00:00+07:00',place:'Masjid'},{title:'Resepsi',dt:'2026-12-20T11:00:00+07:00',place:'Gedung'}]},ADM)}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=4000){const t=Date.now();for(;;){try{const v=fn();if(v)return v}catch{}if(Date.now()-t>ms)throw new Error('until: waktu habis: '+fn);await sleep(25)}}
// Muat halaman dari public/, jalankan skrip lokal berurutan dalam satu lingkup global, stub pustaka eksternal.
function page(name,{who,role,url,scripts}){const html=fs.readFileSync(path.join(PUB,name),'utf8').replace(/<script[^>]*src=[^>]*><\/script>/g,''),
dom=new JSDOM(html,{url:url||'http://localhost/'+name,runScripts:'dangerously',pretendToBeVisual:true}),w=dom.window,pdf=[];
w.crypto.randomUUID=w.crypto.randomUUID||(()=>require('crypto').randomUUID());
w.FB={apiKey:'x',appCheckKey:''};w.errors=[];w.addEventListener('error',e=>w.errors.push(e.message));w.pdf=pdf;
let cbs=[];const user=who?{getIdToken:async()=>'tok:'+who,getIdTokenResult:async()=>({claims:{role}})}:null,auth={currentUser:user,onAuthStateChanged:cb=>{cb(user)},signOut:async()=>{},signInWithEmailAndPassword:async()=>{}};
w.firebase={apps:[1],initializeApp(){},auth:()=>auth};
w.qrcode=()=>({addData(){},make(){},getModuleCount:()=>21,isDark:()=>false});
w.XLSX={};w.JSZip=function(){};w.jsQR=()=>null;
w.jspdf={jsPDF:class{constructor(){this.n=1;pdf.push(this);this.calls=[]}addPage(){this.n++}getNumberOfPages(){return this.n}setPage(){}splitTextToSize(t){return[String(t)]}save(f){this.saved=f}text(...a){this.calls.push(a)}setFontSize(){}setFillColor(){}setDrawColor(){}rect(){}line(){}addImage(){}}};
w.calls=[];w.fetch=async(u,o={})=>{if(w.__offline)throw new w.TypeError('Failed to fetch');w.calls.push(String(u));const p=String(u).replace(/^.*?\/api\//,''),h=o.headers||{},r=await handler({path:'/api/'+p,httpMethod:o.method||'GET',headers:{...h,'x-nf-client-connection-ip':'10.2.0.'+(++ipn)},body:o.body});return{ok:r.statusCode<400,status:r.statusCode,json:async()=>JSON.parse(r.body)}};
W.push(w);const run=code=>{const s=w.document.createElement('script');s.textContent=code;w.document.body.appendChild(s)};
run("window.__ok=1");
for(const f of scripts){run(fs.readFileSync(path.join(PUB,f),'utf8'));if(f==='assets/core.js')run("qrImg=()=>'data:image/png;base64,AAAA';")}
return w}
const $=(w,s)=>w.document.querySelector(s),$$=(w,s)=>[...w.document.querySelectorAll(s)];
const click=(w,el)=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));
const text=w=>{const b=w.document.body.cloneNode(true);b.querySelectorAll('script').forEach(x=>x.remove());return b.textContent.replace(/\s+/g,' ')};
const btn=(w,label,root)=>[...(root||w.document).querySelectorAll('button,a.btn')].find(b=>b.textContent.trim()===label);
module.exports={closeAll,F,call,seed,page,until,sleep,$,$$,click,text,btn,ADM,U1};
