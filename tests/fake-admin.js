// firebase-admin tiruan di memori: cukup untuk menjalankan netlify/functions/api.js tanpa jaringan.
// Transaksi diserialkan lewat satu antrean, jadi perilakunya mirip transaksi Firestore yang serializable.
class TS{constructor(ms){this.ms=ms}toDate(){return new Date(this.ms)}toMillis(){return this.ms}static fromDate(d){return new TS(d.getTime())}}
let last=0;const nowMs=()=>(last=Math.max(Date.now(),last+1));
const SV={sv:1},DEL={del:1};
const clone=v=>v instanceof TS?v:v instanceof Date?new Date(v):Array.isArray(v)?v.map(clone):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,clone(x)])):v;
const gp=(o,p)=>String(p).split('.').reduce((c,k)=>c==null?undefined:c[k],o);
const val=v=>v instanceof TS?v.ms:v instanceof Date?v.getTime():v;
function put(o,path,v){const ks=path.split('.');let c=o;for(let i=0;i<ks.length-1;i++){if(!c[ks[i]]||typeof c[ks[i]]!=='object')c[ks[i]]={};c=c[ks[i]]}const k=ks[ks.length-1];if(v===DEL)delete c[k];else c[k]=v===SV?new TS(nowMs()):clone(v)}
function make(){
const store=new Map();let lock=Promise.resolve();
const snap=(path,id)=>({id,exists:store.has(path),ref:docRef(path),data:()=>store.has(path)?clone(store.get(path)):undefined});
const docRef=path=>{const parts=path.split('/'),id=parts[parts.length-1];const r={id,path,parent:{id:parts[parts.length-2]},
get:async()=>snap(path,id),
set:async(d,o)=>w([{op:'set',path,d,merge:o&&o.merge}]),update:async d=>w([{op:'update',path,d}]),delete:async()=>w([{op:'del',path}]),
collection:n=>colRef(path+'/'+n)};return r};
function apply(ws){for(const x of ws){if(x.op==='del'){store.delete(x.path);continue}
if(x.op==='update'&&!store.has(x.path)){throw Object.assign(new Error('NOT_FOUND '+x.path),{code:5})}
const cur=x.op==='set'&&!x.merge?{}:clone(store.get(x.path)||{});for(const[k,v]of Object.entries(x.d))put(cur,k,v);store.set(x.path,cur)}}
const w=async ws=>{const run=lock.then(()=>apply(ws));lock=run.catch(()=>{});return run};
const colRef=path=>{const id=path.split('/').pop();let n=0;return{id,path,doc:i=>docRef(path+'/'+(i||('auto'+Math.random().toString(36).slice(2,10)+(n++)))),
add:async d=>{const r=colRef(path).doc();await r.set(d);return r},...q(path,[],null,null)}};
function q(path,fs,ob,lim){const self={
where:(f,op,v)=>q(path,[...fs,[f,op,v]],ob,lim),orderBy:(f,d='asc')=>q(path,fs,[f,d],lim),limit:n=>q(path,fs,ob,n),
get:async()=>qget(path,fs,ob,lim),count:()=>({get:async()=>({data:()=>({count:qget(path,fs,ob,lim).length})})}),
aggregate:sp=>({get:async()=>({data:()=>{const ds=qget(path,fs,ob,lim),o={};for(const[k,a]of Object.entries(sp))o[k]=a.t==='count'?ds.length:ds.reduce((t,d)=>t+(Number(val(gp(d.data(),a.f)))||0),0);return o}})})};return self}
function qget(path,fs,ob,lim){let ds=[...store.keys()].filter(k=>k.startsWith(path+'/')&&!k.slice(path.length+1).includes('/')).map(k=>snap(k,k.split('/').pop()));
for(const[f,op,v]of fs)ds=ds.filter(s=>{const a=val(gp(s.data(),f)),b=val(v);return op==='=='?a===b:op==='>'?a!==undefined&&a>b:op==='<'?a!==undefined&&a<b:false});
if(ob){const[f,d]=ob;ds=ds.filter(s=>s.data()[f]!==undefined);ds.sort((x,y)=>{const a=val(x.data()[f]),b=val(y.data()[f]);return(a>b?1:a<b?-1:0)*(d==='desc'?-1:1)})}
if(lim)ds=ds.slice(0,lim);const r=ds;r.docs=ds;r.size=ds.length;r.empty=!ds.length;return r}
const db={collection:colRef,doc:p=>docRef(p),
runTransaction:fn=>{const run=lock.then(async()=>{const ws=[];const t={get:async x=>x.path&&x.get&&!x.where?x.get():x.get(),set:(r,d,o)=>ws.push({op:'set',path:r.path,d,merge:o&&o.merge}),update:(r,d)=>ws.push({op:'update',path:r.path,d}),delete:r=>ws.push({op:'del',path:r.path})};const out=await fn(t);apply(ws);return out});lock=run.catch(()=>{});return run},
batch:()=>{const ws=[],b={set:(r,d,o)=>(ws.push({op:'set',path:r.path,d,merge:o&&o.merge}),b),update:(r,d)=>(ws.push({op:'update',path:r.path,d}),b),delete:r=>(ws.push({op:'del',path:r.path}),b),commit:()=>w(ws)};return b}};
return{db,store}}
function fakeAdmin(){const{db,store}=make(),files=new Map(),users=new Map();const a={apps:[],initializeApp(){a.apps.push(1)},credential:{cert:x=>x},
firestore:Object.assign(()=>db,{FieldValue:{serverTimestamp:()=>SV,delete:()=>DEL},Timestamp:TS,AggregateField:{count:()=>({t:'count'}),sum:f=>({t:'sum',f})}}),
auth:()=>({verifyIdToken:async t=>{const m=/^tok:([^:]+):(\w+)$/.exec(t);if(!m)throw new Error('bad token');return{uid:m[1],role:m[2],email:m[1]+'@x.id'}},
createUser:async o=>{const uid='u'+(users.size+1);users.set(uid,o);return{uid}},setCustomUserClaims:async()=>{},updateUser:async()=>{}}),
storage:()=>({bucket:()=>({file:p=>({save:async b=>{files.set(p,b)},getSignedUrl:async()=>['https://signed.example/'+p]}),deleteFiles:async({prefix})=>{for(const k of[...files.keys()])if(k.startsWith(prefix))files.delete(k)}})}),
appCheck:()=>({verifyToken:async()=>({})})};
return{admin:a,store,files}}
module.exports={fakeAdmin};
