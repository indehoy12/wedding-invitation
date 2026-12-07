// Admin: kerangka, menu bercabang, perute (#/kelompok/halaman), Ringkasan, dan Mode hari-H.
// Halaman lain didaftarkan ke PAGES oleh admin-guests.js, admin-event.js, admin-sys.js.
firebase.initializeApp(window.FB);
const A=firebase.auth(),$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],e=M.e;
const S={g:[],ev:{},f:'',st:'Semua',cat:'Semua',so:'Nama',se:'Semua sesi'},PAGES={};
let idle,DIRTY=false,DRAFT=null,CUR='',RT,PREP=null,ign=0;

const IC={
 home:'<path d="M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M16 4.8a3.4 3.4 0 010 6.4M18 14.8c2 .6 3.3 2.3 3.6 5.2"/>',
 cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
 msg:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
 staff:'<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>',
 sys:'<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'};
const svg=n=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
// [kunci, judul menu, keterangan halaman]
const NAV=[
 {id:'beranda',t:'Beranda',ic:'home',kids:[['ringkasan','Ringkasan','Kondisi acara dan langkah persiapan yang masih tersisa.'],['harih','Mode hari-H','Angka besar untuk dipantau saat acara berlangsung. Diperbarui otomatis.']]},
 {id:'tamu',t:'Tamu',ic:'users',kids:[['daftar','Daftar tamu','Cari, saring, dan kelola semua tamu.'],['tambah','Tambah tamu','Tempel daftar nama, unggah file, atau tambah satu per satu.'],['kirim','Kirim undangan','Kirim lewat WhatsApp satu per satu, dengan pesan yang sudah terisi nama dan link tamu.'],['cetak','QR dan cetak','Unduh QR, kartu check-in, dan daftar hadir cadangan.']]},
 {id:'acara',t:'Acara',ic:'cal',kids:[['mempelai','Mempelai','Nama dan keluarga mempelai.'],['jadwal','Jadwal dan lokasi','Akad, resepsi, dan informasi untuk tamu.'],['isi','Isi undangan','Teks pembuka, ayat, kisah, galeri, dan musik.'],['amplop','Amplop digital','Rekening atau e-wallet untuk hadiah.'],['aturan','Aturan','Batas RSVP, persetujuan ucapan, dan masa simpan data.']]},
 {id:'pesan',t:'Pesan',ic:'msg',kids:[['templat','Templat WhatsApp','Kalimat pesan yang dikirim ke tamu.'],['ucapan','Ucapan tamu','Setujui, sembunyikan, atau hapus ucapan dari tamu.']]},
 {id:'petugas',t:'Petugas',ic:'staff',kids:[['akun','Akun staf','Akun penerima tamu (usher) yang boleh memakai pemindai.'],['alat','Pemindai dan layar','Alat untuk hari-H.']]},
 {id:'sistem',t:'Sistem',ic:'sys',kids:[['log','Log aktivitas','Siapa melakukan apa dan kapan.'],['data','Ekspor dan data','Unduh data, reset data gladi, atau anonimkan data.']]}];
const route=()=>{const h=location.hash.replace(/^#\/?/,'');return PAGES[h]?h:'beranda/ringkasan'};
const open_={};// kelompok menu yang dibuka manual

const bump=()=>{clearTimeout(idle);idle=setTimeout(()=>{A.signOut();M.info('Sesi berakhir','Masuk lagi untuk melanjutkan.')},288e5)};['click','keydown'].forEach(x=>addEventListener(x,bump));
const SKEL='<div class="skel" aria-hidden="true"><i></i><i></i><i></i><i></i></div><p class="sr" role="status">Memuat data…</p>',BK='ud_boot';
const cacheBoot=(u,bt)=>{try{sessionStorage.setItem(BK,JSON.stringify({uid:u,guests:bt.guests,event:bt.event}))}catch{}};
A.onAuthStateChanged(async u=>{$('#lg').hidden=!!u;$('#ap').hidden=!u;if(!u){try{sessionStorage.removeItem(BK)}catch{}return}
 // Stale-while-revalidate: bila ada data sesi ini, langsung tampilkan, lalu perbarui dari server di belakang layar.
 let cached=null;try{cached=JSON.parse(sessionStorage.getItem(BK)||'null')}catch{}if(cached&&cached.uid!==u.uid)cached=null;
 if(cached){S.g=cached.guests;S.ev=cached.event;bump();if(!location.hash)history.replaceState(null,'','#/'+route());render(route())}else $('#main').innerHTML=SKEL;
 let bt=null;try{bt=await api('boot')}catch(x){if(x instanceof TypeError){if(cached)return M.toast('Tidak ada koneksi. Menampilkan data terakhir.','no');return M.fail('Tidak ada koneksi','Periksa sinyal, lalu muat ulang halaman.')}}
 if(!bt||!bt.me||bt.me.role!=='admin'){try{sessionStorage.removeItem(BK)}catch{}await A.signOut();return M.fail('Akses ditolak','Halaman ini khusus admin. Gunakan halaman penerima tamu.')}
 S.g=bt.guests;S.ev=bt.event;cacheBoot(u.uid,bt);bump();
 if(cached){if(!DIRTY&&!document.querySelector('.ov'))render(CUR||route())}else{if(!location.hash)history.replaceState(null,'','#/'+route());render(route())}
 setTimeout(()=>lib('xlsx').catch(()=>0),5e3)});
$('#lf').onsubmit=async ev=>{ev.preventDefault();try{await A.signInWithEmailAndPassword($('#em').value,$('#pw').value)}catch(x){M.fail('Tidak bisa masuk',loginErr(x))}};$('#out').onclick=()=>A.signOut();
const nav=v=>{document.body.classList.toggle('nav-open',v);$('#scrim').hidden=!v;$('#mn').setAttribute('aria-expanded',v)};$('#mn').onclick=()=>nav(!document.body.classList.contains('nav-open'));$('#scrim').onclick=()=>nav(false);
addEventListener('keydown',ev=>{if(ev.key==='Escape')nav(false)});

async function load(){await safe(async()=>{const b=await api('boot');S.g=b.guests;S.ev=b.event;const u=A.currentUser;if(u)cacheBoot(u.uid,b)})}
// Pindah halaman. Bila ada isian belum disimpan, tanyakan dulu (juga untuk tombol Kembali browser).
addEventListener('hashchange',async()=>{if(ign){ign--;return}const r=route();if(r===CUR)return;
 if(DIRTY){ign++;location.hash='#/'+CUR;if(!await M.confirm('Perubahan belum disimpan','Halaman ini punya isian yang belum disimpan. Tinggalkan halaman?','Tinggalkan halaman',true))return;DIRTY=false;location.hash='#/'+r;return}
 render(r)});
const go=r=>{if('#/'+r===location.hash){render(r)}else location.hash='#/'+r};
const names=()=>{const g=S.ev&&S.ev.groom,b=S.ev&&S.ev.bride;return g&&b&&g.short&&b.short?g.short+' & '+b.short:''};
async function render(r){CUR=r;DIRTY=false;DRAFT=null;clearTimeout(RT);nav(false);const m=$('#main');m.oninput=m.onchange=null;
 const[gk,pk]=r.split('/'),grp=NAV.find(x=>x.id===gk),pg=grp.kids.find(k=>k[0]===pk);open_[gk]=true;
 $('#ph').textContent=pg[1];$('#pd').textContent=pg[2]||'';$('#cr').textContent=grp.t;document.title=pg[1]+' · Admin Undangan';$('#bn').textContent=names();$('#tbn').textContent=names()||'Undangan';
 drawNav();m.innerHTML='';document.documentElement.scrollTop=0;await PAGES[r]()}
function drawNav(){const cur=CUR.split('/')[0],pend=PREP?PREP.s.ucapanMenunggu:0;
 $('#nav').innerHTML=NAV.map(g=>{const op=open_[g.id]||g.id===cur,badge=g.id==='pesan'&&pend?`<span class="cnt" aria-label="${pend} ucapan menunggu">${pend}</span>`:'';
 return`<div class="ng ${op?'open':''} ${g.id===cur?'cur':''}"><button class="ngh" data-g="${g.id}" aria-expanded="${op}">${svg(g.ic)}<span>${g.t}</span>${op?'':badge}<svg class="cv" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button><div class="sub">${g.kids.map(k=>`<a href="#/${g.id}/${k[0]}" class="${CUR===g.id+'/'+k[0]?'on':''}" ${CUR===g.id+'/'+k[0]?'aria-current="page"':''}>${k[1]}${g.id==='pesan'&&k[0]==='ucapan'&&pend?`<span class="cnt">${pend}</span>`:''}</a>`).join('')}</div></div>`}).join('');
 $$('.ngh').forEach(b=>b.onclick=()=>{const id=b.dataset.g,g=b.parentElement,op=!g.classList.contains('open');open_[id]=op;g.classList.toggle('open',op);b.setAttribute('aria-expanded',op)});
 const pm=$('#pm');if(PREP&&PREP.done<PREP.tot){pm.hidden=false;pm.innerHTML=`Persiapan acara <b>${PREP.done} dari ${PREP.tot}</b> siap<div class="bar"><i style="width:${Math.round(PREP.done/PREP.tot*100)}%"></i></div>`}else pm.hidden=true}

// ---- Pembantu bersama
const done=(t,x)=>M.toast(x?t+': '+x:t);
const evOf=g=>{const l=S.ev.events||[];return l.find(v=>g&&g.sesi&&v.id===g.sesi)||l[0]},sesiTitle=id=>{if(!id)return'Semua sesi';const x=(S.ev.events||[]).find(v=>v.id===id);return x?x.title:'(acara dihapus)'},multi=()=>(S.ev.events||[]).length>1,url=g=>location.origin+'/u/'+g.slug,
fill=(t,g)=>t.replace(/{nama}/g,g.name).replace(/{link_en}/g,url(g)+'?lang=en').replace(/{link}/g,url(g)).replace(/{tanggal}/g,evOf(g)?new Date(evOf(g).dt).toLocaleDateString('id-ID',{day:'numeric',month:'long',year:'numeric'}):'');
const tm=x=>e(new Date(x).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}));
const bdSent=s=>s==='dibuka'?'<span class="bd ok">Dibuka</span>':s==='terkirim'?'<span class="bd in">Terkirim</span>':'<span class="bd">Belum dikirim</span>';
const bdRsvp=r=>!r?'<span class="mut">-</span>':r.s==='hadir'?`<span class="bd ok">Hadir ${r.n||''}</span>`:'<span class="bd no">Tidak hadir</span>';
const saveBar=(label='Simpan perubahan')=>`<div class="savebar"><span class="st" id="sst" role="status">Belum ada perubahan</span><button class="p" id="sv" type="button">${label}</button></div>`;
// Pasang penanda "belum disimpan" pada halaman formulir. save() mengembalikan true bila berhasil.
function bindForm(save){const m=$('#main'),st=$('#sst'),mark=()=>{DIRTY=true;st.textContent='Ada perubahan yang belum disimpan';st.classList.add('dirty')};m.oninput=mark;m.onchange=mark;
 $('#sv').onclick=async()=>{if(await save()){DIRTY=false;st.textContent='Semua perubahan tersimpan';st.classList.remove('dirty');updSide()}};window.markDirty=mark}
const saveEv=async d=>{const r=await safe(()=>api('event','POST',d));if(r){Object.assign(S.ev,d);if(r.events)S.ev.events=r.events}return r};
const empty=(t,x)=>`<div class="empty"><b>${e(t)}</b>${e(x||'')}</div>`;

// ---- Persiapan acara (dipakai Ringkasan dan penanda di menu)
async function prep(){const[s,st]=await Promise.all([safe(()=>api('stats')),(STC&&Date.now()-STC.t<6e4?Promise.resolve(STC.v):api('staff').then(v=>(STC={t:Date.now(),v},v)).catch(()=>({staff:[]})))]);if(!s)return null;const ev=S.ev,ck=ev.checklist||{};
 const items=[['Data acara diisi (mempelai, tanggal, tempat)',!!(ev.groom.full&&ev.bride.full&&(ev.events||[]).length),'acara/mempelai','Buka Mempelai'],['Daftar tamu diimpor',s.total>0,'tamu/tambah','Tambah tamu'],['Semua undangan sudah dikirim'+(s.belumKirim?' ('+s.belumKirim+' belum)':''),s.total>0&&s.belumKirim===0,'tamu/kirim','Kirim undangan'],['Akun penerima tamu (usher) dibuat',st.staff.some(x=>x.role==='usher'&&x.active),'petugas/akun','Buat akun']],
 man=[['qr','QR dicetak atau dibagikan ke tamu'],['offline','Pemindai diuji offline di perangkat usher'],['cadangan','Daftar hadir cadangan dicetak'],['gladi','Gladi selesai dan data uji sudah direset']];
 PREP={s,st,items,man,ck,done:items.filter(x=>x[1]).length+man.filter(x=>ck[x[0]]).length,tot:items.length+man.length};drawNav();return PREP}
let STC=null;const updSide=()=>{STC=null;return prep().catch(()=>{})};

const lastRows=s=>s.last.length?`<div class="tw"><table class="rs"><tbody>${s.last.map(c=>`<tr><td class="nw">${tm(c.t)}</td><td><b>${e(c.name)}</b></td><td>${e(c.type)} ${c.n||''}</td><td class="mut">${e(c.by)}</td></tr>`).join('')}</tbody></table></div>`:`<div class="tw">${empty('Belum ada check-in','Tamu yang masuk akan muncul di sini.')}</div>`;
const belum=s=>`<h2>RSVP hadir tetapi belum datang (${s.belumDatang.length})</h2><p>${s.belumDatang.map(e).join(', ')||'-'}</p>`;
const refresher=r=>{clearTimeout(RT);RT=setTimeout(()=>{if(CUR===r&&!document.hidden&&!document.querySelector('.ov'))PAGES[r]()},1e4)};

PAGES['beranda/ringkasan']=async()=>{const p=await prep();if(!p)return;const{s,items,man,ck}=p;
 $('#main').innerHTML=`<div class="row" style="margin-bottom:16px"><button id="rf">Muat ulang</button><a class="btn" href="#/beranda/harih">Mode hari-H</a><span class="mut sm">Diperbarui otomatis tiap 10 detik</span></div>
 <details class="card" id="cl" ${p.done<p.tot?'open':''}><summary style="cursor:pointer"><b id="cld">Persiapan acara: ${p.done} dari ${p.tot} siap</b></summary><div class="pbar"><i id="clb" style="width:${Math.round(p.done/p.tot*100)}%"></i></div>
 <ol class="steps">${items.map(x=>`<li><span class="dot ${x[1]?'on':''}" aria-hidden="true">${x[1]?'✓':''}</span><span class="t ${x[1]?'done':''}">${x[1]?'Siap':'Belum'}: ${e(x[0])}</span>${x[1]?'':`<a class="btn xs" href="#/${x[2]}">${x[3]}</a>`}</li>`).join('')}
 ${man.map(x=>`<li><label><input type="checkbox" data-ck="${x[0]}" ${ck[x[0]]?'checked':''}> <span>${e(x[1])}</span></label></li>`).join('')}</ol></details>
 <div class="sec"><div class="kpi">${[['Tamu',s.total],['Hadir (tamu)',s.hadir],['Orang masuk',s.masuk+' / '+s.orang],['RSVP hadir',s.rsvpHadir],['RSVP tidak',s.rsvpTidak],['Belum RSVP',s.rsvpBelum],['Voucher terpakai',s.voucher],['Belum dikirim',s.belumKirim],['Undangan dibuka',s.dibuka],['Ucapan menunggu',s.ucapanMenunggu]].map(x=>`<div><b>${x[1]}</b>${x[0]}</div>`).join('')}</div></div>
 ${s.sesi.length?`<div class="sec"><h2>Per sesi</h2><div class="tw"><table><thead><tr><th>Sesi</th><th class="n">Tamu</th><th class="n">Orang</th><th class="n">Masuk</th></tr></thead><tbody>${s.sesi.map(x=>`<tr><td>${e(x.title)}</td><td class="n">${x.tamu}</td><td class="n">${x.orang}</td><td class="n">${x.masuk}</td></tr>`).join('')}</tbody></table></div></div>`:''}
 <div class="sec"><h2>Check-in terbaru</h2>${lastRows(s)}</div><div class="sec">${belum(s)}</div>`;
 $('#rf').onclick=()=>PAGES[CUR]();
 $$('[data-ck]').forEach(b=>b.onchange=async()=>{const c={...ck,[b.dataset.ck]:b.checked};if(await safe(()=>api('event','POST',{checklist:{[b.dataset.ck]:b.checked}}))){S.ev.checklist=c;const n=items.filter(x=>x[1]).length+man.filter(x=>c[x[0]]).length;$('#cld').textContent='Persiapan acara: '+n+' dari '+p.tot+' siap';$('#clb').style.width=Math.round(n/p.tot*100)+'%';p.ck=c;p.done=n;drawNav()}else b.checked=!b.checked});
 refresher('beranda/ringkasan')};

PAGES['beranda/harih']=async()=>{const s=await safe(()=>api('stats'));if(!s)return;
 $('#main').innerHTML=`<div class="row" style="margin-bottom:16px"><button id="rf">Muat ulang</button><a class="btn" href="/scan.html" target="_blank" rel="noopener">Buka pemindai</a><a class="btn" href="/layar.html" target="_blank" rel="noopener">Buka layar sambutan</a><a class="btn" href="/panduan.html" target="_blank" rel="noopener">Panduan penerima tamu</a></div>
 <div class="kpi big"><div><b>${s.masuk}</b>orang sudah masuk</div><div><b>${Math.max(s.orang-s.masuk,0)}</b>jatah belum dipakai</div><div><b>${s.hadir} / ${s.total}</b>tamu sudah hadir</div><div><b>${s.belumDatang.length}</b>RSVP hadir, belum datang</div></div>
 <p class="mut sm" style="margin-top:10px">Antrean offline tampil di perangkat tiap usher.</p>
 ${s.sesi.length?`<div class="sec"><h2>Per sesi</h2><div class="tw"><table><tbody>${s.sesi.map(x=>`<tr><td>${e(x.title)}</td><td class="n">${x.masuk} / ${x.orang} orang</td></tr>`).join('')}</tbody></table></div></div>`:''}
 <div class="sec"><h2>Check-in terbaru</h2>${lastRows(s)}</div><div class="sec">${belum(s)}</div>`;
 $('#rf').onclick=()=>PAGES[CUR]();refresher('beranda/harih')};
