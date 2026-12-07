// Bitisik yer tutuculari (\u0001\u0001) tek yer tutucuya indirir: "(.+?)(.+?)" ilk parcaya tek harf verir, ceviri bozulur.
// Ceviride de bitisik ({4}{5}) olanlar birlestirilir, sonraki numaralar kaydirilir. Kullanim: node tools/i18n-bitisik.mjs
import fs from 'node:fs';
const F = 'tools/i18n/en.json', en = JSON.parse(fs.readFileSync(F, 'utf8')), out = {};
let n = 0;
for (let [k, v] of Object.entries(en)) {
  let guard = 0;
  while (/[\x01\x02]{2}/.test(k) && guard++ < 5) {
    const ph = []; for (const c of k) if (c === '\x01' || c === '\x02') ph.push(c);
    let pos = 0, idx = -1; // bitisik ciftin ilk elemaninin sirasi (1 tabanli)
    for (let i = 0; i < k.length - 1; i++) { if (/[\x01\x02]/.test(k[i])) { pos++; if (/[\x01\x02]/.test(k[i + 1])) { idx = pos; break; } } }
    const a = idx, b = idx + 1;
    if (!v.includes('{' + a + '}{' + b + '}')) break;
    k = k.replace(/[\x01\x02]{2}/, '\x01');
    v = v.replace('{' + a + '}{' + b + '}', '{' + a + '}').replace(/\{(\d+)(\?[^}]*)?\}/g, (m, d, r) => (+d > b ? '{' + (d - 1) + (r || '') + '}' : m));
    n++;
  }
  out[k] = v;
}
fs.writeFileSync(F, '{\n' + Object.entries(out).map(([k, v]) => JSON.stringify(k) + ':' + JSON.stringify(v)).join(',\n') + '\n}\n');
console.log('birlestirilen', n);
