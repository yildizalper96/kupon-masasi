/* Günün kuponu: risk sekmeleri (21 Kas 2026).
 * Maçlar ana sayfasındaki "Günün düşük riskli kuponu" kutusu (uygulamanın coupon() fonksiyonu) sarılır ve başlık
 * "Günün kuponu" olur; sekmeler: Düşük risk | Orta risk | Yüksek risk.
 *  - Düşük risk: uygulamanın kendi kuponu (değişmedi; ihtimal %70-87).
 *  - Orta risk: ihtimali %55-67 olan seçimler, bandın ortasına (%61) en yakın en çok 3 tanesi (dengeli).
 *  - Yüksek risk: ihtimali %33-47 olan seçimler, bandın ortasına (%40) en yakın en çok 2 tanesi (yüksek oran).
 * Her maçtan en çok bir seçim; seçim sayısını sistem belirler (uygun seçim azsa daha az, hiç yoksa "yok" yazar).
 * Lig sayfasında (Genel bakış) aynı kutu "Haftanın kuponu" adıyla, o ligin 7 gün içindeki maçlarından.
 * Yalnızca başlamamış maçlar. Satırlar uygulamanın kupon satırıyla (cl: "Neden bu seçim?"), ekleme "data-kall" (KPC).
 * Bahis tavsiyesi değildir; hiçbir bahis risksiz değildir.
 */
(function () {
  if (typeof window.coupon !== 'function' || typeof cl !== 'function' || typeof KPC === 'undefined' || typeof kprob !== 'function') return;

  var KAT = {
    orta: { ad: 'Orta risk', lo: 0.55, hi: 0.675, h: 0.61, n: 3, keys: ['1', '2', '1X', 'X2', 'Ü1.5', 'Ü2.5', 'KG Var', 'EG1', 'DG1'] },
    yuksek: { ad: 'Yüksek risk', lo: 0.33, hi: 0.475, h: 0.40, n: 2, keys: ['1', '2', 'Ü2.5', 'Ü3.5', 'KG Var', 'EG2', 'DG1'] }
  };
  var SIRA = ['lo', 'orta', 'yuksek'], sekme = 'lo', KUTU = [], BASLIK = null;

  var bekleyen = function (ms) { var now = Date.now(); return (ms || []).filter(function (m) { try { return m && !m.np && m.p && +m.t > now + 10 * 60e3 && stt(m).k === 'wait'; } catch (e) { return false; } }); };

  // kategori icin secimler: her mactan bandin ortasina en yakin secim, sonra ortaya en yakin n tanesi (mac saatine gore sirali)
  function sec(ms, kat) {
    var K = KAT[kat], out = [];
    bekleyen(ms).forEach(function (m) {
      var best = null;
      K.keys.forEach(function (k) {
        var p = null; try { p = kprob(m, k); } catch (e) { }
        if (p && p >= K.lo && p < K.hi && (!best || Math.abs(p - K.h) < Math.abs(best.p - K.h))) best = { m: m, k: k, p: p };
      });
      if (best) out.push(best);
    });
    out.sort(function (a, b) { return Math.abs(a.p - K.h) - Math.abs(b.p - K.h); });
    return out.slice(0, K.n).sort(function (a, b) { return +a.m.t - +b.m.t; });
  }
  var oranOf = function (x) { try { return kodd(x.m, x.k) || 1 / x.p; } catch (e) { return 1 / x.p; } };

  function panel(ms, kat) {
    var L = sec(ms, kat), K = KAT[kat];
    if (!L.length) return '<p class="mut">Bu gün ' + K.ad.toLowerCase() + ' bandında uygun seçim yok.</p>';
    var od = L.reduce(function (a, x) { return a * oranOf(x); }, 1), p = L.reduce(function (a, x) { return a * x.p; }, 1);
    var i = KPC.push(L.map(function (x) { return { mk: [x.m.c, x.m.h, x.m.a].join('|'), k: x.k }; })) - 1;
    return L.map(function (x) {
      var h = cl({ m: x.m }, { k: x.k, p: x.p, o: 1 / x.p }), lb = null; try { lb = lab(x.k, x.m); } catch (e) { }
      if (!lb) { var t = x.k; try { t = labx(x.k, x.m) || x.k; } catch (e) { } h = h.replace("<div class='cr2'>" + lb, "<div class='cr2'>" + t); } // lab() Ü3.5 bilmiyor: "undefined" yazmasin
      return h;
    }).join('') +
      '<div class="pk"><span class="big">' + od.toFixed(2) + '</span><span class="s">Toplam tahmini oran<br>Birlikte tutma ihtimali ~%' + Math.round(p * 100) + '</span></div>' +
      '<button class="kpb" data-kall="' + i + '">Simülatöre ekle (' + L.length + ' seçim)</button>';
  }
  function ozet(ms, kat) {
    var L = sec(ms, kat); if (!L.length) return KAT[kat].ad;
    return KAT[kat].ad + ' · ' + L.length + ' seçim · tahmini oran ' + L.reduce(function (a, x) { return a * oranOf(x); }, 1).toFixed(2);
  }

  var _coupon = window.coupon;
  window.coupon = function (ms, ttl) {
    var h = _coupon.apply(this, arguments);
    try {
      if (!bekleyen(ms).length) return h; // gecmis gun: eski kutu aynen
      var id = KUTU.push(ms) - 1, kutu = /^<details class='box cpn'/.test(h);
      var bas = kutu ? h.slice(0, h.indexOf('</summary>')) : "<details class='box cpn' id='cpd'><summary class='cps'><h3>Günün tahmini</h3><span class='mut'></span></summary>";
      var lo = kutu ? h.slice(h.indexOf('</summary>') + 10, h.lastIndexOf('</details>')).replace(/^<div class='mut'>[^<]*<\/div>/, '') : (h || '<p class="mut">Bu gün düşük riskli tahmin yok.</p>');
      var loOz = (bas.match(/<span class='mut'>([^<]*)<\/span>$/) || [])[1] || '';
      var oz = sekme === 'lo' ? (loOz ? 'Düşük risk · ' + loOz : 'Düşük risk') : ozet(ms, sekme);
      bas = bas.replace(/<h3>[^<]*<\/h3>/, '<h3>' + (BASLIK || 'Günün tahmini') + '</h3>').replace(/<span class='mut'>[^<]*<\/span>$/, "<span class='mut'>" + oz + '</span>');
      var tabs = '<div class="gk-t" data-gkid="' + id + '">' + SIRA.map(function (k) { return '<button class="gk-c' + (k === sekme ? ' on' : '') + '" data-gks="' + k + '">' + (k === 'lo' ? 'Düşük risk' : KAT[k].ad) + '</button>'; }).join('') + '</div>';
      return bas + '</summary>' + tabs + '<div class="gk-lo"' + (sekme === 'lo' ? '' : ' hidden') + ' data-oz="' + loOz.replace(/"/g, '') + '">' + lo + '</div><div class="gk-p">' + (sekme === 'lo' ? '' : panel(ms, sekme)) + '</div></details>';
    } catch (e) { if (window.console) console.warn('gunun-kuponu:', e); return h; }
  };

  /* Lig sayfası (Genel bakış): o ligin önümüzdeki 7 gündeki maçlarından aynı kutu, "Haftanın kuponu", ilk kartın üstünde */
  if (typeof window.leagueView === 'function') {
    var LIGAC = false;
    document.addEventListener('toggle', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('gk-lig')) LIGAC = t.open; }, true);
    var _lv = window.leagueView;
    window.leagueView = function (c) {
      var h = _lv.apply(this, arguments);
      try {
        if (typeof LGS !== 'undefined' && LGS && LGS.c === c && LGS.s && LGS.s !== 'o') return h; if (window.KMLigY && window.KMLigY()) return h;
        var son = Date.now() + 7 * 864e5, ms = bekleyen((R || []).filter(function (m) { return m.c === c && +m.t <= son; }));
        if (!ms.length) return h;
        BASLIK = 'Haftanın tahmini';
        var k; try { k = window.coupon(ms); } finally { BASLIK = null; }
        if (!k || k.indexOf('gk-t') < 0) return h;
        k = k.replace(/<details class='box cpn' id='cpd'\s*(open)?/, "<details class='box cpn gk-lig' id='cpd'" + (LIGAC ? ' open' : '')); // 1 Ara 2026: lig sayfasinda varsayilan kapali, kullanici acarsa acik kalir
        var i = h.indexOf('<section'); return i >= 0 ? h.slice(0, i) + k + h.slice(i) : h + k;
      } catch (e) { if (window.console) console.warn('gunun-kuponu (lig):', e); return h; }
    };
  }

  /* Paylaşılabilir görsel (21 Kas 2026): Simülatördeki kupon (taslak ya da kayıtlı) 1080x1350 PNG olur (Instagram/X/WhatsApp).
   * Telefonda paylaşım menüsü açılır (Web Share), olmazsa dosya iner. Köşede simuleto.com; "simülasyon, bahis tavsiyesi değildir". */
  function satirSar(ctx, t, w) { var k = String(t).split(' '), out = [], cur = ''; k.forEach(function (x) { var y = cur ? cur + ' ' + x : x; if (ctx.measureText(y).width > w && cur) { out.push(cur); cur = x; } else cur = y; }); if (cur) out.push(cur); return out; }
  function kirp(ctx, t, w) { t = String(t); if (ctx.measureText(t).width <= w) return t; while (t.length > 1 && ctx.measureText(t + '…').width > w) t = t.slice(0, -1); return t + '…'; }
  // marka logosu: "simulet" + top seklinde "o" (index.html #kmball yolu, uygulamadaki .wm ile ayni oranlar)
  function logo(x, F, X, Y, sz, c1, c2) {
    x.save(); x.fillStyle = c1 || '#e8edf1'; x.font = '700 ' + sz + 'px ' + F; try { x.letterSpacing = (-0.035 * sz) + 'px'; } catch (e) { }
    x.fillText('simulet', X, Y); var w = x.measureText('simulet').width; try { x.letterSpacing = '0px'; } catch (e) { }
    var el = document.getElementById('kmball'), d = el && el.getAttribute('d'), b = 0.63 * sz, bx = X + w + 0.045 * sz, by = Y - b + 0.012 * sz;
    if (d && window.Path2D) {
      var k = b / 424; x.translate(bx, by); x.scale(k, k); x.translate(-44, -44);
      var pth = new Path2D(d); x.fillStyle = c2 || '#8EAAEB'; x.strokeStyle = c2 || '#8EAAEB'; x.lineWidth = 16; x.lineJoin = 'round'; x.fill(pth, 'evenodd'); x.stroke(pth);
    } else { x.fillText('o', bx, Y); }
    x.restore();
  }
  // 8 Ara 2026: Ingilizce secildiyse tuval (paylasim gorseli) metinleri de Ingilizce
  var EN = function () { return typeof LANG !== 'undefined' && LANG === 'en'; }, LOC = function () { return EN() ? ((typeof LOCALE !== 'undefined' && LOCALE) || 'en-GB') : 'tr-TR'; };
  var T = function (s) { try { return EN() && typeof I18N !== 'undefined' ? I18N.tx(String(s)) : s; } catch (e) { return s; } }, Z = function (tr, en) { return EN() ? en : tr; };
  var para = function (v) { return (+v).toLocaleString(LOC(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  function rr(x, X, Y, w, h, r) { x.beginPath(); if (x.roundRect) x.roundRect(X, Y, w, h, r); else x.rect(X, Y, w, h); x.fill(); }
  function gorsel(baslik, risk, legs, mik) {
    // 29 Kas 2026: "Bilet" tasarımı (kullanıcı seçimi): kâğıt bilet, marka mavisi başlık, kesik çizgili koçan, barkod.
    // Satır yüksekliği metne göre (uzun maç/seçim alt satıra kayar); tuval boyu içeriğe göre uzar (en az 1080x1350).
    var W = 1080, M = 54, cv = document.createElement('canvas'), x = cv.getContext('2d'), F = (getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif');
    var BG = '#161d2a', PAPER = '#f4f2ec', INK = '#18202c', SUB = '#5b6370', DASH = '#c3c0b6', OK = '#1f9d5c', NO = '#d64541';
    // sonuç: bir seçim yattıysa kart tutmadı; hepsi tuttuysa tuttu; yoksa gösterilmez
    var SON = legs.some(function (l) { return l.res === 'miss'; }) ? 'miss' : legs.every(function (l) { return l.res === 'hit'; }) ? 'hit' : null;
    var TX = M, TW = W - 2 * M, IP = 54, rw = 170, tw = TW - 2 * IP - rw - 20, HH = 270;
    var n = legs.length, lay = legs.map(function (l) {
      x.font = '700 36px ' + F; var a = satirSar(x, l.mac, tw).slice(0, 2);
      x.font = '600 30px ' + F; var c = satirSar(x, l.sec, tw).slice(0, 3);
      x.font = '500 24px ' + F; var b = kirp(x, l.alt, tw);
      return { a: a, b: b, c: c, h: Math.max(a.length * 46 + c.length * 40 + 34 + 40, 124) };
    });
    var leg = lay.reduce(function (t, k) { return t + k.h; }, 0), stub = 210 + (mik > 0 ? 70 : 0);
    var tH = HH + 30 + leg + 40 + stub, H = Math.max(1080, M + tH + 110);
    tH = H - M - 110; cv.width = W; cv.height = H;
    x.fillStyle = BG; x.fillRect(0, 0, W, H);
    // bilet gövdesi + mavi başlık
    x.save(); x.beginPath(); if (x.roundRect) x.roundRect(TX, M, TW, tH, 32); else x.rect(TX, M, TW, tH); x.clip();
    x.fillStyle = PAPER; x.fillRect(TX, M, TW, tH);
    var g = x.createLinearGradient(TX, M, TX + TW, M + HH); g.addColorStop(0, '#121f42'); g.addColorStop(1, '#26407e'); x.fillStyle = g; x.fillRect(TX, M, TW, HH);
    x.restore();
    x.textBaseline = 'alphabetic'; logo(x, F, TX + IP, M + 92, 54, '#ffffff', '#cfdcff');
    x.textAlign = 'right'; x.fillStyle = 'rgba(255,255,255,.78)'; x.font = '600 24px ' + F; try { x.letterSpacing = '3px'; } catch (e) { }
    x.fillText(Z('TAHMİN KARTI · ', 'PREDICTION SLIP · ') + new Date().toLocaleDateString(LOC(), { day: '2-digit', month: '2-digit', year: 'numeric' }), TX + TW - IP, M + 86); x.textAlign = 'left';
    x.fillText(((risk ? T(risk).toLocaleUpperCase(LOC()) + ' · ' : '') + n + Z(' MAÇ', n === 1 ? ' MATCH' : ' MATCHES')), TX + IP + (risk ? 28 : 0), M + 236);
    try { x.letterSpacing = '0px'; } catch (e) { }
    var sw = 0;
    { var st = SON === 'hit' ? Z('✓ TAHMİN KARTI TUTTU', '✓ SLIP HIT') : SON === 'miss' ? Z('✗ TAHMİN KARTI TUTMADI', '✗ SLIP MISSED') : Z('BEKLİYOR', 'PENDING'); x.font = '800 26px ' + F; try { x.letterSpacing = '1.5px'; } catch (e) { }
      sw = x.measureText(st).width + 44; x.fillStyle = SON === 'hit' ? OK : SON === 'miss' ? NO : 'rgba(255,255,255,.16)'; rr(x, TX + TW - IP - sw, M + 200, sw, 52, 26);
      x.fillStyle = '#ffffff'; x.textAlign = 'right'; x.fillText(st, TX + TW - IP - 22, M + 235); x.textAlign = 'left'; try { x.letterSpacing = '0px'; } catch (e) { } }
    x.fillStyle = '#ffffff'; x.font = '800 64px ' + F; x.fillText(kirp(x, T(baslik), TW - 2 * IP), TX + IP, M + 186);
    if (risk) { var RC = { 'Düşük risk': '#22a565', 'Orta risk': '#e0a030', 'Yüksek risk': '#e05248' }[risk] || '#7f8ea0'; x.font = '600 24px ' + F; try { x.letterSpacing = '3px'; } catch (e) { }
      try { x.letterSpacing = '0px'; } catch (e) { }
      x.fillStyle = RC; x.beginPath(); x.arc(TX + IP + 9, M + 228, 9, 0, 7); x.fill(); }
    // seçimler
    var y = M + HH + 30;
    legs.forEach(function (l, i) {
      var k = lay[i], ty = y + 20;
      x.fillStyle = INK; x.font = '700 36px ' + F; k.a.forEach(function (t) { ty += 38; x.fillText(t, TX + IP, ty); ty += 8; });
      x.fillStyle = '#2f3846'; x.font = '600 30px ' + F; k.c.forEach(function (t) { ty += 34; x.fillText(t, TX + IP, ty); ty += 6; });
      x.fillStyle = '#7a8090'; x.font = '500 24px ' + F; ty += 30; x.fillText(k.b, TX + IP, ty);
      var my = y + k.h / 2; x.textAlign = 'right';
      x.fillStyle = INK; x.font = '800 46px ' + F; x.fillText(l.od.toFixed(2), TX + TW - IP, my + 8);
      if (l.res === 'hit' || l.res === 'miss') { x.fillStyle = l.res === 'hit' ? OK : NO; x.font = '700 24px ' + F; x.fillText(l.res === 'hit' ? Z('✓ Tuttu', '✓ Hit') : Z('✗ Tutmadı', '✗ Missed'), TX + TW - IP, my + 42); }
      else { x.fillStyle = '#7a8090'; x.font = '500 24px ' + F; x.fillText(Z('%' + Math.round(l.p * 100), Math.round(l.p * 100) + '%'), TX + TW - IP, my + 42); }
      x.textAlign = 'left';
      y += k.h;
      if (i < n - 1) { x.strokeStyle = DASH; x.lineWidth = 2; x.setLineDash([10, 8]); x.beginPath(); x.moveTo(TX + IP, y); x.lineTo(TX + TW - IP, y); x.stroke(); x.setLineDash([]); }
    });
    // koçan: delikli çizgi + yarım daire kesikler
    var py = M + tH - stub;
    x.strokeStyle = '#b5b1a4'; x.lineWidth = 3; x.setLineDash([14, 10]); x.beginPath(); x.moveTo(TX + 40, py); x.lineTo(TX + TW - 40, py); x.stroke(); x.setLineDash([]);
    x.fillStyle = BG; [TX, TX + TW].forEach(function (cx) { x.beginPath(); x.arc(cx, py, 30, 0, 7); x.fill(); });
    var od = legs.reduce(function (a, l) { return a * l.od; }, 1), pr = legs.reduce(function (a, l) { return a * l.p; }, 1), sy = py + 40;
    if (mik > 0) {
      x.fillStyle = SUB; x.font = '500 28px ' + F; x.fillText(Z('Miktar', 'Stake'), TX + IP, sy + 32); var mw = x.measureText(Z('Miktar', 'Stake')).width;
      x.fillStyle = INK; x.font = '700 32px ' + F; x.fillText(para(mik), TX + IP + mw + 14, sy + 33);
      x.textAlign = 'right'; x.fillStyle = '#3d63c9'; x.font = '800 34px ' + F; var kz = para(mik * od); x.fillText(kz, TX + TW - IP, sy + 34);
      var kw = x.measureText(kz).width; x.fillStyle = SUB; x.font = '500 28px ' + F; x.fillText(Z('Olası kazanç', 'Potential return'), TX + TW - IP - kw - 14, sy + 32); x.textAlign = 'left';
      sy += 70;
    }
    x.fillStyle = INK; x.font = '800 96px ' + F; x.fillText(od.toFixed(2), TX + IP, sy + 92);
    x.fillStyle = SUB; x.font = '600 22px ' + F; try { x.letterSpacing = '2px'; } catch (e) { }
    x.fillText(Z('TOPLAM TAHMİNİ ORAN · %' + Math.round(pr * 100) + ' İHTİMAL', 'TOTAL ESTIMATED ODDS · ' + Math.round(pr * 100) + '% CHANCE'), TX + IP, sy + 134); try { x.letterSpacing = '0px'; } catch (e) { }
    // barkod (süs)
    var bx = TX + TW - IP - 230, by = sy + 30, bxi = 0, ws = [3, 1, 2, 1, 4, 2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 4, 2, 1, 2, 3, 1, 2, 1, 3, 2, 1, 4, 1, 2, 1, 3, 2];
    x.fillStyle = INK; ws.forEach(function (w, i) { if (i % 2 === 0) x.fillRect(bx + bxi, by, w * 2.4, 72); bxi += w * 2.4 + 2; });
    x.fillStyle = '#7f8b96'; x.font = '500 22px ' + F; x.textAlign = 'center';
    x.fillText(Z('simuleto.com · Simülasyondur, bahis tavsiyesi değildir · Hiçbir bahis risksiz değildir · 18+', 'simuleto.com · Simulation, not betting advice · No bet is risk-free · 18+'), W / 2, H - 48); x.textAlign = 'left';
    return cv;
  }
  // Simülatör kuponu (taslak KPD ya da kayıtlı KPS) -> görsel; seçimlerin kayıtlı ihtimal/oranı kullanılır
  function paylas(baslik, L, mik) {
    if (!L || !L.length) { try { kToast('Paylaşılacak tahmin yok', 2); } catch (e) { } return; }
    var legs = L.map(function (q) {
      var m = (R || []).find(function (r) { return [r.c, r.h, r.a].join('|') === q.mk; }); if (!m) return null;
      var p = +q.p || null, od = +q.od || null; try { if (!p) p = kprob(m, q.k); if (!od) od = kodd(m, q.k); } catch (e) { }
      if (!p) return null;
      var lig = (typeof LGNM !== 'undefined' && LGNM[m.c]) || m.c, saat = ''; try { saat = new Date(m.t).toLocaleDateString(LOC(), { day: 'numeric', month: 'short' }) + ' ' + new Date(m.t).toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' }); } catch (e) { }
      var sec = q.k; try { sec = String(labx(q.k, m)).replace(/\s*\([^)]*\)\s*$/, ''); } catch (e) { }
      var res = null; try { res = pso(m, { k: q.k }); } catch (e) { }
      return { mac: T(m.h + ' – ' + m.a), alt: T(lig) + ' · ' + saat, sec: T(sec), p: p, od: od || 1 / p, res: res };
    }).filter(Boolean);
    if (!legs.length) { try { kToast('Paylaşılacak tahmin yok', 2); } catch (e) { } return; }
    var risk = null; try { var r = window.KMA && KMA.analyze(L).risk; risk = r === 'low' ? 'Düşük risk' : r === 'mid' ? 'Orta risk' : r === 'high' ? 'Yüksek risk' : null; } catch (e) { }
    mik = +mik; if (!(mik > 0 && mik < 1e7)) mik = 0;
    var cv = gorsel(baslik, risk, legs, mik);
    cv.toBlob(function (blob) {
      if (!blob) return;
      var ad = 'simuleto-tahmin-karti.png', file = null; try { file = new File([blob], ad, { type: 'image/png' }); } catch (e) { }
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file], title: 'Simuleto', text: baslik + ' · simuleto.com' }).catch(function () { });
        return;
      }
      var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = ad; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      try { kToast('Tahmin kartı indirildi', 1); } catch (e) { }
    }, 'image/png');
  }
  // Simülatör: taslağa ve kayıtlı kuponlara "Görsel olarak paylaş" düğmesi
  if (typeof window.kupHtml === 'function') {
    var _kh = window.kupHtml;
    window.kupHtml = function () {
      var h = _kh.apply(this, arguments);
      try {
        h = h.replace("<button class='kpb2' data-kclr='1'>Taslağı temizle</button></div>", "$&<button class='kpb2 gk-shd' data-gksd='1'>Görsel olarak paylaş</button>");
        h = h.replace(/<button class='kpc-b' data-kshare='([^']+)'>[^<]*<\/button>/g, function (x, id) { return x + "<button class='kpc-b' data-gkss='" + id + "'>Görsel olarak paylaş</button>"; });
      } catch (e) { }
      return h;
    };
  }
  window.KMGK_gorsel = gorsel;

  document.addEventListener('click', function (e) {
    var sd = e.target && e.target.closest && e.target.closest('[data-gksd],[data-gkss]');
    if (sd) {
      e.preventDefault(); e.stopPropagation();
      if (sd.hasAttribute('data-gksd')) { var nm = ((document.getElementById('kpname') || {}).value || (typeof KPEN !== 'undefined' && KPEN) || '').trim(); paylas(nm || 'Tahmin kartım', typeof KPD !== 'undefined' ? KPD : [], typeof KPST !== 'undefined' ? KPST : 0); }
      else { var id = sd.getAttribute('data-gkss'), sl = (typeof KPS !== 'undefined' ? KPS : []).find(function (z) { return String(z.id) === id; }); if (sl) paylas(sl.name || 'Tahmin kartım', sl.legs, sl.stake); }
      return;
    }
    var b = e.target && e.target.closest && e.target.closest('[data-gks]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var el = b.closest('details'), t = el && el.querySelector('.gk-t'), ms = t && KUTU[+t.getAttribute('data-gkid')]; if (!ms) return;
    sekme = b.getAttribute('data-gks'); if (SIRA.indexOf(sekme) < 0) sekme = 'lo';
    t.querySelectorAll('[data-gks]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-gks') === sekme); });
    var lo = el.querySelector('.gk-lo'), p = el.querySelector('.gk-p'), oz = el.querySelector('summary .mut');
    if (sekme === 'lo') { lo.hidden = false; p.innerHTML = ''; if (oz) oz.textContent = lo.getAttribute('data-oz') ? 'Düşük risk · ' + lo.getAttribute('data-oz') : 'Düşük risk'; }
    else { lo.hidden = true; p.innerHTML = panel(ms, sekme); if (oz) oz.textContent = ozet(ms, sekme); }
  }, true);

  (function css() {
    var s = document.createElement('style');
    s.textContent = '.gk-t{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0 6px}' +
      '.gk-c{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:600 13px var(--f,inherit);padding:7px 4px;border-radius:999px;border:1px solid var(--ln);background:none;color:var(--mut);cursor:pointer}' +
      '.gk-shd{display:block;width:100%!important;margin:8px 0 0!important}.gk-lig{margin-bottom:12px}.gk-c.on{background:var(--sf2,var(--sf));color:var(--ink);border-color:var(--ink)}' +
      '@media (max-width:360px){.gk-t{gap:4px}.gk-c{font-size:11.5px;padding:7px 1px;letter-spacing:-.1px}}';
    document.head.appendChild(s);
  })();

  window.KMGK = { sec: sec };
})();
