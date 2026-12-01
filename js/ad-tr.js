/* Turkce ad duzeltme (1 Ara 2026): API bazi oyuncu/hakem adlarini Turkce karaktersiz verir ("Baris Alper Yilmaz", "Cihan Aydin").
 * data/extra/ad-tr.json (tools/ad-sozluk.mjs) sozluguyle EKRANDAKI METIN duzeltilir; veri, anahtar ve data-* nitelikleri degismez.
 * Kurallar: tam ad sozlukte varsa o yazim; yoksa kelime kelime (yalniz buyuk harfle baslayan ASCII kelimeler).
 * Yalniz I->İ farki olan kelimeler (Ibrahim, Ismail) ancak ayni adda baska bir Turkce duzeltme/harf varsa degisir (Ibrahim Diallo degismez). */
(function () {
  'use strict';
  var W = null, N = null;
  var ATLA = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, CODE: 1, PRE: 1, NOSCRIPT: 1 };
  var ASCII = /^[\x00-\x7f]*$/, TRU = /[ışğİŞĞ]/;
  var ADK = /[A-ZÇĞİÖŞÜ][A-Za-zÀ-ÿçğıöşüÇĞİÖŞÜ'’-]*\.?(?: [A-ZÇĞİÖŞÜ][A-Za-zÀ-ÿçğıöşüÇĞİÖŞÜ'’-]*\.?)*/g;
  var fold = function (s) { return s.replace(/ı/g, 'i').replace(/İ/g, 'I').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  function ad(r) {
    if (r.indexOf(' ') > 0 && ASCII.test(r)) { var t = N[fold(r)]; if (t) return t; }
    var p = r.split(/([ .'’-]+)/), guclu = false, zayif = [];
    for (var i = 0; i < p.length; i += 2) {
      var w = p[i];
      if (!w) continue;
      if (TRU.test(w)) { guclu = true; continue; }
      if (w.length < 3 || !ASCII.test(w) || w !== w[0] + w.slice(1).toLowerCase()) continue;
      var f = W[w.toLowerCase()];
      if (!f) continue;
      if (f.replace('İ', 'I') === w) { zayif.push(i); continue; }
      p[i] = f; guclu = true;
    }
    if (guclu) zayif.forEach(function (i) { p[i] = W[p[i].toLowerCase()]; });
    return p.join('');
  }
  function duzelt(t) { return /[A-Za-z]{3}/.test(t) ? t.replace(ADK, ad) : t; }
  function dugum(n) {
    var v = n.nodeValue; if (!v || v.length < 3) return;
    var e = n.parentNode; if (!e || ATLA[e.nodeName] || e.isContentEditable) return;
    var y = duzelt(v); if (y !== v) n.nodeValue = y;
  }
  function agac(k) {
    if (k.nodeType === 3) { dugum(k); return; }
    if (k.nodeType !== 1 || ATLA[k.nodeName]) return;
    var tw = document.createTreeWalker(k, NodeFilter.SHOW_TEXT), n;
    while ((n = tw.nextNode())) dugum(n);
  }
  function basla(d) {
    if (!d || !d.w || !d.n) return;
    W = d.w; N = d.n;
    if (typeof LANG !== 'undefined' && LANG !== 'tr') return;
    agac(document.body);
    new MutationObserver(function (ml) {
      for (var i = 0; i < ml.length; i++) {
        var m = ml[i];
        if (m.type === 'characterData') dugum(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) agac(m.addedNodes[j]);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  window.kmAdTr = function (s) { return W && typeof s === 'string' ? duzelt(s) : s; };
  try { fetch('data/extra/ad-tr.json').then(function (r) { return r.ok ? r.json() : null; }).then(basla).catch(function () { }); } catch (e) { }
})();
