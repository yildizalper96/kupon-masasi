// Tanitim (ilk acilis rehberi, 15 Ara 2026): 6 sayfa. Telefonda tam ekran (ustte cizim, altta kart, kaydirma), masaustunde ortada pencere.
// Kim gorur: yeni ziyaretci, 18+ notunu (km_18, yasal.js) onayladiktan hemen sonra, yalniz ana sayfadaysa (#/ ya da bos).
// Dogrudan bir mac/takim linkiyle gelen once icerigi gorur; tanitim sonraki duz acilista (km_tanitim='bekle').
// Eski kullanici (yukleniste km_18 zaten var) otomatik gormez; menu > "Nasil kullanilir" ile herkes acabilir.
// Metinler TR + EN burada (translate=no; I18N katmani dokunmaz). Gorseller sitenin gercek ekranlari (img/tanitim, tools/tanitim-gorsel.mjs);
// inmezse sema cizim gosterilir (takim adi, skor, oran uydurulmaz).
(function () {
  var K = 'km_tanitim';
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function en() { try { return (typeof LANG !== 'undefined' ? LANG : document.documentElement.lang) === 'en'; } catch (e) { return false; } }
  function duz() { var h = location.hash || ''; return h === '' || h === '#' || h === '#/'; }
  function masa() { return window.matchMedia('(min-width:1100px)').matches; }
  function buyuk() { return masa() && window.matchMedia('(min-height:600px)').matches; }

  var I = function (d) { return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var IC = {
    kalkan: I('<path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>'),
    veri: I('<path d="M5 20V10M12 20V4M19 20v-7"/>'),
    kisi: I('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'),
    takvim: I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    canli: I('<path d="M3 12h4l2-5 4 10 2-5h6"/>'),
    yildiz: I('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>'),
    ara: I('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>'),
    kupa: I('<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 21h8M9 17h6"/>'),
    yuzde: I('<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>'),
    form: I('<path d="M3 17l5-5 4 3 8-8"/><path d="M15 7h5v5"/>'),
    saha: I('<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="M12 5v14"/><circle cx="12" cy="12" r="2.5"/>'),
    soru: I('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>'),
    ekle: I('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>'),
    halka: I('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    katman: I('<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>'),
    kart: I('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>'),
    onay: I('<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>'),
    paylas: I('<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>'),
    zil: I('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>'),
    bulut: I('<path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9.5a4.3 4.3 0 0 1-.5 8.5z"/>'),
    tel: I('<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>'),
    tema: I('<circle cx="12" cy="12" r="9"/><path d="M12 3v18" /><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>'),
    ok: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    geri: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>'
  };

  // ---- semalar (uydurma veri yok: cubuklar ve bos satirlar)
  var L = function (w, c) { return '<i class="tn-l' + (c ? ' ' + c : '') + '" style="width:' + w + '%"></i>'; };
  var CIZ = {
    hos: function () {
      return '<div class="tn-logo"><b class="wm">simulet<svg class="o" viewBox="44 44 424 424" aria-hidden="true"><use href="#kmball"/></svg></b></div>' +
        '<div class="tn-kart tn-c"><div class="tn-sat">' + L(30) + '<span class="tn-bar"><i style="width:55%" class="g"></i><i style="width:20%" class="m"></i><i style="width:25%" class="r"></i></span></div>' +
        '<div class="tn-sat">' + L(26) + '<span class="tn-bar"><i style="width:35%" class="g"></i><i style="width:30%" class="m"></i><i style="width:35%" class="r"></i></span></div>' +
        '<div class="tn-sat">' + L(34) + '<span class="tn-bar"><i style="width:62%" class="g"></i><i style="width:18%" class="m"></i><i style="width:20%" class="r"></i></span></div></div>' +
        '<div class="tn-18"><b>18+</b><span>' + (en() ? 'Simulator · no betting' : 'Simülatör · bahis yok') + '</span></div>';
    },
    mac: function () {
      var gun = en() ? ['Yest.', 'Today', 'Tmrw'] : ['Dün', 'Bugün', 'Yarın'];
      function sat(c) { return '<div class="tn-ms"><span class="tn-dk' + (c ? ' ' + c : '') + '"></span>' + L(22) + '<i class="tn-sk"></i>' + L(22) + '</div><div class="tn-ma"><i class="tn-nk"></i>' + L(38, 'a') + '</div>'; }
      return '<div class="tn-gun"><span>' + gun[0] + '</span><span class="on">' + gun[1] + '</span><span>' + gun[2] + '</span></div>' +
        '<div class="tn-kart"><div class="tn-lb"><i class="tn-top"></i>' + L(34) + '</div>' + sat('cn') + sat('') + sat('') + '</div>';
    },
    detay: function () {
      var y = en() ? ['Home', 'Draw', 'Away'] : ['Ev', 'Beraberlik', 'Deplasman'];
      return '<div class="tn-kart tn-c"><div class="tn-bas"><i class="tn-top b"></i><i class="tn-sk b"></i><i class="tn-top b"></i></div>' +
        '<div class="tn-uc">' + y.map(function (t, i) { return '<div><small>' + t + '</small><span class="tn-hb"><i class="' + ['g', 'm', 'r'][i] + '" style="height:' + [70, 38, 48][i] + '%"></i></span></div>'; }).join('') + '</div>' +
        '<div class="tn-frm"><i class="g"></i><i class="g"></i><i class="m"></i><i class="r"></i><i class="g"></i></div></div>' +
        '<div class="tn-kart tn-neden"><span class="tn-ib">' + IC.soru + '</span><div>' + '<b>' + (en() ? 'Why this pick?' : 'Neden bu seçim?') + '</b>' + L(90, 'a') + L(70, 'a') + '</div></div>';
    },
    sim: function () {
      var r = en() ? ['Low risk', 'Medium', 'High'] : ['Düşük risk', 'Orta', 'Yüksek'];
      function s(z) { return '<div class="tn-ss' + (z ? ' z' : '') + '"><i class="tn-nk' + (z ? ' w' : '') + '"></i><span>' + L(70) + L(45, 'a') + '</span><i class="tn-od"></i></div>'; }
      return '<div class="tn-risk">' + r.map(function (t, i) { return '<span class="' + (i ? '' : 'on') + '">' + t + '</span>'; }).join('') + '</div>' +
        '<div class="tn-kart">' + s() + s(1) + s() +
        '<div class="tn-top2"><div><small>' + (en() ? 'Chance all hit' : 'Birlikte tutma ihtimali') + '</small><span class="tn-hal"><i></i></span></div></div></div>';
    },
    kart: function () {
      var t = en() ? ['Hit', 'Missed', 'Pending'] : ['Tuttu', 'Tutmadı', 'Bekliyor'];
      function k(c, x) { return '<div class="tn-tk"><i class="tn-nk ' + c + '"></i><span>' + L(60) + L(40, 'a') + '</span><em class="' + c + '">' + x + '</em></div>'; }
      return '<div class="tn-kart">' + k('g', t[0]) + k('r', t[1]) + k('m', t[2]) + '</div>' +
        '<div class="tn-bilet"><div class="tn-bh"><b class="wm">simulet<svg class="o" viewBox="44 44 424 424" aria-hidden="true"><use href="#kmball"/></svg></b></div>' + L(80) + L(60) + L(70) + '<div class="tn-bk"></div></div>';
    },
    basla: function () {
      return '<div class="tn-ikon">' + [IC.bulut, IC.tel, IC.tema, IC.zil].map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>';
    }
  };

  var GOR = { hos: 'hos', mac: 'mac', detay: 'detay', sim: 'sim', kart: 'kart', basla: 'menu' };
  function sayfalar() {
    var E = en();
    var ios = /iP(hone|ad|od)/.test(navigator.userAgent) && !window.MSStream;
    var kurulu = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    var ana = kurulu ? null : (masa() ? null : [IC.tel, ios ? (E ? 'On iPhone: Share → Add to Home Screen' : 'iPhone\'da: Paylaş → Ana Ekrana Ekle') : (E ? 'Add to your home screen from the browser menu' : 'Tarayıcı menüsünden ana ekrana ekle')]);
    return [
      { c: 'hos', h: E ? 'Welcome to Simuleto' : 'Simuleto\'ya hoş geldin', s: E ? 'Analyse matches, simulate your prediction. No betting here.' : 'Maçları analiz et, tahminini simüle et. Bahis yaptırmaz.',
        m: [[IC.veri, E ? 'Model confidence: how often our picks really hit' : 'Model güveni: önerdiğimiz tahminlerin gerçek tutma oranı'],
            [IC.katman, E ? 'Prediction of the day: low, medium and high risk' : 'Günün tahmini: düşük, orta ve yüksek risk'],
            [IC.soru, E ? '"Why this pick?" shows the reason behind each pick' : '"Neden bu seçim?" her tahminin dayanağını gösterir'],
            [IC.kalkan, E ? 'No prediction is risk-free. Not for under-18s' : 'Hiçbir tahmin risksiz değildir. 18 yaş altı için değildir']] },
      { c: 'mac', h: E ? 'Matches' : 'Maçlar', s: E ? 'Pick a day; matches come league by league.' : 'Bir gün seç, maçlar lig lig gelsin.',
        m: [[IC.takvim, E ? 'Change the date to open any day\'s matches' : 'Tarihi değiştir, istediğin günün maçlarını aç'],
            [IC.canli, E ? 'Score and minute when live, result when finished' : 'Canlıda skor ve dakika, bitince sonuç'],
            [IC.onay, E ? 'After the match, the row shows whether our picks hit' : 'Maç bitince tahminlerin tutup tutmadığı satırda görünür'],
            [IC.ara, E ? 'Search for a team, league or player' : 'Aramadan takım, lig veya oyuncu bul'],
            [IC.ok, E ? 'Tap a match to open its page' : 'Bir maça dokun, maç sayfası açılsın']] },
      { c: 'detay', h: E ? 'Match page' : 'Maç sayfası', s: E ? 'Everything about a match in one place.' : 'Bir maçla ilgili her şey tek yerde.',
        m: [[IC.yuzde, E ? 'Match result: odds and model probability side by side' : 'Maç sonucu: oran ve model ihtimali yan yana'],
            [IC.form, E ? 'Standings and last five matches' : 'Puan durumu ve son 5 maç formu'],
            [IC.saha, E ? 'Tabs: lineups, stats, table, head-to-head, trends' : 'Sekmeler: kadro, istatistik, tablo, karşılıklı maçlar, seriler'],
            [IC.ekle, E ? 'Before kick-off: "+ Add to simulator" next to each pick' : 'Maç başlamadan: her tahminin yanında "+ Simülatöre ekle"']] },
      { c: 'sim', h: E ? 'Simulator' : 'Simülatör', s: E ? 'Combine your picks and see the chance they all hit.' : 'Seçimlerini birleştir, birlikte tutma ihtimalini gör.',
        m: [[IC.ekle, E ? 'Collect picks with "+ Add to simulator" on match pages' : 'Maç sayfalarında "+ Simülatöre ekle" ile seçimleri topla'],
            [IC.yuzde, E ? 'Odds and chance for each pick, total odds' : 'Her seçimin oranı ve ihtimali, toplam oran'],
            [IC.halka, E ? 'Card analysis: chance they all hit and a risk label' : 'Kart analizi: birlikte tutma ihtimali ve risk etiketi'],
            [IC.kart, E ? 'Enter an amount and tap "Save simulation"' : 'Miktarı yaz, "Simülasyonu kaydet"e bas'],
            [IC.kisi, E ? 'The simulator needs a free account' : 'Simülatör için ücretsiz üyelik gerekir']] },
      { c: 'kart', h: E ? 'Your prediction cards' : 'Tahmin kartların', s: E ? 'Your saved cards and virtual balance.' : 'Kaydettiğin kartlar ve sanal kasan.',
        m: [[IC.kart, E ? 'A saved card waits as "Pending"' : 'Kaydedilen kart "Bekliyor" olarak listelenir'],
            [IC.onay, E ? 'When the matches end: hit or missed, balance updated' : 'Maçlar bitince tuttu / tutmadı, kasan güncellenir'],
            [IC.takvim, E ? 'Optionally shown on that day\'s Matches page too' : 'İstersen o günün Maçlar sayfasında da görünür'],
            [IC.paylas, E ? 'Share your card as an image' : 'Kartını görsel olarak paylaş']] },
      { c: 'basla', h: E ? 'You\'re ready' : 'Hazırsın', s: E ? 'You can come back to this guide from the menu.' : 'Bu rehbere menüden tekrar dönebilirsin.',
        m: [[IC.bulut, E ? 'Sign in (optional): cards and settings on every device' : 'Giriş yap (isteğe bağlı): kartların ve ayarların her cihazda'],
            ana,
            [IC.tema, E ? 'Light/dark theme and language in the menu' : 'Açık/koyu tema ve dil menüde']].filter(Boolean), son: 1 }
    ];
  }

  var kok = null, idx = 0, S = [], once = null;
  function ciz() {
    var E = en(), p = S[idx], N = S.length; sonBuyuk = buyuk();
    // gercek ekran goruntusu (tools/tanitim-gorsel.mjs uretir); inmezse sema cizim
    kok.querySelector('.tn-gor').innerHTML = S.map(function (s, i) {
      // masaustu (>=1100, sitenin masaustu duzeni): tarayici cercevesinde masaustu goruntusu; telefon/tablet: telefon cercevesi
      var ds = buyuk(), cer = ds ? '<div class="tn-pc"><div class="tn-pcb"><i></i><i></i><i></i><span>simuleto.com</span></div>' : '<div class="tn-tel">';
      return '<div class="tn-cz' + (i === idx ? ' on' : '') + '" data-c="' + s.c + '">' + cer + '<img src="img/tanitim/' + (E ? 'en' : 'tr') + '-' + (ds ? 'd-' : '') + GOR[s.c] + '.jpg" alt="" decoding="async" onerror="this.closest(\'.tn-cz\').classList.add(\'yok\')"></div><div class="tn-sema">' + CIZ[s.c]() + '</div></div>';
    }).join('');
    var g = kok.querySelector('.tn-yazi');
    g.innerHTML = '<h2 id="tn-h">' + p.h + '</h2><p class="tn-s">' + p.s + '</p><ul>' + p.m.map(function (x) { return '<li><i>' + x[0] + '</i><span>' + x[1] + '</span></li>'; }).join('') + '</ul>';
    kok.querySelector('.tn-nok').innerHTML = S.map(function (s, i) { return '<button type="button" class="' + (i === idx ? 'on' : '') + '" data-tn-git="' + i + '" aria-label="' + (i + 1) + '/' + N + '"></button>'; }).join('');
    var ileri = kok.querySelector('.tn-ileri');
    ileri.innerHTML = p.son ? (E ? 'Let\'s go' : 'Başla') + IC.ok : (E ? 'Continue' : 'Devam') + IC.ok;
    kok.querySelector('.tn-geri').hidden = idx === 0;
    kok.querySelector('.tn-gec').hidden = !!p.son;
    var gir = kok.querySelector('.tn-gir'), uye = false;
    try { uye = !!((window.KMCLOUD && KMCLOUD.on && KMCLOUD.user()) || (typeof FUID !== 'undefined' && FUID)); } catch (e) { }
    gir.hidden = false; gir.style.visibility = (!p.son || uye) ? 'hidden' : '';   // yer kaplasin: dugmeler her sayfada ayni yerde
    gir.textContent = E ? 'Sign in' : 'Giriş yap';
    kok.querySelector('.tn-say').textContent = (idx + 1) + ' / ' + N;
    g.classList.remove('tn-gir-an'); void g.offsetWidth; g.classList.add('tn-gir-an');
  }
  function git(i) { if (i < 0 || i >= S.length || i === idx) return; idx = i; ciz(); }
  function kapat(sonra) {
    if (!kok) return;
    ls(K, '1');
    var k = kok; kok = null;
    k.classList.add('kapan'); document.documentElement.classList.remove('tn-acik');
    document.removeEventListener('keydown', tus, true);
    setTimeout(function () { k.remove(); if (sonra) sonra(); else if (once && once.focus) try { once.focus(); } catch (e) { } }, 220);
  }
  function tus(e) {
    if (!kok) return;
    if (e.key === 'Escape') { e.preventDefault(); kapat(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); git(idx + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); git(idx - 1); }
    else if (e.key === 'Tab') { var f = [].slice.call(kok.querySelectorAll('button:not([hidden])')).filter(function (b) { return b.offsetParent; }); if (!f.length) return; var a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  }
  function ac(bas) {
    if (kok) return;
    var E = en();
    S = sayfalar(); idx = Math.max(0, Math.min(bas || 0, S.length - 1)); once = document.activeElement;
    kok = document.createElement('div');
    kok.id = 'kmtanitim'; kok.className = 'kmtn'; kok.setAttribute('role', 'dialog'); kok.setAttribute('aria-modal', 'true'); kok.setAttribute('aria-labelledby', 'tn-h'); kok.setAttribute('translate', 'no');
    kok.innerHTML = '<div class="tn-i">' +
      '<div class="tn-ust"><b class="wm" aria-hidden="true">simulet<svg class="o" viewBox="44 44 424 424"><use href="#kmball"/></svg></b><span class="tn-say"></span>' +
        '<button type="button" class="tn-gec">' + (E ? 'Skip' : 'Geç') + '</button><button type="button" class="tn-x" aria-label="' + (E ? 'Close' : 'Kapat') + '">' + IC.x + '</button></div>' +
      '<div class="tn-gor" aria-hidden="true"></div>' +
      '<div class="tn-alt"><div class="tn-yazi" aria-live="polite"></div><div class="tn-nok"></div>' +
        '<div class="tn-dug"><button type="button" class="tn-geri" aria-label="' + (E ? 'Back' : 'Geri') + '">' + IC.geri + '</button><button type="button" class="tn-ileri"></button></div>' +
        '<button type="button" class="tn-gir"></button></div></div>';
    kok.addEventListener('click', function (e) {
      if (e.target === kok) { kapat(); return; }
      var b = e.target.closest('button'); if (!b) return;
      try { KMHap(); } catch (x) { }
      if (b.classList.contains('tn-ileri')) { if (S[idx].son) kapat(); else git(idx + 1); }
      else if (b.classList.contains('tn-geri')) git(idx - 1);
      else if (b.classList.contains('tn-gec') || b.classList.contains('tn-x')) kapat();
      else if (b.classList.contains('tn-gir')) kapat(function () { var n = document.querySelector('nav button[data-t="u"]'); if (n) n.click(); });
      else if (b.dataset.tnGit) git(+b.dataset.tnGit);
    });
    // kaydirma (telefon): yatay surukleme sayfa degistirir
    var x0 = null, y0 = 0;
    kok.addEventListener('touchstart', function (e) { var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; }, { passive: true });
    kok.addEventListener('touchend', function (e) { if (x0 == null) return; var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) git(idx + (dx < 0 ? 1 : -1)); }, { passive: true });
    document.addEventListener('keydown', tus, true);
    document.body.appendChild(kok);
    document.documentElement.classList.add('tn-acik');
    ciz();
    if (window.matchMedia('(hover:hover)').matches) setTimeout(function () { if (kok) kok.querySelector('.tn-ileri').focus({ preventScroll: true }); }, 50);   // telefonda odak cercevesi gorunmesin
  }
  var sonBuyuk = null;
  window.addEventListener('resize', function () { if (!kok) return; var b = buyuk(); if (b !== sonBuyuk) { sonBuyuk = b; ciz(); } });
  window.kmTanitim = { ac: ac, kapat: kapat };
  window.addEventListener('kmdil', function () { if (kok) { S = sayfalar(); ciz(); } });

  // ---- otomatik acilis
  var d = ls(K);
  if (d === '1') return;
  function dene() { if (duz()) setTimeout(function () { if (!document.getElementById('km18')) ac(0); }, 350); else ls(K, 'bekle'); }
  if (d === 'bekle') { if (duz()) setTimeout(function () { if (!document.getElementById('km18')) ac(0); }, 900); return; }
  if (ls('km_18')) { ls(K, '1'); return; }   // eski kullanici: otomatik gosterme, menude var
  document.addEventListener('click', function f(e) {
    if (!e.target.closest || !e.target.closest('.km18-b')) return;
    document.removeEventListener('click', f, true);
    dene();
  }, true);
})();
