// tools/i18n/en-ek*.json dosyalarini en.json'a katar (ayni anahtar varsa yenisi kazanir), sonra js/i18n-en.js uretilir.
import fs from 'node:fs';
const D = 'tools/i18n/', en = JSON.parse(fs.readFileSync(D + 'en.json', 'utf8'));
let n = 0;
for (const f of fs.readdirSync(D).filter(f => /^en-ek.*\.json$/.test(f)).sort()) {
  const o = JSON.parse(fs.readFileSync(D + f, 'utf8'));
  for (const [k, v] of Object.entries(o)) { if (en[k] !== v) n++; en[k] = v; }
  fs.unlinkSync(D + f);
}
fs.writeFileSync(D + 'en.json', '{\n' + Object.entries(en).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n');
console.log('eklenen/degisen', n, 'toplam', Object.keys(en).length);
