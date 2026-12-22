// Oyuncu istatistikleri YALNIZCA API-Football'dan (26 Kas 2026 kullanici karari: statz.ai/Transfermarkt istatistigi kullanilmaz). Istek YOK.
// Girdi : data/api/oyuncu/<takimId>.json (player-matches.mjs, mac mac kayit), data/api/<C>/2026/fixtures.json (biten maclar),
//         data/fixtures/details.json sq (API kadro: kimlik, mevki, forma no), data/teams/ids.json (uygulama takim adlari).
// Cikti : data/players/api.json { at, pl: JSON metin { "LIG|Takim": { src, at, kr, p:[[ad, mac, dk, gol, asist, sari, mevki, no, null, null, id]], m:[], e:{C:n} } } }
//   PS (app.js) ile ayni bicim. e: takimin bu yarismada biten ama oyuncu verisi olmayan mac sayisi (bu maclar sayilmadi; veri uydurulmaz).
//   Kaleci "gol yemeden"/"yedigi gol" API'de oyuncu bazinda yok: null (arayuzde "–").
//   Bu takimin kadrosunda (sq) olmayip BASKA takimin kadrosunda olan oyuncu ayrilmistir: p'ye alinmaz; bu sezon oynadiysa ay:[[ad, mac, dk, gol, asist, sari, id]] (oyuncu sayfasinda eski takim karti).
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const API = path.join(root, 'data', 'api');
const SEZON = 2026;
const rd = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const BITTI = new Set(['FT', 'AET', 'PEN']);
const LIGLER = ['SL', 'TFF', 'PL', 'LL', 'SA', 'BL', 'L1', 'ERE', 'POR', 'BEL', 'SCO', 'KSA', 'BRA', 'ARG', 'MLS', 'MX'];
const MILLI = new Set(['UNL', 'WC', 'EURO', 'WCQE', 'EUROQ', 'COPA', 'WCQSA', 'FRI']), MILLI_BAS = SEZON + '-07-01';

const ids = (rd(path.join(root, 'data', 'teams', 'ids.json')) || {}).t || {};
const UAD = {}; Object.entries(ids).forEach(([n, id]) => { if (!UAD[id]) UAD[id] = n; });
const sq = (rd(path.join(root, 'data', 'fixtures', 'details.json')) || {}).sq || {};
const sqTk = new Map(); Object.entries(sq).forEach(([t, v]) => (v.p || []).forEach(x => (sqTk.get(x.id) || sqTk.set(x.id, new Set()).get(x.id)).add(+t)));

// takim -> yarisma -> biten mac kimlikleri
const fin = {}, lig = {};
for (const c of fs.readdirSync(API).filter(d => /^[A-Z][A-Z0-9]*$/.test(d))) {
  const fx = rd(path.join(API, c, String(SEZON), 'fixtures.json')); if (!fx) continue;
  for (const x of fx.m || []) {
    if (LIGLER.includes(c)) { lig[x[2]] = lig[x[2]] || c; lig[x[3]] = lig[x[3]] || c; }
    if (!BITTI.has(x[6]) || (MILLI.has(c) && String(x[1]) < MILLI_BAS)) continue;
    for (const t of [x[2], x[3]]) ((fin[t] = fin[t] || {})[c] = fin[t][c] || []).push(String(x[0]));
  }
}

// iki takimin kadrosunda birden gorunen oyuncu (API kadro listesi gecikmeli): son maci hangi takimdaysa orada; digerinde ayrilan sayilir
const sonMac = new Map(); // id -> [tid, tarih]
for (const f of fs.readdirSync(path.join(API, 'oyuncu')).filter(x => /^\d+\.json$/.test(x))) {
  const tid = +f.replace('.json', ''), j = rd(path.join(API, 'oyuncu', f)); if (!j || !j.p) continue;
  for (const [id, [, rows]] of Object.entries(j.p)) for (const r of rows) { const b = (j.m || {})[r[0]]; if (!b || MILLI.has(b[0])) continue; const s = sonMac.get(+id); if (!s || String(b[1]) > s[1]) sonMac.set(+id, [tid, String(b[1])]); }
}
const asil = id => { const s = sonMac.get(id), l = [...(sqTk.get(id) || [])];
  if (s && (!l.length || l.includes(s[0]))) return s[0];
  return l.length > 1 ? l.sort((a, b) => String(sq[b].at || '').localeCompare(String(sq[a].at || '')))[0] : (s ? s[0] : null); }; // son maci yoksa en yeni cekilmis kadro
const MV = { Goalkeeper: 'K', Defender: 'D', Midfielder: 'O', Attacker: 'F' };
const LP = {}; const ligP = L => LP[L] || (LP[L] = new Map(((rd(path.join(API, L, String(SEZON), 'players.json')) || {}).p || []).map(x => [+x.id, x]))); // lig oyuncu listesi: kadroda olmayan oyuncunun mevki/forma yedegi
const nrm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').toLowerCase().replace(/[^a-z .]/g, '').trim();
const ayni = (a, b) => { const x = nrm(a).split(/[ .]+/).filter(Boolean), y = nrm(b).split(/[ .]+/).filter(Boolean); return x.length && y.length && x[x.length - 1] === y[y.length - 1] && x[0][0] === y[0][0] && (x[0].length === 1 || y[0].length === 1 || x[0] === y[0]); };
const out = {}; let n = 0, oy = 0;
const gun = t => t ? new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
// 22 Ara 2026: API bazi oyuncularin adini bos (null) donduruyor; adsiz kayit yazilmaz (sitede oyuncu aramasi cokuyordu)
const adsizSil = p => { for (let i = p.length; i--;) if (!p[i][0]) p.splice(i, 1); };
for (const f of fs.readdirSync(path.join(API, 'oyuncu')).filter(x => /^\d+\.json$/.test(x))) {
  const tid = +f.replace('.json', ''), j = rd(path.join(API, 'oyuncu', f)); if (!j || !j.p) continue;
  const ad = UAD[tid]; if (!ad) continue; // sitede olmayan takim
  const F = fin[tid] || {}, cs = Object.keys(F);
  if (cs.length && cs.every(c => MILLI.has(c))) continue; // milli takim: oyuncu sayfasinda ayri kart
  const enCok = cs.filter(c => !MILLI.has(c)).sort((a, b) => F[b].length - F[a].length)[0];
  const L = lig[tid] || enCok; if (!L) continue;
  const S = sq[tid] && Array.isArray(sq[tid].p) && sq[tid].p.length ? sq[tid].p : null;
  const sqId = new Map((S || []).map(x => [x.id, x]));
  const kulupMac = new Set(Object.keys(j.m || {}).filter(fid => !MILLI.has(j.m[fid][0])));
  const p = [], ay = [], gor = new Set();
  for (const [id, [isim, rows]] of Object.entries(j.p)) {
    const r = rows.filter(x => kulupMac.has(String(x[0])));
    if ((S && !sqId.has(+id) && [...(sqTk.get(+id) || [])].some(t => t !== tid)) || (asil(+id) && asil(+id) !== tid && (!sqTk.has(+id) || sqTk.get(+id).has(asil(+id))))) { if (r.length) ay.push([isim, r.length, r.reduce((s, x) => s + (+x[1] || 0), 0), r.reduce((s, x) => s + (+x[3] || 0), 0), r.reduce((s, x) => s + (+x[4] || 0), 0), r.reduce((s, x) => s + (+x[5] || 0), 0), +id]); continue; } // takimdan ayrilmis: ay listesi (oyuncu sayfasinda eski takim karti)
    let k = sqId.get(+id);
    // 15 Ara 2026: API ayni oyuncuya iki kimlik verebiliyor (Bursaspor: Kerem Matışlı 436385 maclarda, K. Matisli 620055 kadroda); kadroda kimligi yoksa bas harf+soyadi esit tek kadro kaydi bu oyuncu sayilir
    if (!k && S) { const c = S.filter(x => !j.p[x.id] && ayni(x.n, isim)); if (c.length === 1) { k = c[0]; gor.add(k.id); } }
    if (!k) { const lp = ligP(L).get(+id), s = lp && ((lp.s || []).find(x => x.tid === tid) || (lp.s || [])[0]); k = s ? { p: MV[s.mv] || '', no: s.no || 0 } : {}; }
    p.push([isim, r.length, r.reduce((s, x) => s + (+x[1] || 0), 0), r.reduce((s, x) => s + (+x[3] || 0), 0), r.reduce((s, x) => s + (+x[4] || 0), 0), r.reduce((s, x) => s + (+x[5] || 0), 0), k.p || '', k.no || 0, null, null, +id]);
    gor.add(+id);
  }
  for (const x of S || []) if (!gor.has(x.id) && !(asil(x.id) && asil(x.id) !== tid && sqTk.get(x.id).has(asil(x.id)))) p.push([x.n, 0, 0, 0, 0, 0, x.p || '', x.no || 0, null, null, x.id]); // kadroda, bu sezon oynamamis
  adsizSil(p); p.sort((a, b) => b[2] - a[2]);
  const e = {}; for (const c of cs) { if (MILLI.has(c)) continue; const k = F[c].filter(fid => !(j.m || {})[fid]).length; if (k) e[c] = k; }
  const top = cs.filter(c => !MILLI.has(c)).reduce((s, c) => s + F[c].length, 0), eks = Object.values(e).reduce((s, v) => s + v, 0);
  out[L + '|' + ad] = { src: `API-Football (${SEZON}/${String(SEZON + 1).slice(2)}, tüm yarışmalar, ${top - eks} maç${eks ? `; ${eks} maçın oyuncu verisi yok` : ''})`, at: gun(j.at), kr: 'yok', p, m: [], e, ...(ay.length ? { ay } : {}) };
  n++; oy += p.length;
}
// 15 Ara 2026: izsiz takimlar (ligi sitede yok): tools/ek-oyuncu.mjs sezon toplamlari (data/ek-lig/oyuncu/<id>.json), anahtar "L<ligId>|<ad>"
{
  const EKD = path.join(root, 'data', 'ek-lig'), ekf = rd(path.join(root, 'data', 'fixtures', 'ek-form.json')) || {}, TK = rd(path.join(EKD, 'takim.json')) || {};
  const adI = {}; Object.entries(ekf.t || {}).forEach(([a, v]) => { adI[v.id] = a; });
  const var_ = new Set(Object.keys(out).map(k => k.slice(k.indexOf('|') + 1)));
  const d = path.join(EKD, 'oyuncu');
  for (const f of fs.existsSync(d) ? fs.readdirSync(d).filter(x => /^\d+\.json$/.test(x)) : []) {
    const tid = +f.replace('.json', ''), j = rd(path.join(d, f)), ad = UAD[tid] || adI[tid], lg = TK[tid]?.lig;
    if (!j?.p || !j.p.length || !ad || var_.has(ad)) continue;
    const S = sq[tid] && Array.isArray(sq[tid].p) ? sq[tid].p : [], sqId = new Map(S.map(x => [x.id, x])), gor = new Set();
    const p = j.p.filter(x => x[2] > 0 || sqId.has(x[0])).map(x => { gor.add(x[0]); const k = sqId.get(x[0]) || {}; return [x[1] || k.n, x[2], x[3], x[4], x[5], x[6], k.p || x[7] || '', k.no || x[8] || 0, null, null, x[0]]; });
    for (const x of S) if (!gor.has(x.id)) p.push([x.n, 0, 0, 0, 0, 0, x.p || '', x.no || 0, null, null, x.id]);
    adsizSil(p); p.sort((a, b) => b[2] - a[2]);
    out[(lg ? 'L' + lg : 'EK') + '|' + ad] = { src: `API-Football (${j.s}/${String(j.s + 1).slice(2)}, ${String(j.kay || '').startsWith('mac:') ? j.kay.slice(4) + ' maçın olay ve kadrolarından' : 'tüm yarışmalar, sezon toplamı'})`, at: gun(j.at), kr: 'yok', p, m: [], e: {} };
    n++; oy += p.length;
  }
}
const dosya = path.join(root, 'data', 'players', 'api.json');
const eski = rd(dosya), pl = JSON.stringify(out);
if (eski && eski.pl === pl) console.log(`API oyuncu listesi degismedi (${n} takim)`);
else { fs.writeFileSync(dosya + '.tmp', JSON.stringify({ at: new Date().toISOString(), pl })); fs.renameSync(dosya + '.tmp', dosya); console.log(`API oyuncu listesi: ${n} takim, ${oy} oyuncu`); }
