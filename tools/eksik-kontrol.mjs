// Otomatik veri denetimi (23 Ara 2026): kullanici fark etmeden once eksik maci bulur. Istek yok.
// Bakilan: 48 saat icindeki ve son 3 gunde biten maclar -> saha (iki takimin 11'i), biten macta olay/skor, olasilik, olasilik-piyasa celiskisi.
// Yeni sorun varsa cikis kodu 1 (bulutta ayri is; GitHub basarisiz isi e-postayla bildirir). Ayni sorun bir kez bildirilir: tools/cache/eksik-kontrol.json
import fs from 'node:fs';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), rd = f => { try { return JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')); } catch { return null; } };
const lat = rd('data/fixtures/latest.json'), det = rd('data/fixtures/details.json'), DUR = 'tools/cache/eksik-kontrol.json', eski = rd(DUR) || {}, now = Date.now();
if (!lat || !det) { console.log('eksik-kontrol: veri dosyasi okunamadi'); process.exit(1); }
const FIN = new Set(['FT', 'AET', 'PEN']), IPTAL = new Set(['PST', 'CANC', 'ABD', 'AWD', 'WO', 'TBD']), l = [];
let n = 0;
for (const m of lat.m) {
  const t = Date.parse(m.t); if (IPTAL.has(m.st) || !(t > now - 72 * 36e5 && t < now + 48 * 36e5)) continue;
  n++; const e = det.m[m.id], ad = `${m.c} ${m.h} - ${m.a}`, ek = (tur, y) => l.push([m.id + '|' + tur, `${ad}: ${y}`]);
  if (!e) { ek('kayit', 'ayrinti kaydi yok'); continue; }
  const s = e.luRaw || e.dk || e.mx || {}; if (!(s.h && s.h.xi && s.h.xi.length === 11 && s.a && s.a.xi && s.a.xi.length === 11)) ek('saha', 'sahada gosterilecek 11 yok');
  if (FIN.has(m.st) && now - t > 4 * 36e5 && !(e.live && e.live.fin && Array.isArray(e.live.ev))) ek('olay', 'bitti ama olay/istatistik gelmedi');
  if (!m.p && t > now && t < now + 24 * 36e5) ek('olasilik', '24 saatten az kaldi, olasilik yok');
  const o = e.odds && e.odds.p; if (m.p && o && !m.lk && t > now && Math.max(...m.p.map((v, i) => Math.abs(v - o[i]))) > 0.15) ek('celiski', `olasilik piyasayla celisiyor (${m.p.map(v => Math.round(v * 100))} / ${o.map(v => Math.round(v * 100))})`);
}
const yeni = l.filter(([k]) => !eski[k]), d = {}; for (const [k] of l) d[k] = eski[k] || now;
fs.mkdirSync(path.join(root, 'tools/cache'), { recursive: true }); fs.writeFileSync(path.join(root, DUR), JSON.stringify(d));
console.log(`eksik-kontrol: ${n} mac, ${l.length} sorun, ${yeni.length} yeni`); l.forEach(([k, y]) => console.log((eski[k] ? '  ' : '* ') + y));
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `yeni=${yeni.length}\n`);
process.exit(yeni.length ? 1 : 0);
