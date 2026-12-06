// Kamus bahasa untuk halaman tamu. Tambah bahasa baru: salin blok `en`, ganti kode dan terjemahan.
const I18N={en:{
'Memuat undangan…':'Loading invitation…','Undangan tidak ditemukan':'Invitation not found','Periksa kembali link Anda atau hubungi panitia.':'Please check your link or contact the organizers.',
'Undangan Pernikahan':'Wedding Invitation','Kepada Yth.':'Dear','Buka Undangan':'Open Invitation','Mempelai':'The Couple','Rangkaian Acara':'Schedule','Buka peta':'Open map','Tambah ke kalender':'Add to calendar',
'Informasi Tamu':'Guest Information','Amplop Digital':'Digital Gift','Salin nomor':'Copy number','QR Check-in':'Check-in QR','Kisah Kami':'Our Story','Terima kasih':'Thank you',
'Tunjukkan QR ini kepada penerima tamu. Simpan gambar dengan menekan tombol di bawah.':'Show this QR to the usher. Save the image with the button below.','Simpan gambar QR':'Save QR image',
'Konfirmasi Kehadiran':'RSVP','Kehadiran':'Attendance','Hadir':'Attending','Tidak hadir':'Not attending','Simpan RSVP':'Save RSVP','Batas konfirmasi sudah lewat. Hubungi panitia.':'The RSVP deadline has passed. Please contact the organizers.',
'Ucapan':'Wishes','Nama':'Name','Pesan (maks 300 karakter)':'Message (max 300 characters)','Kirim ucapan':'Send wishes','✕ Pesan wajib diisi.':'✕ Message is required.',
'Putar musik':'Play music','Jeda musik':'Pause music','Hari bahagia telah tiba':'The big day is here','Foto mempelai':'Couple photo',
'Data Anda dipakai hanya untuk undangan dan pencatatan kehadiran.':'Your data is used only for the invitation and attendance records.','Kontak panitia:':'Organizer contact:',
'Terima kasih telah hadir dan berbagi kebahagiaan bersama kami.':'Thank you for coming and sharing our happiness.',
'Tutup':'Close','Coba lagi':'Try again','Batal':'Cancel','Mengerti':'Got it','Simpan':'Save','RSVP tersimpan':'RSVP saved','Ucapan terkirim':'Wishes sent','Ucapan Anda tampil di daftar.':'Your wishes now appear in the list.','Ucapan diterima':'Wishes received','Ucapan Anda akan tampil setelah disetujui panitia.':'Your wishes will appear once approved by the organizers.',
'Batas ucapan tercapai':'Wish limit reached','Setiap tamu dapat mengirim maksimal 3 ucapan.':'Each guest can send up to 3 wishes.','Tunggu 30 detik sebelum mengirim ucapan lagi.':'Please wait 30 seconds before sending again.',
'Link tersalin':'Link copied','Nomor rekening ada di papan klip.':'Account number copied to clipboard.','Link belum tersalin':'Not copied','Browser menolak akses papan klip. Salin dari kolom di bawah ini.':'Your browser blocked clipboard access. Copy from the field below.',
'Tidak ada koneksi':'No connection','Perubahan belum tersimpan. Periksa sinyal, lalu coba lagi.':'Changes not saved. Check your signal and try again.','Terjadi kesalahan':'Something went wrong','Terjadi kesalahan server':'Server error',
'Terlalu banyak permintaan. Coba lagi sebentar.':'Too many requests. Please try again shortly.'},
RX:[[/^(\d+) hari (\d+) jam lagi$/,'$1 days $2 hours to go'],[/^✕ Jumlah harus 1 sampai (\d+)\.$/,'✕ Number must be 1 to $1.'],[/^Terima kasih, (.+)\. Kehadiran Anda sudah tercatat\.$/,'Thank you, $1. Your attendance has been recorded.'],
[/^(\d+) orang · Kode (.+)$/,'$1 guests · Code $2'],[/^Jumlah orang \(maks (\d+)\)$/,'Number of guests (max $1)'],[/^Jumlah melebihi jatah \((\d+)\)$/,'Number exceeds your allowance ($1)']]};
const LANG=new URLSearchParams(location.search).get('lang')||localStorage.getItem('lang')||'id';
(function(){document.documentElement.lang=LANG;const d=I18N[LANG];
if(LANG!=='id'&&d){const long=Object.entries(d).filter(([k])=>k.length>=15);
const tr=s=>{const k=s.trim();if(!k)return s;if(d[k])return s.replace(k,d[k]);for(const[re,to]of I18N.RX)if(re.test(k))return s.replace(k,k.replace(re,to));let o=s;for(const[a,b]of long)if(o.includes(a))o=o.replace(a,b);return o};
const walk=n=>{if(n.nodeType===3){if(n.parentElement&&!n.parentElement.closest('#wl,script,style,[data-nt]')){const t=tr(n.nodeValue);if(t!==n.nodeValue)n.nodeValue=t}return}
if(n.nodeType!==1||n.closest('#wl,[data-nt]'))return;['placeholder','aria-label','alt','title'].forEach(a=>{if(n.hasAttribute(a))n.setAttribute(a,tr(n.getAttribute(a)))});n.childNodes.forEach(walk)};
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(walk))).observe(document.documentElement,{childList:true,subtree:true});addEventListener('DOMContentLoaded',()=>walk(document.body))}
addEventListener('DOMContentLoaded',()=>{const b=document.createElement('button');b.textContent=LANG==='en'?'ID':'EN';b.setAttribute('aria-label',LANG==='en'?'Bahasa Indonesia':'English');b.style.cssText='position:fixed;top:calc(28px + env(safe-area-inset-top));right:28px;z-index:60;background:var(--card)';b.dataset.nt=1;b.onclick=()=>{localStorage.setItem('lang',LANG==='en'?'id':'en');const u=new URL(location.href);u.searchParams.delete('lang');location.href=u}
;document.body.appendChild(b)})})();
