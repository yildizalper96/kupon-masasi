// Dokunma davranisi: (1) parmak degdigi anda gorsel tepki, (2) yatay kaydirma parmagi takip eder, (3) titresim yalniz gercek olayda.
// Alt menu / arama dairesi konumuna DOKUNMA (bkz. memory alt-menu-konumu): burada nav'a transform/bottom yazilmaz.
(function () {
  // ---- 1) basma tepkisi: pointerdown'da sinif, kalkinca/iptalde kaldir
  var SEL = 'button,a,summary,label,select,[role=button],[data-tm],[data-pl],[data-pn],[data-kmm],[data-k],[data-dd],[data-pk],.mr';
  var cur = null, tm = 0;
  function clr() { if (cur) { cur.classList.remove('kmbas'); cur = null; } clearTimeout(tm); }
  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button) return;
    var t = e.target && e.target.closest && e.target.closest(SEL);
    if (!t || t.disabled) return;
    clr(); cur = t; t.classList.add('kmbas');
    tm = setTimeout(clr, 4000); // takilirsa kendi kendine kalksin
  }, { passive: true, capture: true });
  ['pointerup', 'pointercancel', 'pointerleave', 'dragstart', 'scroll'].forEach(function (n) { document.addEventListener(n, clr, { passive: true, capture: true }); });
  // iOS :active icin bos touchstart dinleyicisi
  document.addEventListener('touchstart', function () { }, { passive: true });

  // ---- 2) yatay kaydirma parmagi takip eder (FotMob gibi): mac sayfasinda baslik ve sekme seridi sabit, yalniz icerik kayar.
  // Gecis karari app.js'teki touchend'de; burada gorsel takip, gecis olduysa yeni icerik yandan kayarak gelir, olmadiysa geri yaylanir.
  // (2 Ara 2026) iPhone gibi: icerik parmagi 1:1 izler; karar mesafe VEYA hiza gore (fiske). Gecis olunca eski icerik
  // once ekrandan kayarak cikar (kompozitorde), sonra render calisir ve yeni icerik ters yandan kayarak gelir -> render takilmasi gorunmez.
  var sx = 0, sy = 0, yatay = null, hedefler = [], uygun = false, hedef = 0, rafId = 0, lx = 0, lt = 0, vx = 0, gecisVar = false;
  var EAS = 'cubic-bezier(.22,.9,.3,1)';
  function ayaripKaydirilir(n) { while (n && n !== document.body) { if (n.scrollWidth > n.clientWidth + 2) { var o = getComputedStyle(n).overflowX; if (o === 'auto' || o === 'scroll') return true; } n = n.parentElement; } return false; }
  function icerik() { // mac/oyuncu/takim sayfasi: sekme seridinden (.kmyap) sonraki kardesler; yoksa tum #app
    var app = document.getElementById('app'); if (!app) return [];
    // mac/lig sayfasinda sekme seridi, ana sayfada gun seridi sabit kalir; yalniz altindaki icerik kayar
    var s = app.querySelector(':scope > .kmyap') || app.querySelector(':scope > .kmgun');
    if (!s) return [app];
    var l = [], n = s.nextElementSibling; while (n) { l.push(n); n = n.nextElementSibling; } return l;
  }
  function yaz(l, x, ms, op) { l.forEach(function (e) { e.style.willChange = x === null ? '' : 'transform'; e.style.transition = ms ? 'transform ' + ms + 'ms ' + EAS + ',opacity ' + ms + 'ms ease' : 'none'; e.style.transform = x === null ? '' : 'translate3d(' + x + 'px,0,0)'; e.style.opacity = op == null ? '' : String(op); }); }
  function temizle(l, ms) { setTimeout(function () { if (!gecisVar || l !== hedefler) l.forEach(function (x) { x.style.transition = ''; x.style.transform = ''; x.style.willChange = ''; x.style.opacity = ''; }); }, ms + 30); }
  // genislik yarisindan sonra hafif direnc (ekran bosalmasin)
  function direnc(dx) { var W = window.innerWidth || 375, a = Math.abs(dx), h = W * 0.6; return (dx < 0 ? -1 : 1) * (a <= h ? a : h + (a - h) * 0.4); }
  document.addEventListener('touchstart', function (e) {
    var t = e.touches[0]; sx = lx = t.clientX; sy = t.clientY; lt = Date.now(); vx = 0; yatay = null; hedef = 0; if (!gecisVar) hedefler = [];
    uygun = !gecisVar && e.touches.length === 1 && !ayaripKaydirilir(e.target) && !(e.target.closest && e.target.closest('nav,input,textarea,select,#kmarae,#kpq,#kmara,[data-kmdeg],.kmpx,[data-kasag],#ltq0,[role=dialog]'));
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!uygun || e.touches.length !== 1) return;
    var t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy, now = Date.now();
    vx = vx * 0.3 + (t.clientX - lx) / Math.max(now - lt, 1) * 0.7; lx = t.clientX; lt = now;
    if (yatay === null && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) { yatay = Math.abs(dx) > Math.abs(dy) * 1.3; if (yatay) hedefler = icerik(); }
    if (!yatay) return;
    if (e.cancelable) e.preventDefault(); // tarayici sayfayi kendisi yana/asagi kaydirmasin
    hedef = direnc(dx);
    if (!rafId) rafId = requestAnimationFrame(function () { rafId = 0; yaz(hedefler, hedef, 0); });
  }, { passive: false });
  // app.js touchend karari icin: yatay takip yoksa null (app.js eski kurali kullanir)
  window.kmSwKarar = function (dx) {
    if (!yatay || !hedefler.length) return null;
    var W = window.innerWidth || 375; if (Date.now() - lt > 90) vx = 0;
    return Math.abs(dx) > W * 0.25 || (Math.abs(vx) > 0.3 && (vx < 0) === (dx < 0) && Math.abs(dx) > 30);
  };
  // gecis (2 Ara 2026, iPhone sayfa itme): go() (render) hemen calisir; eski icerigin ekranda gorunen parcalari ayni yerde
  // sabitlenip geri eklenir, eski ve yeni icerik yan yana BIRLIKTE kayar -> arada siyah/bos ekran kalmaz.
  window.kmSwGecis = function (dx, go) {
    var eski = yatay && hedefler.length ? hedefler : icerik(), W = window.innerWidth || 375, H = window.innerHeight || 700, yon = dx < 0 ? -1 : 1;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    var az = false; try { az = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
    if (az || !eski.length) { go(); return; }
    gecisVar = true; hedefler = eski;
    var bas = yatay ? hedef : 0, app = document.getElementById('app');
    // ekranda gorunen eski parcalarin konumu (donusumsuz)
    var gor = [];
    eski.forEach(function (e) { var r = e.getBoundingClientRect(); var L = r.left - bas; if (r.bottom > 0 && r.top < H && r.height > 0) gor.push({ e: e, t: r.top, l: L, w: r.width }); });
    try { go(); } catch (e) { }
    var yeni = icerik();
    if (eski[0] && eski[0].isConnected && yeni[0] === eski[0]) { // degisen bir sey olmadi: geri yaylan
      yaz(eski, 0, 280, null); gecisVar = false; temizle(eski, 280); return;
    }
    // eski parcalari ayni ekran konumunda sabitle (secicileri bozulmasin diye yine #app icinde)
    var tut = [];
    gor.forEach(function (g) {
      var e = g.e, st = e.style; st.position = 'fixed'; st.top = g.t + 'px'; st.left = g.l + 'px'; st.width = g.w + 'px'; st.margin = '0'; st.boxSizing = 'border-box'; st.zIndex = '1'; st.pointerEvents = 'none';
      st.transition = 'none'; st.transform = 'translate3d(' + bas + 'px,0,0)'; st.opacity = ''; app && app.appendChild(e); tut.push(e);
    });
    hedefler = yeni; yaz(yeni, bas - yon * W, 0, null);
    void document.body.offsetWidth;
    var kalan = W - Math.min(Math.abs(bas), W), ms = Math.round(Math.max(220, Math.min(340, kalan / Math.max(Math.abs(vx), 1.4) + 120)));
    yaz(tut, yon * W, ms, null); yaz(yeni, 0, ms, null);
    setTimeout(function () { tut.forEach(function (e) { e.remove(); }); gecisVar = false; temizle(yeni, 0); }, ms + 20);
  };
  function birak() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    var y = yatay; yatay = null;
    if (gecisVar || !y || !hedefler.length) return; // gecis basladiysa kmSwGecis yonetir
    var l = hedefler;
    // app.js touchend'i bizden once calisir; gecis olmadiysa geri yaylan
    yaz(l, 0, 280, null); temizle(l, 280);
  }
  document.addEventListener('touchend', birak, { passive: true });
  document.addEventListener('touchcancel', birak, { passive: true });

  // ---- 2b) alt menu (FotMob/iOS gibi): parmakla gezerken altinda cam "mercek" gezer, uzerinden gecilen sekme ANINDA acilir.
  // Konum/boyut CSS'te; burada nav'a transform/bottom yazilmaz (mercek nav'in icinde ayri oge).
  (function () {
    var nav = document.querySelector('nav'); if (!nav) return;
    var lens = document.createElement('i'); lens.id = 'kmlens'; lens.setAttribute('aria-hidden', 'true'); nav.appendChild(lens);
    var bas = null, acik = null, gezdi = false, x0 = 0;
    var altta = function (x, y) { var e = document.elementFromPoint(x, y); return e && e.closest ? e.closest('nav button:not(.kmmenu)') : null; };
    var mercek = function (x) {
      var r = nav.getBoundingClientRect(), b = nav.querySelector('button'), w = b ? b.getBoundingClientRect().width : 64;
      var l = Math.max(r.left + 4, Math.min(r.right - w - 4, x - w / 2)) - r.left;
      lens.style.width = w + 'px'; lens.style.transform = 'translate3d(' + l + 'px,0,0) scale(1.12)';
    };
    nav.addEventListener('touchstart', function (e) { var t = e.touches[0]; bas = altta(t.clientX, t.clientY); acik = bas; gezdi = false; x0 = t.clientX; }, { passive: true });
    nav.addEventListener('touchmove', function (e) {
      if (!bas) return; var t = e.touches[0];
      if (!gezdi && Math.abs(t.clientX - x0) > 6) { gezdi = true; nav.classList.add('kmgez'); }
      if (!gezdi) return;
      if (e.cancelable) e.preventDefault();
      mercek(t.clientX);
      var b = altta(t.clientX, Math.min(t.clientY, nav.getBoundingClientRect().bottom - 8));
      if (b && b !== acik) { acik = b; b.click(); try { KMHap(); } catch (x) { } }
    }, { passive: false });
    var bitir = function (e) {
      var g = gezdi; gezdi = false; bas = null; nav.classList.remove('kmgez');
      if (g && e.cancelable) e.preventDefault(); // surukleme sonunda ikinci (sentetik) tiklama olmasin
    };
    nav.addEventListener('touchend', bitir, { passive: false });
    nav.addEventListener('touchcancel', bitir, { passive: false });
  })();

  // ---- 3) titresim: yalniz gercek olayda (kupon degisti, favori, bildirim). Yazarken titremez.
  var lbl = null, son = 0;
  window.KMHap = function () {
    var n = Date.now(); if (n - son < 120) return; son = n;
    var a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return;
    try { if (navigator.vibrate) { navigator.vibrate(10); return; } } catch (e) { }
    try { // iOS Safari: anahtar (switch) onay kutusu dokunsal geri bildirim verir (iOS 18+)
      if (!lbl) {
        lbl = document.createElement('label'); lbl.setAttribute('aria-hidden', 'true'); lbl.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
        var i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; lbl.appendChild(i); document.body.appendChild(lbl);
      }
      lbl.click();
    } catch (e) { }
  };
})();
