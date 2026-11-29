// Kadro etkisi (29 Kas 2026, kullanici karari): eksik / rotasyon oyunculari tahmine yansitir. Istek YOK.
// Girdi: data/fixtures/latest.json (maclar), details.json (API sakat/cezali listesi inj, resmi 11 luRaw, oran odds.p),
//        data/results/latest.json nw (sabah/aksam haberlerinin `out` listesi), data/api/<C>/<S>/fixtures.json + m-YYYY-MM.json
//        (oyuncu mac mac dakika/gol/asist; oyuncu onemi buradan, yalniz API-Football).
// Cikti (latest.json, mac basina):
//   kf: [ev gol carpani, dep gol carpani]  -> istemcide pa()/gmk() 1-X-2 ve gol pazarlarina uygular (luf)
//   ke: { h: [eksik adlar], a: [...], k: 'xi' | 'haber' }  -> aciklama
//   lk: 1 -> TAHMIN KILIDI. Iki takimin resmi 11'i geldiginde son kez hesaplanir ve bir daha degismez; mac sonu bu tahmin degerlendirilir.
//        Resmi 11 hic gelmezse mac baslayinca kilitlenir (fetch-fixtures / model-guc baslamis maci zaten korur).
// Kural: resmi 11 yokken eksikler = API sakat/cezali + haber `out`; resmi 11 varken eksikler = son maclarda duzenli oynayip ilk 11'de olmayanlar
//        (rotasyon, Avrupa/derbi oncesi dinlendirme, milli ara donusu dahil). Piyasa olasiligi bilinen eksikleri kismen icerdigi icin
//        onceden bilinen eksiklerin agirligi piyasada 0.5; resmi 11 surprizleri (oran maca 75 dk kala donduruldugu icin piyasada yok) 1.0.
// Kullanim: node tools/kadro-etki.mjs [--dry] [--id=<macId>]
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const FX = path.join(root, 'data', 'fixtures');
const API = path.join(root, 'data', 'api');
const DRY = process.argv.includes('--dry');
const ONLY = (process.argv.find(a => a.startsWith('--id=')) || '').slice(5);
const rd = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')); } catch { return null; } };
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/ø/g, 'o').replace(/ł/g, 'l').replace(/ß/g, 'ss').toLowerCase().replace(/[^a-z0-9 .'-]/g, '').trim();
const soyad = s => { const t = norm(s).replace(/^[a-z]\.\s*/, '').split(' ').filter(Boolean); return t[t.length - 1] || ''; };
const now = Date.now();

const lat = rd(path.join(FX, 'latest.json'));
const det = (rd(path.join(FX, 'details.json')) || {}).m || {};
if (!lat || !Array.isArray(lat.m)) { console.log('kadro-etki: latest.json yok'); process.exit(0); }
const NS = new Set(['NS', 'TBD']);
const hedef = lat.m.filter(m => NS.has(m.st) && !m.lk && Date.parse(m.t) > now - 20 * 60e3 && Date.parse(m.t) < now + 48 * 3600e3 && (!ONLY || String(m.id) === ONLY));

// ---------- oyuncu gecmisi: takim -> son maclar (son 150 gun, tum yarismalar) ----------
const tids = new Set();
for (const m of hedef) { const e = det[m.id]; if (e && e.hid && e.aid) { tids.add(e.hid); tids.add(e.aid); } }
const TK = new Map(); // tid -> [{t, pl:[[id,ad,dk,puan,g,a,...]], pos:{id:'G|D|M|F'}}]
if (tids.size) {
  const ay = new Set(); for (let i = 0; i < 6; i++) { const d = new Date(now - i * 30 * 864e5); ay.add(d.toISOString().slice(0, 7)); }
  const yil = new Date().getUTCFullYear();
  for (const c of fs.readdirSync(API)) {
    const d = path.join(API, c); if (c === 'takim' || c === 'oyuncu' || !fs.statSync(d).isDirectory()) continue;
    for (const s of [String(yil - 1), String(yil)]) {
      const sd = path.join(d, s); if (!fs.existsSync(sd)) continue;
      const fl = fs.readdirSync(sd).filter(f => /^m-\d{4}-\d{2}\.json$/.test(f) && ay.has(f.slice(2, 9))); if (!fl.length) continue;
      const fj = rd(path.join(sd, 'fixtures.json')), tar = new Map(); if (fj && fj.m) for (const x of fj.m) tar.set(String(x[0]), Date.parse(x[1]));
      for (const f of fl) {
        const j = rd(path.join(sd, f)); if (!j || !j.m) continue;
        for (const [id, e] of Object.entries(j.m)) {
          if (!e || !e.pl) continue; const t = tar.get(id); if (!t || t > now || t < now - 150 * 864e5) continue;
          for (const [tid, rows] of Object.entries(e.pl)) {
            if (!tids.has(+tid) || !Array.isArray(rows)) continue;
            const pos = {}; const lu = e.lu && e.lu[tid]; if (lu && Array.isArray(lu[2])) for (const r of lu[2]) pos[r[0]] = String(r[2] || '').charAt(0);
            const a = TK.get(+tid) || []; if (!a.some(q => q.id === id)) a.push({ id, t, pl: rows, pos }); TK.set(+tid, a);
          }
        }
      }
    }
  }
}
// takim oyuncu profili: r = son 8 macta dakika payi (duzenli oynama), at = son 25 macta gol+0.6*asist payi, mv = en sik mevki
function profil(tid) {
  const a = (TK.get(tid) || []).sort((x, y) => y.t - x.t); if (a.length < 4) return null;
  const P = new Map(), son = a.slice(0, 8), uzun = a.slice(0, 25);
  const g = id => { let p = P.get(id); if (!p) P.set(id, p = { id, n: '', dk: 0, ga: 0, mv: {}, r: 0, at: 0 }); return p; };
  for (const m of son) for (const r of m.pl) { const p = g(r[0]); p.n = p.n || r[1]; p.dk += +r[2] || 0; }
  let top = 0;
  for (const m of uzun) for (const r of m.pl) { const p = g(r[0]); p.n = p.n || r[1]; const v = (+r[4] || 0) + 0.6 * (+r[5] || 0); p.ga += v; top += v; const mv = m.pos[r[0]]; if (mv) p.mv[mv] = (p.mv[mv] || 0) + 1; }
  for (const p of P.values()) { p.r = Math.min(1, p.dk / (son.length * 90)); p.at = top > 0 ? p.ga / top : 0; p.pos = Object.entries(p.mv).sort((x, y) => y[1] - x[1])[0]?.[0] || ''; }
  return { P, n: a.length };
}
// ad eslestirme (API sakat listesi "H. Kane", haber soyadi "Kane"): tam ad, sonra tek anlamli soyad
function bul(pr, ad, id) {
  if (id && pr.P.has(+id)) return pr.P.get(+id);
  const n = norm(ad), s = soyad(ad); if (!s) return null;
  const tam = [...pr.P.values()].filter(p => norm(p.n) === n); if (tam.length === 1) return tam[0];
  const sy = [...pr.P.values()].filter(p => soyad(p.n) === s); return sy.length === 1 ? sy[0] : null;
}
let NW = []; try { const r = rd(path.join(root, 'data', 'results', 'latest.json')); NW = r && r.nw ? (typeof r.nw === 'string' ? JSON.parse(r.nw) : r.nw) : []; } catch { NW = []; }
const SUPHE = /questionable|doubtful|supheli|şüpheli/i;

// takim icin eksik listesi ve etkisi
function etki(pr, e, s, m, piyasa) {
  const tm = s === 'h' ? m.h : m.a, mt = Date.parse(m.t);
  const bilinen = new Map(); // pid -> ad
  for (const x of e.inj || []) { if (x.s !== s || SUPHE.test(x.r || '') || SUPHE.test(x.ty || '')) continue; const p = bul(pr, x.n, x.id); if (p) bilinen.set(p.id, p.n); }
  for (const x of NW) { if (x.tm !== tm || !Array.isArray(x.out)) continue; const d = Date.parse(x.d); if (!(d > mt - 6 * 864e5 && d <= mt + 864e5)) continue; for (const o of x.out) { const p = bul(pr, o); if (p) bilinen.set(p.id, p.n); } }
  const xi = e.luRaw && e.luRaw[s] && Array.isArray(e.luRaw[s].xi) && e.luRaw[s].xi.length >= 11 ? new Set(e.luRaw[s].xi.map(q => +q.id).filter(Boolean)) : null;
  const eks = []; // [profil, agirlik]
  const wb = piyasa ? 0.5 : 1;
  if (xi) { for (const p of pr.P.values()) if (p.r >= 0.45 && !xi.has(p.id)) eks.push([p, bilinen.has(p.id) ? wb : 1]); }
  else for (const id of bilinen.keys()) { const p = pr.P.get(id); if (p && (p.r >= 0.25 || p.at >= 0.08)) eks.push([p, wb]); }
  let A = 0, D = 0;
  for (const [p, w] of eks) {
    A += w * p.at;
    const r = Math.max(p.r, 0.3);
    if (p.pos === 'G') D += w * 0.10 * r; else if (p.pos === 'D') D += w * 0.05 * r; else if (p.pos === 'M') { D += w * 0.02 * r; A += w * 0.02 * r; }
  }
  const hucum = Math.max(0.72, 1 - 0.4 * A), rakip = Math.min(1.25, 1 + D);
  const ad = eks.filter(([p]) => p.at >= 0.05 || p.r >= 0.45).sort((x, y) => (y[0].at + y[0].r / 4) - (x[0].at + x[0].r / 4)).slice(0, 6).map(([p]) => p.n);
  return { hucum, rakip, ad, xi: !!xi };
}

let n = 0, kil = 0, oran = 0;
for (const m of hedef) {
  const e = det[m.id]; if (!e || !e.hid || !e.aid) continue;
  // resmi 11'e kadar son piyasa olasiligi (oran maca 75 dk kala donar)
  const o = e.odds && e.odds.p;
  if (Array.isArray(o) && o.length === 3 && o.every(Number.isFinite) && o.reduce((a, b) => a + b, 0) > 0.9) { const np = o.map(x => +x.toFixed(4)); if (String(np) !== String(m.p)) oran++; m.p = np; m.ps = 'piyasa'; }
  const ph = profil(e.hid), pa = profil(e.aid), piyasa = m.ps === 'piyasa';
  const H = ph ? etki(ph, e, 'h', m, piyasa) : null, A = pa ? etki(pa, e, 'a', m, piyasa) : null;
  const fh = (H ? H.hucum : 1) * (A ? A.rakip : 1), fa = (A ? A.hucum : 1) * (H ? H.rakip : 1);
  const r3 = v => +Math.min(1.35, Math.max(0.65, v)).toFixed(3);
  if (Math.abs(fh - 1) >= 0.01 || Math.abs(fa - 1) >= 0.01) { m.kf = [r3(fh), r3(fa)]; n++; } else delete m.kf;
  const xiOk = !!(H && A && H.xi && A.xi) || !!(e.luOk && e.luRaw && e.luRaw.h?.xi?.length >= 11 && e.luRaw.a?.xi?.length >= 11);
  if ((H && H.ad.length) || (A && A.ad.length)) m.ke = { h: H ? H.ad : [], a: A ? A.ad : [], k: xiOk ? 'xi' : 'haber' }; else delete m.ke;
  if (xiOk) { m.lk = 1; m.lkAt = new Date().toISOString(); kil++; }
  if (ONLY || process.argv.includes('--v')) console.log(m.h, '-', m.a, '| p', m.p, '| kf', m.kf || '-', '| eksik', JSON.stringify(m.ke || {}), xiOk ? '| KILIT' : '');
}
if (!DRY && hedef.length) fs.writeFileSync(path.join(FX, 'latest.json'), JSON.stringify(lat));
console.log(`kadro-etki: ${hedef.length} acik mac, katsayi ${n}, oran tazelendi ${oran}, resmi 11 ile kilitlenen ${kil}`);
