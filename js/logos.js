// Takim logolari (deneme, 12 Kas 2026): API-Football takim kimligi -> media.api-sports.io logosu.
// Sozluk: data/teams/ids.json (tools/fetch-fixtures.mjs biriktirir). Kimligi olmayan takimda ya da logo
// yuklenemezse uygulamanin bas harf rozeti gorunur (img onerror ile kaldirilir).
// Not: logolar ilgili kuluplerin markasidir; yayin hakki API sartlarina gore kullanicinin sorumlulugundadir.
// 1 Ara 2026 hiz: kucuk kopyasi olan logo (js/logo-yerel.js, tools/logo-kucult.mjs; tanesi ~2-10 KB) siteden gelir;
// orijinali 40-230 KB. Kopyasi olmayan (yeni takim) ya da yuklenemeyen logo eskisi gibi media.api-sports.io'dan.
(function () {
  const Y = window.KMLY || {}, kume = s => new Set(String(s || '').split(',').filter(Boolean).map(Number)), YT = kume(Y.t), YL = kume(Y.l);
  const A = 'https://media.api-sports.io/football/';
  // KMLY.o: elle degistirilen armalarin surumu (id:surum); adres degisince tarayici/SW onbellegindeki eski logo kullanilmaz
  const YO = Y.o || {};
  window.kmTakimLogo = id => (id = +id, YT.has(id) ? 'img/t/' + id + '.png' + (YO[id] ? '?v=' + YO[id] : '') : A + 'teams/' + id + '.png');
  window.kmLigLogoUrl = id => (id = +id, YL.has(id) ? 'img/l/' + id + '.png' : A + 'leagues/' + id + '.png');
  // yerel kopya yuklenemezse orijinal adrese gec; true donerse hata islendi
  window.kmLogoYerelHata = el => { try { const m = /img\/(t|l)\/(\d+)\.png/.exec(el.getAttribute('src') || ''); if (!m) return false; el.src = A + (m[1] === 't' ? 'teams/' : 'leagues/') + m[2] + '.png'; return true; } catch (e) { return false; } };
})();
(function () {
  // kimlik sozlugu cihazda saklanir: ilk cizimde logolar hazir olur (ag cevabi beklenmez), sonra arka planda guncellenir
  const ANAH = 'kmTeamIds';
  let T = {};
  try { const v = JSON.parse(localStorage.getItem(ANAH) || 'null'); if (v && typeof v === 'object') T = v; } catch (e) { }
  // yedek (1 Ara 2026): ids.json'da olmayan takim (or. yerel kupa) icin maclarin kendi kimligi (latest.json hi/ai); sozluk her zaman once gelir
  const EK = {};
  window.kmTeamIdEk = (n, id) => { if (n && id > 0 && !T[n]) EK[n] = id; };
  window.kmTeamId = n => T[n] || EK[n] || null;
  try { (window.kmEkQ || []).forEach(q => window.kmTeamIdEk(q[0], q[1])); window.kmEkQ = null; } catch (e) { }
  const LL = {};
  window.kmLogoOk = (el, id) => { LL[id] = 1; try { el.classList.add('ok'); (el.parentNode || el).classList.add('hl'); } catch (e) { } };
  window.kmLogoErr = el => { try { if (kmLogoYerelHata(el)) return; if (!el.dataset.r) { el.dataset.r = '1'; const s = el.src; setTimeout(() => { el.src = s + (s.indexOf('?') < 0 ? '?r=1' : ''); }, 800); } else el.remove(); } catch (e) { el.remove(); } };
  // milli takim (Uluslar Ligi) logolari bayraktir: telefonda yuvarlak kesilir (class mf)
  // Uluslar Ligi disindaki milli takimlar da (Guney Kore, Japonya...) bayrak logolu (15 Ara 2026): API kimlikleri, data/api/milli/index.json
  const MID = new Set([1,2,3,5,6,7,8,9,10,11,12,13,14,15,16,17,18,20,21,22,23,24,25,26,27,28,29,30,31,32,767,768,769,770,771,772,773,774,775,776,777,778,1090,1091,1092,1093,1094,1095,1096,1097,1098,1099,1100,1101,1102,1103,1104,1105,1106,1107,1108,1109,1110,1111,1112,1113,1114,1115,1116,1117,1118,1501,1504,1508,1531,1532,1533,1548,1567,1568,1569,2379,2380,2381,2382,2383,2384,2385,2386,4673,5529,5530]);
  let MS = null, MN = -1;
  const milli = n => { try { if (MN !== R.length) { MS = new Set(); R.forEach(m => { if (m.c === 'UNL') { MS.add(m.h); MS.add(m.a); } }); MN = R.length; } return MS.has(n); } catch (e) { return false; } };
  window.kmLogo = function (n) {
    const id = T[n] || EK[n];
    if (!id) return '';
    // bir kez yuklenen logo (LL) yeniden cizimde dogrudan gorunur (ok): bas harf/bos daire an bile gorunmez.
    // yukleme hatasinda bir kez yeniden denenir; ancak o da olmazsa bas harf rozeti kalir.
    return `<img class='tlg${milli(n) || MID.has(+id) ? ' mf' : ''}${LL[id] ? ' ok' : ''}' src='${kmTakimLogo(id)}' alt='' loading='lazy' decoding='async' referrerpolicy='no-referrer' onload='kmLogoOk(this,${id})' onerror='kmLogoErr(this)'>`;
  };
  const idYukle = () => fetch('data/teams/ids.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => {
    if (!j || !j.t) return;
    const yeni = JSON.stringify(j.t), degisti = yeni !== JSON.stringify(T);
    T = j.t;
    try { localStorage.setItem(ANAH, yeni); } catch (e) { }
    if (degisti) { try { if (typeof render === 'function') render(); } catch (e) { } }
  }).catch(() => { });
  (window.kmBoot||function(p){return p})(idYukle()); (window.kmReloaders = window.kmReloaders || []).push(idYukle);
})();
// Lig logolari (API-Football): kimlik once fixtures latest.json meta'sindan (KMX.lgId), yoksa sabit tablodan (tools/fetch-fixtures.mjs LEAGUES).
// Yuklenmezse img kaldirilir; altindaki yedek (bayrak/harf) gorunur.
(function () {
  const LGID = { PL: 39, LL: 140, SA: 135, BL: 78, L1: 61, SL: 203, TFF: 204, ERE: 88, POR: 94, BEL: 144, SCO: 179, KSA: 307, CL: 2, EL: 3, ECL: 848, UNL: 5, FAC: 45, EFL: 48, CDR: 143, CIT: 137, DFB: 81, CDF: 66, TUK: 206, KNV: 90, TDP: 96, BCP: 147, SFA: 181, USC: 531, BRA: 71, CBR: 73, ARG: 128, CAR: 130, MLS: 253, MX: 262, TRSK: 551, ENCS: 528, ESSK: 556, ITSK: 547, DESK: 529, FRTC: 526, NLSK: 543, PTSK: 550, BESK: 519, SASK: 826, BRSC: 632, ARTC: 517, ARSC: 810, MXCC: 857, WC: 1, EURO: 4, WCQE: 32, EUROQ: 960, COPA: 9, WCQSA: 34 };
  window.kmLigId = function (c) { try { const k = window.KMX && KMX.lgId && KMX.lgId[c]; if (k) return k; } catch (e) { } return LGID[c] || null; };
  // yedek: logo yuklenmezse gosterilecek html (bayrak ya da renkli nokta)
  window.kmLigLogo = function (c, yedek, cls) {
    const id = window.kmLigId(c);
    if (!id) return yedek || '';
    return `<span class="kmlo ${cls || ''}">${yedek || ''}<img src="${kmLigLogoUrl(id)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="(this.parentNode||this).classList.add('ok')" onerror="kmLogoYerelHata(this)||this.remove()"></span>`;
  };
})();
// Lig sayfasini acmak icin arama metni: yalnizca bu lige eslesen ad (or. "Serie A" Brezilya Serie A ile de eslesir)
window.kmLigQ = function (c) {
  try { const l = [LGNM[c]].concat(LGAN[c] || []); const tk = new Set(); R.forEach(m => { tk.add(nzq(m.h)); tk.add(nzq(m.a)); }); const ok = a => { const r = lgm(a); return r.length === 1 && r[0] === c; }; return l.find(a => ok(a) && !tk.has(nzq(a))) || l.find(ok) || LGNM[c]; } catch (e) { return (typeof LGNM !== 'undefined' && LGNM[c]) || c; }
};
