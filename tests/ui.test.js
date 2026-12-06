// Uji alur klien lewat jsdom (bukan browser sungguhan): admin, pemindai, layar sambutan, pratinjau, undangan tamu.
const T=require('node:test'),a=require('node:assert'),H=require('./harness'),{call,seed,page,until,sleep,$,$$,click,text,btn,ADM,U1}=H;
const ADMIN=['assets/core.js','assets/admin.js'],mk=async o=>{const r=await call('POST','guests',{name:'Tamu',qty:2,...o},ADM);a.equal(r.s,200,JSON.stringify(r.b));return r.b.id};
const G=async id=>(await call('GET','guests',null,ADM)).b.guests.find(g=>g.id===id);
let ak,rs;const t=(n,f)=>T(n,async()=>{try{await f()}finally{H.closeAll()}});t.before=T.before;
t.before(async()=>{await seed();[ak,rs]=(await call('GET','event',null,ADM)).b.events});

t('admin: Ringkasan, Tamu (kolom sesi), Log, dan Ucapan tampil tanpa galat',async()=>{
const gid=await mk({name:'Cahya Akad',sesi:'Akad',table:'B2'});await call('POST','checkin/confirm',{id:gid,n:1,opId:'ui1'},U1);
const slug=(await G(gid)).slug;await call('POST','event',{wishApproval:true},ADM);await call('POST','invitation/'+slug+'/wishes',{msg:'Pesan tertunda'});
const w=page('admin.html',{who:ADM,role:'admin',scripts:ADMIN});await until(()=>$(w,'.kpi'));
const s=text(w);a.match(s,/Ucapan menunggu/);a.match(s,/Per sesi/);a.ok(btn(w,'Buka layar sambutan'));
click(w,btn(w,'Log'));await until(()=>$(w,'#lgu'));a.match(text(w),/Usher Satu/);a.match(text(w),/Cahya Akad/);a.match(text(w),/Tambah tamu/);
$(w,'#lgu').value='Usher Satu';click(w,$(w,'#lgb'));await until(()=>{const b=$(w,'tbody').textContent;return !/Tambah tamu/.test(b)&&/Cahya Akad/.test(b)});
click(w,btn(w,'Tamu'));await until(()=>$(w,'#fl'));a.match(text(w),/Cahya Akad/);a.ok($(w,'#sf'),'filter sesi muncul');
$(w,'#sf').value='Resepsi';$(w,'#sf').dispatchEvent(new w.Event('change'));await until(()=>$(w,'#sf').value==='Resepsi');a.ok(!/Cahya Akad/.test(text(w)),'tamu Akad tersaring dari Resepsi');
$(w,'#sf').value='Akad';$(w,'#sf').dispatchEvent(new w.Event('change'));await until(()=>/Cahya Akad/.test(text(w)));
click(w,$$(w,'[data-a]').find(b=>b.closest('tr').textContent.includes('Cahya')));await until(()=>btn(w,'Lihat foto verifikasi'));a.ok(btn(w,'Pratinjau undangan'));
click(w,btn(w,'Lihat foto verifikasi'));await until(()=>/Belum ada foto/.test(text(w)));
click(w,btn(w,'Ucapan'));await until(()=>/Menunggu persetujuan \(1\)/.test(text(w)));click(w,btn(w,'Setujui'));await until(()=>!/Menunggu persetujuan \(/.test(text(w)));
a.equal((await call('GET','invitation/'+slug+'/wishes')).b.wishes.length,1);a.deepEqual(w.errors,[])});

t('admin: cetak daftar hadir cadangan menghasilkan PDF terurut dan terfilter',async()=>{
await mk({name:'Zaki Resepsi',sesi:'Resepsi',table:'A1'});await mk({name:'Andi Semua',table:'C3'});
const w=page('admin.html',{who:ADM,role:'admin',scripts:ADMIN});await until(()=>$(w,'.kpi'));click(w,btn(w,'Tamu'));await until(()=>$(w,'#pr'));
click(w,$(w,'#pr'));await until(()=>$(w,'#f_so'));$(w,'#f_se').value='Akad';$(w,'.md form').dispatchEvent(new w.Event('submit',{cancelable:true}));
await until(()=>w.pdf.length&&w.pdf[0].saved);const d=w.pdf[0],names=d.calls.map(c=>c[0]).filter(x=>typeof x==='string'||Array.isArray(x)).flat().join('|');
a.equal(d.saved,'daftar-hadir-cadangan.pdf');a.match(names,/Andi Semua/);a.match(names,/Cahya Akad/);a.ok(!/Zaki Resepsi/.test(names),'tamu khusus Resepsi tidak ikut daftar Akad');
a.ok(names.indexOf('Andi Semua')<names.indexOf('Cahya Akad'),'urut nama');a.deepEqual(w.errors,[])});

t('admin Pengaturan: saklar persetujuan ucapan tersimpan; Pratinjau memuat iframe berisi draf',async()=>{
const w=page('admin.html',{who:ADM,role:'admin',scripts:ADMIN});await until(()=>$(w,'.kpi'));click(w,btn(w,'Pengaturan'));await until(()=>$(w,'#s_wa'));
a.equal($$(w,'#evl fieldset').length,2,'dua acara tampil sebagai isian, bukan JSON');a.equal($(w,'#ev_t0').value,'Akad');a.match($(w,'#ev_d0').value,/^2026-12-20T08:00$/);$(w,'#s_wa').value='0';click(w,$(w,'#sv'));await until(()=>/Acara tersimpan/.test(text(w)));a.equal((await call('GET','event',null,ADM)).b.wishApproval,false);
await until(()=>$(w,'#pvb'));click(w,$(w,'#pvb'));const fr=await until(()=>$(w,'#pvf'));a.match(fr.src,/\/preview\.html\?g=/);a.match(text(w),/belum disimpan/);a.deepEqual(w.errors,[])});

t('pratinjau: tampil sebagai tamu, tidak menandai dibuka, RSVP dan ucapan tidak tersimpan',async()=>{
const gid=await mk({name:'Dewi Pratinjau',sesi:rs.id}),before=await G(gid);a.equal(before.sent,'belum');
const w=page('preview.html',{who:ADM,role:'admin',url:'http://localhost/preview.html?g='+gid,scripts:['assets/core.js','assets/i18n.js','assets/u.js','assets/preview.js']});
await until(()=>$(w,'.cover'));a.match(text(w),/Dewi Pratinjau/);a.match(text(w),/Resepsi/);a.ok(!/Akad/.test(text(w).replace(/Masjid/g,'')),'hanya sesi Resepsi');
click(w,$(w,'#rf button'));await until(()=>/Mode pratinjau/.test(text(w)));const after=await G(gid);a.equal(after.sent,'belum');a.equal(after.rsvp,null);a.deepEqual(w.errors,[])});

t('pratinjau ditolak untuk usher',async()=>{const w=page('preview.html',{who:U1,role:'usher',scripts:['assets/core.js','assets/i18n.js','assets/u.js','assets/preview.js']});await until(()=>/khusus admin/.test(text(w)))});

t('undangan tamu: hanya acara sesinya; ucapan dengan persetujuan memberi tahu tamu',async()=>{
await call('POST','event',{wishApproval:true},ADM);const gid=await mk({name:'Eko Resepsi',sesi:rs.id}),slug=(await G(gid)).slug;
const w=page('u.html',{url:'http://localhost/u/'+slug,scripts:['assets/core.js','assets/i18n.js','assets/u.js']});await until(()=>$(w,'#wf'));a.match(text(w),/Resepsi/);a.ok(!/Masjid/.test(text(w)));
$(w,'#wm').value='Selamat berbahagia';$(w,'#wf').dispatchEvent(new w.Event('submit',{cancelable:true}));await until(()=>/setelah disetujui panitia/.test(text(w)));a.deepEqual(w.errors,[])});

t('pemindai: sesi bertugas memblokir tamu sesi lain; sesi benar bisa check-in',async()=>{
await call('POST','event',{wishApproval:false},ADM);const gid=await mk({name:'Farah Resepsi',sesi:rs.id,qty:2});
const w=page('scan.html',{who:U1,role:'usher',scripts:['assets/core.js','assets/scan.js']});await until(()=>!$(w,'#ssw').hidden&&$(w,'#ss').options.length===3);
$(w,'#ss').value=ak.id;$(w,'#ss').dispatchEvent(new w.Event('change'));
$(w,'#q').value='Farah';$(w,'#q').dispatchEvent(new w.Event('input'));await until(()=>$(w,'#rs button'));click(w,$(w,'#rs button'));await until(()=>/Bukan sesi ini/.test(text(w)));a.ok(btn(w,'Konfirmasi hadir').disabled);a.match(text(w),/Diundang ke Resepsi/);
click(w,btn(w,'Tutup'));$(w,'#ss').value=rs.id;$(w,'#ss').dispatchEvent(new w.Event('change'));click(w,$(w,'#rs button'));await until(()=>/QR valid/.test(text(w)));
click(w,btn(w,'Konfirmasi hadir'));await until(()=>/Kehadiran tercatat/.test(text(w)));a.equal((await G(gid)).att,2);a.deepEqual(w.errors,[])});

t('layar sambutan: nama dan meja muncul setelah check-in',async()=>{
await sleep(3300);// layar memutar ulang check-in 3 detik terakhir (margin selisih jam); beri jeda agar tes sebelumnya tidak ikut
const w=page('layar.html',{who:U1,role:'usher',scripts:['assets/core.js','assets/layar.js']});await until(()=>/Tersambung/.test(text(w)));await until(()=>/Adi & Sari/.test(text(w)));
const gid=await mk({name:'Gita Layar',table:'M9',org:'PT Gita',qty:3});await call('POST','checkin/confirm',{id:gid,n:3,opId:'lay1'},U1);
await until(()=>$(w,'#gn').textContent==='Gita Layar',6000);a.equal($(w,'#gt').textContent,'Meja M9');a.equal($(w,'#gq').textContent,'3 orang');a.equal($(w,'#rc').children.length,1);w.close()});

t('pengaturan: ubah jam acara lewat isian, tambah acara dan rekening, tersimpan dengan id tetap dan zona waktu benar',async()=>{
const before=(await call('GET','event',null,ADM)).b.events;const w=page('admin.html',{who:ADM,role:'admin',scripts:ADMIN});await until(()=>$(w,'.kpi'));click(w,btn(w,'Pengaturan'));await until(()=>$(w,'#evl fieldset'));
$(w,'#ev_d1').value='2026-12-20T12:30';click(w,$(w,'#evadd'));await until(()=>$$(w,'#evl fieldset').length===3);click(w,$(w,'#sv'));await until(()=>/Nama acara/.test(text(w))||/wajib diisi/.test(text(w)));a.match($(w,'#s_er').textContent,/Acara 3: nama dan tanggal wajib/);
$(w,'#ev_t2').value='Syukuran';$(w,'#ev_d2').value='2026-12-21T19:00';click(w,$(w,'#giadd'));await until(()=>$(w,'#gi_b0'));$(w,'#gi_b0').value='BCA';$(w,'#gi_n0').value='123';$(w,'#gi_a0').value='Adi';
click(w,$(w,'#sv'));await until(()=>/Acara tersimpan/.test(text(w)));const e=(await call('GET','event',null,ADM)).b;a.equal(e.events.length,3);a.equal(e.events[0].id,before[0].id);a.equal(e.events[1].dt,'2026-12-20T12:30:00+07:00');a.equal(e.events[2].id.startsWith('syukuran'),true);a.deepEqual(e.gifts,[{bank:'BCA',no:'123',name:'Adi'}]);a.deepEqual(w.errors,[])});

t('pencarian langsung admin: hasil berubah saat mengetik tanpa menggambar ulang kolom cari, sorot kata, tanpa aksen, banyak kata',async()=>{
await call('POST','event',{events:[{id:ak.id,title:'Akad',dt:'2026-12-20T08:00:00+07:00'},{id:rs.id,title:'Resepsi',dt:'2026-12-20T11:00:00+07:00'}]},ADM);
await mk({name:'Ráhmat Hidayat',org:'Dinas Pendidikan',table:'K7'});await mk({name:'Siti Rahma',org:'PT Maju'});
const w=page('admin.html',{who:ADM,role:'admin',scripts:ADMIN});await until(()=>$(w,'.kpi'));click(w,btn(w,'Tamu'));await until(()=>$(w,'#fl'));const inp=$(w,'#fl'),type=v=>{inp.value=v;inp.dispatchEvent(new w.Event('input'))};
type('rahmat');await until(()=>$$(w,'#tb2 tr').length===1);a.match($(w,'#tb2').textContent,/Ráhmat Hidayat/);a.equal($(w,'#fl'),inp,'kolom cari tidak digambar ulang (fokus aman)');
type('rahma');await until(()=>$$(w,'#tb2 tr').length===2);a.ok($(w,'#tb2 mark'),'kata cocok disorot');
type('dinas hidayat');await until(()=>$$(w,'#tb2 tr').length===1);type('k7');await until(()=>/Ráhmat/.test($(w,'#tb2').textContent)&&$$(w,'#tb2 tr').length===1);
type('zzzz');await until(()=>/Tidak ada tamu yang cocok/.test($(w,'#tb2').textContent));a.match($(w,'#cn').textContent,/0 dari/);type('');await until(()=>$$(w,'#tb2 tr').length>5);
a.deepEqual(w.errors,[])});

t('pencarian langsung admin: memuat lebih dari 300 tamu lewat "Tampilkan lagi"',async()=>{
const db=require('./harness').F.admin.firestore();for(let i=0;i<320;i++)await db.doc('events/uji/guests/bulk'+i).set({name:'Massal '+String(i).padStart(3,'0'),org:'',cat:'Umum',qty:1,att:0,slug:'massal-'+i,ver:1,th:'x',sent:'belum'});
const w=page('admin.html',{who:ADM,role:'admin',scripts:ADMIN});await until(()=>$(w,'.kpi'));click(w,btn(w,'Tamu'));await until(()=>$(w,'#more'));a.equal($$(w,'#tb2 tr').length,300);click(w,$(w,'#more'));await until(()=>$$(w,'#tb2 tr').length>300);a.ok(!$(w,'#more')||$$(w,'#tb2 tr').length<=600)});

t('ringkasan: daftar persiapan menghitung item otomatis, centang manual tersimpan, mode hari-H',async()=>{
const w=page('admin.html',{who:ADM,role:'admin',scripts:ADMIN});await until(()=>$(w,'.kpi'));a.match(text(w),/Persiapan acara: \d dari 8 siap/);a.match(text(w),/Akun penerima tamu \(usher\) dibuat/);
const c=$(w,'[data-ck="offline"]');c.checked=true;c.dispatchEvent(new w.Event('change'));await sleep(400);const ev=(await call('GET','event',null,ADM)).b;a.equal(ev.checklist.offline,true);
click(w,$(w,'#hh'));await until(()=>$(w,'.kpi.big'));a.match(text(w),/orang sudah masuk/);a.ok(!/Persiapan acara/.test(text(w)));click(w,$(w,'#hh'));await until(()=>/Persiapan acara/.test(text(w)))});

t('pengingat RSVP: hanya tamu bernomor yang sudah diundang dan belum menjawab; ditandai setelah dikirim',async()=>{
const id=await mk({name:'Belum Jawab',wa:'081299990001'}),x=await mk({name:'Belum Kirim',wa:'081299990002'});await call('POST','guests/mark',{ids:[id]},ADM);
const w=page('admin.html',{who:ADM,role:'admin',scripts:ADMIN});let opened='';await until(()=>$(w,'.kpi'));w.open=u=>{opened=u};click(w,btn(w,'Tamu'));await until(()=>$(w,'#rm'));
const n0=+/\((\d+)\)/.exec($(w,'#rm').textContent)[1];a.ok(n0>=1);click(w,$(w,'#rm'));await until(()=>/wa\.me\/6281299990001/.test(opened));await sleep(300);a.equal((await G(id)).reminded,true);a.equal((await G(x)).reminded,false,'tamu yang belum diundang tidak diingatkan')});

t('pemindai: pencarian langsung dari data lokal (tanpa panggilan server), sorot, banyak kata, Enter membuka tamu',async()=>{
await mk({name:'Hendra Wijaya',org:'Bank Maju',table:'D4'});await mk({name:'Hendri Santoso',org:'Bank Maju'});
const w=page('scan.html',{who:U1,role:'usher',scripts:['assets/core.js','assets/scan.js']});await until(()=>w.localStorage.getItem('snapAt'));await until(()=>/● Online/.test(text(w)));
const n0=w.calls.filter(x=>x.includes('checkin/lookup')).length,type=v=>{$(w,'#q').value=v;$(w,'#q').dispatchEvent(new w.Event('input'))};
type('hend');await until(()=>$$(w,'#rs button').length===2);a.ok($(w,'#rs mark'));type('bank wijaya');await until(()=>$$(w,'#rs button').length===1);a.match($(w,'#rs').textContent,/Meja D4/);
type('qqqq');await until(()=>/Tidak ada yang cocok/.test(text(w)));type('bank wijaya');await until(()=>$$(w,'#rs button').length===1);
$(w,'#q').dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter'}));await until(()=>/QR valid/.test(text(w)));a.equal(w.calls.filter(x=>x.includes('checkin/lookup')).length,n0,'tidak ada pencarian ke server');a.deepEqual(w.errors,[])});

t('pemindai: tanpa sinyal check-in dan tamu dadakan diantrekan, lalu terkirim sekali saja saat sinyal kembali; hasil sukses menutup sendiri',async()=>{
const gid=await mk({name:'Ika Offline',qty:2});const w=page('scan.html',{who:U1,role:'usher',scripts:['assets/core.js','assets/scan.js']});await until(()=>w.localStorage.getItem('snapAt'));
$(w,'#q').value='ika off';$(w,'#q').dispatchEvent(new w.Event('input'));await until(()=>$(w,'#rs button'));click(w,$(w,'#rs button'));await until(()=>/QR valid/.test(text(w)));
click(w,btn(w,'Konfirmasi hadir'));await until(()=>/Kehadiran tercatat/.test(text(w)));await until(()=>!$(w,'.ov'),4000);a.match($(w,'#cnt').textContent,/Perangkat ini: 1 check-in/);
Object.defineProperty(w.navigator,'onLine',{get:()=>!w.__offline,configurable:true});w.__offline=true;w.dispatchEvent(new w.Event('offline'));a.match($(w,'#net').textContent,/Offline/);
$(w,'#q').value='ika';$(w,'#q').dispatchEvent(new w.Event('input'));await until(()=>$(w,'#rs button'));a.match($(w,'#rs').textContent,/2\/2|sudah masuk/,'data lokal ikut diperbarui');
const g2=await mk({name:'Joko Antre',qty:3});$(w,'#q').value='';await w.localStorage.setItem('q',JSON.stringify([{id:g2,n:3,opId:'off-1'}]));
click(w,$(w,'#wk'));await until(()=>$(w,'#f_name'));$(w,'#f_name').value='Dadakan Offline';$(w,'#f_n').value='2';$(w,'.md form').dispatchEvent(new w.Event('submit',{cancelable:true}));await until(()=>/Tersimpan offline/.test(text(w)));
const qw=JSON.parse(w.localStorage.getItem('qw'));a.equal(qw.length,1);a.ok(qw[0].opId);
w.__offline=false;await w.localStorage.setItem('qw',JSON.stringify([...qw,qw[0]]));// kirim ganda sengaja: harus tetap satu tamu
w.dispatchEvent(new w.Event('online'));await until(()=>JSON.parse(w.localStorage.getItem('q')||'[]').length===0&&JSON.parse(w.localStorage.getItem('qw')||'[]').length===0,6000);
a.equal((await G(g2)).att,3);const gs=(await call('GET','guests',null,ADM)).b.guests.filter(g=>g.name==='Dadakan Offline');a.equal(gs.length,1,'tamu dadakan tidak ganda');a.equal(gs[0].att,2);a.deepEqual(w.errors,[])});

t('log: kolom cari menyaring baris langsung saat mengetik',async()=>{
const w=page('admin.html',{who:ADM,role:'admin',scripts:ADMIN});await until(()=>$(w,'.kpi'));click(w,btn(w,'Log'));await until(()=>$(w,'#lgq')&&$$(w,'tbody tr').length>3);
const all=$$(w,'tbody tr').length;$(w,'#lgq').value='tamu-tambah';$(w,'#lgq').dispatchEvent(new w.Event('input'));$(w,'#lgq').value='Tambah tamu';$(w,'#lgq').dispatchEvent(new w.Event('input'));
const vis=$$(w,'tbody tr').filter(r=>!r.hidden).length;a.ok(vis>0&&vis<all);a.match($(w,'#lgc').textContent,new RegExp('^'+vis+' catatan'))});
