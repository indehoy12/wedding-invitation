// Pratinjau undangan sebagai tamu. Hanya untuk admin yang sudah masuk; tidak mengubah data apa pun
// (tidak menandai undangan "dibuka", RSVP dan ucapan dinonaktifkan). Admin dapat mengirim draf pengaturan lewat postMessage.
(()=>{firebase.initializeApp(window.FB);const A=firebase.auth(),P=new URLSearchParams(location.search);let base=null;
const msg=t=>{document.querySelector('#pv').innerHTML='<main id="app" class="wrap center"><p>'+M.e(t)+'</p></main>'};
const draw=draft=>{document.querySelector('#pv').innerHTML='<main id="app"></main>';const d=JSON.parse(JSON.stringify(base));
if(draft){const{templates,retention,...pub}=draft,evs=pub.events||[],f=evs.filter(x=>!base.sesi||x.id===base.sesi);d.event={...d.event,...pub,events:f.length?f:evs}}
window.renderInv(d)};
A.onAuthStateChanged(async u=>{if(!u)return msg('Masuk sebagai admin dulu di /admin.html, lalu buka pratinjau lagi.');
try{base=await api('preview','POST',{g:P.get('g')||'',att:P.get('att')==='1'?1:0});draw();if(parent!==window)parent.postMessage({type:'ready'},location.origin)}catch(x){msg(x.status===403?'Pratinjau khusus admin.':'Pratinjau gagal dimuat: '+x.message)}});
addEventListener('message',ev=>{if(ev.origin!==location.origin||!ev.data||ev.data.type!=='draft'||!base)return;draw(ev.data.event)})})();
