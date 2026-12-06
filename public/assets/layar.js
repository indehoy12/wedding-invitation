// Layar sambutan untuk monitor besar di meja penerima tamu. Hanya membaca; memunculkan nama dan meja
// setiap tamu yang baru check-in. Polling 3 detik, hanya mengambil check-in baru (hemat baca Firestore).
firebase.initializeApp(window.FB);const A=firebase.auth(),$=s=>document.querySelector(s);
let since=null,q=[],showing=false,seen=new Set(),loop=0,fails=0,wl=null;
A.onAuthStateChanged(async u=>{$('#lg').hidden=!!u;$('#ap').hidden=!u;if(!u){clearTimeout(loop);return}await start()});
$('#lf').onsubmit=async ev=>{ev.preventDefault();try{await A.signInWithEmailAndPassword($('#em').value,$('#pw').value)}catch{M.fail('Tidak bisa masuk','Email atau kata sandi salah.')}};
$('#out').onclick=()=>A.signOut();
$('#fs').onclick=()=>{const d=document;if(d.fullscreenElement)d.exitFullscreen();else d.documentElement.requestFullscreen&&d.documentElement.requestFullscreen().catch(()=>M.info('Layar penuh ditolak','Tekan F11 di browser untuk layar penuh.'))};
async function start(){clearTimeout(loop);try{const r=await api('screen/init');$('#cp').textContent=r.groom+' & '+r.bride;$('#idn').textContent=r.groom+' & '+r.bride;since=r.now;status(true);tick()}catch(x){status(false);loop=setTimeout(start,5e3)}}
function status(ok){$('#st').textContent=ok?'Tersambung':'Terputus, mencoba lagi…'}
async function tick(){try{const r=await api('screen/poll','POST',{since});fails=0;status(true);if(r.since)since=r.since;for(const x of r.events)if(!seen.has(x.id)){seen.add(x.id);q.push(x)}pump()}catch(x){fails++;status(false);if(x.status===401){A.signOut();return}}loop=setTimeout(tick,Math.min(3e3*(1+fails),3e4))}
function pump(){if(showing||!q.length)return;showing=true;const g=q.shift();card(g);setTimeout(()=>{showing=false;if(!q.length){$('#card').hidden=true;$('#idle').hidden=false}pump()},q.length>2?3500:7e3)}
function card(g){$('#idle').hidden=true;$('#card').hidden=false;$('#gn').textContent=g.name;$('#go').textContent=g.org||'';$('#gt').textContent=g.table?'Meja '+g.table:'';$('#gq').textContent=g.n>1?g.n+' orang':'';
const li=document.createElement('li');li.textContent=new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})+' · '+g.name+(g.table?' · Meja '+g.table:'');const rc=$('#rc');rc.prepend(li);while(rc.children.length>6)rc.lastChild.remove()}
// Cegah layar tidur dan sembunyikan kursor saat diam
async function lock(){try{if(navigator.wakeLock&&!document.hidden)wl=await navigator.wakeLock.request('screen')}catch{}}lock();document.addEventListener('visibilitychange',lock);
let ct;const cur=()=>{document.body.classList.remove('nc');clearTimeout(ct);ct=setTimeout(()=>document.body.classList.add('nc'),4e3)};addEventListener('mousemove',cur);cur();
