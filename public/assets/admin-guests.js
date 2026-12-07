// Admin, kelompok Tamu: Daftar tamu, Tambah tamu, Kirim undangan, QR dan cetak.
const SORTS={'Nama':(a,b)=>a.name.localeCompare(b.name),'Kategori':(a,b)=>a.cat.localeCompare(b.cat)||a.name.localeCompare(b.name),'Status kirim':(a,b)=>a.sent.localeCompare(b.sent),'RSVP':(a,b)=>(a.rsvp?a.rsvp.s:'z').localeCompare(b.rsvp?b.rsvp.s:'z'),'Hadir terbanyak':(a,b)=>b.att-a.att};
const STATUS=['Semua','belum','terkirim','dibuka','hadir','belum hadir','RSVP hadir','RSVP tidak','foto check-in','foto referensi'];
const STATUS_LABEL={Semua:'Semua status',belum:'Belum dikirim',terkirim:'Terkirim',dibuka:'Undangan dibuka',hadir:'Sudah hadir','belum hadir':'Belum hadir','RSVP hadir':'RSVP hadir','RSVP tidak':'RSVP tidak hadir','foto check-in':'Ada foto check-in','foto referensi':'Ada foto referensi'};
const cats=()=>[...new Set(S.g.map(g=>g.cat).filter(Boolean))];
const qrOf=g=>qrImg(location.origin+'/c/'+g.token);
const waN=s=>{s=String(s||'').replace(/\D/g,'');if(!s)return'';if(s[0]==='0')s='62'+s.slice(1);else if(s[0]==='8')s='62'+s;return s};
const needGuests=()=>{if(S.g.length)return true;M.info('Belum ada tamu','Tambahkan tamu lebih dulu lewat menu Tamu > Tambah tamu.');return false};

// ================= Daftar tamu =================
let SEL=new Set();
PAGES['tamu/daftar']=()=>{let lim=300;SEL=new Set();
 const ok=g=>(S.cat==='Semua'||g.cat===S.cat)&&QS.match(g.name+' '+g.org+' '+g.cat+' '+(g.table||'')+' '+(g.wa||''),S.f)&&({Semua:1,belum:g.sent==='belum',terkirim:g.sent==='terkirim',dibuka:g.sent==='dibuka',hadir:g.att>0,'belum hadir':!g.att,'RSVP hadir':g.rsvp&&g.rsvp.s==='hadir','RSVP tidak':g.rsvp&&g.rsvp.s==='tidak','foto check-in':g.ci,'foto referensi':g.ref})[S.st]&&(S.se==='Semua sesi'||!g.sesi||sesiTitle(g.sesi)===S.se);
 $('#main').innerHTML=`<div class="tools"><div class="fl wide"><label for="fl">Cari tamu</label><input id="fl" type="search" placeholder="Nama, instansi, kategori, meja, atau nomor" value="${e(S.f)}" autocomplete="off"></div>
 <div class="fl"><label for="st">Status</label><select id="st">${STATUS.map(x=>`<option value="${x}" ${x===S.st?'selected':''}>${STATUS_LABEL[x]}</option>`).join('')}</select></div>
 <div class="fl"><label for="ct">Kategori</label><select id="ct">${['Semua',...cats()].map(x=>`<option ${x===S.cat?'selected':''}>${e(x)}</option>`).join('')}</select></div>
 ${multi()?`<div class="fl"><label for="sf">Sesi</label><select id="sf">${['Semua sesi',...S.ev.events.map(x=>x.title)].map(x=>`<option ${x===S.se?'selected':''}>${e(x)}</option>`).join('')}</select></div>`:''}
 <div class="fl"><label for="so">Urutkan</label><select id="so">${Object.keys(SORTS).map(x=>`<option ${x===S.so?'selected':''}>${x}</option>`).join('')}</select></div></div>
 <div class="row" style="justify-content:space-between;margin:0 0 10px"><span class="mut sm" id="cn" role="status"></span><a class="btn p xs" href="#/tamu/tambah" id="ad">Tambah tamu</a></div>
 <div id="sb" class="selbar" hidden><b id="sn"></b><button id="bs">Tandai terkirim</button><button id="bc">Ubah kategori</button><button class="d" id="bd">Hapus</button><button id="bx" class="gh">Batal pilih</button></div>
 <div class="tw"><table class="rs"><thead><tr><th style="width:44px"><input type="checkbox" id="ca" aria-label="Pilih semua yang tampil"></th><th>Nama</th><th>Kategori</th><th class="n">Orang</th><th>Kirim</th><th>RSVP</th><th class="n">Hadir</th><th></th></tr></thead><tbody id="tb2"></tbody></table></div><p id="mr" style="margin-top:12px"></p>`;
 const shown=()=>S.g.filter(ok).sort(SORTS[S.so]);
 const selUI=()=>{$('#sb').hidden=!SEL.size;$('#sn').textContent=SEL.size+' tamu dipilih'};
 const paint=()=>{const gs=shown();$('#cn').textContent=gs.length+' dari '+S.g.length+' tamu'+(S.f.trim()?' cocok dengan "'+S.f.trim()+'"':'');
  $('#tb2').innerHTML=gs.slice(0,lim).map(g=>`<tr><td class="ck"><input type="checkbox" class="ck" data-id="${g.id}" aria-label="Pilih ${e(g.name)}" ${SEL.has(g.id)?'checked':''}></td><td><b>${QS.hl(g.name,S.f)}</b><span class="mut">${QS.hl(g.org,S.f)}</span></td><td>${QS.hl(g.cat,S.f)}${multi()?'<span class="mut">'+e(sesiTitle(g.sesi))+'</span>':''}${g.table?'<span class="mut">Meja '+QS.hl(g.table,S.f)+'</span>':''}</td><td class="n">${g.qty}</td><td>${bdSent(g.sent)}</td><td>${bdRsvp(g.rsvp)}</td><td class="n">${g.att}/${g.qty}</td><td class="ac"><button class="xs" data-a="${g.id}">Aksi</button></td></tr>`).join('')
  ||`<tr><td colspan="8">${S.g.length?empty('Tidak ada tamu yang cocok.','Coba kata lain atau ubah filter.'):empty('Belum ada tamu','Mulai dari menu Tambah tamu: tempel daftar nama sekaligus.')}</td></tr>`;
  $('#mr').innerHTML=gs.length>lim?`<button id="more">Tampilkan ${Math.min(300,gs.length-lim)} lagi (${gs.length-lim} tersisa)</button>`:'';if($('#more'))$('#more').onclick=()=>{lim+=300;paint()};
  $('#ca').checked=gs.length>0&&gs.slice(0,lim).every(g=>SEL.has(g.id));selUI();
  $$('#tb2 input.ck').forEach(c=>c.onchange=()=>{c.checked?SEL.add(c.dataset.id):SEL.delete(c.dataset.id);selUI()});
  $$('#tb2 [data-a]').forEach(b=>b.onclick=()=>acts(S.g.find(g=>g.id===b.dataset.a)))};
 let tmr;$('#fl').oninput=ev=>{S.f=ev.target.value;clearTimeout(tmr);tmr=setTimeout(()=>{lim=300;paint()},60)};
 $('#st').onchange=ev=>{S.st=ev.target.value;lim=300;paint()};$('#ct').onchange=ev=>{S.cat=ev.target.value;lim=300;paint()};$('#so').onchange=ev=>{S.so=ev.target.value;paint()};if($('#sf'))$('#sf').onchange=ev=>{S.se=ev.target.value;lim=300;paint()};
 $('#ca').onchange=ev=>{shown().slice(0,lim).forEach(g=>ev.target.checked?SEL.add(g.id):SEL.delete(g.id));paint()};$('#bx').onclick=()=>{SEL.clear();paint()};
 const bulk=async k=>{const ids=[...SEL];let body={ids,op:{s:'sent',c:'cat',d:'del'}[k]};
  if(k==='c'){const v=await M.form('Ubah kategori',[{k:'cat',l:'Kategori baru',req:1,list:cats()}]);if(!v)return;body.cat=v.cat}
  if(k==='d'&&!await M.confirm('Hapus '+ids.length+' tamu?','Link dan QR tamu terpilih berhenti berlaku. Tidak bisa dibatalkan.','Hapus terpilih',true))return;
  if(await safe(()=>api('guests/bulk','POST',body))){done('Aksi massal selesai',ids.length+' tamu diproses');await load();updSide();PAGES['tamu/daftar']()}};
 $('#bs').onclick=()=>bulk('s');$('#bc').onclick=()=>bulk('c');$('#bd').onclick=()=>bulk('d');paint()};

// Aksi per tamu, dikelompokkan menurut tujuan
function acts(g){const grp=[['Kirim',[['wu','Kirim undangan lewat WhatsApp'],['wp','Kirim pengingat RSVP'],['wt','Kirim terima kasih']]],['Link dan QR',[['cl','Salin link undangan'],['qr','Unduh QR'],['pv','Pratinjau undangan'],['rt','Buat ulang QR (QR lama tidak berlaku)']]],['Data tamu',[['ed','Ubah data tamu'],['rp','Unggah foto referensi'],['fo','Lihat foto verifikasi']]],['Koreksi',[['un','Batalkan check-in'],['vx','Batalkan voucher']]],['',[['dl','Hapus tamu']]]];
 const m=M.open(`<h2 id="mt">${e(g.name)}</h2><p class="mut" style="margin-top:-6px">${e([g.org,g.cat,g.table?'Meja '+g.table:''].filter(Boolean).join(' · '))}</p><div class="menu-g">${grp.map(([h,l])=>`${h?`<h3>${h}</h3>`:'<h3></h3>'}<div class="lst">${l.map(([k,t])=>`<button data-k="${k}" ${k==='dl'?'class="d"':''}>${t}</button>`).join('')}</div>`).join('')}</div><div class="acts" style="position:static;margin-top:14px"><button data-f>Tutup</button></div>`);
 m.querySelector('[data-f]').onclick=()=>M.close();m.querySelectorAll('[data-k]').forEach(b=>b.onclick=async()=>{const k=b.dataset.k;M.close();
 if(k==='wu'||k==='wp'||k==='wt'){if(!g.wa)return M.fail('Nomor kosong','Isi nomor WhatsApp lewat Ubah data tamu.');wa(g,{wu:'undangan',wp:'pengingat',wt:'terima'}[k])}
 if(k==='cl')copy(url(g),'Link undangan '+g.name+' tersalin');
 if(k==='qr'){const c=document.createElement('a');c.href=qrOf(g);c.download='qr-'+g.slug+'.png';c.click()}
 if(k==='rp'){const i=document.createElement('input');i.type='file';i.accept='image/*';i.onchange=async()=>{const f=i.files[0];if(!f)return;const im=await createImageBitmap(f),c=document.createElement('canvas'),s=Math.min(1,480/im.width);c.width=im.width*s;c.height=im.height*s;c.getContext('2d').drawImage(im,0,0,c.width,c.height);if(await safe(()=>api('photo/upload','POST',{id:g.id,kind:'ref',data:c.toDataURL('image/jpeg',.8)}))){done('Foto referensi tersimpan',g.name);await load();PAGES[CUR]()}};i.click()}
 if(k==='vx'){const used=Object.keys(g.vused||{});if(!used.length)return M.info('Voucher belum dipakai',g.name);const v=await M.form('Batalkan voucher '+g.name+'?',[{k:'type',l:'Jenis voucher',type:'select',opts:used,v:used[0]},{k:'reason',l:'Alasan',req:1}],'Batalkan voucher');if(v&&await safe(()=>api('voucher/cancel','POST',{id:g.id,type:v.type,reason:v.reason}))){done('Voucher dibatalkan',g.name);await load();PAGES[CUR]()}}
 if(k==='ed')editG(g);if(k==='fo')fotoView(g);if(k==='pv')pvw(g.id);
 if(k==='rt'&&await M.confirm('Buat QR baru untuk '+g.name+'?','QR lama langsung tidak berlaku. Halaman undangan akan menampilkan QR yang baru.','Buat QR baru')){if(await safe(()=>api(`guests/${g.id}/rotate-token`,'POST'))){done('QR diganti',g.name);await load();PAGES[CUR]()}}
 if(k==='dl'&&await M.confirm('Hapus '+g.name+'?','Link dan QR tamu ini berhenti berlaku. Tindakan ini tidak bisa dibatalkan.','Hapus tamu',true)){if(await safe(()=>api('guests/delete','POST',{id:g.id}))){done('Tamu dihapus',g.name);await load();updSide();PAGES[CUR]()}}
 if(k==='un'){if(!g.att)return M.info('Belum hadir',g.name+' belum check-in.');const v=await M.form('Batalkan kehadiran '+g.name+'?',[{k:'n',l:'Jumlah dibatalkan',type:'number',v:g.att,req:1,half:1},{k:'reason',l:'Alasan',req:1}],'Batalkan kehadiran');if(v&&await safe(()=>api('checkin/undo','POST',{id:g.id,n:v.n,reason:v.reason}))){done('Check-in dibatalkan',g.name);await load();PAGES[CUR]()}}})}
async function editG(g){const v=await M.form(g.id?'Ubah tamu':'Tambah tamu',[{k:'name',l:'Nama',v:g.name,req:1},{k:'org',l:'Instansi',v:g.org},{k:'cat',l:'Kategori',v:g.cat||'Umum',half:1,list:cats()},{k:'qty',l:'Jumlah orang (1-20)',type:'number',v:g.qty||1,req:1,min:1,max:20,half:1},{k:'wa',l:'Nomor WhatsApp',v:g.wa,half:1},{k:'table',l:'Meja',v:g.table,half:1},{k:'voucher',l:'Voucher',v:g.voucher,hint:'Pisahkan dengan koma, mis. Souvenir, Makanan'},...(multi()?[{k:'sesi',l:'Diundang ke sesi',type:'select',opts:['Semua sesi',...S.ev.events.map(x=>x.title)],v:sesiTitle(g.sesi)}]:[])],'Simpan tamu');if(!v)return;if(v.sesi==='Semua sesi')v.sesi='';
 const r=await safe(()=>api('guests','POST',{...v,id:g.id}));if(r){done('Tamu tersimpan',v.name);await load();PAGES[CUR]()}}
function wa(g,tpl){window.open('https://wa.me/'+g.wa+'?text='+encodeURIComponent(fill(S.ev.templates[tpl],g)),'_blank','noopener');
 const op={undangan:['guests/mark',{ids:[g.id]}],pengingat:['guests/bulk',{ids:[g.id],op:'reminded'}],terima:['guests/bulk',{ids:[g.id],op:'thanked'}]}[tpl];
 return api(op[0],'POST',op[1]).then(()=>{if(tpl==='undangan'&&g.sent==='belum')g.sent='terkirim';if(tpl==='pengingat')g.reminded=true;if(tpl==='terima')g.thanked=true;if(/^tamu\//.test(CUR))PAGES[CUR]();updSide()}).catch(x=>safe(()=>{throw x}))}

// ================= Tambah tamu =================
const GCOL='Nama, Instansi, Kategori, Jumlah, WhatsApp, Meja, Voucher, Sesi';
// Satu baris bebas urutan: nomor (>=8 digit) = WhatsApp, angka 1-2 digit = jumlah, "Meja X" = meja; sisanya berurutan nama, instansi, kategori.
function smartRow(cells){const d={name:'',org:'',cat:'',qty:'',wa:'',table:'',voucher:'',sesi:''},free=[];
 for(let c of cells){c=String(c??'').trim();if(!c)continue;if(/^\+?[\d\s().-]+$/.test(c)&&c.replace(/\D/g,'').length>=8){if(!d.wa){d.wa=c;continue}}
  if(/^\d{1,2}$/.test(c)&&!d.qty){d.qty=c;continue}const m=/^meja\s+(.+)$/i.exec(c);if(m&&!d.table){d.table=m[1];continue}free.push(c)}
 d.name=free[0]||'';d.org=free[1]||'';d.cat=free[2]||'';return d}
function parseText(t){const lines=String(t).replace(/^\ufeff/,'').split(/\r?\n/).filter(l=>l.trim());if(!lines.length)return[];
 const split=l=>l.includes('\t')?l.split('\t'):l.includes(';')?l.split(';'):l.split(','),rows=lines.map(split),h=rows[0].map(x=>x.trim().toLowerCase());
 if(h.includes('nama')){const f=(fn)=>h.findIndex(fn),ix={name:h.indexOf('nama'),org:h.indexOf('instansi'),cat:h.indexOf('kategori'),qty:f(x=>x.startsWith('jumlah')),wa:f(x=>x.includes('whatsapp')),table:h.indexOf('meja'),voucher:h.indexOf('voucher'),sesi:h.indexOf('sesi')};
  return rows.slice(1).map(r=>Object.fromEntries(Object.entries(ix).map(([k,i])=>[k,i>=0?String(r[i]??'').trim():''])))}
 return rows.map(smartRow)}
const badRow=d=>!d.name?'Nama wajib diisi':(d.qty&&!(+d.qty>=1&&+d.qty<=20)?'Jumlah harus 1 sampai 20':(d.wa&&!/^62\d{8,13}$/.test(waN(d.wa))?'Nomor WhatsApp tidak valid':''));
const TEMPLATE_CSV='data:text/csv;charset=utf-8,Nama,Instansi,Kategori,Jumlah,WhatsApp,Meja,Voucher,Sesi%0AContoh Tamu,PT Contoh,Keluarga,2,08123456789,A1,Souvenir,Semua';

PAGES['tamu/tambah']=()=>{const evs=S.ev.events||[];
 $('#main').innerHTML=`<div class="formpage wide"><div class="card"><h2>Dari daftar nama</h2><p>Tempel beberapa tamu sekaligus, atau unggah file Excel atau CSV. Hasilnya diperiksa dulu sebelum disimpan.</p>
 <label for="pt">Daftar tamu</label><textarea id="pt" rows="8" placeholder="Budi Santoso&#10;Siti Aminah, 2&#10;Rina Wijaya; PT Maju; Rekan kerja; 3; 0812 3456 7890"></textarea>
 <div class="hint">Satu tamu per baris, boleh langsung disalin dari Excel atau Google Sheets. Urutan: nama, instansi, kategori. Nomor WhatsApp, jumlah orang (angka), dan "Meja A1" dikenali otomatis di posisi mana pun. Kolom bernama (${GCOL}) juga bisa dipakai bila baris pertama berisi judul.</div>
 <div class="row" style="margin-top:10px"><label class="btn" for="fi" style="margin:0">Unggah file…</label><input id="fi" type="file" accept=".csv,.xlsx,.xls" hidden><a class="btn gh" download="templat-tamu.csv" href="${TEMPLATE_CSV}">Unduh templat</a></div>
 <div class="grid2" style="margin-top:16px"><div><label for="dc">Kategori bila kosong</label><input id="dc" value="Umum" list="catl"><datalist id="catl">${cats().map(c=>`<option value="${e(c)}">`).join('')}</datalist></div><div><label for="dq">Jumlah orang bila kosong</label><input id="dq" type="number" min="1" max="20" value="1"></div>
 ${evs.length>1?`<div class="full"><label for="ds">Diundang ke sesi</label><select id="ds">${['Semua sesi',...evs.map(x=>x.title)].map(x=>`<option>${e(x)}</option>`).join('')}</select></div>`:''}</div>
 <div id="pw" style="margin-top:16px"></div><div class="row" style="margin-top:14px"><button class="p" id="go" disabled>Simpan tamu</button><span class="mut sm" id="pn"></span></div><div id="res" role="status"></div></div>
 <div class="card"><h2>Tambah satu tamu</h2><p>Untuk tamu susulan. Setelah disimpan, isian dikosongkan agar bisa langsung menambah berikutnya.</p>
 <form id="one" novalidate><div class="grid2"><div><label for="o_name">Nama</label><input id="o_name" autocomplete="off"></div><div><label for="o_org">Instansi</label><input id="o_org" autocomplete="off"></div>
 <div><label for="o_cat">Kategori</label><input id="o_cat" value="Umum" list="catl"></div><div><label for="o_qty">Jumlah orang</label><input id="o_qty" type="number" min="1" max="20" value="1"></div>
 <div><label for="o_wa">Nomor WhatsApp</label><input id="o_wa" inputmode="tel" autocomplete="off"></div><div><label for="o_table">Meja</label><input id="o_table" autocomplete="off"></div>
 <div class="full"><label for="o_voucher">Voucher (opsional)</label><input id="o_voucher" placeholder="Souvenir, Makanan"></div>${evs.length>1?`<div class="full"><label for="o_sesi">Diundang ke sesi</label><select id="o_sesi">${['Semua sesi',...evs.map(x=>x.title)].map(x=>`<option>${e(x)}</option>`).join('')}</select></div>`:''}</div>
 <div class="err" id="o_err"></div><div class="row" style="margin-top:14px"><button class="p" type="submit">Simpan tamu</button></div></form></div></div>`;
 let rows=[];const val=()=>{const dc=$('#dc').value.trim()||'Umum',dq=$('#dq').value||'1',ds=$('#ds')?$('#ds').value:'';
  rows=parseText($('#pt').value).map(d=>({...d,cat:d.cat||dc,qty:d.qty||dq,sesi:d.sesi||(ds==='Semua sesi'?'':ds)}));const okN=rows.filter(d=>!badRow(d)).length,bad=rows.length-okN;
  $('#pw').innerHTML=rows.length?`<div class="vlist" aria-label="Pratinjau tamu">${rows.slice(0,200).map(d=>`<div>${badRow(d)?'<span class="ic no sm" aria-label="Bermasalah">✕</span><span><b>'+e(d.name||'(tanpa nama)')+'</b> <span class="err" style="display:inline">'+e(badRow(d))+'</span></span>':'<span class="ic ok sm" aria-label="Valid">✓</span><span><b>'+e(d.name)+'</b> <span class="mut sm">'+e([d.org,d.cat,d.qty+' orang',d.wa&&waN(d.wa),d.table&&'Meja '+d.table].filter(Boolean).join(' · '))+'</span></span>'}</div>`).join('')}</div>${rows.length>200?'<p class="mut sm">200 baris pertama ditampilkan.</p>':''}`:'';
  $('#pn').textContent=rows.length?okN+' baris siap disimpan'+(bad?', '+bad+' bermasalah (dilewati)':''):'';$('#go').disabled=!okN;$('#go').textContent=okN?'Simpan '+okN+' tamu':'Simpan tamu'};
 let t;['#pt','#dc','#dq','#ds'].forEach(s=>{const n=$(s);if(n){n.oninput=n.onchange=()=>{clearTimeout(t);t=setTimeout(val,120)}}});
 $('#fi').onchange=async ev=>{const f=ev.target.files[0];if(!f)return;try{await lib('xlsx');const wb=XLSX.read(await f.arrayBuffer(),{type:'array'}),r=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:false,defval:''}).filter(x=>x.some(y=>String(y).trim()));$('#pt').value=r.map(x=>x.map(y=>String(y).replace(/[\t\r\n]+/g,' ')).join('\t')).join('\n');val();done('File dibaca',f.name)}catch{M.fail('File tidak terbaca','Pakai file .xlsx, .xls, atau .csv yang berisi daftar nama.')}ev.target.value=''};
 $('#go').onclick=async()=>{const good=rows.filter(d=>!badRow(d));if(!good.length)return;$('#go').disabled=true;const r=await safe(()=>api('guests/import','POST',{rows:good}));if(!r){val();return}
  const fails=r.failed||[];$('#res').innerHTML=`<div class="card" style="margin-top:16px;background:#F6FBF9"><b><span class="ic ok sm">✓</span>${r.added} tamu ditambahkan.</b> ${fails.length?`<span class="err" style="display:inline">${fails.length} baris dilewati.</span> <button class="xs" id="df">Unduh baris gagal</button>`:''} <a href="#/tamu/daftar">Lihat daftar tamu</a></div>`;
  const d=$('#df');if(d)d.onclick=()=>dl('baris-gagal.csv',['nama,instansi,kategori,jumlah,whatsapp,alasan'].concat(fails.map(x=>[x.name,x.org,x.cat,x.qty,x.wa,x.alasan].map(v=>'"'+String(v||'').replace(/"/g,'""')+'"').join(','))).join('\n'));
  done('Impor selesai',r.added+' tamu ditambahkan');$('#pt').value='';val();await load();updSide()};
 $('#one').onsubmit=async ev=>{ev.preventDefault();const g=k=>$('#o_'+k).value.trim(),er=$('#o_err');if(!g('name')){er.textContent='✕ Nama wajib diisi.';$('#o_name').focus();return}er.textContent='';
  const body={name:g('name'),org:g('org'),cat:g('cat')||'Umum',qty:g('qty')||1,wa:g('wa'),table:g('table'),voucher:g('voucher'),sesi:$('#o_sesi')&&$('#o_sesi').value!=='Semua sesi'?$('#o_sesi').value:''};
  const r=await safe(()=>api('guests','POST',body));if(r){done('Tamu tersimpan',body.name);['name','org','wa','table','voucher'].forEach(k=>$('#o_'+k).value='');$('#o_qty').value=1;$('#o_name').focus();await load();updSide()}};
 val()};

// ================= Kirim undangan =================
const QUEUE=[
 {k:'undangan',id:'nx',t:'Undangan',d:'Tamu bernomor WhatsApp yang belum dikirimi undangan.',btn:'Kirim undangan berikutnya',pool:()=>S.g.filter(g=>g.sent==='belum'&&g.wa),all:()=>S.g.filter(g=>g.wa),tpl:'undangan',none:['Semua sudah terkirim','Tidak ada tamu bernomor WhatsApp yang belum dikirimi.']},
 {k:'pengingat',id:'rm',t:'Pengingat RSVP',d:'Tamu yang sudah diundang, bernomor, dan belum menjawab RSVP.',btn:'Kirim pengingat berikutnya',pool:()=>S.g.filter(x=>!x.rsvp&&!x.reminded&&x.wa&&x.sent!=='belum'),all:()=>S.g.filter(g=>g.wa&&g.sent!=='belum'),tpl:'pengingat',none:['Tidak ada yang perlu diingatkan','Semua tamu bernomor WhatsApp yang sudah dikirimi undangan sudah menjawab RSVP atau sudah diingatkan.']},
 {k:'terima',id:'tn',t:'Terima kasih',d:'Tamu yang sudah hadir dan belum dikirimi ucapan terima kasih.',btn:'Kirim terima kasih berikutnya',pool:()=>S.g.filter(x=>x.att>0&&!x.thanked&&x.wa),all:()=>S.g.filter(g=>g.att>0&&g.wa),tpl:'terima',none:['Semua sudah diberi ucapan','Tidak ada tamu hadir bernomor WhatsApp yang belum dikirimi terima kasih.']}];
PAGES['tamu/kirim']=()=>{const noWa=S.g.filter(g=>!g.wa);
 $('#main').innerHTML=`${S.g.length?'':`<div class="card">${empty('Belum ada tamu','Tambahkan tamu dulu, lalu kembali ke sini untuk mengirim undangan.')}<div class="row" style="justify-content:center"><a class="btn p" href="#/tamu/tambah">Tambah tamu</a></div></div>`}
 <div class="cards">${QUEUE.map(q=>{const p=q.pool(),tot=q.all().length,sent=Math.max(tot-p.length,0);return`<div class="card"><h2>${q.t}</h2><p>${q.d}</p>
  <div class="pbar"><i style="width:${tot?Math.round(sent/tot*100):0}%"></i></div><p class="mut sm">${p.length} menunggu · ${sent} sudah</p>
  ${p.length?`<ul class="sendq">${p.slice(0,5).map(g=>`<li><span class="nm"><b>${e(g.name)}</b><span class="mut sm" style="display:block">${e(g.org||g.cat)}</span></span><button class="xs" data-q="${q.k}" data-id="${g.id}">Kirim</button></li>`).join('')}</ul>${p.length>5?`<p class="mut sm">dan ${p.length-5} lagi</p>`:''}`:''}
  <div class="row"><button class="p" id="${q.id}">${q.btn}</button></div></div>`}).join('')}</div>
 <div class="card"><h2>Kirim manual</h2><p>${noWa.length?noWa.length+' tamu belum punya nomor WhatsApp. ':''}Salin link undangan lalu kirim lewat aplikasi lain.</p><div class="row"><button id="ca">Salin semua link</button>${noWa.length?'<button id="cn_">Salin link tamu tanpa nomor</button>':''}<a class="btn gh" href="#/pesan/templat">Ubah isi pesan</a></div></div>`;
 QUEUE.forEach(q=>{$('#'+q.id).onclick=()=>{const g=q.pool()[0];g?wa(g,q.tpl):M.info(q.none[0],q.none[1])}});
 $$('[data-q]').forEach(b=>b.onclick=()=>wa(S.g.find(g=>g.id===b.dataset.id),QUEUE.find(q=>q.k===b.dataset.q).tpl));
 $('#ca').onclick=()=>S.g.length?copy(S.g.map(g=>g.name+': '+url(g)).join('\n'),S.g.length+' link tersalin'):needGuests();if($('#cn_'))$('#cn_').onclick=()=>copy(noWa.map(g=>g.name+': '+url(g)).join('\n'),noWa.length+' link tersalin')};

// ================= QR dan cetak =================
PAGES['tamu/cetak']=()=>{
 $('#main').innerHTML=`<div class="cards"><div class="card"><h2>Daftar hadir cadangan</h2><p>PDF daftar nama untuk dicentang tangan bila sistem atau internet bermasalah. Cetak H-1 dan simpan di meja penerima tamu.</p><div class="row"><button class="p" id="pr">Buat daftar hadir (PDF)</button></div></div>
 <div class="card"><h2>Kartu QR</h2><p>Kartu check-in per tamu, 8 per halaman A4, siap dicetak dan dipotong.</p><div class="row"><button class="p" id="pf">Unduh kartu QR (PDF)</button></div></div>
 <div class="card"><h2>QR semua tamu</h2><p>Satu berkas gambar per tamu dalam satu ZIP, untuk dikirim terpisah atau dipakai di desain kartu sendiri.</p><div class="row"><button id="qz">Unduh semua QR (ZIP)</button></div></div>
 <div class="card"><h2>Data tamu ke Excel</h2><p>Seluruh daftar tamu beserta status kirim, RSVP, dan kehadiran.</p><div class="row"><button id="xl">Ekspor Excel</button></div></div></div>`;
 $('#pr').onclick=()=>needGuests()&&printList();
 $('#qz').onclick=async()=>{if(!needGuests())return;M.open('<h2 id="mt">Membuat ZIP QR…</h2><p role="status">Mohon tunggu.</p>',{esc:false});await lib('jszip');const z=new JSZip();S.g.forEach(g=>z.file(g.slug+'.png',qrOf(g).split(',')[1],{base64:true}));const bl=await z.generateAsync({type:'blob'}),a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download='qr-semua-tamu.zip';a.click();M.close();done('ZIP siap',S.g.length+' QR diunduh')};
 $('#pf').onclick=async()=>{if(!needGuests())return;await lib('jspdf');const d=new jspdf.jsPDF({unit:'mm',format:'a4'});S.g.forEach((g,i)=>{if(i&&i%8===0)d.addPage();const x=10+(i%2)*95,y=10+Math.floor(i%8/2)*70;d.setDrawColor(150,160,158);d.rect(x,y,90,62);d.addImage(qrOf(g),'PNG',x+4,y+11,40,40);d.setFontSize(9);d.text('Kartu check-in',x+48,y+10);d.setFontSize(12);d.text(d.splitTextToSize(g.name,38),x+48,y+22);d.setFontSize(10);d.text(g.qty+' orang',x+48,y+44);if(g.org)d.text(d.splitTextToSize(g.org,38),x+48,y+50)});d.save('kartu-qr.pdf');done('PDF siap','Kartu QR '+S.g.length+' tamu diunduh')};
 $('#xl').onclick=async()=>{const r=await safe(()=>api('export','POST',{type:'guests'}));if(r){await lib('xlsx');XLSX.writeFile(XLSX.read(r.csv,{type:'string'}),'tamu.xlsx');done('Ekspor selesai','Berkas Excel siap diunduh')}}};

// ---- Foto verifikasi (referensi dari admin, dan foto saat check-in dari usher)
async function fotoView(g){if(!g.ref&&!g.ci)return M.info('Belum ada foto',g.name+' belum punya foto referensi maupun foto check-in.');
 const m=M.open(`<h2 id="mt">Foto verifikasi: ${e(g.name)}</h2><p class="mut" id="fst" role="status">Memuat foto…</p><div class="row" style="align-items:flex-start"><figure id="fr" hidden style="flex:1 1 220px;margin:0"><img alt="Foto referensi" style="width:100%;height:auto"><figcaption class="mut">Foto referensi (diunggah admin)</figcaption></figure><figure id="fc" hidden style="flex:1 1 220px;margin:0"><img alt="Foto saat check-in" style="width:100%;height:auto"><figcaption class="mut">Foto saat check-in (diambil usher)</figcaption></figure></div><p class="mut sm">Tautan foto berlaku 15 menit. Buka ulang bila kedaluwarsa.</p><div class="acts"><button data-f>Tutup</button></div>`);
 m.style.maxWidth='720px';m.querySelector('[data-f]').onclick=()=>M.close();let bad='';
 for(const[k,id]of[['ref','fr'],['ci','fc']]){if(!g[k])continue;try{const r=await api('photo/get','POST',{id:g.id,kind:k}),f=m.querySelector('#'+id);f.querySelector('img').src=r.url;f.hidden=false}catch(x){bad='✕ '+(x instanceof TypeError?'Tidak ada koneksi.':x.message)}}
 m.querySelector('#fst').textContent=bad}

// ---- Pratinjau undangan sebagai tamu (memakai draf halaman Acara bila dibuka dari sana)
function pvw(gid){const gs=[...S.g].sort((a,b)=>a.name.localeCompare(b.name));
 const m=M.open(`<h2 id="mt">Pratinjau undangan</h2><p class="mut">Tampilan seperti yang dilihat tamu. Tidak mengubah data dan tidak menandai undangan sebagai dibuka.${DRAFT?' Memakai isian yang belum disimpan.':''}</p><div class="row"><label for="pvg" style="margin:0">Tamu</label><select id="pvg" style="flex:1"><option value="">Tamu contoh</option>${gs.map(g=>`<option value="${g.id}" ${g.id===gid?'selected':''}>${e(g.name)}</option>`).join('')}</select></div><div class="row"><button data-w="375">Ponsel</button><button data-w="768">Tablet</button><button data-w="1200">Desktop</button><label style="margin:0;display:flex;gap:6px;align-items:center;font-weight:500"><input type="checkbox" id="pva"> Tampilkan setelah check-in</label></div><div style="overflow:auto;background:#E3EAE8;padding:8px;border-radius:10px"><iframe id="pvf" title="Pratinjau undangan" style="display:block;margin:0 auto;width:375px;max-width:100%;height:65dvh;border:0;background:#fff"></iframe></div><div class="acts"><button data-f>Tutup</button></div>`);
 m.style.maxWidth='1280px';const fr=m.querySelector('#pvf'),reload=()=>{fr.src='/preview.html?g='+encodeURIComponent(m.querySelector('#pvg').value)+(m.querySelector('#pva').checked?'&att=1':'')};
 m.querySelector('[data-f]').onclick=()=>M.close();m.querySelectorAll('[data-w]').forEach(b=>b.onclick=()=>{fr.style.width=b.dataset.w+'px'});m.querySelector('#pvg').onchange=reload;m.querySelector('#pva').onchange=reload;
 if(window._pvh)removeEventListener('message',window._pvh);
 window._pvh=ev=>{if(ev.origin!==location.origin||!ev.data||ev.data.type!=='ready'||ev.source!==fr.contentWindow)return;const d=DRAFT&&DRAFT();if(d)fr.contentWindow.postMessage({type:'draft',event:d},location.origin)};addEventListener('message',window._pvh);reload()}

// ---- Daftar hadir cadangan (cetak H-1)
async function printList(){const fl=[{k:'so',l:'Urutkan menurut',type:'select',opts:['Nama','Meja','Kategori'],v:'Nama'}];if(multi())fl.push({k:'se',l:'Sesi',type:'select',opts:['Semua sesi',...S.ev.events.map(x=>x.title)],v:S.se});
 const v=await M.form('Cetak daftar hadir cadangan',fl,'Buat PDF','<p class="mut">Daftar kosong untuk dicentang tangan bila sistem atau internet bermasalah. Cetak H-1 dan simpan di meja penerima tamu.</p>');if(!v)return;
 await load();const se=v.se||'Semua sesi',nat=(a,b)=>String(a).localeCompare(String(b),'id',{numeric:true,sensitivity:'base'}),
 gs=S.g.filter(g=>!g.walkin&&(se==='Semua sesi'||!g.sesi||sesiTitle(g.sesi)===se)).sort((a,b)=>v.so==='Meja'?nat(a.table||'~',b.table||'~')||nat(a.name,b.name):v.so==='Kategori'?nat(a.cat,b.cat)||nat(a.name,b.name):nat(a.name,b.name));
 if(!gs.length)return M.info('Tidak ada tamu','Tidak ada tamu yang cocok dengan pilihan ini.');
 await lib('jspdf');const d=new jspdf.jsPDF({unit:'mm',format:'a4'}),W=[8,56,42,16,12,16,40],H=['No','Nama','Instansi','Meja','Orang','Masuk','Paraf'],X=[10];W.forEach((w,i)=>X.push(X[i]+w));
 const gv=S.ev.groom&&S.ev.bride?S.ev.groom.short+' & '+S.ev.bride.short:'Acara',when=new Date().toLocaleString('id-ID',{dateStyle:'long',timeStyle:'short'}),tot=gs.reduce((a,g)=>a+g.qty,0);let y=0;
 const head=()=>{d.setFontSize(14);d.text('Daftar hadir cadangan',10,15);d.setFontSize(9);d.text(`${gv} · ${se} · ${gs.length} tamu, ${tot} orang · dicetak ${when}`,10,21);d.setFillColor(236,240,239);d.rect(10,25,190,7,'F');H.forEach((h,i)=>d.text(h,X[i]+1.5,29.8));y=32};
 head();gs.forEach((g,i)=>{const nm=d.splitTextToSize(g.name,W[1]-3),og=d.splitTextToSize(g.org||'',W[2]-3),h=Math.max(9,Math.max(nm.length,og.length)*4.2+4);if(y+h>282){d.addPage();head()}
 d.setFontSize(9);d.text(String(i+1),X[0]+1.5,y+5.5);d.text(nm,X[1]+1.5,y+5.5);d.text(og,X[2]+1.5,y+5.5);d.text(String(g.table||'-'),X[3]+1.5,y+5.5);d.text(String(g.qty),X[4]+1.5,y+5.5);d.setDrawColor(120);d.rect(X[5]+4,y+1.5,6,6);d.setDrawColor(200);d.line(X[6]+2,y+h-2,X[7]-2,y+h-2);d.line(10,y+h,200,y+h);y+=h});
 const pg=d.getNumberOfPages();for(let p=1;p<=pg;p++){d.setPage(p);d.setFontSize(8);d.text(`Hal ${p}/${pg}`,200,290,{align:'right'})}
 d.save('daftar-hadir-cadangan.pdf');done('PDF siap',gs.length+' tamu masuk daftar cadangan ('+pg+' halaman)')}
