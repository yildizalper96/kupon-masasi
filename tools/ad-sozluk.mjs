// Turkce ad sozlugu (1 Ara 2026): API bazi oyuncu/hakem adlarini Turkce karaktersiz verir ("Baris Alper Yilmaz",
// "Cihan Aydin"). Bu arac veride gecen adlardan sozluk cikarir -> data/extra/ad-tr.json; js/ad-tr.js ekranda gorunen metni duzeltir
// (veri anahtarlarina dokunmaz). Kaynaklar: 1) ayni adin Turkce/aksanli yazimi baska bir dosyada geciyorsa (tam ad),
// 2) Turk baglamindaki adlarin (ı/ş/ğ iceren adlar, Super Lig/Turkiye Kupasi/Super Kupa verisi, hakemler) kelimeleri.
// Calistir: node tools/ad-sozluk.mjs  (veri guncellendikce tekrar calistirilabilir)
import fs from 'fs';
import path from 'path';

const KOK = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const fold = s => s.replace(/ı/g, 'i').replace(/İ/g, 'I').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const ASCII = /^[\x00-\x7f]*$/, TRU = /[ışğİŞĞ]/, TRK = /^[A-Za-zçğıöşüÇĞİÖŞÜ]+$/;
const AD = /^[\p{Lu}][\p{L}.'’-]*( [\p{L}.'’-]+){0,4}$/u;

const adlar = new Map(); // ad -> sayi
const turk = new Set(); // Turk baglamindaki adlar
const ekle = (s, tr) => {
  if (typeof s !== 'string' || s.length < 3 || s.length > 40 || !AD.test(s)) return;
  adlar.set(s, (adlar.get(s) || 0) + 1);
  if (tr || TRU.test(s)) turk.add(s);
};
const gez = (o, tr) => {
  if (typeof o === 'string') {
    if (o[0] === '{' || o[0] === '[') { try { gez(JSON.parse(o), tr); return; } catch (e) { } }
    ekle(o, tr);
  } else if (Array.isArray(o)) o.forEach(x => gez(x, tr));
  else if (o && typeof o === 'object') for (const k in o) { ekle(k, tr); gez(o[k], tr || /^(SL|TFF|TUK|TRSK)\|/.test(k)); }
};
const tara = (d, tr) => {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f), st = fs.statSync(p);
    if (st.isDirectory()) tara(p, tr || /^(SL|TFF|TUK|TRSK)$/.test(f));
    else if (f.endsWith('.json') && f !== 'ad-tr.json') { try { gez(JSON.parse(fs.readFileSync(p, 'utf8')), tr || /^(SL|TFF|TUK|TRSK)\.json$/.test(f)); } catch (e) { } }
  }
};
tara(path.join(KOK, 'data'), false);
// Turk uyruklu oyuncular (data/players/foot-ad/*.json "Takim|Ad" ve foot.json API kimligi -> n: 'Türkiye')
const TRN = new Set();
try {
  const fd = path.join(KOK, 'data/players/foot-ad');
  for (const f of fs.readdirSync(fd)) { const o = JSON.parse(fs.readFileSync(path.join(fd, f), 'utf8')); for (const k in o) if (o[k] && o[k].n === 'Türkiye') TRN.add(k.split('|').pop()); }
  const ft = JSON.parse(fs.readFileSync(path.join(KOK, 'data/players/foot.json'), 'utf8'));
  const gz = o => { if (Array.isArray(o)) { if (typeof o[0] === 'string' && ft[o[10]] && ft[o[10]].n === 'Türkiye') TRN.add(o[0]); else o.forEach(gz); } else if (o && typeof o === 'object') for (const k in o) gz(o[k]); else if (typeof o === 'string' && (o[0] === '{' || o[0] === '[')) { try { gz(JSON.parse(o)); } catch (e) { } } };
  for (const f of ['api.json', 'more.json', 'more2.json']) { try { gz(JSON.parse(fs.readFileSync(path.join(KOK, 'data/players', f), 'utf8'))); } catch (e) { } }
} catch (e) { }
for (const s of TRN) { turk.add(s); if (!adlar.has(s)) adlar.set(s, 1); }
const REF = new Set();
// Super Lig maclarinin hakemleri Turk
try {
  const L = JSON.parse(fs.readFileSync(path.join(KOK, 'data/fixtures/latest.json'), 'utf8'));
  const gz = o => { if (Array.isArray(o)) o.forEach(gz); else if (o && typeof o === 'object') { if (/^(SL|TFF|TUK|TRSK)$/.test(o.c)) for (const q of [o.rf, o.ref]) if (typeof q === 'string' && q) { const r = q.split(',')[0].trim(); turk.add(r); REF.add(r); } for (const k in o) if (typeof o[k] === 'object') gz(o[k]); } };
  gz(L);
  gz(JSON.parse(fs.readFileSync(path.join(KOK, 'data/fixtures/details.json'), 'utf8')));
} catch (e) { }

// Turkce harfli olup olagan Ingilizce/yabanci kelimeye denk gelebilecekler (yanlis duzeltme olmasin)
const YASAK = new Set(['sen', 'bas', 'gul', 'oz', 'ali', 'can', 'han', 'inter', 'ilk', 'ates', 'kus', 'yas', 'su', 'us', 'is', 'as', 'el', 'al', 'de', 'da', 'di', 'do', 'le', 'la', 'van', 'von', 'der', 'den', 'dos', 'das', 'del', 'gor', 'sut', 'cift', 'kira', 'iran', 'sili', 'uzum', 'sile', 'iasi', 'sag', 'mus', 'kas', 'tas', 'dogu', 'turk', 'ozel', 'oglu', 'super', 'ildiz']);

// 1) kelime sozlugu
const kel = new Map(); // fold -> Map(bicim -> sayi)
const KISI = /^[\p{Lu}][\p{L}'’-]*\.?( [\p{Lu}][\p{L}'’-]*\.?){1,4}$/u; // en az iki kelime, hepsi buyuk harfle (kisi adi bicimi)
for (const s of turk) if (KISI.test(s)) for (const w of s.split(/[ .'’-]+/)) {
  if (w.length < 3 || !TRK.test(w) || ASCII.test(w) || w !== w[0].toUpperCase() + w.slice(1).toLocaleLowerCase('tr')) continue;
  const k = fold(w); if (YASAK.has(k)) continue;
  if (!kel.has(k)) kel.set(k, new Map());
  kel.get(k).set(w, (kel.get(k).get(w) || 0) + (adlar.get(s) || 1));
}
const w = {};
for (const [k, m] of kel) {
  const l = [...m].sort((a, b) => b[1] - a[1]);
  // iki farkli Turkce bicim (or. Ozdemir: Özdemir/Özdemır yazim hatasi) varsa en sik olan; yakin cekisme varsa atla
  if (l.length > 1 && l[1][1] * 2 > l[0][1]) continue;
  w[k] = l[0][0];
}
// elle ek (veride Turkce yazimi hic gecmeyen yaygin adlar); veriden gelen bicim onceliklidir
const EK = 'Gürcan Satlı Karşıyaka Gökhan Gökay Göktuğ Görkem Güray Gürsel Güneş Gündüz Günay Gültekin Işık Uğur Uğurcan Oğuz Oğuzhan Doğan Doğukan Çağlar Çağatay Çağrı Çağan Ömer Önder Özgür Özkan Öztürk Özdemir Özcan Ünal Ümit Ünlü Şahin Şükrü Şener Şenol Şeref Şimşek Barış Yıldız Yıldırım Yılmaz Kılıç Kılınç Çelik Çakır Çetin Çiftçi Çolak Aydın Aydoğan Aydoğdu Akgül Altıntaş Altıntop Arıkan Ağaoğlu Bağcı Başaran Bayındır Büyük Cömert Erdoğan Ertuğrul Eyüp Fırat Gümüş Hüseyin Karataş Kocabaş Koç Kökçü Kütük Nazım Oğulcan Ömür Özbek Sağlam Sönmez Söyüncü Süleyman Şahan Taşkın Topçu Tüfekçi Uçar Yağız Yazıcı Yüksel Yücel Yürük Zübeyir Abdülkadir Abdülkerim Muhammet Mücahit Nuri Şükür Tolgahan Tuğrul Tuğberk Tümer Türkmen Ünder Zeki Çalhanoğlu Gündoğan Aktürkoğlu Kahveci Yokuşlu Kabak Ayhan Akaydın Bardakcı Sarı Kocaoğlu Elmalı Ünyay Kızıldağ Demirbaş Akbaba Ağar Akın Alıcı Altınay Aşık Batıhan Bekdaş Bıyık Boğa Burakhan Büyükşahin Coşkun Çınar Dağ Deniz Dinçer Emirhan Ercüment Erdağ Ergün Eşref Fatih Ferdi Gökdeniz Gökmen Gülen Güven Hakkı İlkin Kağan Kaşif Kökten Kürşat Mehmetcan Metehan Muhittin Mustafa Necip Nihat Okay Ömercan Özhan Recep Rıdvan Rüştü Sadık Salih Selçuk Serdar Sıddık Şamil Şükrü Taşdemir Tarık Tekin Türkoğlu Tunç Uğurlu Ülkü Yaşar Yavuz Yiğit Yunus Zafer'.split(' ');
for (const x of EK) { const k = fold(x); if (x !== k[0].toUpperCase() + k.slice(1) && !w[k]) w[k] = x; }
// YASAK kelimelerin Turkce bicimleri: yalniz Turk baglamindaki tam adlarda (asagida 3. adim) kullanilir (Alpaslan Sen -> Alpaslan Şen)
const YB = { sen: 'Şen', gul: 'Gül', oz: 'Öz', ates: 'Ateş', bas: 'Baş', kus: 'Kuş', ozel: 'Özel', turk: 'Türk', oglu: 'Oğlu', dogu: 'Doğu', kas: 'Kaş', tas: 'Taş' };
// yalniz I->İ farki olan kelimeler (Irfan/İrfan, Ibrahim/İbrahim): Turk disi adlarda da sik geciyorsa (Ibrahim Diallo) "zayif" kalir,
// js/ad-tr.js onu ancak adda baska Turkce duzeltme varsa degistirir; Turk disi adlarda nadirse (Irfan) "g" listesine girer, hep duzeltilir.
const g = [];
{
  const say = {}, tf = new Set([...turk].map(fold));
  for (const [s, c] of adlar) if (KISI.test(s)) for (const x of s.split(/[ .'’-]+/)) {
    const k = x.toLowerCase(); if (!w[k] || w[k].replace('İ', 'I') !== x) continue;
    const o = say[k] || (say[k] = [0, 0]); o[tf.has(fold(s)) ? 0 : 1] += 1;
  }
  for (const k in w) if (w[k].replace('İ', 'I') === w[k][0].replace('İ', 'I') + w[k].slice(1) && w[k][0] === 'İ') {
    const o = say[k] || [0, 0];
    if (o[1] <= Math.max(1, 0.15 * o[0])) g.push(k);
  }
}
// 2) tam ad sozlugu: ayni adin hem ASCII hem aksanli yazimi var
const grp = new Map();
for (const [s, c] of adlar) { if (!s.includes(' ')) continue; const k = fold(s); if (!grp.has(k)) grp.set(k, []); grp.get(k).push([s, c]); }
const n = {};
for (const [k, l] of grp) {
  if (l.length < 2 || !l.some(x => ASCII.test(x[0]))) continue;
  const iyi = l.filter(x => !ASCII.test(x[0]) && /^[\x00-\x7fçğıöşüÇĞİÖŞÜ]+$/.test(x[0])).sort((a, b) => b[1] - a[1]); // yalniz Turkce harfler (yabanci aksanlara dokunulmaz)
  if (!iyi.length) continue;
  n[k] = iyi[0][0];
}
// 3) Turk kadrolarindaki ASCII adlar: yalniz I->İ farki varsa (Irfan Can Kahveci) ve adin baska bir kelimesi yalniz Turk adlarinda
// geciyorsa (Kahveci) tam ad olarak eklenir. Turk kulubundeki yabanci oyuncu (Ibrahim Sangare gibi) etkilenmez.
{
  const tf = new Set([...turk].map(fold)), tk = {}, ntk = {};
  for (const s of adlar.keys()) if (KISI.test(s)) { const t = tf.has(fold(s)); for (const x of s.split(/[ .'’-]+/)) if (x.length >= 3) { const k = x.toLowerCase(); (t ? tk : ntk)[k] = 1; } }
  for (const s of turk) {
    if (!KISI.test(s) || !ASCII.test(s) || n[fold(s)]) continue;
    const p = s.split(/([ .'’-]+)/); let zay = false, tro = false;
    for (let i = 0; i < p.length; i += 2) {
      const k = p[i].toLowerCase(), f = w[k];
      if (!f && YB[k] && p[i] === k[0].toUpperCase() + k.slice(1)) { zay = true; p[i] = YB[k]; }
      else if (f && f.replace('İ', 'I') === p[i]) { zay = true; p[i] = f; } else if (f) p[i] = f;
      else if (p[i].length >= 3 && tk[k] && !ntk[k]) tro = true;
    }
    if (zay && (tro || TRN.has(s) || REF.has(s))) n[fold(s)] = p.join('');
  }
}
const out = { at: new Date().toISOString(), w, g, n };
fs.writeFileSync(path.join(KOK, 'data/extra/ad-tr.json'), JSON.stringify(out));
console.log('turk uyruklu', TRN.size, 'kelime', Object.keys(w).length, 'guclu I', g.join(' '), 'tam ad', Object.keys(n).length, 'bayt', JSON.stringify(out).length);
