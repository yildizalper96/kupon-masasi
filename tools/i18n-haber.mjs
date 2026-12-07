// Haber kaydina (data/results/latest.json -> nw) Ingilizce ozet (xe) ekler (7 Ara 2026).
// Kaynak: tools/i18n/nw-xe.json = { "<turkce x>": "<ingilizce>" } (veya [ingilizce...] dizisi: latest.json'daki sirayla).
// Yeni haberleri yazan rutin xe alanini kendisi doldurur; bu arac eski kayitlar icindir. Kullanim: node tools/i18n-haber.mjs
import fs from 'node:fs';
const F = 'data/results/latest.json', r = JSON.parse(fs.readFileSync(F, 'utf8'));
const str = typeof r.nw === 'string', nw = str ? JSON.parse(r.nw || '[]') : (r.nw || []);
let src = JSON.parse(fs.readFileSync('tools/i18n/nw-xe.json', 'utf8'));
if (Array.isArray(src)) { const m = {}; src.forEach((v, i) => { if (nw[i]) m[nw[i].x] = v; }); src = m; fs.writeFileSync('tools/i18n/nw-xe.json', JSON.stringify(m, null, 1)); }
let n = 0;
for (const x of nw) if (!x.xe && src[x.x]) { x.xe = src[x.x]; n++; }
r.nw = str ? JSON.stringify(nw) : nw;
fs.writeFileSync(F, JSON.stringify(r));
console.log('xe eklenen', n, '/', nw.length, '· xe olmayan', nw.filter(x => !x.xe).length);
