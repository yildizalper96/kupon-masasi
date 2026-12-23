// Yedek ilk 11 kaynagi (23 Ara 2026, kullanici istegi): API-Football maca 1 saat kala hala kadro vermediyse, aciklanmis ("CONFIRMED") ilk 11
// acik bir mac sayfasindan okunur ve e.dk'ye yazilir. Resmi API verisi (luRaw) gelince o gecer. Tahmini/dogrulanmamis kadro ALINMAZ.
// Kaynagin kullanim sartlari kisisel kullanim disini kisitliyor; kullanici bunu bilerek acti (23 Ara 2026). Yalniz DIS_KADRO=1 iken calisir (bulutta acik).
// Engel asma yok: robots.txt'in kapattigi yol istenmez; 403/429 gelirse o calisma biter.
// Kullanim: DIS_KADRO=1 node tools/dis-kadro.mjs [--geri=48] [--kuru]   (--kuru: yazmaz, ekrana basar)
import fs from 'node:fs';
import path from 'node:path';

const KURU = process.argv.includes('--kuru');
if (process.env.DIS_KADRO !== '1' && !KURU) { console.log('dis-kadro: kapali'); process.exit(0); }
const root = path.resolve(import.meta.dirname, '..');
const GERI = +(process.argv.find(a => a.startsWith('--geri='))?.split('=')[1] ?? 48), ENCOK = 12;
const SITE = 'https://onefootball.com', DET = path.join(root, 'data/fixtures/details.json');
const D = JSON.parse(fs.readFileSync(DET, 'utf8')), now = Date.now();
const nz = x => String(x || '').replace(/ı/g, 'i').replace(/ø/gi, 'o').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const EKLER = new Set(['fk', 'sk', 'fc', 'cf', 'sc', 'ac', 'as', 'kulubu', 'spor', 'club', 'de', 'belediyespor', 'belediye']);
const kel = n => nz(n).split(' ').filter(w => w.length > 2 && !EKLER.has(w));
const takimEs = (a, b) => { const x = kel(a), y = kel(b); return nz(a) === nz(b) || x.some(w => y.some(v => v === w || (w.length > 5 && v.length > 5 && (v.startsWith(w.slice(0, 6)) || w.startsWith(v.slice(0, 6)))))); };

let son = 0, istek = 0;
async function sayfa(yol) {
  const b = son + 2000 - Date.now(); if (b > 0) await new Promise(r => setTimeout(r, b)); son = Date.now(); istek++;
  const r = await fetch(SITE + yol, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; lineup-check/1.0)' }, signal: AbortSignal.timeout(25000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const s = (await r.text()).match(/__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/); if (!s) throw new Error('sayfa bicimi degismis');
  return JSON.parse(s[1]);
}
const ara = (o, k, out = []) => { if (o && typeof o === 'object') for (const [a, b] of Object.entries(o)) { if (a === k) out.push(b); ara(b, k, out); } return out; };

const kisi = tid => [...((D.sq[tid] || {}).p || [])];
function taraf(T, tid, ters) {
  const F = T && T.variant && T.variant.formation; if (!F || !Array.isArray(F.rows)) return null;
  // satirlar bir takimda kaleciden, digerinde forvetten baslayabilir: tek kisilik kaleci satiri kadro listesinden dogrulanir
  let rows = F.rows.map(r => r.players || []).filter(r => r.length); if (ters) rows = rows.reverse();
  if (rows[0]?.length !== 1 || rows.flat().length !== 11) return null;
  const kd = kisi(tid), HAT = i => (i === 0 ? 'G' : i === 1 ? 'D' : i === rows.length - 1 ? 'F' : 'M');
  // satir ici sira iki takimda da takimin solundan sagina (sol/sag beklerle dogrulandi)
  const xi = rows.flatMap((r, i) => r.map((p, j) => {
    const w = nz(p.name).split(' '), q = kd.find(x => x.no && x.no === p.jerseyNumber && nz(x.n).split(' ').some(v => v.length > 2 && w.includes(v))) || kd.find(x => { const v = nz(x.n).split(' '); return v.length > 1 && w.length > 1 && v.at(-1) === w.at(-1) && v[0][0] === w[0][0]; });
    return { id: q ? q.id : undefined, n: q ? q.n : p.name, no: p.jerseyNumber || undefined, pos: HAT(i), grid: `${i + 1}:${j + 1}` };
  }));
  return { f: rows.slice(1).map(r => r.length).join('-'), xi, bn: [] };
}

// siteyi yormamak icin: mac baslayana kadar 8 dk, ilk 3 saat 30 dk, sonra 6 saatte bir sorulur
const araMs = t => (KURU ? 0 : now < t ? 8 : now - t < 3 * 36e5 ? 30 : 360) * 6e4;
const hedef = Object.values(D.m).filter(e => { const t = Date.parse(e.t); return !e.luRaw && !e.dk && e.hid && e.aid && t < now + 60 * 6e4 && t > now - GERI * 36e5 && now - (Date.parse(e.dkAt) || 0) > araMs(t); }).sort((a, b) => b.t.localeCompare(a.t));
if (!hedef.length) { console.log('dis-kadro: eksik mac yok'); process.exit(0); }
let ok = 0; const not = [], gunler = {};
try {
  for (const e of hedef.slice(0, ENCOK)) {
    e.dkAt = new Date().toISOString(); const g = e.t.slice(0, 10);
    if (!gunler[g]) gunler[g] = ara(await sayfa('/en/matches?date=' + g), 'matchCards').flat();
    const t = Date.parse(e.t), ay = gunler[g].filter(c => c && c.link && Math.abs(Date.parse(c.kickoff) - t) < 20 * 6e4 && takimEs(c.homeTeam?.name, e.h) && takimEs(c.awayTeam?.name, e.a));
    if (ay.length !== 1) { not.push(`${e.k}: eslesme ${ay.length}`); continue; }
    if (!/^\/en\/match\/\d+$/.test(ay[0].link)) continue;
    const L = ara(await sayfa(ay[0].link), 'matchLineup')[0], v = L && L.variant && L.variant.lineup;
    if (!v || !/\(CONFIRMED\)/i.test(L.title || '')) { not.push(`${e.k}: aciklanmis kadro yok`); continue; }
    const gk = T => ((T?.variant?.formation?.rows || [])[0]?.players || []).length, sonGk = T => ((T?.variant?.formation?.rows || []).at(-1)?.players || []).length;
    // ev sahibi forvet satirindan, deplasman da forvetten (orta cizgiden) baslar; kaleci son satirdadir
    const yon = T => sonGk(T) === 1 && !(gk(T) === 1 && kisi(T === v.homeTeam ? e.hid : e.aid).some(p => p.p === 'K' && p.no === T.variant.formation.rows[0].players[0].jerseyNumber));
    const h = taraf(v.homeTeam, e.hid, yon(v.homeTeam)), a = taraf(v.awayTeam, e.aid, yon(v.awayTeam));
    if (!h || !a) { not.push(`${e.k}: dizilis okunamadi`); continue; }
    // guvenlik: her takimdan en az 5 oyuncu bizim kadro listesiyle eslesmeli (yanlis mac/takim karismasin)
    const n = s => s.xi.filter(p => p.id).length, az = (s, tid) => kisi(tid).length > 14 && n(s) < 5;
    if (az(h, e.hid) || az(a, e.aid)) { not.push(`${e.k}: oyuncular tutmuyor (${n(h)}/${n(a)})`); continue; }
    if (KURU) { const y = s => s.f + ' ' + s.xi.map(p => p.n + (p.id ? '' : '?')).join(', '), or = (m, s) => m ? m.xi.filter(q => s.xi.some(p => (p.id && p.id === q.id) || nz(p.n).split(' ').at(-1) === nz(q.n).split(' ').at(-1))).length : '-'; console.log(`${e.k}\n  ${y(h)}\n  ${y(a)}\n  muhtemel 11 isabeti ${or(e.mx?.h, h)}/11 ${or(e.mx?.a, a)}/11`); }
    e.dk = { at: new Date().toISOString(), h, a }; ok++;
  }
} catch (x) { not.push('durdu: ' + String(x.message).slice(0, 80)); }
if (!KURU) fs.writeFileSync(DET, JSON.stringify(D));
console.log(`dis-kadro: ${istek} istek, ${ok}/${Math.min(hedef.length, ENCOK)} mac${not.length ? '; ' + not.join('; ') : ''}`);
