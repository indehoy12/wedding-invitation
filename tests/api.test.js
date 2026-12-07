// Menjalankan handler API sungguhan terhadap Firestore tiruan di memori (tests/fake-admin.js).
// Ini BUKAN pengganti uji dengan Firebase asli, tetapi menangkap kesalahan logika sebelum itu.
process.env.FIREBASE_SERVICE_ACCOUNT='{}';process.env.TOKEN_SECRET='rahasia-uji';process.env.STORAGE_BUCKET='bucket-uji';process.env.EVENT_ID='uji';process.env.RL_PUBLIC='90';
const t=require('node:test'),a=require('node:assert'),Module=require('module');
const{fakeAdmin}=require('./fake-admin'),F=fakeAdmin(),orig=Module._load;
Module._load=function(r,...x){return r==='firebase-admin'?F.admin:orig.call(this,r,...x)};
const{handler}=require('../netlify/functions/api');
let ipn=0;
const call=async(method,path,body,who,ip)=>{const h={'x-nf-client-connection-ip':ip||'10.0.0.'+(++ipn)};if(who)h.authorization='Bearer tok:'+who;
const r=await handler({path:'/api/'+path,httpMethod:method,headers:h,body:body?JSON.stringify(body):undefined});return{s:r.statusCode,b:JSON.parse(r.body)}};
const ADM='adm1:admin',U1='ush1:usher',U2='ush2:usher';
const seed=async()=>{const db=F.admin.firestore();await db.doc('staff/adm1').set({name:'Admin',role:'admin',active:true});await db.doc('staff/ush1').set({name:'Usher Satu',role:'usher',active:true});await db.doc('staff/ush2').set({name:'Usher Dua',role:'usher',active:true});
await call('POST','event',{groom:{short:'Adi'},bride:{short:'Sari'},events:[{title:'Akad',dt:'2026-12-20T08:00:00+07:00'},{title:'Resepsi',dt:'2026-12-20T11:00:00+07:00'}]},ADM)};
const mkG=async(o)=>{const r=await call('POST','guests',{name:'Tamu',qty:2,...o},ADM);a.equal(r.s,200,JSON.stringify(r.b));return r.b.id};
const guest=async id=>(await call('GET','guests',null,ADM)).b.guests.find(g=>g.id===id);

t.before(seed);

t('acara: id stabil dan unik, tidak berubah saat disimpan ulang',async()=>{const e=(await call('GET','event',null,ADM)).b;a.equal(e.events.length,2);const[x,y]=e.events;a.ok(x.id&&y.id&&x.id!==y.id);
const r=await call('POST','event',{events:[{...x},{...y,id:x.id}]},ADM);a.equal(r.b.events[0].id,x.id);a.notEqual(r.b.events[1].id,x.id)});

t('sesi: tamu Akad hanya melihat Akad; Resepsi hanya Resepsi; kosong = semua',async()=>{const[ak,rs]=(await call('GET','event',null,ADM)).b.events;
const g1=await mkG({name:'Akad Saja',sesi:'Akad'}),g2=await mkG({name:'Resepsi Saja',sesi:rs.id}),g3=await mkG({name:'Semua Acara'});
const slug=async id=>(await guest(id)).slug;
const t1=(await call('GET','invitation/'+await slug(g1))).b.event.events.map(x=>x.title),t2=(await call('GET','invitation/'+await slug(g2))).b.event.events.map(x=>x.title),t3=(await call('GET','invitation/'+await slug(g3))).b.event.events.map(x=>x.title);
a.deepEqual(t1,['Akad']);a.deepEqual(t2,['Resepsi']);a.deepEqual(t3,['Akad','Resepsi']);
a.equal((await call('POST','guests',{name:'X',qty:1,sesi:'Tidak Ada'},ADM)).s,400)});

t('pratinjau admin tidak menandai undangan "dibuka"; hanya admin yang boleh',async()=>{const id=await mkG({name:'Pratinjau Uji'});const p=await call('POST','preview',{g:id},ADM);a.equal(p.s,200);a.equal(p.b.preview,true);a.equal((await guest(id)).sent,'belum');
a.equal((await call('POST','preview',{g:id},U1)).s,403);const c=await call('POST','preview',{att:1},ADM);a.equal(c.b.guest.att,1);a.equal(c.b.guest.name,'Nama Tamu Contoh')});

t('check-in: opId ganda tidak mencatat dua kali; jatah ditegakkan; usher tidak bisa override',async()=>{const id=await mkG({name:'Budi Jatah',qty:2});
const r1=await call('POST','checkin/confirm',{id,n:1,opId:'op-1'},U1);a.equal(r1.s,200);a.equal(r1.b.left,1);
const r1b=await call('POST','checkin/confirm',{id,n:1,opId:'op-1'},U1);a.equal(r1b.b.dup,1);a.equal((await guest(id)).att,1);
const r2=await call('POST','checkin/confirm',{id,n:2,opId:'op-2'},U1);a.equal(r2.s,409);a.equal(r2.b.code,'partial');
a.equal((await call('POST','checkin/confirm',{id,n:2,opId:'op-3',override:true},U1)).s,409);
a.equal((await call('POST','checkin/confirm',{id,n:2,opId:'op-4',override:true},ADM)).s,200);a.equal((await guest(id)).att,3)});

t('check-in: dua usher memindai bersamaan, hanya satu yang lolos',async()=>{const id=await mkG({name:'Rebutan',qty:1});
const[x,y]=await Promise.all([call('POST','checkin/confirm',{id,n:1,opId:'a'},U1),call('POST','checkin/confirm',{id,n:1,opId:'b'},U2)]);a.deepEqual([x.s,y.s].sort(),[200,409]);a.equal((await guest(id)).att,1)});

t('sesi di pintu masuk: tamu Resepsi ditolak di pos Akad, diterima di pos Resepsi',async()=>{const[ak,rs]=(await call('GET','event',null,ADM)).b.events;const id=await mkG({name:'Tamu Resepsi',sesi:rs.id});
const bad=await call('POST','checkin/confirm',{id,n:1,opId:'s1',sesi:ak.id},U1);a.equal(bad.s,409);a.equal(bad.b.code,'sesi');a.match(bad.b.error,/Resepsi/);a.equal((await guest(id)).att,0);
a.equal((await call('POST','checkin/confirm',{id,n:1,opId:'s2',sesi:rs.id},U1)).s,200)});

t('layar sambutan: hanya check-in baru, memuat meja, tidak mengulang',async()=>{const init=(await call('GET','screen/init',null,U1)).b;a.equal(init.groom,'Adi');
const id=await mkG({name:'Layar Satu',table:'A7',org:'PT Uji'});await call('POST','checkin/confirm',{id,n:2,opId:'l1'},U1);
const p1=(await call('POST','screen/poll',{since:init.now},U1)).b;const e=p1.events.find(x=>x.name==='Layar Satu');a.ok(e);a.equal(e.table,'A7');a.equal(e.n,2);
const p2=(await call('POST','screen/poll',{since:p1.since},U1)).b;a.ok(!p2.events.some(x=>x.name==='Layar Satu'));
await call('POST','checkin/undo',{id,n:1,reason:'salah'},ADM);const p3=(await call('POST','screen/poll',{since:p1.since},U1)).b;a.equal(p3.events.length,0,'pembatalan tidak tampil di layar');
a.equal((await call('POST','screen/poll',{},null)).s,401)});

t('ucapan: tanpa persetujuan langsung tampil; dengan persetujuan menunggu admin',async()=>{const id=await mkG({name:'Pengucap'}),slug=(await guest(id)).slug;
await call('POST','invitation/'+slug+'/wishes',{msg:'Selamat satu'});let w=(await call('GET','invitation/'+slug+'/wishes')).b.wishes;a.equal(w.length,1);
await call('POST','event',{wishApproval:true},ADM);const id2=await mkG({name:'Pengucap Dua'}),slug2=(await guest(id2)).slug;
const r=await call('POST','invitation/'+slug2+'/wishes',{msg:'Menunggu'});a.equal(r.b.pending,true);
w=(await call('GET','invitation/'+slug2+'/wishes')).b.wishes;a.ok(!w.some(x=>x.msg==='Menunggu'));
a.equal((await call('POST','stats',null,ADM)).b.ucapanMenunggu,1);
const all=(await call('GET','wishes',null,ADM)).b.wishes,pend=all.find(x=>x.msg==='Menunggu');a.equal(pend.pending,true);
await call('POST','wishes/approve',{ids:[pend.id]},ADM);w=(await call('GET','invitation/'+slug2+'/wishes')).b.wishes;a.ok(w.some(x=>x.msg==='Menunggu'));a.equal((await call('POST','stats',null,ADM)).b.ucapanMenunggu,0);
await call('POST','event',{wishApproval:false},ADM)});

t('log audit: aksi admin dan check-in tercatat, bisa difilter, usher ditolak',async()=>{const id=await mkG({name:'Diaudit'});await call('POST','checkin/confirm',{id,n:1,opId:'au1'},U2);await call('POST','guests/delete',{id},ADM);
const all=(await call('POST','audit',{},ADM)).b;a.ok(all.rows.some(r=>r.src==='checkin'&&r.by==='Usher Dua'&&r.name==='Diaudit'&&r.action==='masuk'));a.ok(all.rows.some(r=>r.src==='admin'&&r.action==='tamu-hapus'&&r.name==='Diaudit'));a.ok(all.users.includes('Usher Dua'));
const f=(await call('POST','audit',{by:'Usher Dua'},ADM)).b.rows;a.ok(f.length&&f.every(r=>r.by==='Usher Dua'));
const q=(await call('POST','audit',{q:'diaudit',action:'tamu-hapus'},ADM)).b.rows;a.equal(q.length,1);
const ts=all.rows.map(r=>r.t);a.deepEqual([...ts].sort().reverse(),ts,'urut terbaru dulu');
a.equal((await call('POST','audit',{},U1)).s,403);const ex=(await call('POST','export',{type:'audit'},ADM)).b.csv;a.match(ex,/tamu-hapus/)});

t('impor: kolom Sesi dikenali (judul acara) dan sesi salah ditolak',async()=>{const r=(await call('POST','guests/import',{rows:[{name:'Imp Akad',sesi:'akad'},{name:'Imp Salah',sesi:'Pesta'},{name:'Imp Semua',sesi:'Semua'}]},ADM)).b;a.equal(r.added,2);a.equal(r.failed.length,1);a.equal(r.failed[0].alasan,'Sesi tidak dikenal')});

t('pembatas laju di Firestore: 90/mnt per IP untuk publik, IP lain tidak terpengaruh, tersimpan di Firestore',async()=>{const slug=(await guest((await call('GET','guests',null,ADM)).b.guests[0].id)).slug,ip='9.9.9.9';let last;for(let i=0;i<90;i++)last=await call('GET','invitation/'+slug,null,null,ip);a.equal(last.s,200);
const over=await call('GET','invitation/'+slug,null,null,ip);a.equal(over.s,429);a.equal((await call('GET','invitation/'+slug,null,null,'8.8.8.8')).s,200);
a.ok([...F.store.keys()].some(k=>k.startsWith('rl/')),'penghitung ada di koleksi rl');
// "instance baru": handler yang sama tidak menyimpan hitungan di memori, jadi batas tetap berlaku
a.equal((await call('GET','invitation/'+slug,null,null,ip)).s,429)});

t('foto + anonimkan: foto di Storage ikut terhapus, log audit dibersihkan, tersisa catatan anonimkan',async()=>{const id=await mkG({name:'Foto Uji'});
await call('POST','photo/upload',{id,kind:'ref',data:'data:image/jpeg;base64,/9j/AAAA'},ADM);a.ok([...F.files.keys()].some(k=>k.includes(id)));a.equal((await call('POST','photo/get',{id,kind:'ref'},ADM)).s,200);
const r=await call('POST','purge',null,ADM);a.equal(r.s,200);a.equal(r.b.foto,true);a.equal(F.files.size,0);
const g=await guest(id);a.equal(g.name,'Tamu anonim');a.equal(g.ref,false);
const rows=(await call('POST','audit',{},ADM)).b.rows;a.ok(rows.some(x=>x.action==='anonimkan'));a.ok(!rows.some(x=>x.action==='tamu-tambah'))});

t('tamu dadakan: opId yang sama tidak membuat tamu ganda (aman saat antrean offline dikirim ulang)',async()=>{const n0=(await call('GET','guests',null,ADM)).b.guests.length;
const a1=await call('POST','checkin/walkin',{name:'Dadakan Satu',n:2,opId:'w-1'},U1),a2=await call('POST','checkin/walkin',{name:'Dadakan Satu',n:2,opId:'w-1'},U1);
a.equal(a1.s,200);a.equal(a2.b.dup,1);a.equal(a2.b.id,a1.b.id);a.equal((await call('GET','guests',null,ADM)).b.guests.length,n0+1)});

t('pengingat RSVP: penanda reminded tersimpan lewat aksi massal',async()=>{const id=await mkG({name:'Belum Rsvp',wa:'08123456789'});await call('POST','guests/bulk',{ids:[id],op:'reminded'},ADM);a.equal((await guest(id)).reminded,true)});

t('reset gladi: hapus log/ucapan/check-in dan tamu dadakan, tamu asli kembali bersih',async()=>{const id=await mkG({name:'Gladi Satu',qty:2,voucher:'Souvenir'});await call('POST','checkin/confirm',{id,n:1,opId:'g1'},U1);await call('POST','voucher/redeem',{id,type:'Souvenir'},U1);
await call('POST','checkin/walkin',{name:'Dadakan Gladi',n:1},U1);a.equal((await call('POST','reset',null,U1)).s,403);
const r=await call('POST','reset',null,ADM);a.equal(r.s,200);a.ok(r.b.walkin>=1);const gs=(await call('GET','guests',null,ADM)).b.guests;a.ok(!gs.some(g=>g.walkin));const g=gs.find(x=>x.id===id);a.equal(g.att,0);a.deepEqual(g.vused,{});a.equal(g.sent,'belum');
const rows=(await call('POST','audit',{},ADM)).b.rows;a.ok(rows.some(x=>x.action==='reset-gladi'));a.ok(!rows.some(x=>x.action==='masuk'))});

t('statistik cepat (agregasi) sama dengan hitungan manual dari daftar tamu',async()=>{
 const ids=[];for(let i=0;i<5;i++)ids.push(await mkG({name:'Stat '+i,qty:1+i%3,voucher:'Souvenir'}));
 const sl=async id=>(await guest(id)).slug;
 await call('POST','invitation/'+await sl(ids[0])+'/rsvp',{status:'hadir',count:1});
 await call('POST','invitation/'+await sl(ids[1])+'/rsvp',{status:'hadir',count:1});
 await call('POST','invitation/'+await sl(ids[2])+'/rsvp',{status:'tidak'});
 await call('POST','checkin/confirm',{id:ids[0],n:1,opId:'stat-a'},U1);
 await call('POST','voucher/redeem',{id:ids[0],type:'Souvenir'},U1);
 const s=(await call('POST','stats',null,ADM)).b,gs=(await call('GET','guests',null,ADM)).b.guests,c=f=>gs.filter(f).length;
 a.equal(s.total,gs.length);a.equal(s.orang,gs.reduce((x,g)=>x+g.qty,0));a.equal(s.hadir,c(g=>g.att>0));a.equal(s.masuk,gs.reduce((x,g)=>x+(g.att||0),0));
 a.equal(s.rsvpHadir,c(g=>g.rsvp&&g.rsvp.s==='hadir'));a.equal(s.rsvpTidak,c(g=>g.rsvp&&g.rsvp.s==='tidak'));a.equal(s.rsvpBelum,c(g=>!g.rsvp));
 a.equal(s.belumKirim,c(g=>g.sent==='belum'));a.equal(s.dibuka,c(g=>g.sent==='dibuka'));a.equal(s.voucher,gs.reduce((x,g)=>x+Object.keys(g.vused||{}).length,0));
 a.deepEqual([...s.belumDatang].sort(),gs.filter(g=>g.rsvp&&g.rsvp.s==='hadir'&&!g.att).map(g=>g.name).sort())});
