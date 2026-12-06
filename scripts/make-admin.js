// Buat admin baru, ATAU jadikan akun yang sudah ada di Firebase Authentication sebagai admin.
// PowerShell:  $env:FIREBASE_SERVICE_ACCOUNT = Get-Content -Raw .\serviceAccount.json
//              node scripts/make-admin.js email@contoh.id "kata-sandi" "Nama"
// Bila email sudah terdaftar, kata sandi TIDAK diubah (argumen sandi diabaikan).
const a=require('firebase-admin');a.initializeApp({credential:a.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT))});
(async()=>{const [email,password,name]=process.argv.slice(2);if(!email||!name){console.error('Pemakaian: node scripts/make-admin.js email sandi "Nama"');process.exit(1)}
let u,baru=false;try{u=await a.auth().getUserByEmail(email)}catch(x){if(x.code!=='auth/user-not-found')throw x;if(!password||password.length<8){console.error('Akun belum ada: sandi minimal 8 karakter diperlukan.');process.exit(1)}u=await a.auth().createUser({email,password,displayName:name});baru=true}
await a.auth().setCustomUserClaims(u.uid,{role:'admin'});await a.firestore().doc('staff/'+u.uid).set({name,role:'admin',active:true});
console.log((baru?'Admin dibuat: ':'Akun yang sudah ada dijadikan admin: ')+u.uid+'. Keluar lalu masuk lagi agar hak admin berlaku.');process.exit()})();
