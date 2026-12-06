// Uji alur klien lewat jsdom (bukan browser sungguhan): admin, pemindai, layar sambutan, pratinjau, undangan tamu.
const T=require('node:test'),a=require('node:assert'),H=require('./harness'),{call,seed,page,until,sleep,$,$$,click,text,btn,ADM,U1}=H;
const ADMIN=['assets/core.js','assets/admin.js','assets/admin-guests.js','assets/admin-event.js','assets/admin-sys.js'],mk=async o=>{const r=await call('POST','guests',{name:'Tamu',qty:2,...o},ADM);a.equal(r.s,200,JSON.stringify(r.b));return r.b.id};
const G=async id=>(await call('GET','guests',null,ADM)).b.guests.find(g=>g.id===id);
let ak,rs;const t=(n,f)=>T(n,async()=>{try{await f()}finally{H.closeAll()}});t.before=T.before;
t.before(async()=>{await seed();[ak,rs]=(await call('GET','event',null,ADM)).b.events});
// Pembantu admin: buka halaman lewat hash (seperti klik menu) dan tunggu judulnya berganti.
const adm=async()=>{const w=page('admin.html',{who:ADM,role:'admin',scripts:ADMIN});await until(()=>$(w,'.kpi'));return w};
const go=async(w,r)=>{w.location.hash='#/'+r;await until(()=>w.location.hash==='#/'+r&&$(w,'a[aria-current="page"]')&&$(w,'a[aria-current="page"]').getAttribute('href')==='#/'+r);await sleep(30)};
const input=(w,sel,v)=>{const n=$(w,sel);n.value=v;n.dispatchEvent(new w.Event('input',{bubbles:true}));n.dispatchEvent(new w.Event('change',{bubbles:true}))};

t('admin: Ringkasan, Daftar tamu (kolom sesi), Log, dan Ucapan tampil tanpa galat',async()=>{
const gid=await mk({name:'Cahya Akad',sesi:'Akad',table:'B2'});await call('POST','checkin/confirm',{id:gid,n:1,opId:'ui1'},U1);
const slug=(await G(gid)).slug;await call('POST','event',{wishApproval:true},ADM);await call('POST','invitation/'+slug+'/wishes',{msg:'Pesan tertunda'});
const w=await adm();const s=text(w);a.match(s,/Ucapan menunggu/);a.match(s,/Per sesi/);a.ok($(w,'a[href="#/beranda/harih"]'));
await until(()=>$(w,'.cnt'));a.match($(w,'.cnt').textContent,/1/,'penanda ucapan menunggu di menu');
await go(w,'sistem/log');await until(()=>$(w,'#lgu'));a.match(text(w),/Usher Satu/);a.match(text(w),/Cahya Akad/);a.match(text(w),/Tambah tamu/);
$(w,'#lgu').value='Usher Satu';click(w,$(w,'#lgb'));await until(()=>{const b=$(w,'tbody').textContent;return !/Tambah tamu/.test(b)&&/Cahya Akad/.test(b)});
await go(w,'tamu/daftar');await until(()=>$(w,'#fl'));a.match(text(w),/Cahya Akad/);a.ok($(w,'#sf'),'filter sesi muncul');
$(w,'#sf').value='Resepsi';$(w,'#sf').dispatchEvent(new w.Event('change'));await until(()=>$(w,'#sf').value==='Resepsi');a.ok(!/Cahya Akad/.test(text(w)),'tamu Akad tersaring dari Resepsi');
$(w,'#sf').value='Akad';$(w,'#sf').dispatchEvent(new w.Event('change'));await until(()=>/Cahya Akad/.test(text(w)));
click(w,$$(w,'[data-a]').find(b=>b.closest('tr').textContent.includes('Cahya')));await until(()=>btn(w,'Lihat foto verifikasi'));a.ok(btn(w,'Pratinjau undangan'));
click(w,btn(w,'Lihat foto verifikasi'));await until(()=>/Belum ada foto/.test(text(w)));
await go(w,'pesan/ucapan');await until(()=>/Menunggu persetujuan \(1\)/.test(text(w)));click(w,btn(w,'Setujui'));await until(()=>!/Menunggu persetujuan \(/.test(text(w)));
a.equal((await call('GET','invitation/'+slug+'/wishes')).b.wishes.length,1);a.deepEqual(w.errors,[])});

t('admin: menu bercabang, halaman aktif ditandai, dan Mode hari-H tampil',async()=>{
const w=await adm();a.equal($$(w,'.ng').length,6,'enam kelompok menu');a.ok($$(w,'.sub a').length===17,'semua halaman ada di menu');
a.equal($(w,'.sub a[aria-current="page"]').getAttribute('href'),'#/beranda/ringkasan');a.equal($(w,'#ph').textContent,'Ringkasan');
const tg=$(w,'.ngh[data-g="sistem"]');a.ok(!tg.parentElement.classList.contains('open'));click(w,tg);a.ok($(w,'.ngh[data-g="sistem"]').parentElement.classList.contains('open'),'kelompok bisa dibuka');
await go(w,'tamu/kirim');a.equal($(w,'#ph').textContent,'Kirim undangan');a.match($(w,'#cr').textContent,/Tamu/);a.ok($(w,'.ng.cur .ngh[data-g="tamu"]'));
await go(w,'beranda/harih');await until(()=>$(w,'.kpi.big'));a.match(text(w),/orang sudah masuk/);a.ok(!/Persiapan acara/.test($(w,'#main').textContent));
w.location.hash='#/tidak/ada';await sleep(80);a.equal($(w,'#ph').textContent,'Ringkasan','alamat tak dikenal tidak mengubah halaman');a.deepEqual(w.errors,[])});

t('admin: cetak daftar hadir cadangan menghasilkan PDF terurut dan terfilter',async()=>{
await mk({name:'Zaki Resepsi',sesi:'Resepsi',table:'A1'});await mk({name:'Andi Semua',table:'C3'});
const w=await adm();await go(w,'tamu/cetak');await until(()=>$(w,'#pr'));
click(w,$(w,'#pr'));await until(()=>$(w,'#f_so'));$(w,'#f_se').value='Akad';$(w,'.md form').dispatchEvent(new w.Event('submit',{cancelable:true}));
await until(()=>w.pdf.length&&w.pdf[0].saved);const d=w.pdf[0],names=d.calls.map(c=>c[0]).filter(x=>typeof x==='string'||Array.isArray(x)).flat().join('|');
a.equal(d.saved,'daftar-hadir-cadangan.pdf');a.match(names,/Andi Semua/);a.match(names,/Cahya Akad/);a.ok(!/Zaki Resepsi/.test(names),'tamu khusus Resepsi tidak ikut daftar Akad');
a.ok(names.indexOf('Andi Semua')<names.indexOf('Cahya Akad'),'urut nama');a.deepEqual(w.errors,[])});

t('admin Aturan: saklar persetujuan ucapan tersimpan; Pratinjau Jadwal memuat iframe berisi draf',async()=>{
const w=await adm();await go(w,'acara/aturan');await until(()=>$(w,'#s_wa'));$(w,'#s_wa').value='0';click(w,$(w,'#sv'));await until(()=>/Aturan tersimpan/.test(text(w)));a.equal((await call('GET','event',null,ADM)).b.wishApproval,false);
await go(w,'acara/jadwal');await until(()=>$(w,'#pvb'));a.equal($$(w,'#evl .blk').length,2,'dua acara tampil sebagai isian, bukan JSON');a.equal($(w,'#ev_t0').value,'Akad');a.match($(w,'#ev_d0').value,/^2026-12-20T08:00$/);
click(w,$(w,'#pvb'));const fr=await until(()=>$(w,'#pvf'));a.match(fr.src,/\/preview\.html\?g=/);a.match(text(w),/belum disimpan/);a.deepEqual(w.errors,[])});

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

t('admin Jadwal dan Amplop: ubah jam, tambah acara dan rekening, tersimpan dengan id tetap dan zona waktu benar',async()=>{
const before=(await call('GET','event',null,ADM)).b.events;const w=await adm();await go(w,'acara/jadwal');await until(()=>$(w,'#evl .blk'));
$(w,'#ev_d1').value='2026-12-20T12:30';click(w,$(w,'#evadd'));await until(()=>$$(w,'#evl .blk').length===3);a.equal($(w,'#ev_d1').value,'2026-12-20T12:30','isian lain tidak hilang saat menambah acara');
click(w,$(w,'#sv'));await until(()=>/wajib diisi/.test(text(w)));a.match($(w,'#s_er').textContent,/Acara 3: nama dan tanggal wajib/);
$(w,'#ev_t2').value='Syukuran';$(w,'#ev_d2').value='2026-12-21T19:00';click(w,$(w,'#sv'));await until(()=>/Acara tersimpan/.test(text(w)));
const e=(await call('GET','event',null,ADM)).b;a.equal(e.events.length,3);a.equal(e.events[0].id,before[0].id);a.equal(e.events[1].dt,'2026-12-20T12:30:00+07:00');a.equal(e.events[2].id.startsWith('syukuran'),true);
await go(w,'acara/amplop');await until(()=>$(w,'#giadd'));click(w,$(w,'#giadd'));await until(()=>$(w,'#gi_b0'));$(w,'#gi_b0').value='BCA';$(w,'#gi_n0').value='123';$(w,'#gi_a0').value='Adi';
click(w,$(w,'#sv'));await until(()=>/Rekening tersimpan/.test(text(w)));a.deepEqual((await call('GET','event',null,ADM)).b.gifts,[{bank:'BCA',no:'123',name:'Adi'}]);a.deepEqual(w.errors,[])});

t('pencarian langsung admin: hasil berubah saat mengetik tanpa menggambar ulang kolom cari, sorot kata, tanpa aksen, banyak kata',async()=>{
await call('POST','event',{events:[{id:ak.id,title:'Akad',dt:'2026-12-20T08:00:00+07:00'},{id:rs.id,title:'Resepsi',dt:'2026-12-20T11:00:00+07:00'}]},ADM);
await mk({name:'Ráhmat Hidayat',org:'Dinas Pendidikan',table:'K7'});await mk({name:'Siti Rahma',org:'PT Maju'});
const w=await adm();await go(w,'tamu/daftar');await until(()=>$(w,'#fl'));const inp=$(w,'#fl'),type=v=>{inp.value=v;inp.dispatchEvent(new w.Event('input'))};
type('rahmat');await until(()=>$$(w,'#tb2 tr').length===1);a.match($(w,'#tb2').textContent,/Ráhmat Hidayat/);a.equal($(w,'#fl'),inp,'kolom cari tidak digambar ulang (fokus aman)');
type('rahma');await until(()=>$$(w,'#tb2 tr').length===2);a.ok($(w,'#tb2 mark'),'kata cocok disorot');
type('dinas hidayat');await until(()=>$$(w,'#tb2 tr').length===1);type('k7');await until(()=>/Ráhmat/.test($(w,'#tb2').textContent)&&$$(w,'#tb2 tr').length===1);
type('zzzz');await until(()=>/Tidak ada tamu yang cocok/.test($(w,'#tb2').textContent));a.match($(w,'#cn').textContent,/0 dari/);type('');await until(()=>$$(w,'#tb2 tr').length>5);
a.deepEqual(w.errors,[])});

t('daftar tamu: pilih beberapa lalu ubah kategori; pilih semua; hapus dengan konfirmasi',async()=>{
const i1=await mk({name:'Pilih Satu',cat:'Umum'}),i2=await mk({name:'Pilih Dua',cat:'Umum'});
const w=await adm();await go(w,'tamu/daftar');await until(()=>$(w,'#fl'));$(w,'#fl').value='Pilih';$(w,'#fl').dispatchEvent(new w.Event('input'));await until(()=>$$(w,'#tb2 tr').length===2);a.ok($(w,'#sb').hidden);
const c=$(w,'#ca');c.checked=true;c.dispatchEvent(new w.Event('change'));await until(()=>!$(w,'#sb').hidden);a.match($(w,'#sn').textContent,/2 tamu dipilih/);
click(w,$(w,'#bc'));await until(()=>$(w,'#f_cat'));$(w,'#f_cat').value='Keluarga';$(w,'.md form').dispatchEvent(new w.Event('submit',{cancelable:true}));await until(()=>/Aksi massal selesai/.test(text(w)));
a.equal((await G(i1)).cat,'Keluarga');a.equal((await G(i2)).cat,'Keluarga');
await until(()=>$$(w,'#tb2 input.ck').length===2);$$(w,'#tb2 input.ck')[0].checked=true;$$(w,'#tb2 input.ck')[0].dispatchEvent(new w.Event('change'));click(w,$(w,'#bd'));await until(()=>btn(w,'Hapus terpilih'));click(w,btn(w,'Hapus terpilih'));await until(()=>$$(w,'#tb2 tr').length===1&&/Tamu dihapus|Aksi massal selesai/.test(text(w)));a.deepEqual(w.errors,[])});

t('ringkasan: daftar persiapan menghitung item otomatis, centang manual tersimpan, mode hari-H',async()=>{
const w=await adm();a.match(text(w),/Persiapan acara: \d dari 8 siap/);a.match(text(w),/Akun penerima tamu \(usher\) dibuat/);a.match($(w,'#pm').textContent,/Persiapan acara \d dari 8 siap/,'ringkasan persiapan juga ada di menu samping');
const c=$(w,'[data-ck="offline"]');c.checked=true;c.dispatchEvent(new w.Event('change'));await sleep(400);const ev=(await call('GET','event',null,ADM)).b;a.equal(ev.checklist.offline,true);
click(w,$(w,'a[href="#/beranda/harih"]'));await until(()=>$(w,'.kpi.big'));a.match(text(w),/orang sudah masuk/);a.ok(!/Persiapan acara: /.test($(w,'#main').textContent));
await go(w,'beranda/ringkasan');await until(()=>/Persiapan acara: /.test(text(w)))});

t('pengingat RSVP: hanya tamu bernomor yang sudah diundang dan belum menjawab; ditandai setelah dikirim',async()=>{
const id=await mk({name:'Belum Jawab',wa:'081299990001'}),x=await mk({name:'Belum Kirim',wa:'081299990002'});await call('POST','guests/mark',{ids:[id]},ADM);
const w=await adm();let opened='';w.open=u=>{opened=u};await go(w,'tamu/kirim');await until(()=>$(w,'#rm'));
a.match($$(w,'.cards .card')[1].textContent,/1 menunggu/);click(w,$(w,'#rm'));await until(()=>/wa\.me\/6281299990001/.test(opened));await sleep(300);a.equal((await G(id)).reminded,true);a.equal((await G(x)).reminded,false,'tamu yang belum diundang tidak diingatkan')});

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
$(w,'#q').value='ika';$(w,'#q').dispatchEvent(new w.Event('input'));await until(()=>$(w,'#rs button'));a.match($(w,'#rs').textContent,/2\/2|sudah masuk/i,'data lokal ikut diperbarui');
const g2=await mk({name:'Joko Antre',qty:3});$(w,'#q').value='';await w.localStorage.setItem('q',JSON.stringify([{id:g2,n:3,opId:'off-1'}]));
click(w,$(w,'#wk'));await until(()=>$(w,'#f_name'));$(w,'#f_name').value='Dadakan Offline';$(w,'#f_n').value='2';$(w,'.md form').dispatchEvent(new w.Event('submit',{cancelable:true}));await until(()=>/Tersimpan offline/.test(text(w)));
const qw=JSON.parse(w.localStorage.getItem('qw'));a.equal(qw.length,1);a.ok(qw[0].opId);
w.__offline=false;await w.localStorage.setItem('qw',JSON.stringify([...qw,qw[0]]));// kirim ganda sengaja: harus tetap satu tamu
w.dispatchEvent(new w.Event('online'));await until(()=>JSON.parse(w.localStorage.getItem('q')||'[]').length===0&&JSON.parse(w.localStorage.getItem('qw')||'[]').length===0,6000);
a.equal((await G(g2)).att,3);const gs=(await call('GET','guests',null,ADM)).b.guests.filter(g=>g.name==='Dadakan Offline');a.equal(gs.length,1,'tamu dadakan tidak ganda');a.equal(gs[0].att,2);a.deepEqual(w.errors,[])});

t('log: kolom cari menyaring baris langsung saat mengetik',async()=>{
const w=await adm();await go(w,'sistem/log');await until(()=>$(w,'#lgq')&&$$(w,'tbody tr').length>3);
const all=$$(w,'tbody tr').length;$(w,'#lgq').value='tamu-tambah';$(w,'#lgq').dispatchEvent(new w.Event('input'));$(w,'#lgq').value='Tambah tamu';$(w,'#lgq').dispatchEvent(new w.Event('input'));
const vis=$$(w,'tbody tr').filter(r=>!r.hidden).length;a.ok(vis>0&&vis<all);a.match($(w,'#lgc').textContent,new RegExp('^'+vis+' catatan'))});

t('tambah tamu: tempel daftar bebas urutan, pratinjau, bawaan kategori dan jumlah, tersimpan sekaligus',async()=>{
const w=await adm();await go(w,'tamu/tambah');await until(()=>$(w,'#pt'));a.ok($(w,'#go').disabled);
input(w,'#dc','Rekan kerja');input(w,'#dq','4');
input(w,'#pt','Budi Santoso\nSiti Aminah; PT Maju; Keluarga; 2; 0812 3456 7890; Meja A1\nRina Wijaya, 3, 08111222333\nSalah Jumlah, 99');
await until(()=>/3 baris siap disimpan, 1 bermasalah/.test(text(w)));a.match(text(w),/Jumlah harus 1 sampai 20/);a.equal($(w,'#go').disabled,false);a.match($(w,'#go').textContent,/Simpan 3 tamu/);
click(w,$(w,'#go'));await until(()=>/3 tamu ditambahkan/.test(text(w)));
const gs=(await call('GET','guests',null,ADM)).b.guests,by=n=>gs.find(g=>g.name===n);
a.equal(by('Budi Santoso').cat,'Rekan kerja');a.equal(by('Budi Santoso').qty,4);const s=by('Siti Aminah');a.equal(s.org,'PT Maju');a.equal(s.cat,'Keluarga');a.equal(s.qty,2);a.equal(s.wa,'6281234567890');a.equal(s.table,'A1');
a.equal(by('Rina Wijaya').qty,3);a.equal(by('Rina Wijaya').wa,'628111222333');a.ok(!by('Salah Jumlah'),'baris bermasalah dilewati');a.equal($(w,'#pt').value,'');a.deepEqual(w.errors,[])});

t('tambah tamu: baris judul (Nama, Instansi, Jumlah, WhatsApp) dipetakan menurut kolom',async()=>{
const w=await adm();await go(w,'tamu/tambah');await until(()=>$(w,'#pt'));input(w,'#pt','Jumlah\tWhatsApp\tNama\n5\t0813 0000 1111\tCitra Kolom');await until(()=>/1 baris siap disimpan/.test(text(w)));click(w,$(w,'#go'));await until(()=>/1 tamu ditambahkan/.test(text(w)));
const g=(await call('GET','guests',null,ADM)).b.guests.find(x=>x.name==='Citra Kolom');a.equal(g.qty,5);a.equal(g.wa,'6281300001111')});

t('tambah tamu: satu per satu, isian dikosongkan dan fokus kembali ke nama',async()=>{
const w=await adm();await go(w,'tamu/tambah');await until(()=>$(w,'#one'));$(w,'#one').dispatchEvent(new w.Event('submit',{cancelable:true}));await until(()=>/Nama wajib diisi/.test(text(w)));
$(w,'#o_name').value='Dodi Susulan';$(w,'#o_qty').value='2';$(w,'#o_table').value='Z9';$(w,'#one').dispatchEvent(new w.Event('submit',{cancelable:true}));await until(()=>/Tamu tersimpan: Dodi Susulan/.test(text(w)));
a.equal($(w,'#o_name').value,'');const g=(await call('GET','guests',null,ADM)).b.guests.find(x=>x.name==='Dodi Susulan');a.equal(g.qty,2);a.equal(g.table,'Z9')});

t('kirim undangan: antrean WhatsApp berikutnya membuka pesan berisi nama dan link, lalu menandai terkirim',async()=>{
const id=await mk({name:'Eka Antrean',wa:'081277770001'});const w=await adm();let opened='';w.open=u=>{opened=u};await go(w,'tamu/kirim');await until(()=>$(w,'#nx'));
const row=$$(w,'[data-q="undangan"]').find(b=>b.closest('li').textContent.includes('Eka Antrean'));a.ok(row,'tamu muncul di antrean');click(w,row);await until(()=>/wa\.me\/6281277770001/.test(opened));a.match(decodeURIComponent(opened),/Eka Antrean/);a.match(decodeURIComponent(opened),/\/u\/eka-antrean/);
await sleep(300);a.equal((await G(id)).sent,'terkirim');await until(()=>!$$(w,'[data-q="undangan"]').some(b=>b.closest('li').textContent.includes('Eka Antrean')));a.deepEqual(w.errors,[])});

t('mempelai: nama panggilan terisi otomatis, penanda belum disimpan, tanya sebelum pindah halaman',async()=>{
const w=await adm();await go(w,'acara/mempelai');await until(()=>$(w,'#s_gf'));a.match($(w,'#sst').textContent,/Belum ada perubahan/);
input(w,'#s_gf','Rama Wijaya Kusuma');a.equal($(w,'#s_gs').value,'Rama');a.match($(w,'#sst').textContent,/belum disimpan/);input(w,'#s_gs','Ram');input(w,'#s_gf','Rama W');a.equal($(w,'#s_gs').value,'Ram','panggilan yang diketik sendiri tidak ditimpa');
w.location.hash='#/tamu/daftar';await until(()=>/Perubahan belum disimpan/.test(text(w)));a.equal($(w,'#ph').textContent,'Mempelai');a.equal(w.location.hash,'#/acara/mempelai');click(w,btn(w,'Batal'));await until(()=>!$(w,'.ov'));a.equal($(w,'#ph').textContent,'Mempelai');
click(w,$(w,'#sv'));await until(()=>/Data mempelai tersimpan/.test(text(w)));const ev=(await call('GET','event',null,ADM)).b;a.equal(ev.groom.full,'Rama W');a.equal(ev.groom.short,'Ram');a.equal(ev.bride.full,'Sari Putri');a.match($(w,'#bn').textContent,/Ram & Sari/);
w.location.hash='#/tamu/daftar';await until(()=>$(w,'#ph').textContent==='Daftar tamu');a.deepEqual(w.errors,[])});

t('templat pesan: penanda disisipkan di kursor, pratinjau memakai tamu, tersimpan',async()=>{
await mk({name:'Fani Contoh'});const w=await adm();await go(w,'pesan/templat');await until(()=>$(w,'#t_undangan'));const ta=$(w,'#t_undangan');ta.value='Halo ';ta.selectionStart=ta.selectionEnd=5;
click(w,$(w,'[data-k="undangan"][data-c="{nama}"]'));a.equal(ta.value,'Halo {nama}');a.match($(w,'#p_undangan').textContent,/^Halo .+/);a.ok(!/{nama}/.test($(w,'#p_undangan').textContent));
click(w,$(w,'#sv'));await until(()=>/Templat tersimpan/.test(text(w)));a.equal((await call('GET','event',null,ADM)).b.templates.undangan,'Halo {nama}')});

t('akun staf dan alat hari-H tampil tanpa galat',async()=>{
const w=await adm();await go(w,'petugas/akun');await until(()=>/Usher Satu/.test(text(w)));a.ok($(w,'#su'));await go(w,'petugas/alat');a.match(text(w),/Layar sambutan/);await go(w,'sistem/data');a.ok($(w,'#rg')&&$(w,'#pg'));a.deepEqual(w.errors,[])});
