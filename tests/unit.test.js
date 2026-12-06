const t=require('node:test'),a=require('node:assert'),{sl,wa,val,csv}=require('../netlify/functions/lib');
t('slug: aksen, tanda baca, maks 40', ()=>{a.equal(sl('Dr. Ráhmat Hidayat, S.T.'),'dr-rahmat-hidayat-s-t');a.ok(sl('x'.repeat(80)).length<=40);a.equal(sl('!!!'),'tamu')});
t('nomor WhatsApp dinormalisasi ke 62', ()=>{a.equal(wa('0812-3456-789'),'628123456789');a.equal(wa('8123456789'),'628123456789');a.equal(wa('+62 812 3456 789'),'628123456789')});
t('validasi tamu', ()=>{a.ok(val({name:''}).err);a.equal(val({name:'A'}).d.qty,1);a.ok(val({name:'A',qty:21}).err);a.ok(val({name:'A',qty:0}).err);a.ok(val({name:'A',wa:'123'}).err);a.equal(val({name:'A',qty:20,wa:'08123456789'}).d.wa,'628123456789')});
t('ekspor menetralkan rumus (UAT-16)', ()=>{for(const p of['=','+','-','@'])a.ok(csv([[p+'cmd']]).startsWith('"\''+p));a.equal(csv([['a"b']]),'"a""b"')});
