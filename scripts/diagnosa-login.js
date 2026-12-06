const fs = require('fs'), path = require('path'), a = require('firebase-admin');
const [email, sandi] = process.argv.slice(2);
const SITE = (process.env.SITE || 'https://invitation-sistem.netlify.app').replace(/\/$/, '');
const ok = (m) => console.log('  [OK]    ' + m), bad = (m) => console.log('  [MASALAH] ' + m), info = (m) => console.log('  ' + m);
(async () => {
  if (!email) { console.error('Pemakaian: node scripts/diagnosa-login.js email [sandi]'); process.exit(1); }
  const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
  const cfg = fs.readFileSync(path.join(__dirname, '..', 'public', 'config.js'), 'utf8');
  const apiKey = (/apiKey:\s*"([^"]+)"/.exec(cfg) || [])[1], pid = (/projectId:\s*"([^"]+)"/.exec(cfg) || [])[1];
  console.log('\n1. Proyek'); info(`config.js=${pid}  service account=${sa.project_id}`);
  pid === sa.project_id ? ok('Sama.') : bad('BERBEDA.');
  a.initializeApp({ credential: a.credential.cert(sa) });
  console.log('\n2. Akun');
  let u;
  try { u = await a.auth().getUserByEmail(email); } catch (e) { bad(`Email tidak ada (${e.code})`); process.exit(1); }
  ok('Ada. uid=' + u.uid); u.disabled ? bad('Akun dinonaktifkan.') : ok('Akun aktif.');
  const c = u.customClaims || {};
  c.role === 'admin' ? ok('Claim role=admin ada.') : bad('Claim role=' + (c.role || '(tidak ada)'));
  const s = await a.firestore().doc('staff/' + u.uid).get();
  s.exists && s.data().active === true ? ok('Dokumen staff aktif, role=' + s.data().role) : bad('Dokumen staff tidak ada atau tidak aktif.');
  console.log('\n3. Uji login Firebase');
  if (!sandi) { info('Sandi tidak diberikan.'); return; }
  const r = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: sandi, returnSecureToken: true }) });
  const d = await r.json();
  if (!r.ok) { bad('Firebase menolak: ' + ((d.error && d.error.message) || '?')); return; }
  ok('Login Firebase BERHASIL.');
  console.log('\n4. Uji server Netlify');
  const t = await fetch(`${SITE}/api/me`, { headers: { authorization: 'Bearer ' + d.idToken } });
  info(`HTTP ${t.status}: ${(await t.text()).slice(0, 300)}`);
  process.exit(0);
})().catch((e) => { console.error('Galat:', e.message); process.exit(1); });
