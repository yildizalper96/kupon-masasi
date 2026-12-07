// Ingilizce ceviri dosyasini uretir (7 Ara 2026): tools/i18n/en.json {turkce: ingilizce} -> js/i18n-en.js
// Anahtarlarda \u0001 = herhangi metin, \u0002 = sayi; ceviride {1},{2} yer tutucu, {1?tekil:cogul}.
// Kullanim: node tools/i18n-build.mjs   (en.json'a yeni cift ekledikten sonra)
import fs from 'node:fs';
const src = JSON.parse(fs.readFileSync(new URL('./i18n/en.json', import.meta.url), 'utf8'));
const K = [], V = [];
for (const [k, v] of Object.entries(src)) { if (k && v) { K.push(k); V.push(v); } }
fs.writeFileSync(new URL('../js/i18n-en.js', import.meta.url), '/* Uretilen dosya: tools/i18n/en.json + node tools/i18n-build.mjs. Elle duzenleme. */\nvar I18N_KEYS=' + JSON.stringify(K) + ',I18N_T={en:' + JSON.stringify(V) + '};\n');
console.log('i18n-en.js:', K.length, 'cift');
