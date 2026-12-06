// Ek lig takimlarinin son lig maclari (7 Ara 2026; istek yok). Kaynak: data/ek-lig (tools/fetch-ek-lig.mjs).
// Mac sayfasi "Maclar" sekmesi, ligi sitede olmayan (ek lig) takim icin bunu gosterir. Lig sayfasi/tablosu YOK.
// Cikti: data/fixtures/ek-form.json { at, t:{ "<uygulama adi>": { id, lig, m:[{t,w,h,a,x,y}] (lig, en cok 10), k:[{t,c,r,h,a,x,y}] (tum yarismalar: lig L<id> + data/api kupalari, en cok 20) } }, id:{ ad: takimId } }  (yeniden eskiye)
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const EK = path.join(root, 'data', 'ek-lig');
const rd = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')); } catch { return null; } };
const BITTI = new Set(['FT', 'AET', 'PEN']);
const ULKE = { Norway: 'Norveç', Greece: 'Yunanistan', 'Czech-Republic': 'Çekya', Azerbaijan: 'Azerbaycan', Slovakia: 'Slovakya', Ukraine: 'Ukrayna', Austria: 'Avusturya',
  Croatia: 'Hırvatistan', Poland: 'Polonya', Israel: 'İsrail', Cyprus: 'Kıbrıs', Armenia: 'Ermenistan', Hungary: 'Macaristan', Bulgaria: 'Bulgaristan', Slovenia: 'Slovenya',
  Kazakhstan: 'Kazakistan', Romania: 'Romanya', Denmark: 'Danimarka', Switzerland: 'İsviçre', Andorra: 'Andorra', Gibraltar: 'Cebelitarık', Finland: 'Finlandiya',
  Georgia: 'Gürcistan', Serbia: 'Sırbistan', Latvia: 'Letonya', Bosnia: 'Bosna-Hersek', Sweden: 'İsveç', Albania: 'Arnavutluk', Lithuania: 'Litvanya', Moldova: 'Moldova',
  Ireland: 'İrlanda', 'Northern-Ireland': 'Kuzey İrlanda', Wales: 'Galler', Iceland: 'İzlanda', Malta: 'Malta', Luxembourg: 'Lüksemburg', Montenegro: 'Karadağ',
  Macedonia: 'Kuzey Makedonya', Kosovo: 'Kosova', Estonia: 'Estonya', Belarus: 'Belarus', 'Faroe-Islands': 'Faroe Adaları', 'San-Marino': 'San Marino' };
const ids = (rd(path.join(root, 'data', 'teams', 'ids.json')) || {}).t || {};
const adOf = {}; for (const [n, id] of Object.entries(ids)) if (!adOf[id]) adOf[id] = n;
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
const out = { at: new Date().toISOString(), t: {}, id: {} };
for (const [tid, v] of Object.entries(TK)) {
  const L = v?.lig && LIG[v.lig]; if (!L) continue;
  const id = +tid, ad = k => adOf[k] || L.tn[k] || String(k), n = ad(id);
  const m = L.m.filter(x => x[2] === id || x[3] === id).slice(0, 10).map(x => {
    for (const k of [x[2], x[3]]) out.id[ad(k)] = k;
    return { t: x[1], w: /^\d+$/.test(x[7]) ? +x[7] : null, h: ad(x[2]), a: ad(x[3]), x: +x[4], y: +x[5] };
  });
  const k = L.m.filter(x => x[2] === id || x[3] === id).slice(0, 20).map(x => ({ t: x[1], c: 'L' + v.lig, r: x[7], h: ad(x[2]), a: ad(x[3]), x: +x[4], y: +x[5] }));
  for (const [c, x, tn] of KUP) if (+x[2] === id || +x[3] === id) { const ad2 = q => adOf[q] || tn[q] || L.tn[q] || String(q); for (const q of [x[2], x[3]]) out.id[ad2(q)] = +q; k.push({ t: x[1], c, r: x[7], h: +x[2] === id ? n : ad2(x[2]), a: +x[3] === id ? n : ad2(x[3]), x: +x[4], y: +x[5] }); }
  k.sort((p, q) => q.t.localeCompare(p.t)); k.length = Math.min(k.length, 20);
  if (m.length) out.t[n] = { id, lig: L.ad, m, k };
}
fs.writeFileSync(path.join(root, 'data', 'fixtures', 'ek-form.json'), JSON.stringify(out));
console.log('data/fixtures/ek-form.json:', Object.keys(out.t).length, 'takim');
