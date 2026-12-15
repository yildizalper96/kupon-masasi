// Tanitim gorselleri (15 Ara 2026): sitenin gercek ekranlarindan telefon goruntusu alir -> img/tanitim/<dil>-<ad>.jpg
// Kullanim: once yerel sunucu (node tools/serve.mjs 5188), sonra: node tools/tanitim-gorsel.mjs [port]
// Veri o gunun gercek verisidir (uydurma yok); gorseller eskiyince bu arac yeniden calistirilir.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/usr/local/lib/node_modules/playwright'); }
const { chromium, devices } = pw;
const PORT = process.argv[2] || '5188', URL = 'http://localhost:' + PORT + '/', OUT = 'img/tanitim/';
fs.mkdirSync(OUT, { recursive: true });
const W = 390, H = 720;
const b = await chromium.launch();
for (const dil of ['tr', 'en']) {
  const c = await b.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 2, timezoneId: 'Europe/Istanbul', locale: dil === 'tr' ? 'tr-TR' : 'en-GB' });
  await c.addInitScript(`localStorage.setItem('km_18','1');localStorage.setItem('km_tanitim','1');localStorage.setItem('km_lang','${dil}')`);
  const p = await c.newPage();
  const cek = async (ad) => { await p.waitForTimeout(1200); await p.screenshot({ path: OUT + dil + '-' + ad + '.jpg', type: 'jpeg', quality: 72, clip: { x: 0, y: 0, width: W, height: H } }); console.log(dil, ad); };
  const ana = async () => { await p.goto(URL + '#/'); await p.waitForTimeout(3500); await p.evaluate(() => scrollTo(0, 0)); };
  // 1 hos: ana sayfa ustu, gunun tahmini acik
  await ana();
  await p.evaluate(() => { const d = document.querySelector('#cpd'); if (d && !d.open) d.querySelector('summary').click(); });
  await cek('hos');
  // 2 mac: mac listesi (lig kartlari)
  const lg = await p.$('#app .lg2');
  if (lg) await p.evaluate(e => { const r = e.getBoundingClientRect(); scrollBy(0, r.top - 70); }, lg);
  await cek('mac');
  // 3 detay: baslamamis bir mac (yoksa herhangi)
  await ana();
  const mr = (await p.$('#app .mr[data-k="wait"]')) || (await p.$('#app .mr'));
  if (mr) { await mr.click(); await p.waitForTimeout(1500); await p.evaluate(() => scrollTo(0, 0)); await cek('detay'); }
  // 4 sim: simulator giris ekrani (secim eklemek uyelik ister; uye olmadan bos simulator anlatimi)
  await ana();
  await p.evaluate(() => { location.hash = '#/simulator'; });
  await p.waitForTimeout(1200); await p.evaluate(() => scrollTo(0, 0)); await cek('sim');
  // 5 kart: tahmin gecmisi
  await ana();
  await p.evaluate(() => { location.hash = '#/gecmis'; });
  await p.waitForTimeout(1200); await p.evaluate(() => scrollTo(0, 0)); await cek('kart');
  // 6 menu
  await ana();
  for (const x of await p.$$('.kmmenu')) if (await x.isVisible()) { await x.click(); break; }
  await cek('menu');
  await c.close();
}
await b.close();
