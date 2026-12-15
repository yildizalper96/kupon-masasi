// Ek lig takimlarinin son lig maclari (7 Ara 2026; istek yok). Kaynak: data/ek-lig (tools/fetch-ek-lig.mjs).
// Mac sayfasi "Maclar" sekmesi, ligi sitede olmayan (ek lig) takim icin bunu gosterir. Lig sayfasi/tablosu YOK.
// Cikti: data/fixtures/ek-form.json { at, t:{ "<uygulama adi>": { id, lig, m:[{t,w,h,a,x,y}] (lig, en cok 10), k:[{t,c,r,h,a,x,y}] (tum yarismalar: lig L<id> + data/api kupalari, en cok 20) } }, id:{ ad: takimId } }  (yeniden eskiye)
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const EK = path.join(root, 'data', 'ek-lig');
const rd = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')); } catch { return null; } };
const BITTI = new Set(['FT', 'AET', 'PEN']);
const ULKE = { Spain: 'İspanya', France: 'Fransa', Turkey: 'Türkiye', Portugal: 'Portekiz', Netherlands: 'Hollanda', England: 'İngiltere', Germany: 'Almanya', Italy: 'İtalya', Belgium: 'Belçika', Scotland: 'İskoçya', Brazil: 'Brezilya', Argentina: 'Arjantin', USA: 'ABD', Mexico: 'Meksika', 'Saudi-Arabia': 'Suudi Arabistan', Norway: 'Norveç', Greece: 'Yunanistan', 'Czech-Republic': 'Çekya', Azerbaijan: 'Azerbaycan', Slovakia: 'Slovakya', Ukraine: 'Ukrayna', Austria: 'Avusturya',
  Croatia: 'Hırvatistan', Poland: 'Polonya', Israel: 'İsrail', Cyprus: 'Kıbrıs', Armenia: 'Ermenistan', Hungary: 'Macaristan', Bulgaria: 'Bulgaristan', Slovenia: 'Slovenya',
  Kazakhstan: 'Kazakistan', Romania: 'Romanya', Denmark: 'Danimarka', Switzerland: 'İsviçre', Andorra: 'Andorra', Gibraltar: 'Cebelitarık', Finland: 'Finlandiya',
  Georgia: 'Gürcistan', Serbia: 'Sırbistan', Latvia: 'Letonya', Bosnia: 'Bosna-Hersek', Sweden: 'İsveç', Albania: 'Arnavutluk', Lithuania: 'Litvanya', Moldova: 'Moldova',
  Ireland: 'İrlanda', 'Northern-Ireland': 'Kuzey İrlanda', Wales: 'Galler', Iceland: 'İzlanda', Malta: 'Malta', Luxembourg: 'Lüksemburg', Montenegro: 'Karadağ',
  Macedonia: 'Kuzey Makedonya', Kosovo: 'Kosova', Estonia: 'Estonya', Belarus: 'Belarus', 'Faroe-Islands': 'Faroe Adaları', 'San-Marino': 'San Marino' };
const ids = (rd(path.join(root, 'data', 'teams', 'ids.json')) || {}).t || {};
const adOf = {}; for (const [n, id] of Object.entries(ids)) if (!adOf[id]) adOf[id] = n;
// 15 Ara 2026: bultendeki ad (Rayo (İspanya), Excelsior (Hollanda)) kimlikle eslessin; yoksa sayfa takimi bulamiyordu
for (const m of (rd(path.join(root, 'data', 'fixtures', 'latest.json')) || {}).m || []) { if (m.hi && !adOf[m.hi]) adOf[m.hi] = m.h; if (m.ai && !adOf[m.ai]) adOf[m.ai] = m.a; }
const DIS = (rd(path.join(root, 'data', 'fixtures', 'dis-form.json')) || {}).t || {};
const TK = rd(path.join(EK, 'takim.json')) || {};

// lig -> tum bitmis maclar (sezonlar birlesik), takim adlari
const LIG = {};
for (const c of fs.existsSync(EK) ? fs.readdirSync(EK) : []) {
  const d = path.join(EK, c); if (!fs.statSync(d).isDirectory()) continue;
  const o = LIG[+c.slice(1)] = { m: [], tn: {}, ad: '' };
  for (const s of fs.readdirSync(d).sort()) {
    const j = rd(path.join(d, s, 'fixtures.json')); if (!j?.m) continue;
    Object.assign(o.tn, j.tn || {});
    if (j.ulke) o.ad = `${ULKE[j.ulke] || j.ulke.replace(/-/g, ' ')} · ${j.lad}`;
    for (const x of j.m) if (BITTI.has(x[6]) && x[4] != null && x[5] != null) o.m.push(x);
  }
  o.m.sort((a, b) => b[1].localeCompare(a[1]));
}
// data/api kupa/Avrupa maclari (guncel ve onceki sezon): [kod, satir]
const API = path.join(root, 'data', 'api'), KUP = [];
for (const c of fs.readdirSync(API)) {
  const d = path.join(API, c); if (!fs.statSync(d).isDirectory() || ['takim', 'oyuncu', 'milli'].includes(c)) continue;
  for (const s of ['2025', '2026']) { const j = rd(path.join(d, s, 'fixtures.json')); if (j?.m) for (const x of j.m) if (BITTI.has(x[6]) && x[4] != null && x[5] != null) KUP.push([c, x, j.tn || {}]); }
}
const out = { at: new Date().toISOString(), t: {}, id: {}, lt: {} };
// 15 Ara 2026: ek lig puan durumu (guncel sezon, bitmis maclardan hesap; istek yok). lt:{ligId:{ad, s, r:[[ad, O, G, B, M, A, Y, P]]}}
// grup: lig turu 'N' ya da '<grup> - N' (play-off/sampiyonluk/kume dusme turlari haric); ayni ligde birden cok grup (TR 2. Lig Beyaz/Kirmizi) ayri tablo
const grupOf = r => { r = String(r || ''); if (/play|champion|relegation|final|promotion/i.test(r)) return null; if (/^\d+$/.test(r)) return ''; const q = /^(.*?)\s*-+\s*\d+$/.exec(r); return q ? q[1].replace(/^Regular season$/i, '') : null; };
const ligTablo = (lid, tid, ad) => {
  const d = path.join(EK, 'L' + lid); if (!fs.existsSync(d)) return null;
  const s = fs.readdirSync(d).sort().pop(), j = rd(path.join(d, s, 'fixtures.json')); if (!j?.m) return null;
  const sy = {}; for (const x of j.m) if (x[2] === tid || x[3] === tid) { const g = grupOf(x[7]); if (g != null) sy[g] = (sy[g] || 0) + 1; }
  const grp = Object.keys(sy).sort((p, q) => sy[q] - sy[p])[0]; if (grp == null) return null;
  const key = lid + (grp ? '|' + grp : ''); if (out.lt[key] !== undefined) return out.lt[key] ? key : null; out.lt[key] = null;
  const T = {}, satir = k => T[k] || (T[k] = [ad(k), 0, 0, 0, 0, 0, 0, 0]);
  for (const x of j.m) {
    if (grupOf(x[7]) !== grp) continue; satir(x[2]); satir(x[3]);
    if (!BITTI.has(x[6]) || x[4] == null || x[5] == null) continue;
    const h = satir(x[2]), a = satir(x[3]), g1 = +x[4], g2 = +x[5];
    h[1]++; a[1]++; h[5] += g1; h[6] += g2; a[5] += g2; a[6] += g1;
    if (g1 > g2) { h[2]++; a[4]++; h[7] += 3; } else if (g1 < g2) { a[2]++; h[4]++; a[7] += 3; } else { h[3]++; a[3]++; h[7]++; a[7]++; }
  }
  const r = Object.values(T).sort((p, q) => q[7] - p[7] || (q[5] - q[6]) - (p[5] - p[6]) || q[5] - p[5] || p[0].localeCompare(q[0]));
  if (!r.some(x => x[1])) return null;
  out.lt[key] = { ad: LIG[lid].ad + (grp && !LIG[lid].ad.includes(grp) ? ' · ' + grp : ''), s: +s, r }; return key;
};
for (const [tid, v] of Object.entries(TK)) {
  const L = (v?.lig && LIG[v.lig]) || { m: [], tn: {}, ad: '' }; // ligi yok (amator kulup): yalniz kupa + dis-form maclari
  const id = +tid, ad = k => adOf[k] || L.tn[k] || String(k), n = ad(id);
  const m = L.m.filter(x => x[2] === id || x[3] === id).slice(0, 10).map(x => {
    for (const k of [x[2], x[3]]) out.id[ad(k)] = k;
    return { t: x[1], w: /^\d+$/.test(x[7]) ? +x[7] : null, h: ad(x[2]), a: ad(x[3]), x: +x[4], y: +x[5] };
  });
  const k = L.m.filter(x => x[2] === id || x[3] === id).slice(0, 20).map(x => ({ t: x[1], c: 'L' + v.lig, r: x[7], h: ad(x[2]), a: ad(x[3]), x: +x[4], y: +x[5] }));
  for (const [c, x, tn] of KUP) if (+x[2] === id || +x[3] === id) { const ad2 = q => adOf[q] || tn[q] || L.tn[q] || String(q); for (const q of [x[2], x[3]]) out.id[ad2(q)] = +q; k.push({ t: x[1], c, r: x[7], h: +x[2] === id ? n : ad2(x[2]), a: +x[3] === id ? n : ad2(x[3]), x: +x[4], y: +x[5] }); }
  const dz = DIS[n]; if (dz && Array.isArray(dz.m)) for (const x of dz.m) { const t = Date.parse(x.t); if (x.x == null || x.y == null || k.some(y => Math.abs(Date.parse(y.t) - t) < 864e5)) continue; k.push({ t: x.t, c: x.c, r: '', h: x.h, a: x.a, x: +x.x, y: +x.y }); }
  k.sort((p, q) => q.t.localeCompare(p.t)); k.length = Math.min(k.length, 20);
  if (m.length || k.length) out.t[n] = { id, lig: L.ad, m, k, ...((q => q ? { li: q } : {})(v?.lig && LIG[v.lig] ? ligTablo(v.lig, id, ad) : null)) };
}
for (const k in out.lt) if (!out.lt[k]) delete out.lt[k];
fs.writeFileSync(path.join(root, 'data', 'fixtures', 'ek-form.json'), JSON.stringify(out));
console.log('data/fixtures/ek-form.json:', Object.keys(out.t).length, 'takim');
