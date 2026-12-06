// BELUM PERNAH DIJALANKAN (Chromium tidak bisa dipasang di lingkungan penyusun). Jalankan:
//   npm i -D @playwright/test qrcode-generator && npx playwright install chromium && npx playwright test tests/e2e
// Tangkapan layar: tests/e2e/__screenshots__/. Pertama kali dijalankan buat dasar: npx playwright test --update-snapshots
const{test,expect}=require('@playwright/test'),{start}=require('./server'),VP=require('./viewports'),fs=require('fs'),path=require('path');
let S,slug;
test.beforeAll(async()=>{S=await start();const r=await S.H.call('POST','guests',{name:'Tamu Tangkap',qty:2,table:'A1'},S.H.ADM);const g=(await S.H.call('GET','guests',null,S.H.ADM)).b.guests.find(x=>x.id===r.b.id);slug=g.slug});
test.afterAll(()=>S.srv.close());
const stub=async page=>{await page.route(/cdn\.jsdelivr\.net\/npm\/qrcode-generator/,r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(require.resolve('qrcode-generator/qrcode.js'))}));
await page.route(/gstatic\.com\/firebasejs/,r=>r.fulfill({contentType:'text/javascript',body:'window.firebase=window.firebase||{apps:[],initializeApp(){this.apps=[1]},auth:()=>({currentUser:null,onAuthStateChanged:c=>c(null)})};'}))};
for(const v of VP)test(`undangan tamu @${v.name} ${v.width}x${v.height}`,async({page})=>{await page.setViewportSize(v);await stub(page);await page.goto(`${S.url}/u/${slug}`);
await expect(page.locator('.cover')).toBeVisible();await expect(page).toHaveScreenshot(`cover-${v.name}.png`,{maxDiffPixelRatio:.02});
await page.click('#op');await expect(page.locator('.cover')).toHaveCount(0);
expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'tidak ada gulir horizontal').toBeTruthy();
await expect(page).toHaveScreenshot(`isi-${v.name}.png`,{fullPage:true,maxDiffPixelRatio:.02})});
test('RSVP tersimpan dan ucapan terkirim',async({page})=>{await stub(page);await page.goto(`${S.url}/u/${slug}`);await page.click('#op');await page.selectOption('#rs','hadir');await page.fill('#rn','2');await page.click('#rf button.p');await expect(page.getByText('RSVP tersimpan')).toBeVisible();
await page.click('text=Tutup');await page.fill('#wm','Selamat!');await page.click('#wf button.p');await expect(page.getByText('Ucapan terkirim')).toBeVisible()});
