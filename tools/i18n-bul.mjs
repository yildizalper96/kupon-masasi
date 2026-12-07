// Kaynakta metin arar (gelistirme yardimcisi): node tools/i18n-bul.mjs "aranan" [dosya] [genislik]
import fs from 'node:fs';
const [q, f = 'js/app.js', w = 220] = process.argv.slice(2);
const s = fs.readFileSync(f, 'utf8'); let i = -1, n = 0;
while ((i = s.indexOf(q, i + 1)) >= 0 && n++ < 4) console.log(f + ':' + s.slice(0, i).split('\n').length, JSON.stringify(s.slice(Math.max(0, i - w), i + +w)));
