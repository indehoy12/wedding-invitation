const sl=n=>(String(n).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40).replace(/-$/,'')||'tamu');
const wa=s=>{s=String(s||'').replace(/\D/g,'');if(!s)return'';if(s[0]==='0')s='62'+s.slice(1);else if(s[0]==='8')s='62'+s;return s};
const val=r=>{const q=r.qty===''||r.qty==null?1:parseInt(r.qty,10),name=String(r.name||'').trim();if(!name)return{err:'Nama wajib diisi'};if(!(q>=1&&q<=20))return{err:'Jumlah orang harus 1 sampai 20'};
const w=wa(r.wa);if(r.wa&&!/^62\d{8,13}$/.test(w))return{err:'Nomor WhatsApp tidak valid'};
return{d:{name:name.slice(0,100),org:String(r.org||'').slice(0,100),cat:String(r.cat||'Umum').slice(0,40),qty:q,wa:w,table:String(r.table||'').slice(0,20),voucher:String(r.voucher||'').replace(/[.\/~*\[\]]/g,'').slice(0,80),sesi:String(r.sesi||'').trim().slice(0,60)}}};
const csv=rows=>rows.map(r=>r.map(v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'}).join(',')).join('\n');
// Cocokkan teks sesi (id atau judul acara) ke id acara. '' = semua sesi; null = tidak dikenal.
const sesiId=(raw,evs)=>{raw=String(raw||'').trim();if(!raw||/^(semua|all)$/i.test(raw))return'';const l=raw.toLowerCase(),x=(evs||[]).find(v=>v.id===raw||String(v.title||'').trim().toLowerCase()===l);return x?x.id:null};
// Beri id unik dan stabil pada tiap acara; id lama dipertahankan.
const evIds=(evs,rnd)=>{const seen=new Set();return(Array.isArray(evs)?evs:[]).map(x=>{let id=x&&x.id&&!seen.has(x.id)?String(x.id):sl(x&&x.title||'acara')+'-'+rnd(3);while(seen.has(id))id=sl(x&&x.title||'acara')+'-'+rnd(3);seen.add(id);return{...x,id}})};
module.exports={sl,wa,val,csv,sesiId,evIds};
