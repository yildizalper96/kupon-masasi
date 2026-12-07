// Milli takim turnuva gecmisi + gol dakikalari + Euro 2028 elemeleri kurasi (8 Ara 2026, kullanici istegi). API istegi HARCAMAZ.
// Kaynak: data/api/<UNL|WC|EURO|WCQE|EUROQ|COPA|WCQSA|FRI>/<sezon>/{fixtures,standings}.json ve m-YYYY-MM.json (mac olaylari; fetch-history).
// Euro 2028 elemeleri gruplari: UEFA kurasi (6 Ara 2026, Belfast). API'de 960 numarali turnuvanin yeni sezonu yokken gosterilir;
// API fikstur/puan durumunu yayinlayinca fetch-milli.mjs onu tb'ye ekler ve istemci kura kartini gizler.
// Kullanim: node tools/milli-gecmis.mjs
// Cikti   : data/api/milli/g/<id>.json { at, id, ht:[{c,s,gr,r,pl,w,d,l,f,a,p,ds,son,m:[[fid,tISO,ev,dep,evG,depG,durum,tur]]}],
//                                        gd:{n, a:[6], y:[6]} (0-15..76-90+ dilimlerinde atilan/yenilen; son 2 yil, olay verisi olan maclar),
//                                        oz:{n,w,d,l,f,a,cs,fts} (son 2 yil resmi+hazirlik) }
//           data/api/milli/euro2028.json { at, kaynak, bas, gr:{A:[id|"Ad1/Ad2 galibi"...]} }
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const API = path.join(root, 'data', 'api');
const OUT = path.join(API, 'milli');
const rd = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const wr = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o)); fs.renameSync(f + '.tmp', f); };
const KODLAR = ['EUROQ', 'EURO', 'WCQE', 'WC', 'UNL', 'COPA', 'WCQSA', 'FRI'];
const BITTI = new Set(['FT', 'AET', 'PEN', 'AWD', 'WO']);

const ix = rd(path.join(OUT, 'index.json'));
if (!ix || !ix.t) { console.error('milli/index.json yok'); process.exit(1); }
const AD = ix.t; // id -> Turkce ad
const takimlar = Object.keys(AD).map(Number);

// ---- Euro 2028 elemeleri kurasi (UEFA, 6 Ara 2026). Uluslar Ligi ceyrek final eslesmeleri Mart 2027'de belli olacak. ----
const G = (a, b, k) => `${AD[a]}/${AD[b]} ${k}`;
const E28 = {
  A: [G(9, 2, 'galibi'), 770, 24, 1098],
  B: [G(9, 2, 'mağlubu'), 776, 1105, 1094],
  C: [G(1118, 27, 'galibi'), 1091, 18, 1103],
  D: [G(1090, 10, 'mağlubu'), 14, 1116, 1101],
  E: [G(1090, 10, 'galibi'), 5, 774, 1100],
  F: [G(1, 25, 'galibi'), 767, 1104, 1106],
  G: [G(1118, 27, 'mağlubu'), 771, 1109, 1102, 1097],
  H: [1117, 769, 772, 1095, 1107],
  I: [G(1, 25, 'mağlubu'), 777, 773, 1115, 1096],
  J: [21, 15, 1108, 1092, 1112],
  K: [768, 1113, 778, 1099, 1110],
  L: [3, 775, 1111, 1114, 1093],
};
// Uluslar Ligi ceyrek finalindeki takimlar: hangi iki gruptan birine gidecekleri
const UNLQF = { 9: ['A', 'B'], 2: ['A', 'B'], 1118: ['C', 'G'], 27: ['C', 'G'], 1090: ['E', 'D'], 10: ['E', 'D'], 1: ['F', 'I'], 25: ['F', 'I'] };
wr(path.join(OUT, 'euro2028.json'), { at: new Date().toISOString(), kaynak: 'UEFA kurası, 6 Aralık 2026', bas: '2027-03-26', bit: '2027-11-17', po: '2028-03-23', gr: E28, qf: UNLQF });

// ---- turnuva verisi ----
const sezonlar = c => { try { return fs.readdirSync(path.join(API, c)).filter(s => /^\d{4}$/.test(s)).sort().reverse(); } catch { return []; } };
const olay = {}; // fid -> ev (m-*.json)
const mx = {}; // fid -> mac kaydi (pl: oyuncu, lu: ilk 11)
const maclar = []; // {c,s,r}
const tablo = {}; // c|s -> rows
for (const c of KODLAR) for (const s of sezonlar(c)) {
  const d = path.join(API, c, s);
  const fx = rd(path.join(d, 'fixtures.json')); if (!fx || !fx.m || !fx.m.length) continue;
  const tn = fx.tn || {};
  const st = rd(path.join(d, 'standings.json'));
  if (st && st.rows) tablo[c + '|' + s] = st.rows;
  const adx = id => AD[id] || tn[id] || (st && st.rows && (st.rows.find(r => r.tid === id) || {}).n) || String(id);
  for (const r of fx.m) maclar.push({ c, s: +s, r, ev: adx(r[2]), dep: adx(r[3]) });
  for (const f of fs.readdirSync(d)) if (/^m-\d{4}-\d{2}\.json$/.test(f)) { const j = rd(path.join(d, f)); if (j && j.m) for (const [k, v] of Object.entries(j.m)) if (v) { if (v.ev) olay[k] = v.ev; mx[k] = v; } }
}
const sinir = Date.now() - 2 * 365.25 * 864e5;
const dilim = dk => dk <= 15 ? 0 : dk <= 30 ? 1 : dk <= 45 ? 2 : dk <= 60 ? 3 : dk <= 75 ? 4 : 5;

let yaz = 0;
for (const id of takimlar) {
  const benim = maclar.filter(x => x.r[2] === id || x.r[3] === id);
  const ht = [];
  const grp = new Map();
  for (const x of benim) { const k = x.c + '|' + x.s; if (!grp.has(k)) grp.set(k, []); grp.get(k).push(x); }
  for (const [k, l] of grp) {
    const [c, s] = k.split('|');
    l.sort((a, b) => Date.parse(a.r[1]) - Date.parse(b.r[1]));
    const bit = l.filter(x => BITTI.has(x.r[6]) && x.r[4] != null);
    if (!bit.length && c === 'FRI') continue;
    const rec = { c, s: +s, pl: 0, w: 0, d: 0, l: 0, f: 0, a: 0 };
    for (const x of bit) { const H = x.r[2] === id, g = H ? x.r[4] : x.r[5], y = H ? x.r[5] : x.r[4]; rec.pl++; rec.f += g; rec.a += y; if (g > y) rec.w++; else if (g === y) rec.d++; else rec.l++; }
    const row = (tablo[k] || []).find(r => r.tid === id);
    if (row) Object.assign(rec, { gr: row.gr || '', r: row.r, p: row.p, ds: row.ds || '', gpl: row.pl, gw: row.w, gd: row.d, gl: row.l, gf: row.f, ga: row.a });
    const son = bit.length ? bit[bit.length - 1].r[7] : '';
    rec.son = son;
    rec.m = l.map(x => [x.r[0], x.r[1], x.ev, x.dep, x.r[4], x.r[5], x.r[6], x.r[7]]);
    ht.push(rec);
  }
  // en yeni once; ayni yilda resmi turnuva hazirliktan once
  const sira = c => KODLAR.indexOf(c);
  ht.sort((a, b) => (Date.parse(b.m[b.m.length - 1][1]) - Date.parse(a.m[a.m.length - 1][1])) || sira(a.c) - sira(b.c));
  // gol dakikalari + ozet (son 2 yil)
  const gd = { n: 0, a: [0, 0, 0, 0, 0, 0], y: [0, 0, 0, 0, 0, 0] }, oz = { n: 0, w: 0, d: 0, l: 0, f: 0, a: 0, cs: 0, fts: 0 };
  for (const x of benim) {
    if (!BITTI.has(x.r[6]) || x.r[4] == null || Date.parse(x.r[1]) < sinir) continue;
    const H = x.r[2] === id, g = H ? x.r[4] : x.r[5], y = H ? x.r[5] : x.r[4], rk = H ? x.r[3] : x.r[2];
    oz.n++; oz.f += g; oz.a += y; if (g > y) oz.w++; else if (g === y) oz.d++; else oz.l++; if (!y) oz.cs++; if (!g) oz.fts++;
    const ev = olay[x.r[0]]; if (!ev) continue;
    const gol = ev.filter(e => e[3] === 'G' && !/missed/i.test(String(e[4] || '')) && (e[0] || 0) <= 120);
    // kendi kale golu: olay takimi kurali skordan dogrulanir (iki kural da tutmazsa mac atlanir)
    const say = kural => { let b = 0, k = 0; for (const e of gol) { const og = /own/i.test(String(e[4] || '')), t = og && kural ? (e[2] === id ? rk : id) : e[2]; if (t === id) b++; else k++; } return [b, k]; };
    const ok = kural => { const [b, k] = say(kural); return b === g && k === y; };
    const kural = ok(true) ? true : ok(false) ? false : null; if (kural === null) continue;
    gd.n++;
    for (const e of gol) { const dk = e[0] || 0; if (dk > 90) continue; const og = /own/i.test(String(e[4] || '')), t = og && kural ? (e[2] === id ? rk : id) : e[2]; (t === id ? gd.a : gd.y)[dilim(dk)]++; }
  }
  // mac basi oyuncu verisinden sezon istatistigi (API /players eksik dondugunde istemci tamamlar) + dizilisler + son ilk 11
  const SZ = Math.max(...benim.filter(x => x.c !== 'FRI').map(x => x.s), 0);
  const st = {}, dz = {}; let lu = null, luT = 0;
  for (const x of benim) {
    const v = mx[x.r[0]]; if (!v) continue;
    const t = Date.parse(x.r[1]);
    const L = v.lu && v.lu[id];
    if (L && L[0]) { if (t >= sinir) dz[L[0]] = (dz[L[0]] || 0) + 1; if (t > luT) { luT = t; lu = { fid: x.r[0], t: x.r[1], c: x.c, ev: x.ev, dep: x.dep, evG: x.r[4], depG: x.r[5], diz: L[0], co: L[1] || '', xi: L[2] || [] }; } }
    if (x.s !== SZ || !v.pl || !v.pl[id]) continue;
    for (const p of v.pl[id]) {
      const [pid, ad, dk, pu, gol, as, sa, ki] = p, yd = p[p.length - 1];
      if (!pid || !(dk > 0)) continue;
      const s = st[pid] || (st[pid] = [ad, 0, 0, 0, 0, 0, 0, 0, 0, '', 0]);
      s[1]++; if (!yd) s[2]++; s[3] += dk; s[4] += gol || 0; s[5] += as || 0; s[6] += sa || 0; s[7] += ki || 0; if (pu) { s[8] += +pu; s[10]++; }
    }
  }
  for (const s of Object.values(st)) { s[8] = s[10] ? Math.round(s[8] / s[10] * 100) / 100 : null; s.length = 10; }
  const diz = Object.entries(dz).sort((a, b) => b[1] - a[1]);
  // mac olayi dosyalari (m-*.json) yalniz yerelde: yoksa onceki gol dakikasi/oyuncu/dizilis verisi korunur
  const f = path.join(OUT, 'g', id + '.json'), es = !Object.keys(mx).length && rd(f);
  const o = es ? { gd: es.gd, sz: es.sz, st: es.st, diz: es.diz, lu: es.lu } : { gd, sz: SZ, st, diz, lu };
  wr(f, { at: new Date().toISOString(), id, ht, oz, ...o });
  yaz++;
}
console.log(`milli-gecmis: ${yaz} takim yazildi, ${maclar.length} mac, ${Object.keys(olay).length} mac olayi.`);
