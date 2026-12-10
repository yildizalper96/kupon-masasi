// Gunluk site saglik kontrolu (API kotasi harcamaz; yalnizca yayindaki dosyalari okur).
// Kullanim: node tools/saglik-kontrol.mjs   -> sonuc: tools/out/saglik.json, cikis kodu 1 = sorun var
import { writeFileSync, mkdirSync } from 'node:fs';
import { execSync } from 'node:child_process';

const SITE = 'https://simuleto.com/';
const ESKI = 'https://yildizalper96.github.io/kupon-masasi/';
const REPO = 'yildizalper96/kupon-masasi';
const sonuc = []; // {ad, ok, not}
const ekle = (ad, ok, not = '') => sonuc.push({ ad, ok, not });

async function al(url, opt = {}) {
  const t0 = Date.now();
  const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'k=' + Date.now(), { redirect: opt.redirect || 'follow', signal: AbortSignal.timeout(20000) });
  return { r, ms: Date.now() - t0 };
}

async function json(yol, kontrol) {
  try {
    const { r, ms } = await al(SITE + yol);
    if (!r.ok) return ekle(yol, false, 'HTTP ' + r.status);
    const j = await r.json();
    const n = kontrol ? kontrol(j) : '';
    const hata = n.startsWith('!');
    ekle(yol, !hata, (hata ? n.slice(1) : n) || ms + ' ms');
    return j;
  } catch (e) { ekle(yol, false, String(e.message || e)); }
}

// 1) Ana sayfa + tum css/js
let html = '';
try {
  const { r, ms } = await al(SITE);
  html = await r.text();
  ekle('ana sayfa', r.ok && /<title>/i.test(html), 'HTTP ' + r.status + ', ' + ms + ' ms');
} catch (e) { ekle('ana sayfa', false, String(e.message || e)); }
const varliklar = [...new Set([...html.matchAll(/(?:src|href)="([^"#?]+\.(?:js|css))[^"]*"/g)].map(m => m[1]).filter(u => !/^https?:/.test(u)))];
const bozuk = [];
await Promise.all(varliklar.map(async u => { try { const { r } = await al(SITE + u); if (!r.ok) bozuk.push(u + ' ' + r.status); } catch { bozuk.push(u + ' zaman asimi'); } }));
ekle('css/js dosyalari (' + varliklar.length + ')', varliklar.length > 0 && !bozuk.length, bozuk.join(', '));

// 2) Veri dosyalari
const saat = iso => (Date.now() - Date.parse(iso)) / 36e5;
await json('data/fixtures/latest.json', j => {
  const n = Array.isArray(j.m) ? j.m.length : Object.keys(j.m || {}).length;
  const y = saat(j.at);
  if (!n) return '!mac listesi bos';
  if (!(y < 3)) return '!veri bayat: ' + y.toFixed(1) + ' saat once (' + j.at + ')';
  return n + ' mac, ' + y.toFixed(1) + ' saat once guncellendi';
});
for (const y of ['data/fixtures/details.json', 'data/fixtures/finished.json', 'data/model/guc.json']) {
  await json(y, j => (j && typeof j === 'object' && Object.keys(j).length ? '' : '!bos/gecersiz'));
}
// NaN/undefined/null metinleri veri dosyalarinda
for (const y of ['data/fixtures/latest.json', 'data/fixtures/details.json']) {
  try { const t = await (await al(SITE + y)).r.text(); const m = t.match(/NaN|"undefined"|Infinity/g); ekle(y + ' NaN/undefined', !m, m ? m.length + ' adet' : ''); } catch {}
}

// 3) Yan sayfalar ve yonlendirme
for (const y of ['robots.txt', 'sitemap.xml']) { try { const { r } = await al(SITE + y); ekle(y, r.ok, 'HTTP ' + r.status); } catch (e) { ekle(y, false, e.message); } }
try { const r = await fetch(ESKI, { redirect: 'follow', signal: AbortSignal.timeout(20000) }); ekle('eski adres yonlendirme', r.ok && r.url.startsWith(SITE), r.url); } catch (e) { ekle('eski adres yonlendirme', false, e.message); }

// 4) GitHub Actions son calismalar
try {
  const r = await fetch(`https://api.github.com/repos/${REPO}/actions/runs?per_page=30`, { headers: { 'User-Agent': 'saglik-kontrol' }, signal: AbortSignal.timeout(20000) });
  const j = await r.json();
  const son = {};
  for (const w of j.workflow_runs || []) if (!son[w.name] && w.status === 'completed') son[w.name] = w;
  for (const [ad, w] of Object.entries(son)) ekle('Actions: ' + ad, ['success', 'skipped'].includes(w.conclusion), w.conclusion + ' ' + w.updated_at);
} catch (e) { ekle('Actions', false, e.message); }

// 5) Yerel gorev
try {
  const o = execSync('schtasks /query /tn KuponMasasi-Veri /fo LIST /v', { encoding: 'utf8' });
  const sonuc = (o.match(/(Last Result|Son Sonu.)\s*:\s*(.+)/i) || [])[2]?.trim();
  const zaman = (o.match(/(Last Run Time|Son .al..t.rma Zaman.)\s*:\s*(.+)/i) || [])[2]?.trim();
  ekle('yerel gorev KuponMasasi-Veri (yedek)', !sonuc || sonuc === '0' || sonuc === '267009' || sonuc === '267011', 'sonuc ' + sonuc + ', son ' + zaman);
} catch (e) { ekle('yerel gorev KuponMasasi-Veri', false, 'okunamadi'); }

const sorun = sonuc.filter(s => !s.ok);
mkdirSync('tools/out', { recursive: true });
writeFileSync('tools/out/saglik.json', JSON.stringify({ zaman: new Date().toISOString(), sorun: sorun.length, sonuc }, null, 1));
for (const s of sonuc) console.log((s.ok ? 'OK   ' : 'HATA ') + s.ad + (s.not ? ' — ' + s.not : ''));
console.log(sorun.length ? `\n${sorun.length} sorun var.` : '\nHer sey yolunda.');
process.exit(sorun.length ? 1 : 0);
