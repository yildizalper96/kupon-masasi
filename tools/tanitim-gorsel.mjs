// Tanitim gorselleri (15 Ara 2026): sitenin gercek ekranlarindan goruntu alir.
//   telefon  -> img/tanitim/<dil>-<ad>.jpg    (390x720, iPhone)
//   masaustu -> img/tanitim/<dil>-d-<ad>.jpg  (1280x760; tanitim penceresinde tarayici cercevesiyle)
// Kullanim: once yerel sunucu (node tools/serve.mjs 5188), sonra: node tools/tanitim-gorsel.mjs [port]
// Ornekler: GUN (biten buyuk maclar: ana sayfa, mac listesi, mac sayfasi) ve SGUN (henuz oynanmamis buyuk maclar:
// simulator taslagi ve kayitli tahmin karti; biten mac simulatore eklenemez). Simulator/kart ekranlari uye gozunden:
// tarayicida yalniz bu goruntu icin sahte bir oturum (KMCLOUD.user), bulut istekleri kesilir; hesap/veri yazilmaz.
// Gunler/maclar eskiyince asagidaki sabitler guncellenip arac yeniden calistirilir. Veri sitenin gercek verisidir.
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch (e) { pw = require('/usr/local/lib/node_modules/playwright'); }
const { chromium, devices } = pw;
const PORT = process.argv[2] || '5188', URL = 'http://localhost:' + PORT + '/', OUT = 'img/tanitim/';
const GUN = '2026-12-13', SGUN = '2026-12-19';
const MAC = { tr: 'SL|Fenerbahçe|Trabzonspor', en: 'SA|Napoli|Milan' };                 // mac sayfasi ornegi (GUN)
const SEC = ['PL|Liverpool|Tottenham', 'LL|Barcelona|Real Sociedad', 'SL|Galatasaray|Alanyaspor']; // simulatore eklenecek (SGUN)
fs.mkdirSync(OUT, { recursive: true });
const MOD = {
  m: { ctx: { ...devices['iPhone 13'], deviceScaleFactor: 2 }, ek: '', clip: { x: 0, y: 0, width: 390, height: 720 }, q: 72 },
  d: { ctx: { viewport: { width: 1280, height: 760 }, deviceScaleFactor: 1.25 }, ek: 'd-', clip: { x: 0, y: 0, width: 1280, height: 760 }, q: 70 }
};
const GIZLE = '#kpt{display:none!important}';   // bildirim seridi goruntuye girmesin
const b = await chromium.launch();
// istege bagli: MODLAR=d DILLER=en ile yalniz bir kismi uretilir
const MODLAR = (process.env.MODLAR || 'm,d').split(','), DILLER = (process.env.DILLER || 'tr,en').split(',');
for (const [mk, M] of Object.entries(MOD)) for (const dil of ['tr', 'en']) {
  if (!MODLAR.includes(mk) || !DILLER.includes(dil)) continue;
  const c = await b.newContext({ ...M.ctx, timezoneId: 'Europe/Istanbul', locale: dil === 'tr' ? 'tr-TR' : 'en-GB' });
  await c.route(/supabase\.co/, r => r.abort());
  await c.addInitScript(`localStorage.setItem('km_18','1');localStorage.setItem('km_tanitim','1');localStorage.setItem('km_lang','${dil}')`);
  const p = await c.newPage();
  const masa = mk === 'd';
  const cek = async (ad) => { await p.waitForTimeout(1300); await p.addStyleTag({ content: GIZLE }); await p.screenshot({ path: OUT + dil + '-' + M.ek + ad + '.jpg', type: 'jpeg', quality: M.q, clip: M.clip }); console.log(mk, dil, ad); };
  const gun = async (g) => { await p.evaluate((g) => { try { day = g; window.__dayAuto = 0; render(); } catch (e) { } }, g); await p.waitForTimeout(1100); await p.evaluate(() => (scrollTo(0, 0), document.getElementById('app') && (document.getElementById('app').scrollTop = 0))); };
  const ana = async (g) => { await p.goto(URL + '#/'); await p.waitForTimeout(3500); await gun(g || GUN); };
  const kaydir = async (sel, ust) => { await p.evaluate(([s, u]) => { const e = typeof s === 'string' ? document.querySelector(s) : null; if (e) { const a = document.getElementById('app'), d = e.getBoundingClientRect().top - u; if (a && a.scrollHeight > a.clientHeight + 5) a.scrollTop += d; else scrollBy(0, d); }; }, [sel, ust]); await p.waitForTimeout(400); };
  const metneKaydir = async (re, ust) => { await p.evaluate(([r, u]) => { const x = new RegExp(r); const e = [...document.querySelectorAll('#app *')].find(e => e.children.length === 0 && x.test(e.textContent.trim())); if (e) { const a = document.getElementById('app'), d = e.getBoundingClientRect().top - u; if (a && a.scrollHeight > a.clientHeight + 5) a.scrollTop += d; else scrollBy(0, d); }; }, [re, ust]); await p.waitForTimeout(400); };
  const mac = async (m) => { const r = await p.$(`#app .mr[data-m="${m}"]`); if (!r) return false; await r.scrollIntoViewIfNeeded(); await r.click(); await p.waitForTimeout(1500); return true; };

  // 1 hos: ana sayfa ustu (model guveni, tarih, gunun tahmini acik)
  await ana();
  await p.evaluate(() => { const d = document.querySelector('#cpd'); if (d && !d.open) d.querySelector('summary').click(); });
  await cek('hos');
  // 2 mac: lig lig mac listesi
  await p.evaluate(() => { const d = document.querySelector('#cpd'); if (d && d.open) d.querySelector('summary').click(); });
  if (masa) await p.evaluate(() => { const l = document.querySelectorAll('#app .lg2')[1]; if (l) { const a = document.getElementById('app'); a.scrollTop += l.getBoundingClientRect().top - 260; } });   // masaustunde ikinci lig ortada: ana sayfa gorselinden farkli olsun
  else await kaydir('#app .lg2', 70);
  await cek('mac');
  // 3 detay: buyuk mac, Analiz sekmesi
  await ana();
  if (await mac(MAC[dil]) || await mac('')) {
    await p.evaluate(() => { const t = document.querySelector('[data-dt="a"]'); if (t) t.click(); });
    await p.waitForTimeout(1000); await p.evaluate(() => (scrollTo(0, 0), document.getElementById('app') && (document.getElementById('app').scrollTop = 0))); await cek('detay');
  }
  // 4 sim: uye gozunden, buyuk maclardan secim eklenmis taslak
  await ana(SGUN);
  await p.evaluate(() => { const u = { id: 'tanitim', name: 'Simuleto', email: '' }; KMCLOUD.on = true; KMCLOUD.user = () => u; });
  for (const m of SEC) { await p.evaluate(() => { location.hash = '#/'; }); await p.waitForTimeout(800); await gun(SGUN); if (await mac(m)) { await p.evaluate(() => { const e = document.querySelector('[data-ka]'); if (e) e.click(); }); await p.waitForTimeout(500); } }
  await p.evaluate(() => { location.hash = '#/simulator'; }); await p.waitForTimeout(1400);
  await metneKaydir(dil === 'en' ? '^Draft simulation$' : '^Taslak simülasyon$', masa ? 80 : 74);
  await cek('sim');
  // 5 kart: simulasyonu kaydet, Maclar sayfasina da ekle, kayitli kart listesi
  await p.evaluate(() => { const e = document.querySelector('[data-ksave]'); if (e) e.click(); }); await p.waitForTimeout(900);
  await p.evaluate(() => { const e = document.querySelector('[data-kh="1"]'); if (e) e.click(); }); await p.waitForTimeout(900);
  // ornek gecmis (yalniz bu goruntude, kaydedilmez): kazancli kasa egrisi gorunsun
  await p.evaluate(() => { const R = [['miss', 1.8], ['hit', 1.65], ['hit', 1.9], ['miss', 2.1], ['hit', 1.75], ['miss', 1.6], ['hit', 2.2], ['hit', 1.85], ['miss', 1.7], ['hit', 2.4], ['hit', 1.7]];
    R.forEach(([r, od], i) => { const day = '2026-12-' + String(i + 1).padStart(2, '0'); KPS.push({ id: 1000 + i, name: '', stake: 100, legs: [{ mk: '', k: '', od, p: +(1 / od).toFixed(4), t: +new Date(day + 'T12:00:00'), man: 1 }], day, late: true, man: r, code: 'X' }); }); render(); });
  await p.waitForTimeout(700);
  await p.evaluate(() => (scrollTo(0, 0), document.getElementById('app') && (document.getElementById('app').scrollTop = 0)));
  await cek('kart');
  // 6 menu (uye olmadan: Giris yap gorunsun)
  await c.close();
  const c2 = await b.newContext({ ...M.ctx, timezoneId: 'Europe/Istanbul', locale: dil === 'tr' ? 'tr-TR' : 'en-GB' });
  await c2.addInitScript(`localStorage.setItem('km_18','1');localStorage.setItem('km_tanitim','1');localStorage.setItem('km_lang','${dil}')`);
  const p2 = await c2.newPage();
  await p2.goto(URL + '#/'); await p2.waitForTimeout(3500);
  await p2.evaluate((g) => { try { day = g; window.__dayAuto = 0; render(); } catch (e) { } }, GUN); await p2.waitForTimeout(1100);
  for (const x of await p2.$$('.kmmenu')) if (await x.isVisible()) { await x.click(); break; }
  await p2.waitForTimeout(1300); await p2.addStyleTag({ content: GIZLE });
  // telefonda panel alttan acilip basligin ustune biniyor (cercevede tasmis gibi): basligin altina al, arkayi karart
  if (mk === 'm') await p2.evaluate(() => { const h = document.querySelector('header'), q = document.getElementById('kmpanel'); if (!h || !q) return; const k = document.createElement('div'); k.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:' + ((+getComputedStyle(q).zIndex || 50) - 1); document.body.appendChild(k); q.style.top = (h.getBoundingClientRect().bottom + 12) + 'px'; q.style.bottom = 'auto'; });
  await p2.screenshot({ path: OUT + dil + '-' + M.ek + 'menu.jpg', type: 'jpeg', quality: M.q, clip: M.clip }); console.log(mk, dil, 'menu');
  await c2.close();
}
await b.close();
