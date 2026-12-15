// Lig oyuncu biyografisi (yalnizca API-Football; istek HARCAMAZ): data/api/<LIG>/2026/players.json -> data/players/foot-ad/<LIG>.json
// Anahtar "Takim|Ad" (data/players/api.json p[0] adi, kimlik p[10] ile eslenir). Alanlar: b dogum tarihi, n uyruk (Turkce), h boy (cm).
// Transfermarkt verisi olmayan ligler icin (15 Ara 2026: TFF 1. Lig). Kullanim: node tools/api-bio.mjs TFF [LIG ...]
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const rd = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const LIGLER = process.argv.slice(2).filter(x => /^[A-Z0-9]+$/.test(x));
if (!LIGLER.length) { console.error('lig kodu gerekli (ornek: TFF)'); process.exit(1); }
// ulke adlari: fetch-milli.mjs ve sl-doldur.mjs TR tablolari (dosya metninden; ice aktarim yan etkisi olmasin)
const TR = {};
for (const f of ['fetch-milli.mjs', 'sl-doldur.mjs']) {
  const s = fs.readFileSync(path.join(root, 'tools', f), 'utf8'), m = s.match(/const TR = (\{[\s\S]*?\n?\});/);
  if (m) Object.assign(TR, Function('return ' + m[1])());
}
Object.assign(TR, { 'Türkiye': 'Türkiye', Gambia: 'Gambiya', "Côte d'Ivoire": 'Fildişi Sahili', Syria: 'Suriye', Martinique: 'Martinik', 'Trinidad and Tobago': 'Trinidad ve Tobago' });
const pl = JSON.parse((rd(path.join(root, 'data', 'players', 'api.json')) || {}).pl || '{}');
for (const L of LIGLER) {
  const P = (rd(path.join(root, 'data', 'api', L, '2026', 'players.json')) || {}).p || [];
  const byId = new Map(P.map(x => [+x.id, x]));
  const f = path.join(root, 'data', 'players', 'foot-ad', L + '.json'), out = {}, yok = new Set();
  let n = 0;
  for (const [k, v] of Object.entries(pl)) {
    if (!k.startsWith(L + '|')) continue; const takim = k.slice(L.length + 1);
    for (const r of v.p || []) {
      const x = byId.get(+r[10]); if (!x) continue;
      const o = {}, u = x.uy || x.du;
      if (/^\d{4}-\d{2}-\d{2}$/.test(x.dt || '')) o.b = x.dt;
      if (u) { if (TR[u]) o.n = TR[u]; else yok.add(u); }
      const h = parseInt(x.boy, 10); if (h > 140 && h < 220) o.h = h;
      if (Object.keys(o).length) { out[takim + '|' + r[0]] = o; n++; }
    }
  }
  fs.writeFileSync(f, JSON.stringify(out));
  console.log(`${L}: ${n} oyuncu biyografisi`, yok.size ? 'ceviri yok: ' + [...yok].join(', ') : '');
}
