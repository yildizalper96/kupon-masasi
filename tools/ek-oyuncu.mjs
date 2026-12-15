// Izsiz takim oyuncu istatistikleri (15 Ara 2026, kullanici: "bos ekran asla"). Yalniz API-Football.
// Bultende (latest.json, 21 gun) maci olan ve ek-lig kaydi olan (ligi sitede olmayan) takimlar icin /players?team&season (sayfali, 20/sayfa).
// Cikti: data/ek-lig/oyuncu/<takimId>.json { at, s, p:[[id, ad, mac, dk, gol, asist, sari, mevki, no]] } (tum kulup yarismalari toplami)
// api-players.mjs bunu "L<ligId>|<ad>" anahtariyla data/players/api.json'a ekler. Onbellek 24 saat.
// Kullanim: node tools/ek-oyuncu.mjs [--gun=21] [--reserve=2000] [--max=400]
import fs from 'node:fs';
import path from 'node:path';
import { pace } from './api-pace.mjs';

const root = path.resolve(import.meta.dirname, '..');
const arg = (k, d) => (process.argv.find(a => a.startsWith('--' + k + '='))?.split('=')[1]) ?? d;
const GUN = +arg('gun', 21), RESERVE = Math.max(+arg('reserve', 2000), 1500), MAX = +arg('max', 400);
const envText = fs.existsSync(path.join(root, '.env')) ? fs.readFileSync(path.join(root, '.env'), 'utf8') : '';
const KEY = process.env.API_FOOTBALL_KEY || envText.match(/^\s*API_FOOTBALL_KEY\s*=\s*["']?([^"'\r\n]+)/m)?.[1];
if (!KEY) { console.error('HATA: API_FOOTBALL_KEY yok.'); process.exit(1); }
const HOST = 'https://v3.football.api-sports.io';
const EK = path.join(root, 'data', 'ek-lig'), OUT = path.join(EK, 'oyuncu'), API = path.join(root, 'data', 'api');
const BITTI = new Set(['FT', 'AET', 'PEN']);
const rd = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, '')); } catch { return null; } };
const wr = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o)); fs.renameSync(f + '.tmp', f); };
const POS = { Goalkeeper: 'Kaleci', Defender: 'Defans', Midfielder: 'Orta saha', Attacker: 'Forvet' };
const MILLI = new Set(['UNL', 'WC', 'EURO', 'WCQE', 'EUROQ', 'COPA', 'WCQSA', 'FRI']);

let kalan = null, used = 0;
async function api(p) {
  if (kalan !== null && kalan - 1 <= RESERVE) throw new Error('kota yedegi: durdu (kalan ' + kalan + ')');
  if (used >= MAX) throw new Error('istek siniri: ' + MAX);
  await pace();
  const r = await fetch(HOST + p, { headers: { 'x-apisports-key': KEY } }); used++;
  const k = r.headers.get('x-ratelimit-requests-remaining'); if (k !== null && Number.isFinite(+k)) kalan = +k;
  const j = await r.json();
  if (j.errors && Object.keys(j.errors).length) throw new Error('API hatasi: ' + JSON.stringify(j.errors));
  return j;
}

const TK = rd(path.join(EK, 'takim.json')) || {}, simdi = Date.now(), gerek = new Map();
for (const m of rd(path.join(root, 'data', 'fixtures', 'latest.json'))?.m || []) {
  if (MILLI.has(m.c)) continue; const t = Date.parse(m.t); if (!(t > simdi - 864e5 && t < simdi + GUN * 864e5)) continue;
  for (const [id, n] of [[m.hi, m.h], [m.ai, m.a]]) if (id && TK[id]) gerek.set(id, n); // ligi olmayan (amator) takim da: kupa maclarindan
}
// kupa fiksturlerindeki izsiz takimlar (latest.json'a henuz girmemis olabilir)
for (const id of Object.keys(TK)) if (TK[id]?.lig && TK[id].s && Date.parse(TK[id].at) > simdi - GUN * 864e5 && !gerek.has(+id)) gerek.set(+id, String(id));
console.log('ek oyuncu: aday takim', gerek.size);
let yeni = 0;
try {
  for (const [id, n] of gerek) {
    const f = path.join(OUT, id + '.json'), o = rd(f), S = TK[id].s || 2026;
    if (o?.at && o.s === S && simdi - Date.parse(o.at) < 24 * 3600e3) continue;
    const P = new Map();
    for (let page = 1, son = 1; page <= son && page <= 6; page++) {
      const j = await api(`/players?team=${id}&season=${S}&page=${page}`); son = j.paging?.total || 1;
      for (const x of j.response || []) {
        const pl = x.player || {}; let r = P.get(pl.id);
        if (!r) { r = [pl.id, pl.name, 0, 0, 0, 0, 0, '', 0]; P.set(pl.id, r); }
        for (const s of x.statistics || []) {
          if (+s.team?.id !== +id) continue; // ayni sezon baska takimdaki istatistik sayilmaz
          const g = s.games || {};
          r[2] += +g.appearences || 0; r[3] += +g.minutes || 0; r[4] += +s.goals?.total || 0; r[5] += +s.goals?.assists || 0; r[6] += +s.cards?.yellow || 0;
          if (!r[7] && g.position) r[7] = POS[g.position] || ''; if (!r[8] && g.number) r[8] = +g.number;
        }
      }
    }
    // ligde oyuncu istatistigi kapsami yoksa (ör. Primera RFEF): biten maclarin olay + kadrolarindan hesap (/fixtures?ids=, 20 mac/istek)
    let kay = 'sezon', fx = o?.fx || {};
    if (!P.size || ![...P.values()].some(r => r[2] > 0)) {
      kay = 'mac'; P.clear();
      const fids = [];
      const gor = new Set(), ekle = (x) => { if (gor.has(String(x[0]))) return; gor.add(String(x[0])); if (BITTI.has(x[6]) && (+x[2] === +id || +x[3] === +id)) fids.push(String(x[0])); };
      if (TK[id].lig) { const j = rd(path.join(EK, 'L' + TK[id].lig, String(S), 'fixtures.json')); (j?.m || []).forEach(ekle); }
      for (const c of fs.readdirSync(API)) { if (MILLI.has(c)) continue; for (const Y of new Set([String(S), '2026'])) { const j = rd(path.join(API, c, Y, 'fixtures.json')); (j?.m || []).forEach(ekle); } } // ligin 2026 sezonu yoksa bile bu sezonun kupa maclari
      const eksik = fids.filter(k => !fx[k]);
      for (let i = 0; i < eksik.length; i += 20) {
        const j = await api('/fixtures?ids=' + eksik.slice(i, i + 20).join('-'));
        for (const x of j.response || []) {
          const lu = (x.lineups || []).find(l => +l.team?.id === +id); if (!lu) continue;
          const bit = (x.fixture?.status?.elapsed > 90 ? 120 : 90), R = {};
          const al = (pid, ad) => R[pid] || (R[pid] = [pid, ad, 0, 0, 0, 0, 0]);
          (lu.startXI || []).forEach(q => { const r = al(q.player.id, q.player.name); r[2] = bit; r.b = 0; });
          for (const e of x.events || []) {
            if (+e.team?.id !== +id) continue; const dk = (+e.time?.elapsed || 0) + 0;
            if (e.type === 'subst') { // API: player = cikan, assist = giren
              if (e.player?.id && R[e.player.id]) R[e.player.id][2] = Math.max(0, dk - (R[e.player.id].b || 0));
              if (e.assist?.id) { const r = al(e.assist.id, e.assist.name); r.b = dk; r[2] = Math.max(1, bit - dk); }
            } else if (e.type === 'Goal' && e.detail !== 'Own Goal' && e.detail !== 'Missed Penalty') {
              if (e.player?.id) al(e.player.id, e.player.name)[3]++; if (e.assist?.id) al(e.assist.id, e.assist.name)[4]++;
            } else if (e.type === 'Card' && /Yellow/.test(e.detail || '') && e.player?.id) al(e.player.id, e.player.name)[5]++;
          }
          fx[x.fixture.id] = Object.values(R).map(r => r.slice(0, 7));
        }
      }
      for (const k of fids) for (const r of fx[k] || []) {
        let p = P.get(r[0]); if (!p) { p = [r[0], r[1], 0, 0, 0, 0, 0, '', 0]; P.set(r[0], p); }
        if (r[2] > 0 || r[3] || r[4] || r[5]) { p[2]++; p[3] += r[2]; p[4] += r[3]; p[5] += r[4]; p[6] += r[5]; }
      }
      for (const k of Object.keys(fx)) if (!fids.includes(k)) delete fx[k];
      kay = fids.length ? 'mac:' + Object.keys(fx).length : 'yok';
    }
    wr(f, { at: new Date().toISOString(), s: S, kay, p: [...P.values()], ...(kay.startsWith('mac') ? { fx } : {}) }); yeni++;
    console.log(' ', n, S, P.size, 'oyuncu', kay);
  }
} catch (e) { console.error(e.message); }
console.log(`ek oyuncu: ${yeni} takim guncellendi, ${used} istek, kalan kota ${kalan}`);
