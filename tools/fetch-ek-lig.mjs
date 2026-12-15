// Ek ligler (7 Ara 2026; 15 Ara 2026 genisledi): bultendeki (Avrupa + yerel kupalar + latest.json) ligini takip etmedigimiz takimlar icin
// yapabilmesi kadar lig fiksturu cekilir. Sitede GOSTERILMEZ: data/ek-lig/ yayina girmez (build-site kopyalamaz), yalniz
// tools/model-guc.mjs okur. Istek: takim basina 1 (/leagues) + lig-sezon basina 1 (/fixtures).
// Kullanim: node tools/fetch-ek-lig.mjs [--gun=21] [--reserve=2000]
// Cikti: data/ek-lig/<L<ligId>>/<S>/fixtures.json { at, lig, ad, ulke, lad, tn:{takimId:ad}, m:[[id, tarihISO, evId, depId, evGol, depGol, durum, hafta]] }
//        data/ek-lig/takim.json { takimId: { lig, at } }  (takimin lig kaydi; tekrar sorulmaz)
import fs from 'node:fs';
import path from 'node:path';
import { pace } from './api-pace.mjs';

const root = path.resolve(import.meta.dirname, '..');
const arg = (k, d) => (process.argv.find(a => a.startsWith('--' + k + '='))?.split('=')[1]) ?? d;
const GUN = +arg('gun', 21), RESERVE = Math.max(+arg('reserve', 2000), 2000);
const envText = fs.existsSync(path.join(root, '.env')) ? fs.readFileSync(path.join(root, '.env'), 'utf8') : '';
const KEY = process.env.API_FOOTBALL_KEY || envText.match(/^\s*API_FOOTBALL_KEY\s*=\s*["']?([^"'\r\n]+)/m)?.[1];
if (!KEY) { console.error('HATA: API_FOOTBALL_KEY yok.'); process.exit(1); }
const HOST = 'https://v3.football.api-sports.io';
const API = path.join(root, 'data', 'api'), EK = path.join(root, 'data', 'ek-lig');
const LIG = new Set(['SL', 'TFF', 'PL', 'LL', 'SA', 'BL', 'L1', 'ERE', 'POR', 'BEL', 'SCO', 'KSA', 'BRA', 'ARG', 'MLS', 'MX']);
const rd = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')); } catch { return null; } };
const wr = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o)); fs.renameSync(f + '.tmp', f); };

let kalan = null, used = 0;
async function api(p) {
  if (kalan !== null && kalan - 1 <= RESERVE) throw new Error('kota yedegi: durdu (kalan ' + kalan + ')');
  await pace();
  const r = await fetch(HOST + p, { headers: { 'x-apisports-key': KEY } }); used++;
  const k = r.headers.get('x-ratelimit-requests-remaining'); if (k !== null && Number.isFinite(+k)) kalan = +k;
  const j = await r.json();
  if (j.errors && Object.keys(j.errors).length) throw new Error('API hatasi: ' + JSON.stringify(j.errors));
  return j;
}

// 1) takip edilen liglerin GUNCEL sezonunda (2026) oynayan takimlar (15 Ara 2026: 400 gun kurali kume dusen Girona/Tondela'yi izli sayiyordu)
const simdi = Date.now(), izli = new Set();
for (const c of LIG) {
  const j = rd(path.join(API, c, '2026', 'fixtures.json')); if (!j?.m) continue;
  for (const x of j.m) { izli.add(x[2]); izli.add(x[3]); }
}
// 2) yaklasan kupa maclarinda (Avrupa + yerel kupalar; 15 Ara 2026 kullanici istegi: Copa del Rey'de Zaragoza bos kaliyordu)
//    ve bultendeki (latest.json) tum kulup maclarinda izsiz takimlar
const KUPA = ['CL', 'EL', 'ECL', 'USC', 'FAC', 'EFL', 'CDR', 'CIT', 'DFB', 'CDF', 'TUK', 'KNV', 'TDP', 'BCP', 'SFA', 'CBR', 'CAR', 'ARSC', 'BRSC', 'MXCC', 'FRTC', 'ARTC', 'DESK', 'ENCS', 'ESSK', 'ITSK', 'NLSK', 'PTSK', 'SASK', 'TRSK'];
const MILLI = new Set(['UNL', 'WC', 'EURO', 'WCQE', 'EUROQ', 'COPA', 'WCQSA', 'FRI']);
const gerek = new Map();
for (const c of KUPA) for (const s of ['2025', '2026']) {
  const j = rd(path.join(API, c, s, 'fixtures.json')); if (!j?.m) continue;
  for (const x of j.m) {
    const t = Date.parse(x[1]); if (!(t > simdi - 864e5 && t < simdi + GUN * 864e5)) continue;
    for (const id of [x[2], x[3]]) if (id && !izli.has(id)) gerek.set(id, (j.tn && j.tn[id]) || id);
  }
}
{
  const L = rd(path.join(root, 'data', 'fixtures', 'latest.json'));
  for (const m of L?.m || []) {
    if (MILLI.has(m.c)) continue;
    const t = Date.parse(m.t); if (!(t > simdi - 864e5 && t < simdi + GUN * 864e5)) continue;
    if (m.hi && !izli.has(m.hi)) gerek.set(m.hi, m.h); if (m.ai && !izli.has(m.ai)) gerek.set(m.ai, m.a);
  }
}
console.log('izsiz takim:', gerek.size);
const TK = rd(path.join(EK, 'takim.json')) || {};
try {
  // 3) takimin ligi (kayitliysa tekrar sorulmaz)
  for (const [id, ad] of gerek) {
    const o = TK[id];
    if (o?.lig && o.s >= 2025) continue; // gecerli kayit
    if (o && !o.lig && o.v2 && simdi - Date.parse(o.at) < 7 * 864e5) continue; // ligi yok (amator), haftada bir yeniden sor
    // 15 Ara 2026: current=true bazi takimlarda eski sezonu (2020) donduruyordu -> once season=2026, yoksa 2025
    let ll = [];
    for (const Y of [2026, 2025]) {
      const j = await api(`/leagues?team=${id}&season=${Y}`);
      ll = (j.response || []).filter(r => r.league?.type === 'League').map(r => Object.assign(r, { _s: Y }));
      if (ll.length) break;
    }
    ll.sort((p, q) => /play-?off|promotion|relegation/i.test(p.league.name) - /play-?off|promotion|relegation/i.test(q.league.name)); // asil lig
    const l = ll[0];
    TK[id] = l ? { lig: l.league.id, ad: l.league.name, ulke: l.country?.name, s: l._s, at: new Date().toISOString(), v2: 1 } : { lig: null, at: new Date().toISOString(), v2: 1 };
    console.log(' ', ad, '->', TK[id].lig ? `${TK[id].ulke} ${TK[id].ad} (${TK[id].lig})` : 'lig yok');
  }
  wr(path.join(EK, 'takim.json'), TK);
  // 4) lig fiksturu: guncel + onceki sezon (bitmis onceki sezon bir kez cekilir; guncel 6 saatte bir)
  const ligler = new Map();
  for (const id of gerek.keys()) { const v = TK[id]; if (v?.lig && !ligler.has(v.lig)) ligler.set(v.lig, v); }
  for (const [lid, v] of ligler) for (const s of [v.s, v.s - 1]) {
    if (!s) continue;
    const f = path.join(EK, 'L' + lid, String(s), 'fixtures.json'), o = rd(f);
    if (o?.at && o.tn && (s < v.s ? true : simdi - Date.parse(o.at) < 6 * 3600e3)) continue;
    const j = await api(`/fixtures?league=${lid}&season=${s}`);
    const m = (j.response || []).map(x => [x.fixture.id, x.fixture.date, x.teams.home.id, x.teams.away.id, x.goals.home, x.goals.away, x.fixture.status.short,
      String(x.league.round || '').replace('Regular Season - ', '')]).sort((a, b) => a[1].localeCompare(b[1]));
    const tn = {}; (j.response || []).forEach(x => { tn[x.teams.home.id] = x.teams.home.name; tn[x.teams.away.id] = x.teams.away.name; });
    wr(f, { at: new Date().toISOString(), lig: lid, ad: `${v.ulke} ${v.ad}`, ulke: v.ulke, lad: v.ad, tn, m });
    console.log(`  L${lid} ${s} ${v.ulke} ${v.ad}: ${m.length} mac`);
  }
} catch (e) { wr(path.join(EK, 'takim.json'), TK); console.error(e.message); }
console.log('istek:', used, 'kalan kota:', kalan);
