// Tanitim gorselleri (15 Ara 2026): sitenin gercek ekranlarindan goruntu alir.
//   telefon  -> img/tanitim/<dil>-<ad>.jpg    (390x720, iPhone)
//   masaustu -> img/tanitim/<dil>-d-<ad>.jpg  (1280 genislik, tanitim penceresinde tarayici cercevesiyle)
// Kullanim: once yerel sunucu (node tools/serve.mjs 5188), sonra: node tools/tanitim-gorsel.mjs [port] [gun]
// gun: ornek maclarin gunu (varsayilan 2026-12-13, buyuk takimlarin oynadigi Pazar). Veri o gunun gercek verisidir (uydurma yok).
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/usr/local/lib/node_modules/playwright'); }
const { chromium, devices } = pw;
const PORT = process.argv[2] || '5188', GUN = process.argv[3] || '2026-12-13', URL = 'http://localhost:' + PORT + '/', OUT = 'img/tanitim/';
// mac sayfasi ornegi (data-m): dile gore; yoksa o gunun ilk maci
const MAC = { tr: 'SL|Fenerbahçe|Trabzonspor', en: 'SA|Napoli|Milan' };
fs.mkdirSync(OUT, { recursive: true });
const MOD = {
  m: { ctx: { ...devices['iPhone 13'], deviceScaleFactor: 2 }, ek: '', clip: { x: 0, y: 0, width: 390, height: 720 }, q: 72 },
  d: { ctx: { viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1.25 }, ek: 'd-', clip: { x: 0, y: 0, width: 1280, height: 760 }, q: 70 }
};
const b = await chromium.launch();
for (const [mk, M] of Object.entries(MOD)) for (const dil of ['tr', 'en']) {
  const c = await b.newContext({ ...M.ctx, timezoneId: 'Europe/Istanbul', locale: dil === 'tr' ? 'tr-TR' : 'en-GB' });
  await c.addInitScript(`localStorage.setItem('km_18','1');localStorage.setItem('km_tanitim','1');localStorage.setItem('km_lang','${dil}')`);
  const p = await c.newPage();
  const cek = async (ad) => { await p.waitForTimeout(1300); await p.screenshot({ path: OUT + dil + '-' + M.ek + ad + '.jpg', type: 'jpeg', quality: M.q, clip: M.clip }); console.log(mk, dil, ad); };
  const ana = async () => {
    await p.goto(URL + '#/'); await p.waitForTimeout(3500);
    await p.evaluate((g) => { try { day = g; window.__dayAuto = 0; render(); } catch (e) { } }, GUN);
    await p.waitForTimeout(1200); await p.evaluate(() => scrollTo(0, 0));
  };
  // 1 hos: ana sayfa ustu (telefonda gunun tahmini acik)
  await ana();
  await p.evaluate(() => { const d = document.querySelector('#cpd'); if (d && !d.open) d.querySelector('summary').click(); });
  await cek('hos');
  // 2 mac: mac listesi (ilk lig karti ustte)
  const lg = await p.$('#app .lg2');
  if (lg) await p.evaluate(e => { const r = e.getBoundingClientRect(); scrollBy(0, r.top - (innerWidth >= 1100 ? 90 : 70)); }, lg);
  await cek('mac');
  // 3 detay: ornek mac
  await ana();
  const mr = (await p.$(`#app .mr[data-m="${MAC[dil]}"]`)) || (await p.$('#app .mr'));
  if (mr) { await mr.scrollIntoViewIfNeeded(); await mr.click(); await p.waitForTimeout(1800); await p.evaluate(() => scrollTo(0, 0)); await cek('detay'); }
  // 4 sim: simulator giris ekrani (secim eklemek uyelik ister)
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
