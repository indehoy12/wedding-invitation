// Admin, kelompok Acara: Mempelai, Jadwal dan lokasi, Isi undangan, Amplop digital, Aturan.
// Tiap halaman menyimpan bagiannya sendiri (server menggabungkan dengan data lain), jadi tidak ada satu formulir raksasa.
const VP={Islam:'Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang. (QS. Ar-Rum: 21)',Kristen:'Kasih itu sabar; kasih itu murah hati. (1 Korintus 13:4)',Katolik:'Kasih itu sabar; kasih itu murah hati. (1 Korintus 13:4)',Hindu:'Om Swastyastu. Semoga pernikahan ini dilimpahi kebahagiaan dan restu Hyang Widhi Wasa.',Buddha:'Semoga semua makhluk berbahagia. (Sabbe satta bhavantu sukhitatta)','Tanpa kutipan':''};
const INTRO_SAMPLE='Dengan memohon rahmat dan ridho Tuhan Yang Maha Esa, kami mengundang Bapak/Ibu/Saudara/i untuk hadir dan memberikan doa restu pada hari bahagia kami.';
const TZO={'Asia/Jakarta':'+07:00','Asia/Makassar':'+08:00','Asia/Jayapura':'+09:00'};
const toLoc=(iso,tz)=>!iso||isNaN(new Date(iso))?'':new Date(iso).toLocaleString('sv-SE',{timeZone:tz||'Asia/Jakarta'}).replace(' ','T').slice(0,16),fromLoc=(v,tz)=>v?v+':00'+(TZO[tz]||'+07:00'):'';
const fld=(id,l,v,o={})=>`<div class="${o.cls||''}"><label for="${id}">${l}</label>${o.ta?`<textarea id="${id}" rows="${o.ta}" ${o.ph?`placeholder="${e(o.ph)}"`:''}>${e(v)}</textarea>`:`<input id="${id}" type="${o.t||'text'}" value="${e(v)}" ${o.ph?`placeholder="${e(o.ph)}"`:''} ${o.list?`list="${o.list}"`:''} ${o.x||''}>`}${o.hint?`<div class="hint">${o.hint}</div>`:''}</div>`;
const sbar=()=>saveBar().replace('<button class="p"','<button id="pvb" type="button">Pratinjau</button><button class="p"');
const withPreview=collect=>{DRAFT=()=>collect(true);$('#pvb').onclick=()=>{if(collect())pvw('')}};
const first=s=>String(s||'').trim().split(/\s+/)[0]||'';

// ---- Mempelai
PAGES['acara/mempelai']=()=>{const v=S.ev,side=(p,t,x,child)=>`<div class="blk"><div class="bh">${t}</div><div class="stack">${fld('s_'+p+'f','Nama lengkap',x.full,{ph:'Nama lengkap beserta gelar'})}${fld('s_'+p+'s','Nama panggilan',x.short,{hint:'Tampil besar di undangan. Terisi otomatis dari nama lengkap.'})}${fld('s_'+p+'c','Keterangan',x.child,{ph:child})}${fld('s_'+p+'p','Orang tua',x.parents,{ph:'Bapak ... dan Ibu ...'})}</div></div>`;
 $('#main').innerHTML=`<div class="formpage wide"><div class="grid2">${side('g','Mempelai pria',v.groom,'Putra pertama dari')}${side('b','Mempelai wanita',v.bride,'Putri kedua dari')}</div>${sbar()}</div>`;
 for(const p of['g','b']){const def=p==='g'?'Pria':'Wanita',f=$('#s_'+p+'f'),s=$('#s_'+p+'s');let auto=!s.value||s.value===def||s.value===first(f.value);f.addEventListener('input',()=>{if(auto)s.value=first(f.value)||def});s.addEventListener('input',()=>{auto=false})}
 const collect=()=>{const g=k=>$('#s_'+k).value.trim(),one=(p,def)=>({full:g(p+'f'),short:g(p+'s')||first(g(p+'f'))||def,child:g(p+'c'),parents:g(p+'p')});return{groom:one('g','Pria'),bride:one('b','Wanita')}};
 bindForm(async()=>{const d=collect();if(await saveEv(d)){done('Data mempelai tersimpan');$('#bn').textContent=names();$('#tbn').textContent=names()||'Undangan';return true}});withPreview(collect)};

// ---- Jadwal dan lokasi
let EVL=[];
function syncEv(){$$('#evl .blk').forEach(fs=>{const i=+fs.dataset.i;if(!EVL[i])return;fs.querySelectorAll('[data-k]').forEach(n=>{EVL[i][n.dataset.k==='dt'?'dtl':n.dataset.k]=n.value})})}
function drawEv(){$('#evl').innerHTML=EVL.map((x,i)=>`<fieldset class="blk" data-i="${i}" style="border:1px solid var(--line);margin:0 0 12px"><legend class="sub-h" style="padding:0 6px;margin:0">Acara ${i+1}</legend><div class="grid2">${fld('ev_t'+i,'Nama acara',x.title,{x:'data-k="title"',list:'evn',ph:'Akad Nikah'})}${fld('ev_d'+i,'Tanggal dan jam',x.dtl,{t:'datetime-local',x:'data-k="dt"'})}${fld('ev_p'+i,'Tempat',x.place,{x:'data-k="place"',ph:'Nama gedung dan alamat'})}${fld('ev_m'+i,'Link peta (opsional)',x.map,{x:'data-k="map"',ph:'Tempel link Google Maps'})}</div><div class="row" style="margin-top:12px"><button type="button" class="d xs" data-evdel="${i}">Hapus acara ini</button></div></fieldset>`).join('')||empty('Belum ada acara','Tambahkan Akad nikah, Resepsi, atau acara lain.');
 $$('[data-evdel]').forEach(b=>b.onclick=async()=>{syncEv();const i=+b.dataset.evdel,x=EVL[i];if(x.id&&S.g.some(g=>g.sesi===x.id)&&!await M.confirm('Hapus acara yang dipakai tamu?','Ada tamu yang diundang khusus ke acara ini. Setelah dihapus, mereka akan melihat semua acara.','Hapus acara',true))return;EVL.splice(i,1);drawEv();window.markDirty&&markDirty()})}
PAGES['acara/jadwal']=()=>{const v=S.ev;EVL=(v.events||[]).map(z=>({id:z.id||'',title:z.title||'',dtl:toLoc(z.dt,v.tz),place:z.place||'',map:z.map||''}));
 $('#main').innerHTML=`<div class="formpage wide"><div class="card"><h2>Rangkaian acara</h2><p>Satu blok per acara. Jam mengikuti zona waktu di bawah.</p><div id="evl"></div><datalist id="evn"><option value="Akad Nikah"><option value="Pemberkatan"><option value="Resepsi"><option value="Ngunduh Mantu"><option value="Syukuran"></datalist>
 <div class="row"><button type="button" id="evadd">Tambah acara</button><span class="mut sm">Cepat:</span><button type="button" class="chip" data-pre="Akad Nikah">Akad nikah</button><button type="button" class="chip" data-pre="Resepsi">Resepsi</button></div>
 <div class="grid2" style="margin-top:18px"><div><label for="s_tz">Zona waktu acara</label><select id="s_tz">${[['Asia/Jakarta','WIB (Jakarta)'],['Asia/Makassar','WITA (Makassar)'],['Asia/Jayapura','WIT (Jayapura)']].map(([z,l])=>`<option value="${z}" ${(v.tz||'Asia/Jakarta')===z?'selected':''}>${l}</option>`).join('')}</select></div></div></div>
 <div class="card"><h2>Informasi untuk tamu</h2><p>Tampil di halaman undangan. Kosongkan yang tidak perlu.</p><div class="stack">${fld('s_dress','Dress code dan parkir',v.dress,{ta:2,ph:'Dress code batik atau pastel. Parkir tersedia di basement.'})}${fld('s_notes','Catatan untuk tamu',v.notes,{ta:2})}${fld('s_contact','Kontak panitia',v.contact,{ph:'Nama dan nomor WhatsApp'})}</div></div>
 <div class="err" id="s_er"></div>${sbar()}</div>`;drawEv();
 $('#evadd').onclick=()=>{syncEv();EVL.push({id:'',title:'',dtl:'',place:'',map:''});drawEv();markDirty()};$$('[data-pre]').forEach(b=>b.onclick=()=>{syncEv();EVL.push({id:'',title:b.dataset.pre,dtl:'',place:'',map:''});drawEv();markDirty();const i=EVL.length-1;$('#ev_d'+i).focus()});
 const collect=()=>{syncEv();const tz=$('#s_tz').value,er=$('#s_er'),evs=[];for(const[i,z]of EVL.entries()){if(!z.title.trim()||!z.dtl){er.textContent=`✕ Acara ${i+1}: nama dan tanggal wajib diisi.`;return null}evs.push({id:z.id,title:z.title.trim(),dt:fromLoc(z.dtl,tz),place:z.place.trim(),map:z.map.trim()})}er.textContent='';
  return{events:evs,tz,dress:$('#s_dress').value.trim(),notes:$('#s_notes').value.trim(),contact:$('#s_contact').value.trim()}};
 bindForm(async()=>{const d=collect();if(!d)return false;if(await saveEv(d)){done('Acara tersimpan','Jadwal dan informasi diperbarui');PAGES[CUR]();return true}});withPreview(collect)};

// ---- Isi undangan
PAGES['acara/isi']=()=>{const v=S.ev;
 $('#main').innerHTML=`<div class="formpage"><div class="card"><h2>Pembuka</h2><div class="stack"><div><label for="s_intro">Teks pembuka</label><textarea id="s_intro" rows="3">${e(v.intro)}</textarea><div class="chips"><button type="button" class="chip" id="introx">Pakai teks contoh</button></div></div>
 <div><label for="s_vp">Ayat atau doa</label><select id="s_vp">${['Pilih agama…',...Object.keys(VP)].map(x=>`<option>${x}</option>`).join('')}</select><div class="hint">Memilih akan mengisi kolom di bawah. Isinya tetap bisa diubah.</div></div>
 ${fld('s_verse','Isi ayat atau doa',v.verse,{ta:3,hint:'Kosongkan bila tanpa kutipan.'})}</div></div>
 <div class="card"><h2>Cerita dan foto</h2><div class="stack">${fld('s_story','Kisah mempelai (opsional)',v.story||'',{ta:4})}${fld('s_gal','Galeri foto (opsional)',(v.gallery||[]).join('\n'),{ta:3,ph:'/assets/f1.jpg\n/assets/f2.jpg',hint:'Satu alamat foto per baris. Taruh berkas foto di folder public/assets lalu tulis alamatnya.'})}${fld('s_music','Musik latar (opsional)',v.music||'',{ph:'/assets/musik.mp3',hint:'Berkas mp3 di folder public/assets.'})}</div></div>
 <div class="card"><h2>Setelah tamu check-in</h2>${fld('s_thanks','Teks kartu terima kasih',v.thanks||'',{ta:2,hint:'Tampil di undangan tamu setelah ia tercatat hadir.'})}</div>${sbar()}</div>`;
 $('#introx').onclick=()=>{$('#s_intro').value=INTRO_SAMPLE;markDirty()};$('#s_vp').onchange=ev=>{const x=VP[ev.target.value];if(x!==undefined)$('#s_verse').value=x};
 const collect=()=>{const g=k=>$('#s_'+k).value.trim();return{intro:g('intro'),verse:g('verse'),story:g('story'),music:g('music'),thanks:g('thanks'),gallery:g('gal').split(/[\n,]/).map(x=>x.trim()).filter(Boolean)}};
 bindForm(async()=>{if(await saveEv(collect())){done('Isi undangan tersimpan');return true}});withPreview(collect)};

// ---- Amplop digital
let GIL=[];
function syncGi(){$$('#gil .blk').forEach(fs=>{const i=+fs.dataset.i;if(!GIL[i])return;fs.querySelectorAll('[data-k]').forEach(n=>{GIL[i][n.dataset.k]=n.value})})}
function drawGi(){$('#gil').innerHTML=GIL.map((x,i)=>`<div class="blk" data-i="${i}"><div class="bh">Rekening ${i+1}<button type="button" class="d xs" data-gidel="${i}">Hapus</button></div><div class="grid2">${fld('gi_b'+i,'Bank atau e-wallet',x.bank,{x:'data-k="bank"',list:'bnk',ph:'BCA'})}${fld('gi_n'+i,'Nomor',x.no,{x:'data-k="no" inputmode="numeric"'})}${fld('gi_a'+i,'Atas nama',x.name,{x:'data-k="name"',cls:'full'})}</div></div>`).join('')||empty('Belum ada rekening','Tambahkan rekening atau e-wallet bila ingin menerima hadiah digital.');
 $$('[data-gidel]').forEach(b=>b.onclick=()=>{syncGi();GIL.splice(+b.dataset.gidel,1);drawGi();markDirty()})}
PAGES['acara/amplop']=()=>{GIL=(S.ev.gifts||[]).map(z=>({bank:z.bank||'',no:z.no||'',name:z.name||''}));
 $('#main').innerHTML=`<div class="formpage"><div class="card"><h2>Rekening dan e-wallet</h2><p>Tampil di undangan sebagai amplop digital.</p><div id="gil"></div><datalist id="bnk">${['BCA','BRI','BNI','Mandiri','BSI','CIMB Niaga','Permata','Jago','Dana','GoPay','OVO','ShopeePay'].map(b=>`<option value="${b}">`).join('')}</datalist><div class="row"><button type="button" id="giadd">Tambah rekening</button></div></div><div class="err" id="s_er"></div>${saveBar()}</div>`;drawGi();
 $('#giadd').onclick=()=>{syncGi();GIL.push({bank:'',no:'',name:''});drawGi();markDirty()};
 bindForm(async()=>{syncGi();const er=$('#s_er'),gi=[];for(const[i,z]of GIL.entries()){if(!z.bank&&!z.no&&!z.name)continue;if(!z.bank.trim()||!z.no.trim()||!z.name.trim()){er.textContent=`✕ Rekening ${i+1}: bank, nomor, dan nama pemilik wajib diisi.`;return false}gi.push({bank:z.bank.trim(),no:z.no.trim(),name:z.name.trim()})}er.textContent='';
  if(await saveEv({gifts:gi})){done('Rekening tersimpan');PAGES[CUR]();return true}})};

// ---- Aturan
PAGES['acara/aturan']=()=>{const v=S.ev;
 $('#main').innerHTML=`<div class="formpage"><div class="card"><div class="stack"><div><label for="s_rd">Batas konfirmasi RSVP</label><input id="s_rd" type="datetime-local" value="${e(toLoc(v.rsvpDeadline,v.tz))}"><div class="hint">Kosongkan bila tanpa batas. Jam mengikuti zona waktu acara.</div></div>
 <div><label for="s_wa">Ucapan dari tamu</label><select id="s_wa"><option value="0" ${v.wishApproval?'':'selected'}>Langsung tampil di undangan</option><option value="1" ${v.wishApproval?'selected':''}>Menunggu persetujuan admin dulu</option></select></div>
 <div><label for="s_ret">Masa simpan data (hari)</label><input id="s_ret" type="number" min="1" value="${e(v.retention)}"><div class="hint">Lama data tamu disimpan setelah acara.</div></div></div></div>${saveBar()}</div>`;
 bindForm(async()=>{const g=k=>$('#s_'+k).value;if(await saveEv({rsvpDeadline:fromLoc(g('rd'),v.tz),wishApproval:g('wa')==='1',retention:+g('ret')||30})){done('Aturan tersimpan');return true}})};
