// Yayin paketini hazirlar: node tools/build-site.mjs [cikis-klasoru]   (varsayilan: yayin)
// Yalnizca uygulamanin ihtiyac duydugu dosyalari kopyalar. Girmeyenler: yedek/, tools/, .env, data/kupon (kisisel
// kupon adlari), data/history/rules ve applied (ic guncelleme kurallari), onbellekler.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const out = path.resolve(root, process.argv[2] || 'yayin');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

// data/api: yalniz uygulamanin okudugu ozetler yayinlanir. Aylik mac dokumleri (m-YYYY-MM.json) ve gecmis sezonlarin
// oyuncu/takim istatistikleri (players.json, teamstats.json) istemcide kullanilmaz; ham veri yeniden dagitimi olmasin diye yayina girmez.
const API_SEZON = '2026';
const apiYayin = p => {
  const r = path.relative(path.join(root, 'data', 'api'), p).split(path.sep);
  if (r[0] === '..' || r[0] === '') return true;
  const ad = r[r.length - 1];
  if (/^m-\d{4}-\d{2}\.json$/.test(ad) || ad.endsWith('.tmp')) return false;
  if ((ad === 'players.json' || ad === 'teamstats.json') && r.length === 3 && r[1] !== API_SEZON) return false;
  return true;
};
const copy = rel => {
  const from = path.join(root, rel);
  if (!fs.existsSync(from)) { console.warn('uyari: yok, atlandi:', rel); return; }
  fs.mkdirSync(path.dirname(path.join(out, rel)), { recursive: true });
  fs.cpSync(from, path.join(out, rel), { recursive: true, filter: apiYayin });
};

for (const rel of [
  'index.html', 'manifest.webmanifest', 'sw.js', 'icons', 'img', 'css', 'js',
  'data/results', 'data/lineups', 'data/players', 'data/tm',
  'data/history/all.json', 'data/fixtures/latest.json', 'data/fixtures/details.json', 'data/fixtures/finished.json', 'data/fixtures/dis-form.json','data/fixtures/ek-form.json','data/teams/ids.json','data/teams/coaches.json','data/standings', 'data/api', 'data/model', 'data/extra',
]) copy(rel);

fs.writeFileSync(path.join(out, '.nojekyll'), '');

// details.json: mac basi oyuncu istatistigi (m[id].live.px, dosyanin yarisi) ayri dosyaya: data/fixtures/details-px.json
// { at, p:{ macAnahtari(k): px } }. Istemci (pages.js pxHazir) yalniz mac/takim/oyuncu sayfasinda tembel yukler.
{
  const df = path.join(out, 'data', 'fixtures', 'details.json');
  try {
    const d = JSON.parse(fs.readFileSync(df, 'utf8')), p = {};
    for (const e of Object.values(d.m || {})) if (e && e.k && e.live && e.live.px) { p[e.k] = e.live.px; delete e.live.px; }
    fs.writeFileSync(path.join(out, 'data', 'fixtures', 'details-px.json'), JSON.stringify({ at: d.at, p }));
    // 1 Ara 2026 hiz: ilk ekranin kullanmadigi agir alanlar da ayri dosyaya (acilis kapisi beklemesin):
    // ham ilk 11 (luRaw -> r), oyuncu puanlari (live.p), devre/mac istatistigi (live.th, live.t). Istemci: fixtures-api.js ekYukle
    const ek = {};
    for (const e of Object.values(d.m || {})) {
      if (!e || !e.k) continue;
      const x = {};
      if (e.luRaw) { x.r = e.luRaw; delete e.luRaw; }
      if (e.dk) { x.dk = e.dk; delete e.dk; }
      if (e.mx) { x.mx = e.mx; delete e.mx; } // muhtemel 11 (tools/muhtemel.mjs)
      if (e.live) for (const f of ['p', 'th', 't']) if (e.live[f] !== undefined) { x[f] = e.live[f]; delete e.live[f]; }
      if (Object.keys(x).length) ek[e.k] = x;
    }
    fs.writeFileSync(path.join(out, 'data', 'fixtures', 'details-ek.json'), JSON.stringify({ at: d.at, e: ek }));
    fs.writeFileSync(df, JSON.stringify(d));
    // 3 Ara 2026 hiz: acilis kapisi yalnizca yakin tarihli maclari bekler (dun .. +2,5 gun); tam details.json ekran acildiktan
    // sonra iner. Kayitlar details.json ile birebir ayni. Istemci: fixtures-api.js loadDetails
    const now = Date.now(), ilk = {};
    for (const [id, e] of Object.entries(d.m || {})) { const t = Date.parse(e && e.t); if (t > now - 36 * 36e5 && t < now + 60 * 36e5) ilk[id] = e;
      else if (e && e.k && e.odds) ilk[id] = { k: e.k, t: e.t, odds: e.odds }; /* tutma orani butun gecmisin oranlarini kullanir: ilk ekranda sayi degismesin */ }
    fs.writeFileSync(path.join(out, 'data', 'fixtures', 'details-ilk.json'), JSON.stringify({ at: d.at, sq: {}, m: ilk }));
    console.log('details-ilk:', Object.keys(ilk).length, 'mac');
    console.log('details: px ve ek ayrildi,', Object.keys(p).length, '/', Object.keys(ek).length, 'mac');
  } catch (e) { console.warn('details px ayrilamadi:', e.message); }
}

// SEO mac sayfalari + sitemap.xml + robots.txt (tools/seo-pages.mjs)
{ const { build } = await import('./seo-pages.mjs'); try { build(out); } catch (e) { console.warn('seo sayfalari uretilemedi:', e.message); } }

// 3 Ara 2026 hiz: yayindaki js ve css kucultulur (kaynak dosyalar degismez). Betikler ortak genel kapsami paylasir; dosya
// dosya cevirmede esbuild ust duzey adlari degistirmez. esbuild yoksa ya da bir dosyada hata verirse o dosya oldugu gibi yayinlanir.
{
  let es = null;
  try { const m = await import(process.env.ESBUILD_YOL || 'esbuild'); es = m.transformSync ? m : m.default; } catch { console.warn('uyari: esbuild yok, js/css kucultulmedi'); }
  if (es) {
    let once = 0, sonra = 0;
    for (const [dir, loader] of [['js', 'js'], ['css', 'css']]) for (const ad of fs.readdirSync(path.join(out, dir))) {
      if (!ad.endsWith('.' + loader)) continue;
      const f = path.join(out, dir, ad), kod = fs.readFileSync(f, 'utf8');
      try {
        const r = es.transformSync(kod, { loader, minify: true, charset: 'utf8', legalComments: 'none', ...(loader === 'js' ? { target: 'es2020' } : {}) });
        fs.writeFileSync(f, r.code); once += Buffer.byteLength(kod); sonra += Buffer.byteLength(r.code);
      } catch (e) { console.warn('uyari: kucultulemedi', dir + '/' + ad, e.message.split(String.fromCharCode(10))[0]); }
    }
    console.log('kucultme:', Math.round(once / 1024), '->', Math.round(sonra / 1024), 'KB');
  }
}

// service worker surumu: kabuk dosyalarinin (index.html, css, js, ikonlar, manifest) ozeti. Kod degisince sw.js degisir,
// tarayicilar yeni surumu kurar ve kabugu agdan bastan indirir; degismezse onbellek korunur (anlik acilis).
{
  const crypto = await import('node:crypto');
  const h = crypto.createHash('sha1');
  const kab = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : kab.push(p); } })(path.join(out, 'js'));
  for (const r of ['index.html', 'manifest.webmanifest']) kab.push(path.join(out, r));
  for (const d of ['css', 'icons']) (function walk(x) { for (const e of fs.readdirSync(x, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) { const p = path.join(x, e.name); e.isDirectory() ? walk(p) : kab.push(p); } })(path.join(out, d));
  for (const f of kab) if (fs.existsSync(f)) { h.update(path.relative(out, f)); h.update(fs.readFileSync(f)); }
  const swp = path.join(out, 'sw.js'), sv = 'km-' + h.digest('hex').slice(0, 10);
  fs.writeFileSync(swp, fs.readFileSync(swp, 'utf8').replace(/const CACHE = '[^']*'/, `const CACHE = '${sv}'`));
  console.log('sw surumu:', sv);
}

// 4 Ara 2026 hiz: bugunun listesi index.html'e hazir gomulur (tools/on-liste.mjs). SW surumunden SONRA calisir.
try { const { gom } = await import('./on-liste.mjs'); let kc = null; try { const m = await import(process.env.ESBUILD_YOL || 'esbuild'); const es = m.transformSync ? m : m.default; kc = c => es.transformSync(c, { loader: 'css', minify: true, charset: 'utf8' }).code; } catch {} const r = await gom(out, kc); console.log('hazir liste:', r.mac, 'mac,', r.kb, 'KB'); } catch (e) { console.warn('uyari: hazir liste gomulmedi:', e.message); }

const files = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? walk(p) : files.push(p); } })(out);
const bytes = files.reduce((a, f) => a + fs.statSync(f).size, 0);
console.log(`${path.relative(root, out) || out}: ${files.length} dosya, ${(bytes / 1024).toFixed(0)} KB`);
