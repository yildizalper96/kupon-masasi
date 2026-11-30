// Teknik direktor kimlikleri (2 Ara 2026): takim sayfasi kadro tablosundaki antrenor fotografi icin.
// Kaynak: API-Football /coachs?team=<id> (takim basina 1 istek). Cikti: data/teams/coaches.json { at, t: { takimId: { id, n, at } } }
// Fotograf adresi kimlikten kurulur: https://media.api-sports.io/football/coachs/<id>.png
// Kullanim: node tools/fetch-coaches.mjs [--max=400] [--days=7] [--reserve=1500]
//   Yalniz eksik ya da --days gunden eski kayitlar cekilir; kalan gunluk kota --reserve altina inince durur.
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..');
const arg = (k, d) => (process.argv.find(a => a.startsWith('--' + k + '='))?.split('=')[1]) ?? d;
const MAX = +arg('max', 400), DAYS = +arg('days', 7), RESERVE = +arg('reserve', 1500);
let KEY = process.env.API_FOOTBALL_KEY || '';
if (!KEY) { try { KEY = fs.readFileSync(path.join(root, '.env'), 'utf8').match(/API_FOOTBALL_KEY\s*=\s*["']?([^"'\r\n]+)/)[1]; } catch { } }
if (!KEY) { console.log('Anahtar yok'); process.exit(0); }
const HOST = 'https://v3.football.api-sports.io';
const api = async p => { const r = await fetch(HOST + p, { headers: { 'x-apisports-key': KEY } }); const j = await r.json(); const e = j.errors && (Array.isArray(j.errors) ? j.errors : Object.values(j.errors)); if (e && e.length) throw new Error(JSON.stringify(j.errors)); return j; };
const bekle = ms => new Promise(r => setTimeout(r, ms));

const st = (await api('/status')).response; const kalan = st.requests.limit_day - st.requests.current;
if (kalan <= RESERVE) { console.log('Kota yetersiz:', kalan); process.exit(0); }
const ids = JSON.parse(fs.readFileSync(path.join(root, 'data/teams/ids.json'), 'utf8')).t || {};
const f = path.join(root, 'data/teams/coaches.json');
const D = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { t: {} };
const now = Date.now(), eski = x => !x || now - Date.parse(x.at) > DAYS * 864e5;
const todo = [...new Set(Object.values(ids).map(Number))].filter(t => t > 0 && eski(D.t[t]));
let n = 0, yeni = 0, bos = 0;
for (const tid of todo) {
  if (n >= MAX || n >= kalan - RESERVE) break;
  try {
    const j = await api('/coachs?team=' + tid); n++;
    // guncel antrenor: kariyerinde bu takim acik (end bos) olan, en son baslayan
    const ad = (j.response || []).map(c => ({ c, k: (c.career || []).find(k => +k.team?.id === tid && !k.end) })).filter(x => x.k).sort((a, b) => Date.parse(b.k.start || 0) - Date.parse(a.k.start || 0))[0];
    if (ad) { D.t[tid] = { id: ad.c.id, n: ad.c.name, at: new Date().toISOString() }; yeni++; }
    else { D.t[tid] = { id: null, at: new Date().toISOString() }; bos++; }
  } catch (e) { console.log('HATA', tid, String(e.message).slice(0, 80)); break; }
  await bekle(230); // 300/dk siniri altinda
}
D.at = new Date().toISOString();
fs.writeFileSync(f, JSON.stringify(D));
console.log(`Istek: ${n}, antrenor: ${yeni}, bulunamayan: ${bos}, kalan is: ${Math.max(0, todo.length - n)}`);
