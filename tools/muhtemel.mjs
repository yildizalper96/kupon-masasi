// Her mac icin saha dizilisi (23 Ara 2026, kullanici: "kadrosu sahada gozukmeyen mac istemiyorum").
//  1) Resmi 11 gelmis ama dizilis/mevki yoksa (Turkiye Kupasi, Belcika Kupasi vb.: API yalniz oyuncu adi verir) mevki, oyuncunun diger resmi
//     maclarindaki yerinden, yoksa API kadro listesinden (K/D/O/F) bulunur; grid ona gore kurulur. luRaw.h.ft = 1 (dizilis tahmini).
//  2) Resmi 11 yoksa e.mx: takimin son resmi ilk 11'lerinden muhtemel 11. Sakat/cezali cikarilir. Mac basladiysa/bittiyse olaylar kesin bilgidir:
//     oyundan cikan ya da degisiklikle girmeden gol/kart/asist yazan = ilk 11'de; sonradan giren = ilk 11'de degil. Oyuncu uydurulmaz.
// Takim gecmisi yetersizse API'den alinir (/fixtures?team=&last=20 + /fixtures?ids=, takim basina 2 istek, 3 gunde bir): data/lineups/takim.json
// Kullanim: node tools/muhtemel.mjs [--max=120] [--reserve=1500] [--hours=240]
import fs from 'node:fs';
import path from 'node:path';
import { pace } from './api-pace.mjs';

const root = path.resolve(import.meta.dirname, '..');
const arg = (k, d) => (process.argv.find(a => a.startsWith('--' + k + '='))?.split('=')[1]) ?? d;
const MAX = +arg('max', 120), RESERVE = +arg('reserve', 1500), HOURS = +arg('hours', 240);
const rd = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')); } catch { return null; } };
const DET = path.join(root, 'data/fixtures/details.json'), TKF = path.join(root, 'data/lineups/takim.json');
const D = rd(DET), lat = rd(path.join(root, 'data/fixtures/latest.json'));
if (!D || !D.m || !lat) { console.log('muhtemel: veri yok'); process.exit(0); }
const TK = rd(TKF) || { t: {} };
const now = Date.now(), GUN = 864e5;
const KUPA = new Set(['TUK', 'FAC', 'EFL', 'CDR', 'CIT', 'DFB', 'CDF', 'KNV', 'TDP', 'BCP', 'SFA', 'CBR', 'CAR']);
const FIN = new Set(['FT', 'AET', 'PEN']);
const nz = x => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/ø/gi, 'o').toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
// "S. Ala" = "Samet Ala": soyad ayni + ilk harf ayni
const adEs = (a, b) => { const x = nz(a), y = nz(b); if (!x || !y) return false; if (x === y) return true; const p = x.split(' '), q = y.split(' '); return p.length > 1 && q.length > 1 && p.at(-1) === q.at(-1) && p[0][0] === q[0][0]; };

// ---- API ----
const KEY = process.env.API_FOOTBALL_KEY || (fs.existsSync(path.join(root, '.env')) ? fs.readFileSync(path.join(root, '.env'), 'utf8').match(/^\s*API_FOOTBALL_KEY\s*=\s*["']?([^"'\r\n]+)/m)?.[1] : null);
let used = 0, kalan = null;
async function api(p) {
  await pace(); used++;
  const r = await fetch('https://v3.football.api-sports.io' + p, { headers: { 'x-apisports-key': KEY }, signal: AbortSignal.timeout(30000) });
  const k = Number(r.headers.get('x-ratelimit-requests-remaining')); if (Number.isFinite(k) && r.headers.get('x-ratelimit-requests-remaining') != null) kalan = k;
  const j = await r.json(), er = j.errors && (Array.isArray(j.errors) ? j.errors : Object.values(j.errors));
  if (er && er.length) throw new Error(JSON.stringify(j.errors));
  return j.response || [];
}
const harca = () => KEY && used + 2 <= MAX && (kalan === null || kalan > RESERVE);

// ---- oyuncu yeri: resmi grid'li maclardan {id: {n, l:{G,D,M,F}, c: sutun orani toplami, r: satir orani toplami}} ----
const YER = {};
const gridli = t => t && Array.isArray(t.xi) && t.xi.length === 11 && !t.ft && t.xi.every(p => /^\d+:\d+$/.test(p.grid || ''));
function yerEkle(t) {
  if (!gridli(t)) return;
  const g = t.xi.map(p => p.grid.split(':').map(Number)), mr = Math.max(...g.map(x => x[0])), say = {}; g.forEach(([r]) => { say[r] = (say[r] || 0) + 1; });
  t.xi.forEach((p, i) => { if (!p.id) return; const [r, c] = g[i], o = YER[p.id] || (YER[p.id] = { n: 0, l: {}, c: 0, r: 0 }); o.n++; const L = p.pos || (r === 1 ? 'G' : r === 2 ? 'D' : r === mr ? 'F' : 'M'); o.l[L] = (o.l[L] || 0) + 1; o.c += (c - 0.5) / say[r]; o.r += r / mr; });
}
const SQP = { K: 'G', D: 'D', O: 'M', F: 'F' };
const kadro = id => (D.sq && D.sq[id] && D.sq[id].p) || [];
function hat(p, tid) {
  const y = p.id && YER[p.id]; if (y) return Object.entries(y.l).sort((a, b) => b[1] - a[1])[0][0];
  const q = kadro(tid).find(x => (p.id && x.id === p.id) || (!p.id && adEs(x.n, p.n))); if (q && SQP[q.p]) return SQP[q.p];
  return ['G', 'D', 'M', 'F'].includes(p.pos) ? p.pos : '';
}
const sut = p => { const y = p.id && YER[p.id]; return y ? y.c / y.n : 0.5; }, sat = p => { const y = p.id && YER[p.id]; return y ? y.r / y.n : 0.6; };
// 11 oyuncu -> mevkiye gore grid. Mevkisi bilinmeyen oyuncu en bos hatta konur. Kaleci 1 degilse null.
function diz(xi, tid) {
  const g = { G: [], D: [], M: [], F: [] }, yok = [];
  for (const p of xi) { const h = hat(p, tid); if (h) g[h].push(p); else yok.push(p); }
  if (!g.G.length && yok.length) { const i = Math.max(0, yok.findIndex(p => p.no === 1)); g.G.push(yok.splice(i, 1)[0]); } // kaynak sirasinda ilk oyuncu kalecidir
  if (g.G.length !== 1) return null;
  for (const p of yok) { const h = [['D', 4], ['M', 4], ['F', 2]].sort((a, b) => (g[a[0]].length - a[1]) - (g[b[0]].length - b[1]))[0][0]; g[h].push(p); }
  // uc hattin da dolu olmasi ve makul sayilar: fazlalik komsu hatta kayar
  const kay = (a, b, en) => { while (g[a].length > en) { const s = g[a].sort((x, y) => (b === 'D' || (a === 'F') ? sat(x) - sat(y) : sat(y) - sat(x))); g[b].push(s.shift()); } };
  kay('D', 'M', 5); kay('F', 'M', 3);
  if (!g.F.length) { g.M.sort((x, y) => sat(y) - sat(x)); g.F.push(g.M.shift()); }
  while (g.D.length < 3 && g.M.length > 2) { g.M.sort((x, y) => sat(x) - sat(y)); g.D.push(g.M.shift()); }
  if (g.D.length < 3 || g.M.length < 1) return null;
  const satir = [g.G, g.D];
  if (g.M.length >= 5) { g.M.sort((x, y) => sat(x) - sat(y)); const k = g.M.length === 5 ? 2 : 3; satir.push(g.M.slice(0, k), g.M.slice(k)); } else satir.push(g.M);
  satir.push(g.F);
  const HAT = i => (i === 0 ? 'G' : i === 1 ? 'D' : i === satir.length - 1 ? 'F' : 'M'), out = [];
  satir.forEach((s, i) => s.sort((x, y) => sut(x) - sut(y)).forEach((p, j) => out.push({ ...p, pos: HAT(i), grid: `${i + 1}:${j + 1}` })));
  return { f: satir.slice(1).map(s => s.length).join('-'), xi: out };
}

// ---- takim gecmisi: {tid: [{t, c, xi, bn}]} yeniden eskiye ----
const GEC = {}, gor = new Set();
const gecEkle = (tid, id, t, c, s) => { if (!s || !s.xi || s.xi.length !== 11 || gor.has(id + '|' + tid)) return; gor.add(id + '|' + tid); (GEC[tid] = GEC[tid] || []).push({ id: +id, t, c, xi: s.xi, bn: s.bn || [], f: s.f, ft: s.ft }); };
for (const [id, e] of Object.entries(D.m)) if (!e.luRaw && e.dk) { gecEkle(e.hid, id, Date.parse(e.t), e.c, e.dk.h); gecEkle(e.aid, id, Date.parse(e.t), e.c, e.dk.a); }
for (const [id, e] of Object.entries(D.m)) if (e.luRaw) { gecEkle(e.hid, id, Date.parse(e.t), e.c, e.luRaw.h); gecEkle(e.aid, id, Date.parse(e.t), e.c, e.luRaw.a); }
for (const [tid, v] of Object.entries(TK.t)) for (const x of v.l || []) gecEkle(+tid, x.id, x.t, x.c, x);
for (const l of Object.values(GEC)) l.forEach(yerEkle);
const APIC = { 206: 'TUK' }; for (const [c, v] of Object.entries(lat.lg || {})) if (v && v.id) APIC[v.id] = c;

async function gecCek(tid) {
  const f = await api(`/fixtures?team=${tid}&last=20`), ids = f.filter(x => FIN.has(x.fixture.status.short)).map(x => x.fixture.id);
  const l = [];
  if (ids.length) for (const x of await api('/fixtures?ids=' + ids.join('-'))) {
    const u = (x.lineups || []).find(q => q.team && q.team.id === tid); if (!u || (u.startXI || []).length !== 11) continue;
    const o = ({ player: p }) => { const r = { id: p.id || undefined, n: p.name }; if (p.number) r.no = p.number; if (p.pos) r.pos = p.pos; if (p.grid) r.grid = p.grid; return r; };
    l.push({ id: x.fixture.id, t: Date.parse(x.fixture.date), c: APIC[x.league.id] || (x.league.type === 'Cup' ? 'KUPA' : 'L' + x.league.id), f: u.formation || '', xi: u.startXI.map(o), bn: (u.substitutes || []).map(o) });
  }
  TK.t[tid] = { at: new Date().toISOString(), l };
  for (const x of l) { const n = (GEC[tid] || []).length; gecEkle(tid, x.id, x.t, x.c, x); if ((GEC[tid] || []).length > n) yerEkle(x); }
}

// ---- 1) resmi 11, dizilis yok ----
let dizN = 0, dizYok = 0;
const resmiDiz = () => { for (const e of Object.values(D.m)) if (e.luRaw) for (const [s, tid] of [['h', e.hid], ['a', e.aid]]) {
  const t = e.luRaw[s]; if (!t || !t.xi || t.xi.length !== 11 || (!t.ft && t.xi.every(p => p.grid))) continue;
  const d = diz(t.xi.map(({ grid, ...p }) => (t.ft ? { ...p, pos: '' } : p)), tid); if (!d) { dizYok++; continue; }
  t.xi = d.xi; t.f = d.f; t.ft = 1; if (e.lu && e.lu[s]) { e.lu[s].xi = d.xi.map(p => p.n); e.lu[s].f = d.f; } dizN++;
} };

// ---- 2) muhtemel 11 ----
function muhtemel(e, s) {
  const tid = s === 'h' ? e.hid : e.aid, ko = Date.parse(e.t), tum = GEC[tid] || [];
  let gec = tum.filter(x => x.t < ko && ko - x.t < 150 * GUN).sort((a, b) => b.t - a.t).slice(0, 8);
  // eski mac: oncesinde kayit yoksa ona en yakin sonraki resmi 11'ler
  if (!gec.length) gec = tum.filter(x => x.t >= ko && x.t - ko < 60 * GUN).sort((a, b) => a.t - b.t).slice(0, 3);
  if (!gec.length) return null;
  // mevkisiz listede kaleci bilinmiyorsa: API ilk 11'i kaleciyle baslatir
  for (const x of gec) if (!x.xi.some(p => hat(p, tid) === 'G') && !hat(x.xi[0], tid)) x.xi[0].pos = 'G';
  const P = new Map(), bul = n => [...P.values()].find(o => adEs(o.p.n, n));
  const koy = (p, w) => { const k = p.id || nz(p.n), o = P.get(k) || { p: { id: p.id, n: p.n, no: p.no, pos: p.pos }, w: 0 }; if (!o.p.no && p.no) o.p.no = p.no; o.w += w; P.set(k, o); };
  gec.forEach((x, i) => { const w = 0.85 ** i * (KUPA.has(e.c) && (KUPA.has(x.c) || x.c === 'KUPA') ? 1.5 : 1); x.xi.forEach(p => koy(p, w)); x.bn.forEach(p => koy(p, w * 0.08)); });
  // kadro listesi varsa takimdan ayrilan (son 11'lerde olup guncel kadroda olmayan) oyuncu cikar
  const kd = kadro(tid); if (kd.length > 14) { const v = [...P.values()].filter(o => kd.some(q => (o.p.id && q.id === o.p.id) || adEs(q.n, o.p.n))); if (v.length >= 14) for (const [k, o] of P) if (!v.includes(o)) P.delete(k); }
  const yok = (e.inj || []).filter(x => x.s === s); for (const [k, o] of P) if (yok.some(x => (x.id && x.id === o.p.id) || adEs(x.n, o.p.n))) P.delete(k);
  const ev = ((e.live && e.live.ev) || []).filter(x => x.s === s), temiz = n => String(n || '').replace(/\s*\(.*\)$/, ''), kesin = [], giren = ev.filter(x => x.k === 's').map(x => temiz(x.a));
  const gir = n => { n = temiz(n); if (!n || giren.some(g => adEs(g, n)) || kesin.some(p => adEs(p.n, n))) return; const o = bul(n), q = !o && kd.find(x => adEs(x.n, n)); kesin.push(o ? o.p : q ? { id: q.id, n: q.n, no: q.no } : { n }); };
  for (const x of ev) { if (x.k === 's') gir(x.b); else if (x.k === 'g' && !/kendi kalesine/.test(x.a)) { gir(x.a); if (x.b) gir(x.b); } else if ((x.k === 'y' || x.k === 'r') && kd.some(q => adEs(q.n, x.a))) gir(x.a); }
  if (kesin.length > 11) return null;
  const sira = [...P.values()].filter(o => !giren.some(g => adEs(g, o.p.n)) && !kesin.some(p => p === o.p || adEs(p.n, o.p.n))).sort((a, b) => b.w - a.w).map(o => o.p);
  // hat kotasi: takimin son dizilisi
  const son = gec.find(x => gridli(x)) || gec.find(x => x.ft) || gec[0], kota = { G: 1, D: 0, M: 0, F: 0 }; son.xi.forEach(p => { const h = p.pos && p.pos !== 'G' ? p.pos : hat(p, tid); if (h && h !== 'G') kota[h]++; });
  if (kota.D < 3 || kota.F < 1 || kota.D + kota.M + kota.F !== 10) Object.assign(kota, { D: 4, M: 4, F: 2 });
  const xi = [...kesin], say = { G: 0, D: 0, M: 0, F: 0 }; kesin.forEach(p => { const h = hat(p, tid); if (h) say[h]++; });
  if (say.G > 1) return null;
  for (const p of sira) { if (xi.length >= 11) break; const h = hat(p, tid); if (h && say[h] < kota[h] && (h === 'G' || xi.length < 11 - (say.G ? 0 : 1))) { xi.push(p); say[h]++; } }
  for (const p of sira) { if (xi.length >= 11) break; if (xi.includes(p)) continue; const h = hat(p, tid); if (h !== 'G' && !(h === 'D' && say.D >= 5) && !(h === 'F' && say.F >= 3) && (say.G || xi.length < 10)) { xi.push(p); if (h) say[h]++; } }
  if (xi.length !== 11) return null;
  const d = diz(xi, tid); if (!d) return null;
  const bn = [...giren.map(n => { const o = bul(n), q = !o && kd.find(x => adEs(x.n, n)); return o ? o.p : q ? { id: q.id, n: q.n, no: q.no } : { n }; }), ...sira.filter(p => !xi.includes(p))].slice(0, 9).map(p => ({ ...p, pos: hat(p, tid) || undefined }));
  return { f: d.f, xi: d.xi, bn, k: kesin.length };
}

// fetch-details yalniz ~36 saat ilerisine kayit acar; 10 gun icindeki butun maclarin da sahasi olsun (kimlik latest.json'da)
for (const m of lat.m || []) { const t = Date.parse(m.t); if (!D.m[m.id] && m.hi && m.ai && t > now && t < now + HOURS * 36e5) D.m[m.id] = { k: `${m.c}|${m.h}|${m.a}`, c: m.c, h: m.h, a: m.a, t: m.t, hid: m.hi, aid: m.ai }; }
const hedef = Object.values(D.m).filter(e => { const t = Date.parse(e.t); return !e.luRaw && e.hid && e.aid && t > now - 45 * GUN && t < now + HOURS * 36e5; });
// gecmisi yetersiz takimlar (once yakin maclar)
const ihtiyac = new Set();
const gerek = (tid, ko, en) => { const l = (GEC[tid] || []).filter(x => x.t < ko && ko - x.t < 90 * GUN); return l.length < en && (!TK.t[tid] || now - Date.parse(TK.t[tid].at) > 3 * GUN); };
for (const e of hedef.sort((a, b) => Math.abs(Date.parse(a.t) - now) - Math.abs(Date.parse(b.t) - now))) for (const tid of [e.hid, e.aid]) if (gerek(tid, Date.parse(e.t), 3)) ihtiyac.add(tid);
// resmi 11'i dizilissiz gelen takimlarin mevkileri de ayni gecmisten ogrenilir
for (const e of Object.values(D.m)) if (e.luRaw && now - Date.parse(e.t) < 30 * GUN) for (const [s, tid] of [['h', e.hid], ['a', e.aid]]) { const t = e.luRaw[s]; if (t && t.xi && !t.xi.every(p => p.grid) && gerek(tid, now, 2)) ihtiyac.add(tid); }
let hata = 0;
for (const tid of ihtiyac) { if (!harca() || hata > 2) break; try { await gecCek(tid); } catch (er) { hata++; console.log('muhtemel api hata:', String(er.message).slice(0, 90)); } }
resmiDiz();
let ok = 0; const eksik = [];
for (const e of Object.values(D.m)) if (e.luRaw) { delete e.mx; delete e.dk; delete e.dkAt; } // resmi API verisi geldi
for (const e of hedef) { const h = muhtemel(e, 'h'), a = muhtemel(e, 'a'); if (h || a) { e.mx = { at: new Date().toISOString() }; if (h) e.mx.h = h; if (a) e.mx.a = a; } if (h && a) ok++; else eksik.push(e.k + (h ? '' : ' [ev]') + (a ? '' : ' [dep]')); }
for (const [t, v] of Object.entries(TK.t)) if (now - Date.parse(v.at) > 60 * GUN) delete TK.t[t];
fs.mkdirSync(path.dirname(TKF), { recursive: true }); fs.writeFileSync(TKF, JSON.stringify(TK)); fs.writeFileSync(DET, JSON.stringify(D));
console.log(`muhtemel: ${used} istek; resmi 11 dizilen ${dizN} takim (dizilemeyen ${dizYok}); muhtemel 11 ${ok}/${hedef.length} mac${eksik.length ? '; eksik: ' + eksik.slice(0, 15).join(', ') : ''}`);
