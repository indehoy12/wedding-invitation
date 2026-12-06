// Isi acara PALSU untuk uji coba di Firebase sungguhan (UAT). Aman: memakai EVENT_ID terpisah, bukan acara asli.
// FIREBASE_SERVICE_ACCOUNT='...' EVENT_ID=uji node scripts/seed-demo.js
// Membuat: 1 admin, 2 usher, 30 tamu (sebagian berjatah 2-4, voucher, dua sesi Akad/Resepsi). Kata sandi akun: uji-12345
const a=require('firebase-admin');a.initializeApp({credential:a.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))});
const EID=process.env.EVENT_ID||'uji';if(EID==='utama'){console.error('Tolak: EVENT_ID=utama dipakai acara asli.');process.exit(1)}
const db=a.firestore(),crypto=require('crypto'),{sl}=require('../netlify/functions/lib');
const tok=(id,v)=>crypto.createHmac('sha256',process.env.TOKEN_SECRET||'uji').update(id+':'+v).digest('base64url'),H=t=>crypto.createHash('sha256').update(t).digest('hex');
(async()=>{const ev=db.collection('events').doc(EID);
await ev.set({groom:{short:'Adi',full:'Adi Uji',child:'Putra pertama',parents:'Bapak dan Ibu Uji'},bride:{short:'Sari',full:'Sari Uji',child:'Putri kedua',parents:'Bapak dan Ibu Contoh'},events:[{id:'akad-uji',title:'Akad',dt:new Date(Date.now()+864e5).toISOString(),place:'Masjid Uji'},{id:'resepsi-uji',title:'Resepsi',dt:new Date(Date.now()+864e5+108e5).toISOString(),place:'Gedung Uji'}],intro:'Kami mengundang Anda',verse:'',gifts:[],dress:'Batik',notes:'',retention:30,wishApproval:false,tz:'Asia/Jakarta'},{merge:true});
for(const[em,name,role]of[['admin-uji@example.com','Admin Uji','admin'],['usher1-uji@example.com','Usher Satu','usher'],['usher2-uji@example.com','Usher Dua','usher']]){let u;try{u=await a.auth().getUserByEmail(em)}catch{u=await a.auth().createUser({email:em,password:'uji-12345',displayName:name})}
await a.auth().setCustomUserClaims(u.uid,{role});await db.doc('staff/'+u.uid).set({name,role,active:true})}
for(let i=1;i<=30;i++){const name='Tamu Uji '+String(i).padStart(2,'0'),slug=sl(name)+'-u'+i,id=ev.collection('guests').doc().id;
await ev.collection('slugs').doc(slug).set({id});await ev.collection('guests').doc(id).set({name,org:i%3?'':'PT Uji',cat:i%2?'Keluarga':'Kolega',qty:1+i%4,wa:'62812000'+String(1000+i),table:'M'+(1+i%6),voucher:i%2?'Souvenir, Makanan':'',sesi:i%5===0?'akad-uji':i%5===1?'resepsi-uji':'',slug,ver:1,th:H(tok(id,1)),sent:'belum',att:0,at:a.firestore.FieldValue.serverTimestamp()})}
console.log('Selesai. Acara:',EID,'| Masuk dengan admin-uji@example.com / usher1-uji@example.com / usher2-uji@example.com, sandi uji-12345. Set EVENT_ID dan TOKEN_SECRET yang sama di Netlify saat menguji.');process.exit()})();
