// Kaynak koddaki Turkce metinleri cikarir (7 Ara 2026). Ceviri adaylari: tools/i18n/aday.json (en.json'da olmayanlar).
// Sablon ifadeleri ${...} -> \u0001; HTML etiketleri metni, sayfadaki metin dugumleri gibi boler.
// Kullanim: node tools/i18n-cikar.mjs
import fs from 'node:fs';
const FILES = process.argv.slice(2).length ? process.argv.slice(2) : ['js/app.js', 'js/pages.js', 'js/desktop.js', 'js/menu.js', 'js/cloud.js', 'js/bildirim.js', 'js/gunun-kuponu.js', 'js/kupon-analiz.js', 'js/lig-kutu.js', 'js/yasal.js', 'js/adres.js', 'js/extras.js', 'js/dokunma.js', 'js/fixtures-api.js', 'js/hata.js', 'js/data-shim.js', 'js/logos.js', 'index.html'];
const TRC = /[çğıöşüÇĞİÖŞÜ]/;
const TRW = /(^|[^\p{L}])(ve|ile|için|bir|maç|maçı|maçta|maçlar|gol|golü|takım|lig|ligi|sezon|kadro|sonuç|tahmin|giriş|kayıt|yok|var|en|az|çok|daha|olmaz|atar|kazanır|beraberlik|oran|ihtimal|ev|deplasman|yarı|son|ilk|gün|bugün|yarın|dün|hepsi|tümü|kapat|aç|seç|ekle|sil|göster|gizle|kaydet|geri|üye|profil|ayarlar|hesap|kaynak|hakem|stadyum|oyuncu|sakat|cezalı|şüpheli|haber|haberler|tutma|tuttu|tutmadı|kasa|kupon|bekleniyor|oynandı|başladı|bitti|dakika|devre|sıra|puan|averaj|galibiyet|mağlubiyet|izle|gör|git|dön|al|ver|et|tüm|sonra|önce|hiç|henüz|değil|olarak|kadar|gibi|ama|veya|bu|şu|ne|nasıl|neden|sonucu|sonuç|ara|bul|paylaş|indir|kopyala|tamam|vazgeç|devam|yükle|yenile|bekle|seçili|kapalı|açık|haftanın|günün|ayın|yılın|takip|favori|bildirim|ses|tema|dil)(?=$|[^\p{L}])/iu;
const HEPSI = process.env.HEPSI === '1';
const isTr = s => HEPSI || TRC.test(s) || TRW.test(s);
const PRE = /[(,=:[!&|?{};+\-*%<>~^]$|(^|[^\w$])(return|typeof|case|in|of|delete|void|throw|new|else|do|yield|await)$/;
function scan(src) {
  const out = []; let i = 0, last = '';
  const n = src.length;
  const tpl = () => {
    const parts = []; let cur = '';
    while (i < n) {
      const c = src[i];
      if (c === '\\') { cur += src.slice(i, i + 2); i += 2; continue; }
      if (c === '`') { i++; parts.push(cur); return parts.join('\u0001'); }
      if (c === '$' && src[i + 1] === '{') { i += 2; parts.push(cur); cur = ''; expr(); continue; }
      cur += c; i++;
    }
    parts.push(cur); return parts.join('\u0001');
  };
  const str = q => { let s = ''; while (i < n) { const c = src[i]; if (c === '\\') { s += src.slice(i, i + 2); i += 2; continue; } if (c === q) { i++; return s; } if (c === '\n') return s; s += c; i++; } return s; };
  const expr = () => { let d = 0; last = '('; while (i < n) { const c = src[i]; if (c === '}' && d === 0) { i++; return; } if (c === '{') d++; if (c === '}') d--; step(); } };
  const step = () => {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; return; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; return; }
    if (c === '"' || c === "'") { i++; out.push(str(c)); last = 'x'; return; }
    if (c === '`') { i++; out.push(tpl()); last = 'x'; return; }
    if (c === '/' && (PRE.test(last) || last === '')) {
      i++; let cls = false;
      while (i < n) { const d = src[i]; if (d === '\\') { i += 2; continue; } if (d === '[') cls = true; else if (d === ']') cls = false; else if (d === '/' && !cls) { i++; break; } else if (d === '\n') break; i++; }
      while (/[a-z]/i.test(src[i] || '')) i++; last = 'x'; return;
    }
    if (/\s/.test(c)) { i++; return; }
    if (/[\w$]/.test(c)) { let j = i; while (j < n && /[\w$]/.test(src[j])) j++; last = src.slice(i, j); i = j; return; }
    last = c; i++;
  };
  while (i < n) step();
  return out;
}
const unesc = s => s.replace(/\\u([0-9a-fA-F]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\n/g, ' ').replace(/\\(.)/g, '$1');
const keys = new Map();
for (const f of FILES) {
  const src = fs.readFileSync(f, 'utf8'); let lits;
  if (f.endsWith('.html')) { lits = []; const body = src.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, m => { if (/^<script/.test(m)) lits.push(...scan(m.replace(/^<script[^>]*>|<\/script>$/g, ''))); return '<x>'; }); lits.push(body); }
  else lits = scan(src);
  for (let l of lits) {
    if (!isTr(l)) continue;
    l = unesc(l);
    const attrs = []; l.replace(/(?:placeholder|title|aria-label|alt)=(["'])([^"']*?)\1/g, (m, q, v) => { attrs.push(v); return m; });
    const segs = l.split(/<[^>]*>|&nbsp;/).concat(attrs);
    for (let s of segs) {
      s = s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();
      if (s.length < 2 || !isTr(s) || !/\p{L}{2}/u.test(s)) continue;
      if (/^(km_|data-|kmdb|https?:|\.|#|\/)/.test(s)) continue;
      if (!keys.has(s)) keys.set(s, f);
    }
  }
}
const en = JSON.parse(fs.readFileSync('tools/i18n/en.json', 'utf8'));
// takim/ulke adlari ve veri bloklari ceviri degil
const ADLAR = new Set(); try { Object.values(JSON.parse(fs.readFileSync('tools/app-teams.json', 'utf8'))).flat().forEach(x => ADLAR.add(x)); } catch { }
try { const ids = JSON.parse(fs.readFileSync('data/teams/ids.json', 'utf8')); Object.keys(ids.t || ids).forEach(x => ADLAR.add(x)); } catch { }
const veri = k => k.includes('|') || /^(class|title|style|kman|kupon|oyuncu\/|son5)|="|^IÜ/.test(k) || /^var\(--/.test(k) || /^[A-ZÇĞİÖŞÜ]{2,4}$/.test(k) || /^[a-z]{2}(-[A-Z]{2})?$/.test(k) || k.length > 700;
const yeni = [...keys.keys()].filter(k => !en[k] && !ADLAR.has(k) && !veri(k));
fs.writeFileSync(HEPSI ? 'tools/i18n/hepsi.json' : 'tools/i18n/aday.json', '[\n' + yeni.map(k => JSON.stringify(k)).join(',\n') + '\n]\n');
const say = {}; yeni.forEach(k => { const f = keys.get(k); say[f] = (say[f] || 0) + 1; });
console.log('toplam', keys.size, 'yeni', yeni.length, say);
