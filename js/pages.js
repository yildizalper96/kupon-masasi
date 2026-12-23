// Tasarim v2: masaustu (>=1100px) mac ve takim sayfalari, FotMob duzeninde.
// Uygulamanin detail() ve teamView() fonksiyonlarini sarar; telefonda/tablette eski gorunum aynen kalir.
// Veri: uygulamanin kendi verisi (R, TM, SLG, LU, LVD, PS, NW, pick/pa) + istege bagli ek veri
// data/extra/latest.json (istatistik ajani doldurur; sozlesme CLAUDE.md "Ek veri sozlesmesi").
// Ek veri yoksa ilgili kart HIC gosterilmez; veri uydurulmaz.
(function () {
  if (typeof detail !== 'function' || typeof teamView !== 'function') return;
  const MQ = matchMedia('(min-width:0px)'); // masaustu tasarimi her genislikte (telefon: tek sutun, css/app.css 'Mobil' blogu)
  let X = { matches: {}, teams: {} };
  const ekYukle = () => fetch('data/extra/latest.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => {
    if (j && typeof j === 'object') { X = { matches: j.matches || {}, teams: j.teams || {}, at: j.at }; try { render(); } catch (e) { } }
  }).catch(() => { });
  (window.kmBoot||function(p){return p})(ekYukle()); (window.kmReloaders = window.kmReloaders || []).push(ekYukle);

  const E = s => (typeof stE === 'function' ? stE(s) : String(s == null ? '' : s));
  // kaynak: yalnizca marka adi (ayrinti yok)
  const KYM = /statz.ai|API-Football|Transfermarkt|FBref|Sofascore|FotMob|WhoScored|Opta|Understat|Flashscore|Soccerway|ESPN|BBC|UEFA|FIFA|Wikipedia/ig;
  const KY = s => { s = String(s == null ? '' : s); const m = [...new Set((s.match(KYM) || []).map(x => x.replace(/^api-football$/i, 'API-Football')))]; if (m.length) return m.join(', '); const t = s.split(/[;|(,]|.s|.$/)[0].trim(); return t || 'kayıtlı veri'; };
  window.KMKAY = KY;
  const key = m => [m.c, m.h, m.a].join('|');
  // dis kaynakli lig (window.KMLX, data/standings/<LIG>.json): ev sahibinin stadyumu (Wikipedia); ek veri dosyasinda varsa o gecerli
  function disMac(m) {
    const sd = window.KMLX && window.KMLX[m.c], r = sd && (sd.rows || []).find(x => x.n === m.h);
    return r && r.st ? { venue: { name: r.st, city: r.city || '', cap: r.cap || 0, surface: r.surface || '' } } : null;
  }
  const xm = m => { const e = (X.matches && X.matches[key(m)]) || {}; if (e.venue) return e; const d = disMac(m); return d ? Object.assign({}, d, e) : e; };
  const xt = n => (X.teams && X.teams[n]) || {};
  const card = (cls, inner) => `<section class="kmc ${cls || ''}">${inner}</section>`;
  const today = () => dk(new Date());
  const gunEtiket = t => { const d = dk(t), n = new Date(); if (d === today()) return 'Bugün'; if (d === dk(new Date(n.getTime() + 864e5))) return 'Yarın'; if (d === dk(new Date(n.getTime() - 864e5))) return 'Dün'; return ''; };
  const uzunTarih = t => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' });
  const kisaTarih = t => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', weekday: 'short' });
  const ligAd = c => (typeof N !== 'undefined' && N[c]) || (LN[c] ? LN[c].split(' – ').pop() : c);
  const ulke = c => (LN[c] ? LN[c].split(' – ')[0] : '');
  const ic = {
    tarih: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/></svg>',
    stad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9c0-2 4-4 9-4s9 2 9 4v6c0 2-4 4-9 4s-9-2-9-4z"/><path d="M3 9c0 2 4 4 9 4s9-2 9-4"/></svg>',
    tv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 21h8"/></svg>',
    geri: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6l-6 6 6 6"/></svg>',
    konum: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>',
  };
  const sonuc = r => r === 'G' ? 'g' : r === 'M' ? 'm' : 'b';
  const son5 = n => (typeof SLG !== 'undefined' && SLG[n] ? SLG[n].slice(-5) : []);
  // siradaki mac: yuklu maclar (R) + takimin tum yarismalari (data/api/takim/<id>.json; CL/kupa maclari R'de olmayabilir)
  const siradaki = n => {
    const r = R.filter(x => (x.h === n || x.a === n) && stt(x).k === 'wait').sort((a, b) => a.t - b.t)[0];
    try {
      const j = takimIdx(n), id = takimId(n); if (!j || !Array.isArray(j.m) || !id) return r;
      const now = Date.now(), lim = r ? r.t.getTime() - 3 * 36e5 : Infinity;
      const row = j.m.filter(x => (x[7] === 'NS' || x[7] === 'TBD') && (+x[3] === id || +x[4] === id) && Date.parse(x[0]) > now && Date.parse(x[0]) < lim).sort((p, q) => Date.parse(p[0]) - Date.parse(q[0]))[0];
      if (!row) return r;
      const t = new Date(Date.parse(row[0])), ad = k => +k === id ? n : tkKanon((j.t || {})[k] || '');
      const ayni = R.find(x => Math.abs(x.t - t) < 2 * 864e5 && takimId(x.h) === +row[3] && takimId(x.a) === +row[4]);
      if (ayni) return stt(ayni).k === 'wait' ? ayni : r;
      const h = ad(row[3]), a = ad(row[4]);
      return h && a ? { c: row[1], h, a, t, yok: 1 } : r;
    } catch (e) { return r; }
  };
  const kmmA = x => x && !x.yok ? ` data-kmm="${E(key(x))}"` : '';
  // R'de olmayan (takim dosyasindan bulunan) siradaki maclar: tiklaninca np olarak R'ye eklenir
  const YOKM = {};

  // ================= MAC SAYFASI =================
  function macBaslik(m) {
    const s = stt(m), x = xm(m), gun = gunEtiket(m.t), tbm = tabloSatir(m.c);
    // siralama: macin oynandigi yarismanin tablosundaki yer (CL macinda CL sirasi); tablo yoksa takimin kendi ligi
    const alt = n => { const q = tbm.find(y => y.n === n); if (q && q.r) return `${E(ligAd(m.c))} · ${q.r}.`; const r = x.rank && (n === m.h ? x.rank.h : x.rank.a); if (r) return E(r); const t = TM[n]; if (t && t.r) return `${E(ligAd(t.l))} · ${t.r}.`; const mn = !TM[n] && tmMilli(n); return mn && mn.rk ? `FIFA #${mn.rk}` : ''; };
    const orta = s.sc
      ? `<b class="kmskor">${s.sc[0]} - ${s.sc[1]}</b>${(s.k === 'live' || s.k === 'on') && !s.old ? `<span class="kmdk">${typeof lmin === 'function' ? lmin(m) : 'Canlı'}</span>` : `<span>${s.k === 'ft' ? 'Maç sonu' : 'Son skor'}</span>`}`
      : `<b class="kmskor">${hm(m.t)}</b><span>${gun || dd(m.t)}</span>`;
    const bilgi = [`<span>${ic.tarih}${E(uzunTarih(m.t))}, ${hm(m.t)}</span>`];
    if (x.venue && x.venue.name) bilgi.push(`<span>${ic.stad}${E(x.venue.name)}</span>`);
    if (x.tv) bilgi.push(`<span>${ic.tv}${E(x.tv)}</span>`);
    const sek = [['a', 'Analiz'], ['p', 'Bilgiler'], ['k', 'Kadro'], ['i', 'İstatistik'], ['z', 'Tablo'], ['m', 'Maçlar'], ['s', 'Seriler']];
    return `<div class="kmc kmh">
      <div class="kmh-ust"><button class="kmgeri" data-bk="1">${ic.geri}<span>Maçlar</span></button>
        <div class="kmh-lig" data-kmgolig="${E(m.c)}">${ligLg(m.c, 'orta')}${E(ligAd(m.c))}${x.round || m.rd ? ' · ' + E(x.round || m.rd) : ''}</div><span></span></div>
      <div class="kmh-bilgi">${bilgi.join('')}</div>
      <div class="kmh-skor">
        <div class="kmtk ev"><div><b data-tm="${E(m.h)}">${E(m.h)}</b><small>${alt(m.h)}</small></div><span class="kmtl" data-tm="${E(m.h)}">${bd(m.h, 1)}</span></div>
        <div class="kmorta">${orta}</div>
        <div class="kmtk dep"><span class="kmtl" data-tm="${E(m.a)}">${bd(m.a, 1)}</span><div><b data-tm="${E(m.a)}">${E(m.a)}</b><small>${alt(m.a)}</small></div></div>
      </div>
      ${typeof dgl === 'function' ? dgl(m) : ''}
      <div class="kmsek">${sek.map(([k, l]) => `<button data-dt="${k}" class="${dt === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    </div>`;
  }
  // ---- TELEFON (<=1099px) mac basligi: geri dugmesi, buyuk logolar alt alta ad, skor, golculer; ayri yapiskan serit (kucuk skor + sekmeler) ----
  const DAR = matchMedia('(max-width:1099px)');
  function macBaslikMobil(m) {
    const s = stt(m), x = xm(m), gun = gunEtiket(m.t), canli = s.k === 'live' || s.k === 'on', tbm = tabloSatir(m.c);
    const alt = n => { const q = tbm.find(y => y.n === n); if (q && q.r) return `${q.r}. sırada`; const r = x.rank && (n === m.h ? x.rank.h : x.rank.a); if (r) return E(r); const t = TM[n]; return t && t.r && t.l === m.c ? `${t.r}. sırada` : ''; };
    const dk = canli && !s.old, durum = s.k === 'ft' ? 'Maç sonu' : dk ? (typeof lmin === 'function' ? lmin(m) : 'Canlı') : 'Son skor';
    const orta = s.sc ? `<b class="kmskor">${s.sc[0]} - ${s.sc[1]}</b><span class="${dk ? 'cn kmdk' : ''}">${durum}</span>`
      : `<b class="kmskor saat">${hm(m.t)}</b><span>${E(gun || kisaTarih(m.t))}</span>`;
    const tk = (n, c) => { const a = alt(n); return `<div class="kmtk ${c}"><span class="kmtl" data-tm="${E(n)}">${bd(n, 1)}</span><b data-tm="${E(n)}">${E(n)}</b>${a ? `<small>${a}</small>` : ''}</div>`; };
    const sek = [['a', 'Analiz'], ['p', 'Bilgiler'], ['k', 'Kadro'], ['z', 'Tablo'], ['i', 'İstatistik'], ['m', 'Maçlar'], ['s', 'Seriler']];
    const tur = x.round || m.rd;
    return `<div class="kmc kmh kmhm">
      <div class="kmhm-ust"><button class="kmgeri" data-bk="1" aria-label="Geri">${ic.geri}</button><div class="kmhm-lig"><span class="kmhm-lgb" data-kmgolig="${E(m.c)}" role="link" tabindex="0">${ligLg(m.c, 'orta')}<span>${E(ligAd(m.c))}${tur ? ' · ' + E(tur) : ''}</span></span></div><span class="kmhm-bos"></span></div>
      <div class="kmh-skor">${tk(m.h, 'ev')}<div class="kmorta">${orta}</div>${tk(m.a, 'dep')}</div>
      ${typeof dgl === 'function' ? dgl(m) : ''}
    </div>
    <div class="kmyap"><div class="kmmini"><button class="kmgeri" data-bk="1" aria-label="Geri">${ic.geri}</button><div class="kmmini-s">${bd(m.h, 1)}<b>${s.sc ? s.sc[0] + ' - ' + s.sc[1] : hm(m.t)}</b>${bd(m.a, 1)}</div><span class="kmhm-bos"></span></div>
      <div class="kmsek">${sek.map(([k, l]) => `<button data-dt="${k}" class="${dt === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>`;
  }
  // telefon Bilgiler sekmesi: lig/tur ve tarih karti (veri yoksa satir yok)
  function macBilgiKarti(m) {
    const x = xm(m), tur = x.round || m.rd, gun = gunEtiket(m.t);
    return card('kmmbilgi', `<div class="kmmb-r">${ligLg(m.c, 'orta')}<b>${E(ligAd(m.c))}</b>${tur ? `<span>· ${E(tur)}</span>` : ''}</div>
      <div class="kmmb-r"><i class="kmmb-i">${ic.tarih}</i><b>${E(gun || uzunTarih(m.t))}</b><span>${hm(m.t)}</span></div>
      ${x.tv ? `<div class="kmmb-r"><i class="kmmb-i">${ic.tv}</i><b>${E(x.tv)}</b></div>` : ''}`);
  }
  // yapiskan seritte kucuk skor: buyuk baslik ekrandan cikinca gorunur
  // (2 Ara 2026) serit akista yer kaplamaz (fixed); kare basina bir kez olculur (rAF), yukseklik degiskenleri yalniz degisince yazilir
  let yapRaf = 0, yapMH = -1, yapYH = -1;
  const yapGuncelle = () => {
    yapRaf = 0; const y = document.querySelector('#app > .kmyap'); if (!y) return;
    const mn = y.querySelector('.kmmini'), s = document.querySelector('#app > .kmhm .kmh-skor'), de = document.documentElement.style;
    const mh = mn ? mn.offsetHeight : 0, yh = mh + (y.offsetHeight || 0);
    if (mh !== yapMH) { yapMH = mh; if (mh) de.setProperty('--miniH', mh + 'px'); else de.removeProperty('--miniH'); }
    if (yh !== yapYH) { yapYH = yh; de.setProperty('--yapH', yh + 'px'); }
    if (s) y.classList.toggle('mini', s.getBoundingClientRect().bottom < mh);
  };
  const yapIste = () => { if (!yapRaf) yapRaf = requestAnimationFrame(yapGuncelle); };
  addEventListener('scroll', yapIste, { passive: true }); addEventListener('resize', yapIste, { passive: true });
  try { new MutationObserver(yapIste).observe(document.getElementById('app') || document.body, { childList: true }); } catch (e) { }
  // puan tablosu gorunumu (telefon): Kisa / Tam / Form
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-kmtv]'); if (!b) return;
    const k = b.closest('.kmtablo'); if (!k) return;
    k.dataset.v = b.dataset.kmtv; k.querySelectorAll('[data-kmtv]').forEach(x => x.classList.toggle('on', x === b));
  });
  // ---- oyuncu fotografi (API-Football): kimlik ya da adres varsa; yuklenmezse bas harf dairesi kalir ----
  const fotoUrl = (takim, p) => {
    if (p && p.ph) return p.ph;
    if (p && Number.isFinite(+p.id) && +p.id > 0) return `https://media.api-sports.io/football/players/${+p.id}.png`;
    try { if (window.KMX && typeof KMX.photo === 'function') { const u = KMX.photo(takim, p && (p.n || p)); if (u) return u; } } catch (e) { }
    try { const id = fotoAdId(takim, p && (p.n || p)); if (id) return `https://media.api-sports.io/football/players/${id}.png`; } catch (e) { }
    return '';
  };
  // teknik direktor fotografi (2 Ara 2026): data/teams/coaches.json (tools/fetch-coaches.mjs, API-Football /coachs). Ad tutmazsa (antrenor degismis) gosterilmez.
  let KMCO = null;
  const coYukle = () => fetch('data/teams/coaches.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => { if (j && j.t) { const ilk = !KMCO; KMCO = j.t; if (ilk) { try { render(); } catch (e) { } } } }).catch(() => { });
  ((window.kmBootCache || !window.kmSonra) ? f => f() : window.kmSonra)(coYukle); (window.kmReloaders = window.kmReloaders || []).push(coYukle);
  function hocaFoto(n, ad) {
    try { const id = takimId(n), c = KMCO && id && KMCO[id]; if (!c || !c.id) return ''; const x = faN(ad), y = faN(c.n); if (x && y && !(x === y || x.split(' ').pop() === y.split(' ').pop())) return ''; return `https://media.api-sports.io/football/coachs/${c.id}.png`; } catch (e) { return ''; }
  }
  // ad -> API oyuncu kimligi (2 Ara 2026): once takimin API oyuncu listesi (PS "LIG|Takim" p[10]), sonra tum kulup/milli kadrolarinda tek eslesme (KMX.sq).
  // Ayni soyadli iki oyuncu varsa (belirsiz) kimlik verilmez: yanlis fotograf gosterilmez.
  const FAI = { n: -1, t: null, a: null };
  const faN = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  function fotoAdId(takim, ad) {
    const a = faN(ad); if (!a) return null;
    const ps = typeof PS !== 'undefined' ? PS : {}, sq = (window.KMX && KMX.sq) || {}, boy = Object.keys(ps).length + Object.keys(sq).length;
    if (FAI.n !== boy) {
      const t = {}, g = {}, ekle = (tm, n, id) => { if (!(+id > 0) || !n) return; const k = faN(n); (t[faN(tm)] = t[faN(tm)] || {})[k] = +id; (g[k] = g[k] || new Set()).add(+id); };
      for (const k in ps) { const v = ps[k], tm = k.split('|').slice(1).join('|'); (v && v.p || []).forEach(r => ekle(tm, r[0], r[10])); }
      for (const id in sq) { const v = sq[id]; (v && v.p || []).forEach(r => ekle(v.n, r.n, r.id)); }
      FAI.n = boy; FAI.t = t; FAI.a = g;
    }
    const ess = (x, y) => x === y || (x.split(' ').pop() === y.split(' ').pop() && x[0] === y[0]);
    const tt = FAI.t[faN(takim)];
    if (tt) { if (tt[a]) return tt[a]; const l = Object.keys(tt).filter(k => ess(k, a)); if (l.length === 1) return tt[l[0]]; }
    const g = FAI.a[a]; return g && g.size === 1 ? [...g][0] : null;
  }
  const fotoImg = u => u ? `<img class="kmfoto" src="${E(u)}" alt="" decoding="async" referrerpolicy="no-referrer" onload="(this.parentNode||this).classList.add('hf')" onerror="this.remove()">` : '';
  const basH = n => String(n || '').replace(/[^A-Za-zÇĞİÖŞÜçğıöşü. ]/g, '').trim().split(' ').pop().replace('.', '').slice(0, 2).toUpperCase();
  const renk = n => { try { const c = TC[n]; if (c) return c; } catch (e) { } return ['#4a5a68', '#cbd5dc']; };
  // sakatlik nedeni (API-Football, Ingilizce) -> Turkce; bilinmeyen parca kalirsa genel karsilik
  const SKT = { 'knock': 'Darbe', 'minor knock': 'Hafif darbe', 'injury': 'Sakatlık', 'illness': 'Hastalık', 'unknown': 'Bilinmiyor', 'yellow cards': 'Sarı kart cezası', 'yellow card': 'Sarı kart cezası', 'red card': 'Kırmızı kart cezası', 'virus': 'Virüs', 'suspended': 'Cezalı', 'suspension through sports court': 'Spor mahkemesi cezası', 'inactive': 'Aktif değil', 'concussion': 'Beyin sarsıntısı', 'tired': 'Yorgunluk', 'rest': 'Dinlenme', 'fitness': 'Kondisyon eksikliği', 'lacking match fitness': 'Maç kondisyonu eksik', 'international duty': 'Milli takım görevi', 'loan agreement': 'Kiralık sözleşmesi', 'medical condition': 'Sağlık sorunu', 'health problems': 'Sağlık sorunu', 'appendicitis': 'Apandisit', 'tonsillitis': 'Bademcik iltihabı', 'hernia': 'Fıtık', 'wound': 'Yara', 'heart condition': 'Kalp rahatsızlığı', 'heart problems': 'Kalp rahatsızlığı', "coach's decision": 'Teknik direktör kararı', 'personal reasons': 'Kişisel nedenler', 'pneumonia': 'Zatürre', 'cancer': 'Kanser', 'contusion': 'Ezilme', 'convalescence': 'Nekahet', 'bowel disease': 'Bağırsak hastalığı', 'stomach disorder': 'Mide rahatsızlığı', 'quarantine': 'Karantina', 'stress': 'Stres', 'overload': 'Aşırı yüklenme', 'doping': 'Doping cezası', 'surgery': 'Ameliyat', 'operation': 'Ameliyat', 'knee surgery': 'Diz ameliyatı', 'groin operation': 'Kasık ameliyatı', 'cold': 'Soğuk algınlığı', 'dead leg': 'Bacakta ezilme', 'jumpers knee': 'Sıçrayıcı dizi', 'collapsed lung': 'Akciğer sönmesi', 'escape clause': 'Serbest kalma maddesi', 'ligament stretching': 'Bağ esnemesi', 'cruciate ligament rupture': 'Çapraz bağ kopması', 'knee medial ligament tear': 'Diz iç yan bağ yırtığı', 'achilles tendon rupture': 'Aşil tendonu kopması', 'distortion of the ankle': 'Ayak bileği burkulması', 'fracture of lower leg': 'Alt bacak kırığı', 'hamstring': 'Arka adale', 'thigh problems': 'Uyluk sorunu', 'ankle problems': 'Ayak bileği sorunu', 'achilles tendon problems': 'Aşil tendonu sorunu', 'gashed leg': 'Bacakta kesik', 'muscle bruise': 'Kas ezilmesi', 'back bruise': 'Sırtta ezilme', 'bruised foot': 'Ayakta ezilme', 'off the roster': 'Kadro dışı', 'not in squad': 'Kadro dışı', 'out of squad': 'Kadro dışı', 'not registered': 'Lisansı yok', 'disciplinary': 'Disiplin cezası', 'disciplinary reasons': 'Disiplin cezası', 'national team': 'Milli takım görevi', 'family reasons': 'Ailevi nedenler', 'lack of fitness': 'Kondisyon eksikliği', 'fatigue': 'Yorgunluk', 'muscle fatigue': 'Kas yorgunluğu', 'flu': 'Grip', 'covid-19': 'Covid-19', 'coronavirus': 'Covid-19', 'loan': 'Kiralık', 'ineligible': 'Oynama hakkı yok', 'questionable': 'Belirsiz', 'doubtful': 'Şüpheli', 'red card suspension': 'Kırmızı kart cezası' };
  const SKP = { 'acl knee': 'Ön çapraz bağ', 'mcl knee': 'İç yan bağ', 'lcl knee': 'Dış yan bağ', 'pcl knee': 'Arka çapraz bağ', 'thigh': 'Uyluk', 'hamstring': 'Arka adale', 'hamstring muscle': 'Arka adale', 'knee': 'Diz', 'muscle': 'Kas', 'ankle': 'Ayak bileği', 'ankle/foot': 'Ayak bileği/ayak', 'groin': 'Kasık', 'calf': 'Baldır', 'calf/shin': 'Baldır/kaval', 'calf muscle': 'Baldır kası', 'back': 'Sırt', 'foot': 'Ayak', 'shoulder': 'Omuz', 'head': 'Baş', 'leg': 'Bacak', 'hip/thigh': 'Kalça/uyluk', 'hip': 'Kalça', 'hand': 'El', 'achilles': 'Aşil', 'achilles tendon': 'Aşil tendonu', 'toe': 'Ayak parmağı', 'rib': 'Kaburga', 'ribs': 'Kaburga', 'abdominal': 'Karın', 'arm': 'Kol', 'facial': 'Yüz', 'face': 'Yüz', 'nose': 'Burun', 'pelvis': 'Leğen kemiği', 'heel': 'Topuk', 'eye': 'Göz', 'neck': 'Boyun', 'chest': 'Göğüs', 'finger': 'Parmak', 'gluteal': 'Kalça kası', 'mouth': 'Ağız', 'collarbone': 'Köprücük kemiği', 'wrist': 'Bilek', 'jaw': 'Çene', 'kidney': 'Böbrek', 'cheekbone': 'Elmacık kemiği', 'elbow': 'Dirsek', 'shin': 'Kaval kemiği', 'thumb / wrist': 'Başparmak/bilek', 'buttock': 'Kalça', 'adductor': 'İç bacak kası', 'forearm': 'Ön kol', 'leg ': 'Bacak', 'lower-body': 'Alt vücut', 'lower body': 'Alt vücut', 'upper body': 'Üst vücut', 'upper-body': 'Üst vücut', 'lower back': 'Bel', 'shinbone': 'Kaval kemiği', 'tibia': 'Kaval kemiği', 'fibula': 'Kamış kemiği', 'metatarsal': 'Tarak kemiği', 'quadriceps': 'Ön adale', 'quad': 'Ön adale', 'meniscus': 'Menisküs', 'cruciate ligament': 'Çapraz bağ', 'ligament': 'Bağ', 'tendon': 'Tendon', 'spine': 'Omurga', 'skull': 'Kafatası' };
  const sakatTr = r => {
    const s = String(r || '').trim(), k = s.toLowerCase(); if (!s) return 'Sakatlık'; if (SKT[k]) return SKT[k];
    let m = k.match(/^(.+?) (injury|strain|problems?|bruise|tear|surgery|operation)$/); if (m && SKP[m[1]]) return SKP[m[1]] + ({ strain: ' zorlanması', problems: ' sorunu', problem: ' sorunu', bruise: ' ezilmesi', tear: ' yırtığı', surgery: ' ameliyatı', operation: ' ameliyatı' }[m[2]] || ' sakatlığı');
    m = k.match(/^(broken|fractured|dislocated|sprained) (.+)$/); if (m && SKP[m[2]]) return SKP[m[2]] + ({ broken: ' kırığı', fractured: ' kırığı', dislocated: ' çıkığı', sprained: ' burkulması' })[m[1]];
    if (/card|suspen|ban/i.test(k)) return 'Cezalı'; if (/injur|strain|tear|fractur|broken|bruise|surgery|operation/i.test(k)) return 'Sakatlık'; if (/roster|squad/i.test(k)) return 'Kadro dışı'; if (/^[a-z0-9 '/.,()-]+$/i.test(s)) return 'Bilinmiyor'; return s;
  };
  window.kmSakatTr = sakatTr;
  // sakat / cezali satiri: tur ikonu (sakat: kirmizi arti, kirmizi kart cezasi, sari kart cezasi, supheli: soru) + Turkce neden
  const eksTur = r => { const k = String(r || '').toLowerCase(); if (/yellow/.test(k)) return 'sk2'; if (/suspen|red card|card|ceza/.test(k)) return 'kk'; if (/doubt|question|şüphe/.test(k)) return 'sp'; if (/inactive|international|coach|personal|loan|^rest$|tired|fitness|escape|quarantine|roster|squad|family|registered|ineligible/.test(k)) return 'ek'; return 'sak'; };
  const EKSIC = { sak: ['✚', 'Sakat'], kk: ['', 'Cezalı'], sk2: ['', 'Cezalı'], sp: ['?', 'Şüpheli'], ek: ['–', 'Eksik'] };
  const eksSatir = x => { const t = eksTur(x.r), [ic, ad] = EKSIC[t], ne = x.r ? sakatTr(x.r) : ad, ns = ne === ad || ne === 'Sakatlık' || ne === 'Bilinmiyor' || (t !== 'sak' && ne === 'Cezalı'); return `<div class="kmeks"><i class="kmei ${t}" title="${E(ad)}" aria-label="${E(ad)}">${ic}</i><div><b>${E(x.n)}</b><small>${E(ns ? ad : ad + ' · ' + ne)}</small></div></div>`; };
  window.kmEksSatir = eksSatir;
  const nedenTr = r => { const s = String(r || ''); if (/suspen|card|ceza/i.test(s)) return 'Cezalı'; if (/injur|muscle|knee|ankle|hamstring|sakat/i.test(s)) return 'Sakat'; if (/doubt|şüphe/i.test(s)) return 'Şüpheli'; return s || 'Eksik'; };
  // davet listesi: FotMob kadro sekmesi duzeni (iki takim yan yana, mevkiye gore gruplu, fotografli)
  function davetListesi(m) {
    const X = window.KMX; if (!X || !X.byKey || !X.sq) return '';
    const e = X.byKey[key(m)]; if (!e) return '';
    const yan = [[m.h, e.hid, 'h'], [m.a, e.aid, 'a']];
    if (!yan.some(s => X.sq[s[1]] && X.sq[s[1]].p && X.sq[s[1]].p.length)) return '';
    const GR = [['K', 'Kaleciler'], ['D', 'Defans'], ['O', 'Orta saha'], ['F', 'Forvet']];
    const kol = ([n, id]) => {
      const sq = X.sq[id]; const [a, b] = renk(n);
      if (!sq || !sq.p || !sq.p.length) return `<div class="kmdl"><div class="kmdl-b">${bd(n)}<b>${E(n)}</b></div><p class="kmbos">Kadro listesi yok.</p></div>`;
      const sat = p => `<div class="kmoyr"><span class="kmav" style="--ka:${a};--kb:${b}"><i>${E(basH(p.n))}</i>${fotoImg(fotoUrl(n, p))}</span><div><b class="kmpln" data-pn="${E(n + '|' + p.n)}">${E(p.n)}</b><small>${p.no ? '#' + E(p.no) : ''}${p.no && p.a ? ' · ' : ''}${p.a ? E(p.a) + ' yaş' : ''}</small></div></div>`;
      return `<div class="kmdl"><div class="kmdl-b">${bd(n)}<b>${E(n)}</b><span>${sq.p.length} oyuncu</span></div>${GR.map(([k, l]) => { const ps = sq.p.filter(p => (p.p || '') === k); return ps.length ? `<h5>${l}</h5>${ps.map(sat).join('')}` : ''; }).join('')}</div>`;
    };
    const inj = e.inj || [];
    const eks = s => { const o = inj.filter(x => x.s === s); return o.length ? o.map(eksSatir).join('') : '<p class="kmbos">Açıklanan eksik yok.</p>'; };
    return card('kmkadro kmdavet', `<div class="kmkb kmkb1"><h3>Davet edilen oyuncular</h3></div>
      <p class="kmnot">Resmi ilk 11 açıklanınca (genelde maçtan 1 saat önce) burada sahada dizilişiyle görünür.</p>
      <div class="kmiki kmdl2">${kol(yan[0])}${kol(yan[1])}</div>
      <h4 class="kmalt">Sakat ve cezalı oyuncular</h4><div class="kmiki"><div>${eks('h')}</div><div>${eks('a')}</div></div>
      <p class="kmkay">Davet listesidir, maç kadrosu değildir. Kaynak: API-Football</p>`);
  }
  // resmi ilk 11 (API ham veri, grid "satir:sutun"): FotMob gibi yatay saha, fotografli
  // mac istatistigi: uygulamanin STX tablosu; yenileme arasinda bossa dogrudan mac verisinden (details.json live)
  function stxOf(m) {
    try { const s = STX[key(m)]; if (s && (s.t || s.p)) return s; } catch (e) { }
    const X = window.KMX, e = X && X.byKey && X.byKey[key(m)], l = e && e.live;
    return l && (l.t || l.p) ? { t: l.t, p: l.p, src: 'API-Football' } : null;
  }
  // ================= BILGILER SEKMESI (FotMob mac sayfasi sirasi) =================
  // Veri: STX[k] (istatistik t, oyuncu puanlari p), LVD[k] (olaylar), KMX luRaw/lu (resmi 11, antrenor). Yoksa kart gizlenir.
  // 29 Kas 2026: adN/ayniAd onbellekli (oyuncu dizini on binlerce kez cagiriyordu; donmanin bir nedeni). Donen dizi degistirilmez.
  const ADNC = new Map(), ADJC = new Map();
  const adN = x => { const s = String(x || ''); let v = ADNC.get(s); if (v) return v; v = s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/İ/g, 'i').toLowerCase().replace(/\./g, '').trim().split(/\s+/).filter(Boolean); if (ADNC.size > 60000) ADNC.clear(); ADNC.set(s, v); return v; };
  const adJ = x => { const s = String(x || ''); let v = ADJC.get(s); if (v === undefined) { v = adN(s).join(' '); if (ADJC.size > 60000) ADJC.clear(); ADJC.set(s, v); } return v; };
  const ayniAd = (a, b) => { const x = adN(a), y = adN(b); if (!x.length || !y.length) return false; if (adJ(a) === adJ(b)) return true; return x[x.length - 1] === y[y.length - 1] && x[0][0] === y[0][0]; };
  // oyuncu satiri: [ad, ?, puan, dakika, gol, asist, ..., kart(9), degisiklik(10) "▲58"/"▼70"]
  // oyuncu istatistigi yayinlanmayan kupalarda (23 Ara 2026) sahadaki gol/kart/degisiklik isaretleri mac olaylarindan
  function olayStat(m, s, ad) {
    const X = window.KMX, e = X && X.byKey && X.byKey[key(m)], ev = e && e.live && e.live.ev; if (!Array.isArray(ev)) return null;
    const r = [ad, '', '', '', 0, 0, '', '', '', '', ''], es = n => ayniAd(String(n || '').replace(/\s*\(.*\)$/, ''), ad); let var1 = false;
    ev.forEach(x => { if (x.s !== s) return;
      if (x.k === 'g') { if (/kendi kalesine/.test(x.a)) return; if (es(x.a)) { r[4]++; var1 = true; } else if (x.b && es(x.b)) { r[5]++; var1 = true; } }
      else if ((x.k === 'y' || x.k === 'r') && es(x.a)) { r[9] += x.k === 'r' ? 'R' : 'Y'; var1 = true; }
      else if (x.k === 's') { if (es(x.a)) { r[10] = '▲' + x.m; var1 = true; } else if (es(x.b)) { r[10] = '▼' + x.m; var1 = true; } } });
    return var1 ? r : null;
  }
  function oyuncuStat(m, s, ad) {
    const st = stxOf(m); const l = st && st.p && st.p[s]; if (!Array.isArray(l) || !l.length) return olayStat(m, s, ad);
    return l.find(r => r[0] === ad) || l.find(r => ayniAd(r[0], ad)) || null;
  }
  const puanSinif = (p, enIyi) => enIyi ? 'iy' : p >= 7 ? 'g' : p >= 5 ? 'o' : 'k';
  function enIyiPuan(m) { const st = stxOf(m); if (!st || !st.p) return null; let b = null; ['h', 'a'].forEach(s => (st.p[s] || []).forEach(r => { if (+r[2] > 0 && (!b || +r[2] > +b[2])) b = r; })); return b; }
  function takimPuani(m, s) { const st = stxOf(m); const l = st && st.p && st.p[s]; if (!Array.isArray(l)) return null; const v = l.map(r => +r[2]).filter(x => x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }
  const puanHap = (p, iy) => p > 0 ? `<b class="kmpu ${puanSinif(+p, iy)}">${(+p).toFixed(1).replace('.', ',')}${iy ? ' ★' : ''}</b>` : '';
  const dakikaYaz = m => (+m > 90 ? '90+' + (+m - 90) : String(m)) + "'";
  const icon = {
    gol: KMIC.gol,
    cik: '<svg class="kmic-c" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#e5534b"/><path d="M14 7l-5 5 5 5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    gir: '<svg class="kmic-c" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#2f9e63"/><path d="M10 7l5 5-5 5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    mac: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14"/><circle cx="12" cy="12" r="2.6"/></svg>',
    krampon: KMIC.asist,
    deg: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h13l-3-3" stroke="#2f9e63"/><path d="M20 15H7l3 3" stroke="#e5534b"/></svg>',
  };
  // 1) Onemli istatistik (topa sahip olma cubugu + secili satirlar)
  function onemliIstatistik(m) {
    const st = stxOf(m); if (!st || !Array.isArray(st.t) || !st.t.length) return '';
    const bul = re => st.t.find(r => re.test(r[0]));
    const pos = bul(/Topla oynama/i);
    const sat = [[/Beklenen gol/i, 'Beklenen goller (xG)'], [/^Şut$/i, 'Toplam şut'], [/İsabetli şut/i, 'İsabetli şut'], [/Korner/i, 'Korner'], [/Faul/i, 'Faul']].map(([re, ad]) => [bul(re), ad]).filter(x => x[0]);
    if (!pos && !sat.length) return '';
    const ch = EVR, ca = DPR;
    const say = v => (typeof v === 'number' && v % 1 ? v.toFixed(2).replace('.', ',') : E(v));
    const satir = ([r, ad]) => { const a = +r[1], b = +r[2], ust = /Faul/i.test(ad) ? 0 : (a > b ? 1 : b > a ? 2 : 0);
      return `<div class="kmois"><span class="${ust === 1 ? 'on' : ''}" style="--tc:${E(ch)}">${say(r[1])}</span><em>${E(ad)}</em><span class="${ust === 2 ? 'on' : ''}" style="--tc:${E(ca)}">${say(r[2])}</span></div>`; };
    return card('kmoist', `<h3 class="kmb orta">Önemli istatistik</h3>
      ${pos ? `<div class="kmoip"><small>Topa sahip olma</small><div class="kmoibar"><b style="flex:${+pos[1]};--tc:${E(ch)}">%${E(pos[1])}</b><b style="flex:${+pos[2]};--tc:${E(ca)}">%${E(pos[2])}</b></div></div>` : ''}
      ${sat.map(satir).join('')}
      <button class="kmtumi" data-dt="i">Tüm istatistikler</button>`);
  }
  // 2) Etkinlikler (olaylar zaman cizelgesi; ev solda, deplasman sagda, ortada dakika)
  function etkinlikler(m) {
    const v = LVD[key(m)]; const ev = v && Array.isArray(v.ev) ? v.ev.slice() : [];
    if (!ev.some(e => e.k !== 'ex')) return '';
    ev.sort((a, b) => (+a.m || 0) - (+b.m || 0) || (a.k === 'ht' ? -1 : b.k === 'ht' ? 1 : 0));
    const skorYaz = (sc, s) => { const p = String(sc || '').split('-').map(x => x.trim()); if (p.length !== 2) return ''; return ` (<i class="${s === 'h' ? 'on' : ''}">${E(p[0])}</i> - <i class="${s === 'a' ? 'on' : ''}">${E(p[1])}</i>)`; };
    const ic2 = e => e.k === 'g' ? icon.gol : e.k === 'y' ? '<i class="kmkrt s"></i>' : e.k === 'r' ? '<i class="kmkrt k"></i>' : e.k === 's' ? icon.deg : '';
    // oyuncu adi: tiklayinca bu mactaki istatistik penceresi (data-pxn = takim|ad; yoksa oyuncu sayfasi)
    const pa = (e, ad) => { const t = e.s === 'a' ? m.a : m.h, a = String(ad || '').replace(/\s*\((penaltı|kendi kalesine)\)/g, '').trim(); return a ? ` data-pxn="${E(t + '|' + a)}"` : ''; };
    const ic3 = e => e.k === 'g' ? `<b><span${/kendi kalesine/.test(e.a || '') ? '' : pa(e, e.a)}>${E(e.a || 'Golcü verisi yok')}</span>${skorYaz(e.sc, e.s)}</b>${e.b ? `<small>asisti yapan: <span${pa(e, e.b)}>${E(e.b)}</span></small>` : ''}`
      : (e.k === 'y' || e.k === 'r') ? `<b${pa(e, e.a)}>${E(e.a || '')}</b><small>${e.k === 'r' ? 'Kırmızı kart' : 'Sarı kart'}</small>`
      : e.k === 's' ? `<b class="gir"${pa(e, e.a)}>${E(e.a || '')}</b><b class="cik"${pa(e, e.b)}>${E(e.b || '')}</b>` : '';
    const sat = e => {
      if (e.k === 'ht') return `<div class="kmetay"><span>İY ${E(String(e.sc || '').replace(/\s/g, ''))}</span></div>`;
      if (!['g', 'y', 'r', 's'].includes(e.k)) return '';
      const ic = `<span class="kmeti">${ic2(e)}</span>`, yazi = `<div class="kmety">${ic3(e)}</div>`;
      return `<div class="kmet ${e.s === 'a' ? 'a' : 'h'}"><div class="kmetl">${e.s === 'a' ? '' : yazi + ic}</div><span class="kmetm">${dakikaYaz(e.m)}</span><div class="kmetr">${e.s === 'a' ? ic + yazi : ''}</div></div>`;
    };
    const s = stt(m), son = s.k === 'ft' && s.sc ? `<div class="kmetay"><span>MS ${E(s.sc[0])} - ${E(s.sc[1])}</span></div>` : '';
    // yeni olay ustte, eski altta (1 Ara 2026; FotMob gibi): artan siralamanin tersi, MS en ustte
    ev.reverse();
    return card('kmetk', `<h3 class="kmb orta">Etkinlikler</h3><div class="kmetw">${son}${ev.map(sat).join('')}</div>${v.src ? `<p class="kmkay">Kaynak: ${E(KY(v.src))}</p>` : ''}`);
  }
  // ---- Oyuncu mac istatistigi penceresi (1 Ara 2026): olaylar ve kadrodaki isme tiklayinca acilir.
  // Veri yalniz API-Football live.px (mac basi oyuncu istatistigi); gelmeyen alan gosterilmez. Oklar ayni takimdaki bir sonraki/onceki oyuncu (API sirasi: mevkiye gore).
  let PXM = null;
  const pxOf = m => { const X = window.KMX, e = X && X.byKey && X.byKey[key(m)]; return (e && e.live && e.live.px) || null; };
  // sira: ilk 11 sahadaki dizilise gore (resmi 11 grid: kaleden ileri, soldan saga), sonra oyuna giren yedekler mevkiye gore (K, D, OS, F)
  const PXSIR = { G: 0, D: 1, M: 2, F: 3 };
  const pxListe = (m, s) => {
    const px = pxOf(m); if (!px || !Array.isArray(px[s])) return [];
    let xi = []; try { const raw = window.KMX && typeof KMX.luRaw === 'function' && KMX.luRaw(m); xi = (raw && raw[s] && raw[s].xi) || []; } catch (e) { }
    const g = p => { const q = xi.find(x => x.n === p.n) || xi.find(x => ayniAd(x.n, p.n)); if (!q || !q.grid) return null; const [r, c] = String(q.grid).split(':').map(Number); return r * 100 + c; };
    return px[s].filter(p => p.min > 0 || p.r).map((p, i) => { const k = g(p); return { p, k: k != null ? k : 10000 + (PXSIR[p.pos] ?? 4) * 100 + i }; }).sort((x, y) => x.k - y.k).map(x => x.p);
  };
  function pxBul(m, tm, ad) {
    const ss = tm === m.h ? ['h'] : tm === m.a ? ['a'] : ['h', 'a'];
    for (const s of ss) { const l = pxListe(m, s); let i = l.findIndex(p => p.n === ad); if (i < 0) i = l.findIndex(p => ayniAd(p.n, ad)); if (i >= 0) return { s, i }; }
    return null;
  }
  const PXMEV = { G: 'Kaleci', D: 'Defans', M: 'Orta saha', F: 'Forvet' };
  const pxOk = y => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="${y < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
  function pxIcerik(m, s, i) {
    const l = pxListe(m, s), p = l[i]; if (!p) return '';
    const tm = s === 'a' ? m.a : m.h, [c1, c2] = renk(tm), v = x => x != null && x !== '';
    // API kapsami: ayrintili alanlarin hepsi bossa lig kapsamasi yok demektir (sifir yazilmaz); varsa bos alan = 0
    const kap = [p.sh, p.ps, p.tk, p.du, p.dra, p.fc].some(v), z = x => v(x) ? x : (kap && p.min > 0 ? 0 : null);
    const yz = (a, b) => v(b) && +b > 0 ? `${+a || 0}/${b} (%${Math.round((+a || 0) / b * 100)})` : null, art = x => +x > 0 ? x : null;
    const sat = (ad, d) => v(d) ? `<div class="kmpx-s"><span>${ad}</span><b>${E(String(d))}</b></div>` : '';
    const blok = (bas, rows) => { const h = rows.map(r => sat(r[0], r[1])).join(''); return h ? `<section><h4>${bas}</h4>${h}</section>` : ''; };
    const govde = [
      blok('Önemli istatistik', [['Dakika', v(p.min) ? p.min + "'" : null], ['Goller', z(p.g)], ['Asistler', z(p.a)], ['Toplam şut', z(p.sh)], ['İsabetli şut', z(p.sot)], ['Tutarlı pas', yz(p.pa, p.ps)], ['Kilit pas', z(p.kp)]]),
      p.pos === 'G' ? blok('Kaleci', [['Kurtarış', z(p.sv)], ['Yenilen gol', v(p.gc) ? p.gc : null], ['Kurtarılan penaltı', art(p.psv)]]) : '',
      blok('Hücum', [['Başarılı çalım', yz(p.drs, p.dra)], ['Kendisine yapılan faul', z(p.fd)], ['Ofsayt', z(p.off)], ['Kazandırdığı penaltı', art(p.pw)], ['Penaltı golü', art(p.psc)], ['Kaçırılan penaltı', art(p.pm)]]),
      blok('Savunma', [['Top kapma', z(p.tk)], ['Blok', z(p.bl)], ['Pas arası', z(p.int)], ['Çalım yeme', z(p.dp)], ['Sebep olduğu penaltı', art(p.pc)]]),
      blok('Mücadele', [['Kazanılan ikili mücadele', yz(p.dw, p.du)], ['Faul', z(p.fc)], ['Sarı kart', art(p.y)], ['Kırmızı kart', art(p.rd)]])
    ].join('');
    const r = +p.r > 0 ? `<b class="kmpu ${puanSinif(+p.r)}">${(+p.r).toFixed(1).replace('.', ',')}</b>` : '';
    return `<div class="kmpx-u" style="--tr:${c1}">
        <button class="kmpx-ok l" type="button" data-pxo="-1" aria-label="Önceki oyuncu"${l.length > 1 ? '' : ' disabled'}>${pxOk(-1)}</button>
        <button class="kmpx-ok r" type="button" data-pxo="1" aria-label="Sonraki oyuncu"${l.length > 1 ? '' : ' disabled'}>${pxOk(1)}</button>
        <div class="kmpx-kim" data-pn="${E(tm + '|' + p.n)}" role="link" tabindex="0" title="${E(p.n)} profili"><div class="kmpx-av"><span class="kmav" style="--ka:${c1};--kb:${c2}"><i>${E(p.no || basH(p.n))}</i>${fotoImg(fotoUrl(tm, p))}</span>${r}<span class="kmpx-tl">${bd(tm)}</span></div>
        <h3 class="kmpx-ad">${E(p.n)}${p.cap ? ' <small>(K)</small>' : ''}</h3></div>
        <div class="kmpx-uc"><div><b>${E(PXMEV[p.pos] || '–')}</b><small>Pozisyon</small></div><div><b>${E(p.no || '–')}</b><small>Forma no</small></div><div><b>${E(tm)}</b><small>Takım</small></div></div>
      </div>
      <div class="kmpx-g">${govde ? `<div class="kmpx-gi">${govde}</div>` : '<p class="kmbos">Bu oyuncu için maç istatistiği yok.</p>'}${kap ? '' : '<p class="kmkay">Bu maç için ayrıntılı oyuncu istatistiği yok.</p>'}<p class="kmkay kmpx-ky">Kaynak: API-Football</p></div>
      <div class="kmpx-a"><button class="kmpx-pr" type="button" data-pn="${E(tm + '|' + p.n)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3.2"/><path d="M6.5 18.5c1.2-2.4 3.2-3.5 5.5-3.5s4.3 1.1 5.5 3.5"/></svg>Profil</button><button class="kmpx-x" type="button">Kapat</button></div>`;
  }
  // komsu oyuncularin fotografi onceden yuklenir: gecis sirasinda resim beklenmez (takilma olmaz)
  function pxOnYukle(o) {
    try { const l = pxListe(o._m, o.dataset.s), n = l.length, tm = o.dataset.s === 'a' ? o._m.a : o._m.h; if (n < 2) return;
      [-1, 1].forEach(d => { const p = l[((+o.dataset.i + d) % n + n) % n], u = p && fotoUrl(tm, p); if (u) { const im = new Image(); im.referrerPolicy = 'no-referrer'; im.src = u; } }); } catch (e) { }
  }
  function pxKapat() { const o = document.querySelector('.kmpx'); if (o) o.remove(); document.removeEventListener('keydown', pxTus); }
  function pxTus(e) { if (e.key === 'Enter' && document.activeElement && document.activeElement.classList.contains('kmpx-kim')) { e.preventDefault(); document.activeElement.click(); return; } if (e.key === 'Escape') pxKapat(); else if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key)) { const g = document.querySelector('.kmpx .kmpx-i .kmpx-g'); if (e.key === ' ' && document.activeElement && /^(BUTTON|A)$/.test(document.activeElement.tagName)) return; e.preventDefault(); if (!g) return; const h = g.clientHeight * 0.85, d = { ArrowUp: -60, ArrowDown: 60, PageUp: -h, PageDown: h, ' ': h }[e.key]; if (e.key === 'Home') g.scrollTo({ top: 0, behavior: 'smooth' }); else if (e.key === 'End') g.scrollTo({ top: g.scrollHeight, behavior: 'smooth' }); else g.scrollBy({ top: d, behavior: 'smooth' }); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const b = document.querySelector(`.kmpx [data-pxo="${e.key === 'ArrowLeft' ? -1 : 1}"]`); if (b) b.click(); } }
  function pxAc(m, s, i) {
    let o = document.querySelector('.kmpx');
    if (!o) { o = document.createElement('div'); o.className = 'kmpx'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); document.body.appendChild(o); document.addEventListener('keydown', pxTus);
      o.addEventListener('click', e => {
        if (e.target === o || e.target.closest('.kmpx-x')) { pxKapat(); return; }
        const b = e.target.closest('[data-pxo]'); if (b) pxGit(o, +b.dataset.pxo);
      });
      pxKaydir(o); }
    o._m = m;
    o.dataset.s = s; o.dataset.i = i; o._yan = null; o._anim = 0; o.innerHTML = `<div class="kmpx-k"><div class="kmpx-i">${pxIcerik(m, s, i)}</div></div>`; pxOnYukle(o);
    const k = o.querySelector('.kmpx-ok.r:not([disabled])') || o.querySelector('.kmpx-x'); try { k && k.focus({ preventScroll: true }); } catch (e) { }
  }
  // gecis (2 Ara 2026): iPhone sayfa kaydirma gibi; kart sabit, yalniz icerik paneli kayar, komsu panel yanindan gelir.
  // Dokunmalar pencerede kalir (stopPropagation): arka plandaki gun kaydirma tetiklenmez. Asagi cekince kapanir.
  const pxAzHareket = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const PXEAS = 'cubic-bezier(.22,.9,.3,1)';
  const pxN = o => pxListe(o._m, o.dataset.s).length;
  function pxYan(o, d) {
    if (o._yan && o._yan.d === d) return o._yan;
    if (o._yan) o._yan.el.remove(); o._yan = null;
    const n = pxN(o); if (n < 2) return null;
    const j = ((+o.dataset.i + d) % n + n) % n, el = document.createElement('div');
    el.className = 'kmpx-i yan'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = pxIcerik(o._m, o.dataset.s, j);
    o.querySelector('.kmpx-k').appendChild(el); return (o._yan = { el, j, d });
  }
  function pxKonum(o, dx, ms) {
    const k = o.querySelector('.kmpx-k'), cur = k.querySelector('.kmpx-i:not(.yan)'), y = o._yan, w = k.offsetWidth, tr = ms ? `transform ${ms}ms ${PXEAS}` : 'none';
    cur.style.transition = tr; cur.style.transform = `translate3d(${dx}px,0,0)`;
    if (y) { y.el.style.transition = tr; y.el.style.transform = `translate3d(${dx + y.d * w}px,0,0)`; }
  }
  function pxYanSil(o) { if (o._yan) o._yan.el.remove(); o._yan = null; const c = o.querySelector('.kmpx-i'); if (c) c.style.transition = c.style.transform = ''; }
  function pxGit(o, d, dx0, hiz) {
    if (o._anim) return; const y = pxYan(o, d); if (!y) return;
    const k = o.querySelector('.kmpx-k'), w = k.offsetWidth, bit = () => {
      const cur = k.querySelector('.kmpx-i:not(.yan)'); if (cur) cur.remove();
      y.el.classList.remove('yan'); y.el.removeAttribute('aria-hidden'); y.el.style.transition = y.el.style.transform = '';
      o.dataset.i = y.j; o._yan = null; o._anim = 0; pxOnYukle(o);
    };
    if (pxAzHareket()) { bit(); return; }
    o._anim = 1;
    if (dx0 == null) { pxKonum(o, 0, 0); void k.offsetWidth; dx0 = 0; }
    const kalan = w - Math.abs(dx0), ms = Math.round(Math.max(180, Math.min(340, hiz > 0 ? kalan / hiz * 1.6 : 320)));
    pxKonum(o, -d * w, ms); setTimeout(bit, ms + 20);
  }
  function pxKapatAnim(o, hiz) {
    const k = o.querySelector('.kmpx-k'); if (!k || pxAzHareket()) { pxKapat(); return; }
    o._anim = 1; const h = k.offsetHeight, ms = Math.round(Math.max(160, Math.min(300, hiz > 0 ? h / hiz : 280)));
    k.style.transition = `transform ${ms}ms ${PXEAS}`; k.style.transform = `translate3d(0,${h + 40}px,0)`;
    o.style.transition = `background-color ${ms}ms linear`; o.style.backgroundColor = 'rgba(0,0,0,0)';
    setTimeout(pxKapat, ms);
  }
  function pxKaydir(o) {
    let x0 = 0, y0 = 0, yon = 0, dx = 0, dy = 0, lx = 0, ly = 0, lt = 0, vx = 0, vy = 0, g = null;
    const dur = e => e.stopPropagation();
    o.addEventListener('touchstart', e => {
      dur(e); if (e.touches.length !== 1 || o._anim) { yon = -1; return; }
      const t = e.touches[0]; x0 = lx = t.clientX; y0 = ly = t.clientY; lt = Date.now(); yon = 0; dx = dy = vx = vy = 0; g = e.target.closest && e.target.closest('.kmpx-g');
    }, { passive: true });
    o.addEventListener('touchmove', e => {
      dur(e); if (yon < 0 || o._anim) return;
      const t = e.touches[0], ax = t.clientX - x0, ay = t.clientY - y0, now = Date.now(), dt = Math.max(now - lt, 1);
      vx = vx * 0.3 + (t.clientX - lx) / dt * 0.7; vy = vy * 0.3 + (t.clientY - ly) / dt * 0.7; lx = t.clientX; ly = t.clientY; lt = now;
      if (!yon) {
        if (Math.abs(ax) < 8 && Math.abs(ay) < 8) return;
        if (Math.abs(ax) > Math.abs(ay) * 1.1) yon = 1;
        else if (ay > 0 && (!g || g.scrollTop <= 0)) yon = 2;
        else { yon = -1; return; }
      }
      if (e.cancelable) e.preventDefault();
      const k = o.querySelector('.kmpx-k'); if (!k) return;
      if (yon === 1) {
        if (pxN(o) < 2) dx = ax * 0.25; else { dx = ax; pxYan(o, dx < 0 ? 1 : -1); }
        pxKonum(o, dx, 0);
      } else {
        dy = ay > 0 ? ay : ay * 0.2; const h = k.offsetHeight || innerHeight;
        k.style.transition = 'none'; k.style.transform = `translate3d(0,${dy}px,0)`;
        o.style.transition = 'none'; o.style.backgroundColor = `rgba(0,0,0,${(0.62 * (1 - Math.min(Math.max(dy, 0) / h, 1))).toFixed(3)})`;
      }
    }, { passive: false });
    const bitir = e => {
      dur(e); const y = yon; yon = 0; if (y < 1 || o._anim) return;
      const k = o.querySelector('.kmpx-k'); if (!k) return;
      if (Date.now() - lt > 80) { vx = 0; vy = 0; }
      if (y === 1) {
        const w = k.offsetWidth;
        if (pxN(o) >= 2 && (Math.abs(dx) > w * 0.3 || (Math.abs(vx) > 0.25 && Math.sign(vx) === Math.sign(dx) && Math.abs(dx) > 16))) { pxGit(o, dx < 0 ? 1 : -1, dx, Math.abs(vx)); return; }
        pxKonum(o, 0, 300); o._anim = 1; setTimeout(() => { pxYanSil(o); o._anim = 0; }, 310);
      } else {
        const h = k.offsetHeight;
        if (dy > h * 0.25 || (vy > 0.5 && dy > 16)) { pxKapatAnim(o, vy); return; }
        k.style.transition = `transform 320ms ${PXEAS}`; k.style.transform = 'translate3d(0,0,0)';
        o.style.transition = 'background-color 320ms linear'; o.style.backgroundColor = '';
        o._anim = 1; setTimeout(() => { k.style.transition = k.style.transform = ''; o.style.transition = ''; o._anim = 0; }, 330);
      }
    };
    o.addEventListener('touchend', bitir); o.addEventListener('touchcancel', bitir);
  }
  // tiklama: "takim|ad" bu macta istatistigi olan oyuncuysa pencere acilir (true), yoksa false (oyuncu sayfasi akisi devam eder)
  window.kmPxTik = function (v) {
    const m = PXM; if (!m || !v) return false;
    const i = v.indexOf('|'), tm = v.slice(0, i), ad = v.slice(i + 1), b = pxBul(m, tm, ad); if (!b) return false;
    pxAc(m, b.s, b.i); return true;
  };
  window.kmPxKapat = pxKapat;
  // 5) Sonraki mac (iki takimin siradaki maci)
  function sonrakiMac(m) {
    const kol = n => { const x = siradaki(n); if (!x) return '';
      return `<div class="kmsnm"${kmmA(x)}><small>${E(ligAd(x.c))}</small><div><span>${bd(x.h, 1)}<b>${E(x.h)}</b></span><span class="kmsnm-o"><b>${hm(x.t)}</b><small>${E(gunEtiket(x.t) || kisaTarih(x.t))}</small></span><span>${bd(x.a, 1)}<b>${E(x.a)}</b></span></div></div>`; };
    const a = kol(m.h), b = kol(m.a);
    if (!a && !b) return '';
    return card('kmsnmk', `<h3 class="kmb orta">Sonraki maç</h3><div class="kmiki">${a || '<p class="kmbos">Sonraki maç verisi yok.</p>'}${b || '<p class="kmbos">Sonraki maç verisi yok.</p>'}</div>`);
  }
  // Kadro sahasi gorunumu (1 Ara 2026, FotMob gibi): '' mac puani; s sezon (API-Football gol/asist), d transfer degeri, y yas, u ulke (Transfermarkt);
  // i:<alan> bu macin oyuncu istatistigi (API-Football live.px). Veri yoksa '–' (uydurma yok).
  let KDM = '';
  // API-Football mac basi oyuncu istatistigi alanlari (live.px); xG/xA/topa dokunma API'de yok, listelenmez
  const KDMI = [['g', 'Goller'], ['a', 'Asistler'], ['sh', 'Şut'], ['sot', 'İsabetli şut'], ['kp', 'Yaratılan gol fırsatları'], ['ps', 'Pas'], ['pa', 'Pas isabeti'], ['drs', 'Başarılı çalım'], ['tk', 'Top kapma'], ['int', 'Pas arası'], ['bl', 'Blok'], ['dw', 'İkili mücadele'], ['fd', 'Kendisine yapılan faul'], ['fc', 'Faul'], ['off', 'Ofsayt'], ['sv', 'Kurtarış']];
  const KDMK = { s: 'Kaynak: API-Football (sezon)', d: 'Kaynak: Transfermarkt', y: 'Kaynak: Transfermarkt', u: 'Kaynak: Transfermarkt' };
  const KICO = { g: KMIC.gol, a: KMIC.asist };
  // mac oncesi (muhtemel/resmi 11, mac istatistigi yokken; 1 Ara 2026): API-Football sezon verisi (PS p: 1 mac, 2 dk, 3 gol, 4 asist, 5 sari kart)
  const KDMZ = [['m', 'Maç', 1], ['dk', 'Oyun süresi', 2], ['g', 'Goller', 3], ['a', 'Asistler', 4], ['ga', 'Gol + asist'], ['sk', 'Sarı kart', 5]];
  const kdmE = (n, ad) => { try { return oyuncuBul(n + '|' + ad); } catch (x) { return null; } };
  // mac puani yokken sezon puani (oyuncunun bu sezon API mac puanlari ortalamasi)
  function sezPuHap(n, ad) { const e = kdmE(n, ad); let sp = null; try { sp = e && sezonPuani(e); } catch (x) { } return sp && sp.o > 0 ? puanHap(sp.o.toFixed(1)).replace('class="kmpu', `title="Sezon puanı (${sp.n} maç)" class="kmpu`) : ''; }
  // secili gorunumun oyuncu isareti: pu = puan yuvasi (sag ust), ek = avatarin altina/kosesine, gizle = mac olaylari (degisiklik, kart, gol) gizlenir, liste = yedek satiri
  function kdmHap(m, n, ad) {
    const k = KDM; if (!k) return null;
    const kd = (t, c) => `<b class="kmkd${c ? ' ' + c : ''}">${t}</b>`, bos = kd('–', 'bos');
    if (k.startsWith('i:')) {
      const f = k.slice(2), b = pxBul(m, n, ad), q = b && pxListe(m, b.s)[b.i];
      let v = null;
      if (q) { const kap = [q.sh, q.ps, q.tk, q.du].some(x => x != null && x !== ''), z = x => x != null && x !== '' ? +x : (kap && q.min > 0 ? 0 : null), ik = (a, t) => z(t) == null ? null : `${z(a) || 0}/${z(t)}`;
        v = f === 'pa' ? (z(q.ps) ? `%${Math.round((z(q.pa) || 0) / z(q.ps) * 100)}` : (z(q.ps) === 0 ? '–' : null)) : f === 'drs' ? ik(q.drs, q.dra) : f === 'dw' ? ik(q.dw, q.du) : z(q[f]); }
      const h = v == null ? bos : kd(E(String(v)));
      return { pu: h.replace('class="kmkd', 'class="kmpu kmkd'), ek: '', gizle: false, liste: h };
    }
    const e = kdmE(n, ad);
    if (k.startsWith('z:')) {
      const f = KDMZ.find(x => 'z:' + x[0] === k), q = e && e.ps && e.ps.p;
      const v = !f || !q ? null : f[0] === 'ga' ? (+q[3] || 0) + (+q[4] || 0) : f[0] === 'dk' ? (+q[2] || 0) + "'" : +q[f[2]] || 0;
      const h = v == null ? bos : kd(E(String(v)));
      return { pu: h.replace('class="kmkd', 'class="kmpu kmkd'), ek: '', gizle: false, liste: h };
    }
    if (k === 's') {
      const q = e && e.ps && e.ps.p; if (!q) return { pu: '', ek: '', gizle: true, liste: bos };
      const g = +q[3] || 0, a = +q[4] || 0, ti = ` title="Sezon: ${g} gol, ${a} asist, ${+q[1] || 0} maç"`;
      const ia = a > 0 ? `<b class="kmkd">${KICO.a}${a}</b>` : '<i></i>', ig = g > 0 ? `<b class="kmkd">${KICO.g}${g}</b>` : '<i></i>';
      return { pu: '', ek: `<span class="kmkd-s"${ti}>${ia}${ig}</span>`, gizle: true, liste: g || a ? `<span class="kmkd-sl"${ti}>${a > 0 ? `<b class="kmkd">${KICO.a}${a}</b>` : ''}${g > 0 ? `<b class="kmkd">${KICO.g}${g}</b>` : ''}</span>` : kd('0', 'bos') };
    }
    const kf = e ? kfOf(e) : {};
    if (k === 'd') { const d = degerYaz(kf.v), h = d ? kd(E(d)) : bos; return { pu: '', ek: `<span class="kmkd-alt">${h}</span>`, gizle: true, liste: h }; }
    if (k === 'y') { const y = yasHesap(kf.b) || (e && e.a) || (e && e.ps && +e.ps.p[10] > 0 && +e.ps.p[10] < 60 ? e.ps.p[10] : null), h = y ? kd(E(String(y))) : bos; return { pu: h.replace('class="kmkd', 'class="kmpu kmkd'), ek: '', gizle: false, liste: h }; }
    if (k === 'u') { const u = kf.n || (e && e.ps && e.ps.p[11]) || '', h = u ? `<span class="kmkd-u" title="${E(u)}">${bd(u)}</span>` : ''; return { pu: '', ek: h, gizle: true, liste: h || bos }; }
    return null;
  }
  // takim basligi: transfer degerinde ilk 11 toplami, yasta ilk 11 yas ortalamasi (FotMob gibi); diger gorunumlerde takim puani kalir
  function kdmBas(n, xi) {
    if (KDM !== 'd' && KDM !== 'y') return null;
    let t = 0, c = 0; (xi || []).forEach(p => { const ad = p && (p.n || String(p).split('|').pop()); let e = null; try { e = oyuncuBul(n + '|' + ad); } catch (x) { } const kf = e ? kfOf(e) : {};
      const v = KDM === 'd' ? +kf.v : +(yasHesap(kf.b) || (e && e.a) || (e && e.ps && e.ps.p[10]) || 0); if (v > 0) { t += v; c++; } });
    if (!c) return null;
    const ti = ` title="${KDM === 'd' ? 'İlk 11 toplam transfer değeri' : 'İlk 11 yaş ortalaması'} (${c}/${(xi || []).length} oyuncu)"`;
    return `<b class="kmkd kmkd-b"${ti}>${E(KDM === 'd' ? degerYaz(t) : (t / c).toFixed(1).replace('.', ','))}</b>`;
  }
  function kdmCubuk(m) {
    const chip = (k, t) => `<button type="button" class="kmkdm-c${KDM === k ? ' on' : ''}" data-kdm="${k}" aria-pressed="${KDM === k}">${t}</button>`;
    const mp = !!pxOf(m), on = mp ? 'i:' : 'z:', LL = mp ? KDMI : KDMZ, ia = KDM.startsWith(on), sec = ia && LL.find(x => on + x[0] === KDM);
    const dd = `<div class="kmkdm-dd"><button type="button" class="kmkdm-c${ia ? ' on' : ''}" data-kdmac aria-haspopup="true" aria-expanded="false">${sec ? E(sec[1]) : 'İstatistikler'}<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 9l6 7 6-7z"/></svg></button><div class="kmkdm-m" role="menu" hidden>${LL.map(([k, t]) => `<button type="button" role="menuitem" data-kdm="${on}${k}" class="${KDM === on + k ? 'on' : ''}">${t}</button>`).join('')}</div></div>`;
    const kt = !KDM ? (mp ? '' : 'Puan: bu sezonki maç puanı ortalaması · Kaynak: API-Football') : KDM.startsWith('i:') ? 'Bu maç · Kaynak: API-Football' : KDM.startsWith('z:') ? 'Bu sezon · Kaynak: API-Football' : KDMK[KDM] || '';
    const kay = kt ? `<small class="kmkdm-k">${kt}</small>` : '';
    return `<div class="kmkdm">${chip('s', 'Sezon istatistikleri')}${chip('d', 'Transfer değeri')}${chip('y', 'Yaş')}${chip('u', 'Ülke')}${dd}${kay}</div>`;
  }
  document.addEventListener('click', e => {
    const ac = e.target.closest && e.target.closest('[data-kdmac]'), acik = document.querySelector('.kmkdm-dd.kmkdm-acik');
    if (ac) { e.preventDefault(); e.stopPropagation(); const d = ac.parentElement, m = d.querySelector('.kmkdm-m'), on = !d.classList.contains('kmkdm-acik'); d.classList.toggle('kmkdm-acik', on); m.hidden = !on; ac.setAttribute('aria-expanded', on); return; }
    if (acik && !acik.contains(e.target)) { acik.classList.remove('kmkdm-acik'); acik.querySelector('.kmkdm-m').hidden = true; acik.querySelector('[data-kdmac]').setAttribute('aria-expanded', 'false'); }
  }, true);
  // gorunum degisince yeniden cizim: kartin ekrandaki yeri birebir korunur (masaustunde sayfa ic kutuda kayar; pencere + tum kaydirma kutulari + kart konumu)
  const kdmCiz = () => {
    const k0 = document.querySelector('.kmkadro'), y0 = k0 ? k0.getBoundingClientRect().top : null, ks = [];
    for (let e = k0 && k0.parentElement; e; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 1) ks.push([e, e.scrollTop]);
    const wy = window.scrollY;
    try { render(); } catch (e) { }
    window.scrollTo(0, wy); ks.forEach(([e, t]) => { if (e.isConnected) e.scrollTop = t; });
    const k1 = document.querySelector('.kmkadro'); if (k1 && y0 != null) { const d = k1.getBoundingClientRect().top - y0; if (Math.abs(d) >= 0.5) { let sc = null; for (let e = k1.parentElement; e; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)) { sc = e; break; } if (sc) sc.scrollTop += d; else window.scrollBy(0, d); } }
  };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-kdm]'); if (!b) return; e.preventDefault(); e.stopPropagation(); KDM = KDM === b.dataset.kdm ? '' : b.dataset.kdm; kdmCiz(); }, true);
  // forma cizimli sahaya (shirtP: elle girilen/tahmini kadro) secili gorunumun hapi
  function kdmEkle(m, html) {
    const t = document.createElement('template'); t.innerHTML = html;
    t.content.querySelectorAll('.pp[data-pn]').forEach(pp => { const v = pp.dataset.pn, i = v.indexOf('|'), h = kdmHap(m, v.slice(0, i), v.slice(i + 1)); if (!h) return; const w = pp.querySelector('.shw') || pp; if (h.gizle) w.classList.add('kdmg'); pp.classList.add('kdm-' + KDM.slice(0, 1)); w.insertAdjacentHTML('beforeend', h.pu + h.ek); });
    return t.innerHTML;
  }
  function hamSaha(m, raw, o = {}) {
    const ok = t => t && Array.isArray(t.xi) && t.xi.length >= 10 && t.xi.every(p => /^\d+:\d+$/.test(String(p.grid || '')));
    if (!ok(raw.h) || !ok(raw.a)) return '';
    const iy = enIyiPuan(m);
    const MEV = { G: 'Kaleci', D: 'Defans', M: 'Orta saha', F: 'Forvet' };
    const isaret = r => {
      if (!r) return { pu: '', ust: '', alt: '' };
      const dg = String(r[10] || ''), g = +r[4] || 0, kart = String(r[9] || '');
      const pu = puanHap(r[2], iy && iy === r);
      const ust = /▼/.test(dg) ? `<span class="kmpcik">${E(dg.replace('▼', ''))}'${icon.cik}</span>` : '';
      const alt = (g ? `<span class="kmpgol">${icon.gol.repeat(Math.min(g, 3))}</span>` : '') + (kart ? `<span class="kmpkrt"><i class="kmkrt ${/R/.test(kart) ? 'k' : 's'}"></i></span>` : '');
      return { pu, ust, alt };
    };
    const oyuncu = (n, p, s) => { const [a, b] = renk(n), r = oyuncuStat(m, s, p.n), i = isaret(r);
      const kh = kdmHap(m, n, p.n), ust = kh && kh.gizle ? '' : i.ust, alt = kh && kh.gizle ? '' : i.alt;
      return `<div class="pp kmpp${kh ? ' kdm-' + KDM.slice(0, 1) : ''}" data-pn="${E(n)}|${E(p.n)}">${ust}<span class="kmav buyuk" style="--ka:${a};--kb:${b}"><i>${E(p.no || basH(p.n))}</i>${fotoImg(fotoUrl(n, p))}</span>${kh ? kh.pu + kh.ek : (i.pu || (pxOf(m) ? '' : sezPuHap(n, p.n)))}${alt ? `<span class="kmpalt">${alt}</span>` : ''}<span>${p.no ? `<em>${E(p.no)}</em> ` : ''}${E(String(p.n).split(' ').pop())}</span></div>`; };
    const sutunlar = (n, t, ters, s) => {
      const g = {}; t.xi.forEach(p => { const [r, c] = String(p.grid).split(':').map(Number); (g[r] = g[r] || []).push([c, p]); });
      return Object.keys(g).map(Number).sort((x, y) => x - y).map(r => {
        const l = g[r].sort((x, y) => x[0] - y[0]).map(x => x[1]); if (ters) l.reverse();
        return `<div class="kmps">${l.map(p => oyuncu(n, p, s)).join('')}</div>`;
      }).join('');
    };
    const yedek = (n, t, s) => {
      const l = (t.bn || []).map(p => ({ p, r: oyuncuStat(m, s, p.n) }));
      if (!l.length) return '<p class="kmbos">Yedek listesi yok.</p>';
      const gir = x => { const d = String(x.r && x.r[10] || ''); return /▲/.test(d) ? +d.replace('▲', '') : 999; };
      l.sort((x, y) => gir(x) - gir(y));
      return l.map(({ p, r }) => { const [a, b] = renk(n), d = String(r && r[10] || '');
        return `<div class="kmoyr kmyd"><span class="kmav" style="--ka:${a};--kb:${b}"><i>${E(p.no || basH(p.n))}</i>${fotoImg(fotoUrl(n, p))}</span>${(KDM && (kdmHap(m, n, p.n) || {}).liste) || (KDM ? '<b class="kmpu bos"></b>' : (r && +r[2] > 0 ? puanHap(r[2], iy && iy === r) : (!pxOf(m) && sezPuHap(n, p.n)) || '<b class="kmpu bos"></b>'))}<em class="kmno">${E(p.no || '')}</em><div><b class="kmpln" data-pn="${E(n + '|' + p.n)}">${E(p.n)}</b><small>${E(MEV[p.pos] || '')}</small></div>${/▲/.test(d) ? `<span class="kmgir">${E(d.replace('▲', ''))}'${icon.gir}</span>` : ''}</div>`; }).join('');
    };
    const X = window.KMX, e = X && X.byKey && X.byKey[key(m)], inj = (e && e.inj) || [], lu = e && e.lu;
    const eks = s => { const o = inj.filter(x => x.s === s); return o.length ? o.map(eksSatir).join('') : '<p class="kmbos">Açıklanan eksik yok.</p>'; };
    const tp = s => { const v = takimPuani(m, s); return v ? puanHap(v.toFixed(1)) : ''; };
    const hoca = lu && (lu.h && lu.h.co || lu.a && lu.a.co) ? `<div class="kmhoca"><span>${E(lu.h && lu.h.co || '–')}</span><b>Antrenör</b><span>${E(lu.a && lu.a.co || '–')}</span></div>` : '';
    return card('kmkadro', `<div class="kmkb"><div>${kdmBas(m.h, raw.h.xi) ?? tp('h')}${bd(m.h)}<b>${E(m.h)}</b><span>${E(raw.h.f || '')}</span></div><h3>${o.baslik || 'Resmi ilk 11'}</h3><div><span>${E(raw.a.f || '')}</span><b>${E(m.a)}</b>${bd(m.a)}${kdmBas(m.a, raw.a.xi) ?? tp('a')}</div></div>
      ${kdmCubuk(m)}
      <div class="kmsaha"><i class="kmorta-c"></i><i class="kmorta-n"></i><i class="kmceza s"></i><i class="kmceza g"></i>
        <div class="kmyari">${sutunlar(m.h, raw.h, false, 'h')}</div><div class="kmyari dep">${sutunlar(m.a, raw.a, true, 'a')}</div></div>
      ${hoca}
      <h4 class="kmalt orta">${o.yb || 'Yedekler'}</h4><div class="kmiki">${'<div>' + yedek(m.h, raw.h, 'h') + '</div><div>' + yedek(m.a, raw.a, 'a') + '</div>'}</div>
      ${o.eksYok ? '' : `<details class="kmeksd"><summary>Sakat ve cezalı oyuncular</summary><div class="kmiki"><div>${eks('h')}</div><div>${eks('a')}</div></div></details>`}
      <p class="kmkay">${o.kay || (raw.h.ft || raw.a.ft ? 'Resmi ilk 11. Diziliş kaynakta yok, oyuncuların mevkilerinden çıkarıldı. Kaynak: API-Football' : 'Kaynak: API-Football')}</p>`);
  }
  // kulup maclari (PS: Transfermarkt sezon kadrosu): resmi ilk 11 yokken iki takimin kadrosu mevkiye gore
  // Muhtemel 11 (20 Kas 2026): resmi 11 ve elle girilmis muhtemel 11 yokken, PS sezon kadrosundan (Transfermarkt) en cok sure alanlar.
  // Aciklanan eksikler cikarilir: details.json inj (API) + takim haberlerindeki out listesi (NW). Dizilis: 1 kaleci, 4 defans, orta saha/forvet en cok sure alan 6 kisiden.
  const nrm = x => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').toLowerCase().trim();
  let TMAPI = null, TMAPIn = 0;
  const tmApi = () => { const F = window.KMFOOT; if (!F) return {}; const k = Object.keys(F).length; if (!TMAPI || k !== TMAPIn) { TMAPI = {}; TMAPIn = k; for (const id in F) if (F[id] && F[id].t) TMAPI[F[id].t] = id; } return TMAPI; };
  const oyuncuEk = (m, n, ad, no0) => { const fa = FAD[m.c]; if (!fa) fadYukle(m.c); const v = fa && fa[n + '|' + ad]; const id = v && v.t && tmApi()[v.t]; return { no: no0 || (v && v.no) || '', id: id || undefined }; };
  // Dizilis sablonlari (Transfermarkt "en sik dizilis" adlari). Satirlar kaleden ileri, her satir SOLDAN SAGA
  // (API-Football grid kurali: sutun 1 = takimin sol tarafi; Avusturya/Irlanda resmi 11'iyle dogrulandi).
  const DIZ = {
    '4-2-3-1': [['LB', 'CB', 'CB', 'RB'], ['DM', 'DM'], ['LW', 'AM', 'RW'], ['CF']],
    '4-3-3 Attacking': [['LB', 'CB', 'CB', 'RB'], ['CM', 'CM'], ['AM'], ['LW', 'CF', 'RW']],
    '4-3-3 Defending': [['LB', 'CB', 'CB', 'RB'], ['DM'], ['CM', 'CM'], ['LW', 'CF', 'RW']],
    '4-3-3': [['LB', 'CB', 'CB', 'RB'], ['CM', 'DM', 'CM'], ['LW', 'CF', 'RW']],
    '4-4-2': [['LB', 'CB', 'CB', 'RB'], ['LM', 'CM', 'CM', 'RM'], ['CF', 'CF']],
    '4-4-2 double 6': [['LB', 'CB', 'CB', 'RB'], ['LM', 'DM', 'DM', 'RM'], ['CF', 'CF']],
    '4-4-2 Diamond': [['LB', 'CB', 'CB', 'RB'], ['DM'], ['CM', 'CM'], ['AM'], ['CF', 'CF']],
    '4-1-4-1': [['LB', 'CB', 'CB', 'RB'], ['DM'], ['LM', 'CM', 'CM', 'RM'], ['CF']],
    '3-4-3': [['CB', 'CB', 'CB'], ['LWB', 'CM', 'CM', 'RWB'], ['LW', 'CF', 'RW']],
    '3-4-2-1': [['CB', 'CB', 'CB'], ['LWB', 'CM', 'CM', 'RWB'], ['AM', 'AM'], ['CF']],
    '3-4-1-2': [['CB', 'CB', 'CB'], ['LWB', 'CM', 'CM', 'RWB'], ['AM'], ['CF', 'CF']],
    '3-5-2 flat': [['CB', 'CB', 'CB'], ['LWB', 'CM', 'DM', 'CM', 'RWB'], ['CF', 'CF']],
    '3-5-2 Attacking': [['CB', 'CB', 'CB'], ['LWB', 'CM', 'CM', 'RWB'], ['AM'], ['CF', 'CF']],
    '3-1-4-2': [['CB', 'CB', 'CB'], ['DM'], ['LWB', 'CM', 'CM', 'RWB'], ['CF', 'CF']],
    '5-3-2': [['LWB', 'CB', 'CB', 'CB', 'RWB'], ['CM', 'DM', 'CM'], ['CF', 'CF']],
    '5-4-1': [['LWB', 'CB', 'CB', 'CB', 'RWB'], ['LM', 'CM', 'CM', 'RM'], ['CF']],
  };
  // her yuva icin uygun mevkiler, oncelik sirasiyla (once tam eslesme tum yuvalara, sonra ikinci tercih...)
  const UYGUN = {
    GK: ['GK'], CB: ['CB', 'DM', 'LB', 'RB'], LB: ['LB', 'LM', 'CB', 'LW'], RB: ['RB', 'RM', 'CB', 'RW'],
    LWB: ['LB', 'LM', 'LW', 'RB'], RWB: ['RB', 'RM', 'RW', 'LB'],
    DM: ['DM', 'CM', 'CB'], CM: ['CM', 'DM', 'AM'], AM: ['AM', 'SS', 'CM', 'LW', 'RW'],
    LM: ['LM', 'LW', 'CM', 'AM', 'LB'], RM: ['RM', 'RW', 'CM', 'AM', 'RB'],
    LW: ['LW', 'LM', 'RW', 'AM', 'SS', 'CF'], RW: ['RW', 'RM', 'LW', 'AM', 'SS', 'CF'],
    CF: ['CF', 'SS', 'AM', 'LW', 'RW'],
  };
  const KABA = { K: 'GK', D: 'CB', O: 'CM', F: 'CF' }; // ayrintili mevki yoksa (Transfermarkt kimligi bulunamadi)
  const SAHA_POS = k => k === 'GK' ? 'G' : /B$|CB/.test(k) ? 'D' : /CF|SS|W$/.test(k) && k !== 'LWB' && k !== 'RWB' ? 'F' : 'M';
  function tmSp() { return tmV('tmsp', () => fetch('data/tm/sp.json').then(r => r.ok ? r.json() : null)); }
  // Guncel kadro (20 Kas 2026): PS sezon istatistigi takimdan ayrilan oyunculari da tutar (or. Talisca, Eylul 2026'da Al Jazira).
  // Ayrilanlar: data/players/ayrilan.json (elle) + API kulup kadrosu (KMX.sq): kadro varsa onda olmayan cikar, istatistikte olmayan yeni oyuncu eklenir
  // (yeni oyuncu kaydi: [ad, 0, 0, 0, 0, 0, mevki, no, null, null, API kimligi]). Ad eslesmesi zayifsa (oyuncularin %60'i tutmazsa) kadro suzgeci uygulanmaz.
  function ayrilanlar() { return tmV('ayrilan', () => fetch('data/players/ayrilan.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null)); }
  const adTemiz = a => nrm(a).replace(/[-'’]/g, ' ').replace(/[^a-z0-9 .]/g, '').replace(/\./g, ' ').replace(/\s+/g, ' ').trim();
  const adEs = (a, b) => {
    const x = adTemiz(a), y = adTemiz(b); if (!x || !y) return false; if (x === y || x.replace(/ /g, '') === y.replace(/ /g, '')) return true;
    const xs = x.split(' '), ys = y.split(' ');
    if (xs.length === 1 || ys.length === 1) { const [t, o] = xs.length === 1 ? [xs[0], ys] : [ys[0], xs]; return o.includes(t); }
    if (xs[xs.length - 1] === ys[ys.length - 1] && xs[0][0] === ys[0][0]) return true;
    // ayni takim icinde: en az 4 harfli ortak ad parcasi (sira farki: "Hyeon-gyu Oh" / "Oh Hyeon-Gyu"; "Al" onekleri haric)
    return xs.some(t => t.length >= 4 && ys.includes(t));
  };
  function apiKadro(n) {
    const X = window.KMX; if (!X || !X.sq) return null; const k = nrm(n);
    const ok = q => q && q.p && q.p.length > 10 && Date.now() - Date.parse(q.at) < 45 * 864e5;
    for (const id in X.sq) { const q = X.sq[id]; if (ok(q) && nrm(q.n) === k) return q; }
    // ad farki: uygulama "Shakhtar Donetsk", API "Shakhtar" (ilk kelime tam ve en az 5 harf)
    for (const id in X.sq) { const q = X.sq[id], a = ok(q) && nrm(q.n); if (a && a.length >= 5 && (k.startsWith(a + ' ') || a.startsWith(k + ' '))) return q; }
    return null;
  }
  function kadroOyunculari(m, n) {
    const t = PS[m.c + '|' + n], base = t && t.p ? t.p : [], ay = ayrilanlar() || {}, q = apiKadro(n);
    let l = base.filter(x => !ay[n + '|' + x[0]]);
    if (q) {
      const oyn = l.filter(x => x[2] > 0), tut = oyn.filter(x => q.p.some(p => adEs(p.n, x[0])));
      if (!oyn.length || tut.length >= oyn.length * 0.6) {
        l = l.filter(x => q.p.some(p => adEs(p.n, x[0])));
        q.p.forEach(p => { if (!base.some(x => adEs(p.n, x[0])) && !ay[n + '|' + p.n]) l.push([p.n, 0, 0, 0, 0, 0, p.p || '', p.no || 0, null, null, p.id || null]); });
      }
    }
    return l;
  }
  // Avrupa kupalarinda (CL/EL/ECL) takimin sezon verisi cogu kez kendi liginde (SL|Fenerbahce): o lige dus
  const psLig = (m, n) => PS[m.c + '|' + n] ? m.c : ((Object.keys(PS).find(k => k.slice(k.indexOf('|') + 1) === n) || '').split('|')[0] || m.c);
  function muhtemelKadro(m0, s) {
    const n = s === 'h' ? m0.h : m0.a, m = Object.assign({}, m0, { c: psLig(m0, n) }), t = PS[m.c + '|' + n]; if (!t || !t.p || !t.p.length) return null;
    const sp = tmSp(), fa = FAD[m.c]; if (!fa) fadYukle(m.c);
    if (sp === undefined || !fa || ayrilanlar() === undefined) return null; // mevki dizini / oyuncu dosyasi yukleniyor (gelince yeniden cizilir)
    const X = window.KMX, e = X && X.byKey && X.byKey[key(m0)], inj = ((e && e.inj) || []).filter(x => x.s === s).map(x => nrm(String(x.n).split(' ').pop()));
    let haber = []; try { haber = (NW || []).filter(x => x && x.tm === n && Array.isArray(x.out) && (+m.t - new Date(x.d)) < 6 * 864e5).flatMap(x => x.out.map(nrm)); } catch (er) { }
    const yok = [...inj, ...haber].filter(Boolean);
    const disari = ad => { const w = nrm(ad); return yok.some(k => w === k || w.split(/[\s-]+/).includes(k) || (k.includes(' ') && w.includes(k))); };
    // forma no + foto (foot-ad -> Transfermarkt kimligi -> API kimligi) + ayrintili mevki (sp.json)
    const q = apiKadro(n), qid = ad => { const p = q && q.p.find(p => adEs(p.n, ad)); return p && p.id; };
    const ek = x => { const v = fa[n + '|' + x[0]]; const id = (v && v.t && tmApi()[v.t]) || x[10] || qid(x[0]); return { no: x[7] || (v && v.no) || '', id: id || undefined, k: (v && v.t && sp && sp[v.t]) || KABA[x[6]] || '' }; };
    const pl = kadroOyunculari(m, n).filter(x => x[1] > 0 && x[2] > 0 && !disari(x[0])).sort((a, b) => b[2] - a[2]).map(x => ({ x, ...ek(x) }));
    // dizilis: takimin en sik kullandigi (Transfermarkt), yoksa 4-2-3-1
    const kl = tmKulup(n), dz = kl && kl.dz && DIZ[kl.dz] ? kl.dz : '4-2-3-1', sab = DIZ[dz];
    const yuva = [{ r: 1, c: 1, k: 'GK' }];
    sab.forEach((row, i) => row.forEach((k, j) => yuva.push({ r: i + 2, c: j + 1, k })));
    const kul = new Set();
    const KAT = [1, 0.5, 0.36, 0.27, 0.2, 0.14], cift = [];
    yuva.forEach(y => pl.forEach(o => { const lv = UYGUN[y.k].indexOf(o.k); if (lv >= 0) cift.push([o.x[2] * KAT[lv], y, o]); }));
    cift.sort((a, b) => b[0] - a[0]);
    for (const [, y, o] of cift) if (!y.p && !kul.has(o)) { y.p = o; kul.add(o); }
    for (const y of yuva) if (!y.p && y.k !== 'GK') { const c = pl.find(o => !kul.has(o) && o.k !== 'GK'); if (c) { y.p = c; kul.add(c); } }
    if (yuva.some(y => !y.p)) return null;
    const xi = yuva.map(y => ({ n: y.p.x[0], no: y.p.no, id: y.p.id, pos: SAHA_POS(y.k), grid: y.r + ':' + y.c }));
    const bn = pl.filter(o => !kul.has(o)).slice(0, 7).map(o => ({ n: o.x[0], no: o.no, id: o.id, pos: SAHA_POS(o.k) }));
    return { f: dz.split(' ')[0], xi, bn, yok: yok.length };
  }
  function muhtemelSaha(m) {
    // mac saati gecmis ama resmi 11 henuz gelmemisse (veri gecikmesi) de tahmini 11 gosterilir; yalnizca bitmis macta gosterilmez
    // 23 Ara 2026: e.mx (tools/muhtemel.mjs) son resmi ilk 11'lerden kurulan muhtemel 11. Baslamis/biten macta ve yerel kupada once o (olaylardan
    // kesinlesen oyuncular ve kupa rotasyonu onda); diger maclarda sezon kadrosundan kurulan 11, o yoksa mx.
    const k = stt(m).k, X = window.KMX, e0 = X && X.byKey && X.byKey[key(m)] || {}, mx = e0.mx || {};
    // e.dk (tools/dis-kadro.mjs): API vermeyince disaridan alinan ACIKLANMIS ilk 11
    if (e0.dk && e0.dk.h && e0.dk.a) { const s = hamSaha(m, { h: e0.dk.h, a: e0.dk.a }, { baslik: 'Açıklanan ilk 11', yb: 'Yedekler', eksYok: dt === 'k', kay: 'Takımların açıkladığı ilk 11.' }); if (s) return s; }
    const once = k === 'ft' || k === 'live' || /^(TUK|FAC|EFL|CDR|CIT|DFB|CDF|KNV|TDP|BCP|SFA|CBR|CAR)$/.test(m.c);
    const mk = s => once ? mx[s] || (k === 'ft' ? null : muhtemelKadro(m, s)) : muhtemelKadro(m, s) || mx[s];
    const h = mk('h'), a = mk('a'); if (!h || !a) return '';
    if (h === mx.h || a === mx.a) return hamSaha(m, { h, a }, { baslik: k === 'wait' ? 'Muhtemel 11 <small>tahmini</small>' : k === 'ft' ? 'Muhtemel 11 <small>resmi 11 henüz yayınlanmadı</small>' : 'Muhtemel 11 <small>tahmini · resmi 11 bekleniyor</small>', yb: 'Kadrodaki diğer oyuncular', eksYok: dt === 'k',
      kay: k === 'wait' ? 'Tahmini dizilim: takımların son resmi ilk 11\'lerinde en sık oynayan oyuncular; açıklanan sakat ve cezalılar çıkarıldı. Resmi ilk 11 açıklanınca bunun yerine gelir. Kaynak: API-Football.'
        : 'Tahmini dizilim: takımların son resmi ilk 11\'leri ve bu maçın olayları (oyundan çıkan, oyuna giren, gol atan ve kart gören oyuncular) kullanıldı. Resmi ilk 11 yayınlanınca bunun yerine gelir. Kaynak: API-Football.' });
    return hamSaha(m, { h, a }, { baslik: k === 'wait' ? 'Muhtemel 11 <small>tahmini</small>' : 'Muhtemel 11 <small>tahmini · resmi 11 bekleniyor</small>', yb: 'Kadrodaki diğer oyuncular', eksYok: dt === 'k',
      kay: 'Tahmini dizilim: takımın bu sezon en sık kullandığı diziliş; her mevkiye o mevkide oynayan ve en çok süre alan oyuncu yerleştirildi; açıklanan sakat ve cezalılar (takım haberleri, API-Football) çıkarıldı. Resmi ilk 11 maçtan yaklaşık 1 saat önce açıklanınca bunun yerine gelir. Kaynak: Transfermarkt.' });
  }
  function kulupKadroKarti(m) {
    const A = PS[m.c + '|' + m.h], B = PS[m.c + '|' + m.a];
    if (!(A && A.p && A.p.length) && !(B && B.p && B.p.length)) return '';
    const GR = [['K', 'Kaleciler'], ['D', 'Defans'], ['O', 'Orta saha'], ['F', 'Forvetler']];
    const col = (n, t) => {
      if (!t || !t.p || !t.p.length) return `<div><p class="kmbos">${E(n)} için kadro verisi yok.</p></div>`;
      const pl = kadroOyunculari(m, n).filter(x => x[1] > 0 || x[10]).sort((a, b) => b[2] - a[2]);
      return `<div><p style="margin:0 0 6px"><b>${E(n)}</b> <span style="opacity:.65">· ${pl.length} oyuncu</span></p>` + GR.map(([g, ad]) => { const l = pl.filter(x => x[6] === g); return l.length ? `<p style="margin:6px 0;font-size:13px;line-height:1.55"><b>${ad}:</b> ${l.map(x => E(x[0]) + (x[7] ? ` (${x[7]})` : '')).join(', ')}</p>` : ''; }).join('') + '</div>';
    };
    return card('kmkadro', `<h3 class="kmb">Takım kadroları</h3><div class="kmiki">${col(m.h, A)}${col(m.a, B)}</div><p class="kmkay">Bu sezon lig maçında forma giyen oyuncular (parantez: forma numarası), en çok süre alandan başlayarak. Resmi ilk 11 açıklanınca (genelde maçtan 1 saat önce) sahada görünür. Kaynak: Transfermarkt.</p>`);
  }
  // Sakat ve eksikler (24 Kas 2026): eski "Takim kadrolari" yazi listesinin yerine. API-Football eksikleri + son 6 gunun takim haberlerindeki out listesi.
  function eksiklerKarti(m) {
    const X = window.KMX, e = X && X.byKey && X.byKey[key(m)], inj = (e && e.inj) || [];
    const kol = s => {
      const n = s === 'h' ? m.h : m.a, l = inj.filter(x => x.s === s).map(eksSatir), gor = new Set(inj.filter(x => x.s === s).map(x => nrm(x.n)));
      try { (NW || []).filter(x => x && x.tm === n && Array.isArray(x.out) && (+m.t - new Date(x.d)) < 6 * 864e5).forEach(x => x.out.forEach(o => { const k = nrm(o); if (o && ![...gor].some(g => g === k || g.split(/[\s-]+/).includes(k))) { gor.add(k); l.push(eksSatir({ n: o, r: '' })); } })); } catch (er) { }
      return `<div><p style="margin:0 0 6px">${bd(n, 1)} <b>${E(n)}</b></p>${l.length ? l.join('') : '<p class="kmbos">Açıklanan eksik yok.</p>'}</div>`;
    };
    return card('kmkadro', `<h3 class="kmb">Sakat ve eksikler</h3><div class="kmiki">${kol('h')}${kol('a')}</div><p class="kmkay">Açıklanan sakat, cezalı ve şüpheli oyuncular. Kaynak: API-Football, takım haberleri.</p>`);
  }
  // Dizilis kaynakta yoksa (25 Kas 2026): 11 oyuncunun sezon mevkilerinden (K/D/O/F) dizilis cikarilir, saha yine cizilir
  function dizTahmin(m, n, t) {
    try {
      if (!t || !Array.isArray(t.xi) || t.xi.length !== 11 || pitchOk(t)) return t;
      const kd = kadroOyunculari(m, n), SR = { K: 0, G: 0, D: 1, O: 2, M: 2, F: 3 };
      const g = t.xi.map(p => { const nm = String(p).split('|').pop(), x = kd.find(r => adEs(nm, r[0]) || ayniAd(nm, r[0])), c = x ? String(x[6] || '')[0] : ''; return { p, s: c in SR ? SR[c] : -1 }; });
      // mevkisi bulunamayan oyuncu: kaynak sirasi mevki sirasindaysa (K-D-O-F) komsu oyuncunun mevkisi verilir
      const bil = g.filter(z => z.s >= 0).map(z => z.s), sirali = bil.every((s, i) => !i || s >= bil[i - 1]);
      if (g.some(z => z.s < 0) && sirali) g.forEach((z, i) => { if (z.s >= 0) return; if (!i) { z.s = bil.includes(0) ? 1 : 0; return; } const o = g[i - 1].s, s = g.slice(i + 1).find(y => y.s > 0); z.s = o > 0 ? o : s ? s.s : 1; });
      const say = [1, 2, 3].map(s => g.filter(z => z.s === s).length);
      if (g.some(z => z.s < 0) || g.filter(z => z.s === 0).length !== 1 || say.some(c => !c)) {
        // son care: kaynak sirasiyla 1 kaleci + 4-3-3 (tahmini), saha yine cizilir
        return Object.assign({}, t, { f: '4-3-3', fT: 2 });
      }
      return Object.assign({}, t, { f: say.join('-'), xi: [0, 1, 2, 3].flatMap(s => g.filter(z => z.s === s).map(z => z.p)), fT: 1 });
    } catch (e) { return t; }
  }
  function kadroKarti(m) {
    try { const raw = window.KMX && typeof KMX.luRaw === 'function' && KMX.luRaw(m); if (raw) { const h = hamSaha(m, raw); if (h) return h; } } catch (e) { }
    const lu0 = LU[key(m)], lu = lu0 && Object.assign({}, lu0, { h: dizTahmin(m, m.h, lu0.h), a: dizTahmin(m, m.a, lu0.a) });
    // bitmis mac, resmi 11 verisi henuz gelmemis: sessizce sezon kadrosu gosterme, durumu acikca yaz
    const bekle = !lu && stt(m).k === 'ft' && PS[m.c + '|' + m.h] && !muhtemelSaha(m) ? card('kmkadro', `<h3 class="kmb">Resmi ilk 11</h3><p class="kmbos">Bu maçın resmi ilk 11 ve dizilişi henüz gelmedi; bir sonraki veri güncellemesinde eklenecek.</p>`) : '';
    // muhtemel 11 sahasi once: tum kulup kadrolari sq'da oldugu icin davet listesi (milli takim) kulup maclarinda sahayi gizliyordu
    if (!lu) { const ms = muhtemelSaha(m); return bekle + ((ms ? ms + (dt === 'k' ? eksiklerKarti(m) : '') : '') || davetListesi(m) || eksiklerKarti(m) || card('kmkadro', `<h3 class="kmb">Kadro</h3><p class="kmbos">Bu maç için muhtemel 11 ya da kadro verisi yok.</p>`)); }
    const iki = pitchOk(lu.h) && pitchOk(lu.a);
    let saha = '';
    if (iki) {
      const prev = typeof CURM !== 'undefined' ? CURM : null; try { CURM = m; } catch (e) { }
      const sutun = (n, t, ters) => { const rs = rowsOf(t).map(r => ters ? r.slice().reverse() : r); return rs.map(r => `<div class="kmps">${r.map(p => shirtP(n, p)).join('')}</div>`).join(''); };
      saha = `<div class="kmsaha"><i class="kmorta-c"></i><i class="kmorta-n"></i><i class="kmceza s"></i><i class="kmceza g"></i>
        <div class="kmyari">${sutun(m.h, lu.h, true)}</div><div class="kmyari dep">${sutun(m.a, lu.a, false)}</div></div>`;
      try { CURM = prev; } catch (e) { }
      if (KDM) saha = kdmEkle(m, saha);
    } else saha = `<p class="kmbos">Diziliş bilgisi eksik; oyuncu listesi aşağıda.</p>`;
    const xh = xt(m.h), xa = xt(m.a);
    const hoca = (xh.coach || xa.coach) ? `<div class="kmhoca"><span>${E(xh.coach || '–')}</span><b>Antrenör</b><span>${E(xa.coach || '–')}</span></div>` : '';
    const eksik = t => (t && t.out && t.out.length) ? t.out.map(o => { const a = (typeof absIc === 'function') ? absIc(o[1]) : ['', '']; return `<div class="kmeks"><i class="${a[0]}">${a[1]}</i><div><b>${E(o[0])}</b><small>${E(o[1])}</small></div></div>`; }).join('') : '<p class="kmbos">Açıklanan eksik yok.</p>';
    const liste = (!iki) ? `<div class="kmiki">${[lu.h, lu.a].map(t => `<ol class="kmxi">${(t && t.xi || []).map(p => `<li>${E(String(p).split('|').pop())}</li>`).join('')}</ol>`).join('')}</div>` : '';
    return card('kmkadro', `<div class="kmkb"><div>${bd(m.h)}<b>${E(m.h)}</b><span>${E(lu.h && lu.h.fT !== 2 && lu.h.f || '')}</span></div><h3>${E(lu.t || 'Kadro')}</h3><div><span>${E(lu.a && lu.a.fT !== 2 && lu.a.f || '')}</span><b>${E(m.a)}</b>${bd(m.a)}</div></div>
      ${iki ? kdmCubuk(m) : ''}${saha}${liste}${hoca}
      <h4 class="kmalt">Sakat ve cezalı oyuncular</h4><div class="kmiki">${'<div>' + eksik(lu.h) + '</div><div>' + eksik(lu.a) + '</div>'}</div>
      ${(lu.h && lu.h.fT) || (lu.a && lu.a.fT) ? '<p class="kmkay">Diziliş kaynakta yok; ' + ((lu.h && lu.h.fT === 2) || (lu.a && lu.a.fT === 2) ? 'oyuncular kaynaktaki sırayla yaklaşık yerleştirildi.' : 'oyuncuların bu sezonki mevkilerinden çıkarıldı.') + '</p>' : ''}${lu.src ? `<p class="kmkay">Kaynak: ${E(KY(lu.src))}</p>` : ''}`);
  }
  // biriken biten maclar (veri oturumu: data/fixtures/finished.json = {at, m:[{id,c,t,h,a,x,y}]}); yoksa bos
  let BITEN = [];
  window.kmBiten = () => BITEN;
  const bitenYukle = () => fetch('data/fixtures/finished.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => { if (j && Array.isArray(j.m)) { BITEN = j.m; try { render(); } catch (e) { } } }).catch(() => { });
  (window.kmBoot||function(p){return p})(bitenYukle()); (window.kmReloaders = window.kmReloaders || []).push(bitenYukle);
  // sitede ligi olmayan takimlarin son 5 maci (tools/fetch-dis-form.mjs, kupa maclarindaki takimlar): {t:{ad:{id,m:[{t,c,h,a,x,y}]}}}
  let DISF = {};
  const disfYukle = () => fetch('data/fixtures/dis-form.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => { if (j && j.t) { DISF = j.t; try { render(); } catch (e) { } } }).catch(() => { });
  // 3 Ara 2026 hiz: ilk acilista (cihazda kopya yokken) ilk ekranin kullanmadigi dosyalar kapidan sonra iner
  const acilisSonrasi = f => (window.kmBootCache || !window.kmSonra) ? f() : window.kmSonra(f);
  acilisSonrasi(disfYukle); (window.kmReloaders = window.kmReloaders || []).push(disfYukle);
  // ad farki toleransi: uygulama "Shakhtar Donetsk", veri "Shakhtar"
  // ek lig takimlarinin son lig maclari (7 Ara 2026, tools/ek-form.mjs; ligi sitede yok): {t:{ad:{id,lig,m:[{t,w,h,a,x,y}]}}, id:{ad:id}}
  let EKF = {}, EKLT = {};
  const ekfYukle = () => fetch('data/fixtures/ek-form.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => { if (j && j.t) { EKF = j.t; EKLT = j.lt || {}; try { Object.entries(j.id || {}).forEach(([n, id]) => window.kmTeamIdEk && kmTeamIdEk(n, id)); } catch (e) { } try { render(); } catch (e) { } } }).catch(() => { });
  acilisSonrasi(ekfYukle); (window.kmReloaders = window.kmReloaders || []).push(ekfYukle);
  const ekfBul = n => { if (EKF[n]) return [n, EKF[n]]; const k = nrm(n); for (const a in EKF) { const b = nrm(a); if (b === k || (b.length >= 5 && (k.startsWith(b + ' ') || b.startsWith(k + ' ')))) return [a, EKF[a]]; } return null; };
  // SLG satir bicimine cevir (yeniden eskiye): {w,H,o,f,c,r}
  const ekSlg = n => { const e = ekfBul(n); if (!e) return []; return e[1].m.map(x => { const H = x.h === e[0], f = H ? x.x : x.y, c = H ? x.y : x.x; return { w: x.w, H: H ? 1 : 0, o: H ? x.a : x.h, f, c, r: f > c ? 'G' : f < c ? 'M' : 'B' }; }); };
  window.kmEkSlg = ekSlg;
  const disfBul = n => { if (DISF[n]) return [n, DISF[n]]; const k = nrm(n); for (const a in DISF) { const b = nrm(a); if (b.length >= 5 && (k.startsWith(b + ' ') || b.startsWith(k + ' '))) return [a, DISF[a]]; } return null; };
  // Takim formu: once lig kaydi (SLG); yoksa uygulamadaki biten maclar + karsilasma gecmisi (tum yarismalar), acilan mac haric
  function formListesi(n, m) {
    const slg = son5(n);
    // lig kaydi 5'ten azsa (kupa tablosunda 1-2 mac) ve takimin API son maclari varsa onlar kullanilir (tum yarismalar)
    if (slg.length >= 5 || (slg.length && !disfBul(n))) return slg.slice().reverse().map(r => ({ ev: r.H ? n : r.o, dep: r.H ? r.o : n, sk: r.H ? `${r.f} - ${r.c}` : `${r.c} - ${r.f}`, r: r.r }));
    const l = [], gor = new Set(), ren = (x, y) => x > y ? 'G' : x < y ? 'M' : 'B';
    const ekle = (h, a, x, y, t) => { const k = new Date(t).toISOString().slice(0, 10); if (gor.has(k)) return; gor.add(k); l.push({ ev: h, dep: a, sk: x + ' - ' + y, r: h === n ? ren(x, y) : ren(y, x), t }); };
    BITEN.forEach(x => { if (!x || (x.h !== n && x.a !== n) || (x.c === m.c && x.h === m.h && x.a === m.a)) return; const t = Date.parse(x.t); if (t && Number.isFinite(+x.x) && Number.isFinite(+x.y)) ekle(x.h, x.a, +x.x, +x.y, t); });
    R.forEach(x => { if (key(x) === key(m) || (x.h !== n && x.a !== n)) return; const s2 = stt(x); if (s2.k === 'ft' && s2.sc) ekle(x.h, x.a, +s2.sc[0], +s2.sc[1], x.t); });
    // sitede ligi olmayan takim: API son maclari (tum yarismalar); veri adi uygulama adina cevrilir
    const df = disfBul(n);
    if (df) df[1].m.forEach(x => { const h = x.h === df[0] ? n : x.h, a = x.a === df[0] ? n : x.a, t = Date.parse(x.t); if ((h === n || a === n) && t && t < +m.t - 36e5) ekle(h, a, +x.x, +x.y, t); });
    // karsilasma gecmisi (HH) form sayilmaz: yalniz o iki takimin maclari oldugundan form yaniltici ("takili") gorunuyordu; ayri kartta gosterilir
    return l.sort((p, q) => q.t - p.t).slice(0, 5);
  }
  // ================= ANALIZ SEKMESI (17 Kas 2026) =================
  // Bahisci icin ilk ve varsayilan sekme: modelin onerileri (kupona ekle), one cikanlar, form karsilastirmasi, gol pazarlari (son maclar vs model), aralarindaki maclar.
  // Yalniz mevcut veriden hesaplanir (formListesi, HH, tabloSatir, model olasiliklari); veri yoksa ilgili bolum gizlenir.
  function anzIst(n, m) {
    const l = formListesi(n, m); const o = { n, ok: 0, rs: [], ms: [], det: [], g: 0, b: 0, mg: 0, at: 0, ye: 0, cs: 0, fts: 0, u15: 0, u25: 0, u35: 0, kg: 0, yer: { g: 0, b: 0, m: 0, ok: 0 } };
    l.forEach(r => { const p = String(r.sk).split('-').map(s => +s.trim()); if (p.length !== 2 || p.some(isNaN)) return; const ev = r.ev === n, ben = ev ? p[0] : p[1], ka = ev ? p[1] : p[0], t = ben + ka;
      o.ok++; o.rs.push(r.r); o.ms.push([ben, ka]); o.det.push(r.ev + ' ' + String(r.sk).replace(/\s*-\s*/, ' - ') + ' ' + r.dep + (r.t ? ' · ' + new Date(r.t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) : '')); o.at += ben; o.ye += ka; if (ka === 0) o.cs++; if (ben === 0) o.fts++; if (t > 1.5) o.u15++; if (t > 2.5) o.u25++; if (t > 3.5) o.u35++; if (ben > 0 && ka > 0) o.kg++;
      if (r.r === 'G') o.g++; else if (r.r === 'B') o.b++; else o.mg++;
      if (ev === (n === m.h)) { o.yer.ok++; o.yer[r.r === 'G' ? 'g' : r.r === 'B' ? 'b' : 'm']++; } });
    return o.ok ? o : null;
  }
  // form rozeti baloncugu: telefonda dokununca acilir/kapanir (masaustunde CSS :hover)
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('.kman-tip'); document.querySelectorAll('.kman-tip.tipac').forEach(x => { if (x !== t) x.classList.remove('tipac'); }); if (t) t.classList.toggle('tipac'); }, true);
  // onerinin dayanagi (23 Ara 2026): sonuc secimlerinde iki takimin kazanma ihtimali + lig ve sira, gol secimlerinde beklenen gol
  function nedenOneri(m, k) {
    try {
      if (/^(1|X|2|1X|X2|12)$/.test(k)) {
        const a = kprob(m, '1'), b = kprob(m, '2'); if (!a || !b) return '';
        const yer = n => { const t = TM[n]; return t && t.r && N[t.l] ? ` (${E(N[t.l])} ${t.r}.)` : ''; };
        return `<span class="kman-nd">Kazanma ihtimali: ${E(m.h)}${yer(m.h)} %${Math.round(a * 100)}, ${E(m.a)}${yer(m.a)} %${Math.round(b * 100)}</span>`;
      }
      const g = gmk(m, luf(m)), f = v => v.toFixed(1).replace('.', ',');
      return g && g.lh > 0 ? `<span class="kman-nd">Beklenen gol: ${E(m.h)} ${f(g.lh)}, ${E(m.a)} ${f(g.la)}</span>` : '';
    } catch (e) { return ''; }
  }
  function analizSekmesi(m, mod) {
    const f1 = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ','), yz = (a, b) => b ? Math.round(a / b * 100) : 0;
    const A = anzIst(m.h, m), B = anzIst(m.a, m), s = stt(m), bitti = s.k === 'ft', RK = ['düşük', 'orta', 'yüksek'], rk = p => p >= .7 ? 0 : p >= .55 ? 1 : 2;
    const out = [];
    // 1) modelin onerileri: once sistemin kayitli secimleri (pops, %55-87), 3'ten azsa son maclarda sik gerceklesen orta/yuksek riskli secimlerle tamamlanir (sonuc/KG turunden ikinci secim yok; gol baraji ise ihtimal farki >=%12 ise eklenir)
    if (mod !== 'oneriYok') try {
      const mk = [m.c, m.h, m.a].join('|');
      // gecmis: ev sahibinin maclari (o, rakip) ve deplasmanin maclari (rakip, o) bu macin yonune cevrilir
      const gm = [...(A ? A.ms.map(([b, k]) => [b, k]) : []), ...(B ? B.ms.map(([b, k]) => [k, b]) : [])];
      const gec = k => { let h = 0, n = 0; gm.forEach(([x, y]) => { try { const v = hit(k, x, y); if (v === true || v === false) { n++; if (v) h++; } } catch (e) { } }); return n >= 3 ? { h, n } : null; };
      const aile = k => /^(1|X|2|1X|X2|12)$/.test(k) ? 'mac' : /^[ÜA]\d/.test(k) ? 'gol' : /^KG/.test(k) ? 'kg' : /^E[GA]/.test(k) ? 'ev' : /^D[GA]/.test(k) ? 'dep' : k;
      const sec = (typeof pops === 'function' ? pops(m) : []).slice(0, 3).map(x => ({ k: x.k, p: x.p }));
      // mac bittiyse yalnizca kayitli secimler (liste rozeti ve Gecmis ile ayni sayim); ek secim kayda girmedigi icin sonucu gosterilmez
      if (!m.np && !bitti && sec.length < 3 && typeof kprob === 'function') {
        // 23 Ara 2026 (kullanici: "Bandirmaspor yenilmez" sacma): zayif tarafa sonuc onerilmez, gerceklesmemesi daha olasi secim (<%50) onerilmez
        const zayif = k => { const h = kprob(m, '1') || 0, a = kprob(m, '2') || 0; return /^(1|1X)$/.test(k) ? h < a : /^(2|X2)$/.test(k) ? a < h : k === 'X'; };
        const ADAY = ['1', 'X', '2', '1X', 'X2', '12', 'Ü1.5', 'Ü2.5', 'Ü3.5', 'A2.5', 'A3.5', 'KG Var', 'KG Yok', 'EG1', 'EG2', 'DG1', 'DG2'];
        const ad = ADAY.filter(k => !sec.some(x => x.k === k)).map(k => { const p = kprob(m, k), g = gec(k); return { k, p, g, s: p ? p + (g ? (g.h / g.n - .5) * .3 : 0) : 0 }; }).filter(o => o.p && !zayif(o.k) && o.p >= .5 && o.p <= .87 && o.g && o.g.h / o.g.n >= .5).sort((a, b) => b.s - a.s);
        for (const o of ad) { if (sec.length >= 3) break; if (sec.some(x => aile(x.k) === aile(o.k) && (/^(mac|kg)$/.test(aile(o.k)) || Math.abs(x.p - o.p) < .12))) continue; sec.push({ k: o.k, p: o.p, ek: 1 }); }
      }
      if (!m.np && sec.length) out.push(card('kman kman-on', `<h3 class="kmb">Modelin önerileri <small>${sec.length === 1 ? 'en olası seçim' : 'en olası ' + sec.length + ' seçim'}${bitti ? ' · maç öncesi' : ''}</small></h3>${sec.map(x => {
        const r = rk(x.p), od = typeof kodd === 'function' ? kodd(m, x.k) : null, ad = typeof labx === 'function' ? labx(x.k, m) : x.k, z = bitti && typeof pso === 'function' ? pso(m, x) : '', ic = typeof KPD !== 'undefined' && KPD.some(l => l.mk === mk && l.k === x.k), g = gec(x.k), oran = g ? g.h / g.n : null;
        const not = oran == null ? '' : r > 0 && oran >= .6 ? `<p class="kman-on-n ok">${r === 2 ? 'Yüksek' : 'Orta'} risk, ama son maçlarda sık gerçekleşti (${g.h}/${g.n}).</p>` : r === 0 && oran <= .4 ? `<p class="kman-on-n warn">Model düşük risk görüyor, ama son maçlarda az gerçekleşti (${g.h}/${g.n}).</p>` : '';
        const mt = [g ? `son maçlarda <em>${g.h}/${g.n}</em>` : '', od ? 'tahmini oran <em>' + (+od).toFixed(2) + '</em>' : ''].filter(Boolean).join(' · ');
        return `<div class="kman-oi r${r}"><div class="kman-op"><b>%${Math.round(x.p * 100)}</b><small>${RK[r]} risk</small></div><div class="kman-ot"><b>${E(ad)}</b>${mt ? `<span>${mt}</span>` : ''}${nedenOneri(m, x.k)}${not}</div>${z === 'hit' ? '<em class="kman-st ok">✓ Tuttu</em>' : z === 'miss' ? '<em class="kman-st miss">✗ Tutmadı</em>' : bitti ? '' : `<button class="kman-ek${ic ? ' on' : ''}" data-ka="${E(mk)}" data-kk="${E(x.k)}">${ic ? '✓ Simülatörde' : '+ Simülatöre ekle'}</button>`}</div>`; }).join('')}${(() => { const g = window.kmMstat && kmMstat(30), l = window.kmMstat && kmMstat(30, m.c); return g ? `<div class="kman-gv"><span>Modelin tutma oranı</span><div><b>%${Math.round(g.p * 100)}</b><small>son 30 gün · ${g.h}/${g.n}</small></div>${l && l.n >= 10 ? `<div><b>%${Math.round(l.p * 100)}</b><small>bu lig · ${l.h}/${l.n}</small></div>` : ""}</div>` : ""; })()}<p class="kman-n">Son maçlarda: iki takımın son maçlarında bu seçimin kaç kez gerçekleştiği.</p>`));
    } catch (e) { }
    if (mod === 'oneri') return out.join('');
    // 2) one cikanlar: her takimin kendi tarafinda madde listesi (en dikkat cekici 5 madde, sagda deger); renk: 0 iyi, 1 notr, 2 kotu
    let hh = null; try { hh = HH[[m.h, m.a].sort().join('|')]; } catch (e) { }
    const tb = tabloSatir(m.c) || [], ra = tb.find(x => x.n === m.h), rb = tb.find(x => x.n === m.a);
    const ocT = (t, ev, rr) => {
      if (!t) return []; const l = [], ok = t.ok, p = (x, c, w, v) => l.push({ x, c, w, v });
      if (t.g >= ok - 1 && t.g >= 3) p(`Son ${ok} maçın ${t.g} tanesini kazandı`, 0, 3, `${t.g}/${ok}`);
      else if (t.g === 0 && ok >= 3) p(`Son ${ok} maçta galibiyet yok`, 2, 3, `0/${ok}`);
      else p(`Son ${ok} maç: ${t.g} galibiyet, ${t.b} beraberlik, ${t.mg} mağlubiyet`, t.g > t.mg ? 0 : t.g < t.mg ? 2 : 1, 1, `${t.g}G ${t.b}B ${t.mg}M`);
      const at = t.at / ok, ye = t.ye / ok;
      p(`Maç başı ${f1(at)} gol atıyor`, at >= 2 ? 0 : at <= .8 ? 2 : 1, at >= 2 || at <= .8 ? 2.5 : 1, f1(at));
      p(`Maç başı ${f1(ye)} gol yiyor`, ye <= .8 ? 0 : ye >= 2 ? 2 : 1, ye >= 2 || ye <= .8 ? 2.5 : 1, f1(ye));
      if (ok >= 3 && t.cs >= Math.ceil(ok / 2)) p(`${t.cs} maçta gol yemedi`, 0, 2, `${t.cs}/${ok}`);
      if (ok >= 3 && t.fts >= Math.ceil(ok / 2)) p(`${t.fts} maçta gol atamadı`, 2, 2, `${t.fts}/${ok}`);
      const u = t.u25 / ok; p(u >= .5 ? `Maçlarının ${t.u25} tanesi 2,5 üst bitti` : `Maçlarının yalnız ${t.u25} tanesi 2,5 üst bitti`, 1, u >= .7 || u <= .3 ? 2 : .5, `${t.u25}/${ok}`);
      const k = t.kg / ok; p(`${t.kg} maçında karşılıklı gol oldu`, 1, k >= .7 || k <= .3 ? 1.8 : .4, `${t.kg}/${ok}`);
      if (t.yer.ok) { const y = t.yer; p(`${ev ? 'Evinde' : 'Deplasmanda'}: ${y.g} galibiyet, ${y.b} beraberlik, ${y.m} mağlubiyet`, y.g > y.m ? 0 : y.g < y.m ? 2 : 1, 1.2, `${y.g}G ${y.b}B ${y.m}M`); }
      if (rr) p(`Ligde ${rr.r}. sırada, ${rr.p} puan`, rr.r <= 4 ? 0 : rr.r >= tb.length - 2 ? 2 : 1, rr.r <= 3 || rr.r >= tb.length - 2 ? 2 : 1.1, `${rr.r}.`);
      if (Array.isArray(hh) && hh.length >= 3) { const w = hh.filter(r => (r.h === t.n && r.x > r.y) || (r.a === t.n && r.y > r.x)).length; if (w / hh.length >= .6 || w === 0) p(`Rakibine karşı son ${hh.length} maçta ${w} galibiyet`, w ? 0 : 2, 2, `${w}/${hh.length}`); }
      return l.sort((a, b) => b.w - a.w).slice(0, 5);
    };
    let LA = ocT(A, true, ra), LB = ocT(B, false, rb);
    if (LA.length && LB.length) { const n = Math.min(LA.length, LB.length); LA = LA.slice(0, n); LB = LB.slice(0, n); } // iki takimda esit madde
    if (LA.length || LB.length) {
      const kol = (n, L, c) => `<div class="kman-occ ${c}"><div class="kman-och">${bd(n)}<b>${E(n)}</b></div>${L.length ? `<ul>${L.map(o => `<li class="c${o.c}"><span>${o.x}</span><b>${o.v}</b></li>`).join('')}</ul>` : '<p class="kmbos">Veri yok.</p>'}</div>`;
      out.push(card('kman kman-oc', `<h3 class="kmb">Öne çıkanlar <small>son maçlara göre</small></h3><div class="kman-ocg">${kol(m.h, LA, 'kman-occ-ev')}${kol(m.a, LB, 'kman-occ-dep')}</div>`));
    }
    // 3) form karsilastirmasi
    if (A || B) {
      const hp = t => t ? `<span class="kmoz-f">${t.rs.map((r, i) => [r, t.det[i]]).reverse().map(([r, d]) => `<i class="kmhap ${sonuc(r)} kman-tip" tabindex="0" data-tip="${E(d || '')}">${r}</i>`).join('')}</span>` : '<span class="mut">veri yok</span>';
      const sat = (ad, va, vb, na, nb, az) => { const iy = na == null || nb == null || na === nb ? 0 : (az ? na < nb : na > nb) ? 1 : 2; return `<div class="kman-cr"><b class="${iy === 1 ? 'iy' : ''}">${va}</b><span>${ad}</span><b class="${iy === 2 ? 'iy' : ''}">${vb}</b></div>`; };
      const v = (t, f) => t ? f(t) : null, rows = [
        ra || rb ? sat('Lig sırası · puan', ra ? `${ra.r}. · ${ra.p}` : '–', rb ? `${rb.r}. · ${rb.p}` : '–', ra ? ra.r : null, rb ? rb.r : null, 1) : '',
        sat('G · B · M', v(A, t => `${t.g} · ${t.b} · ${t.mg}`) || '–', v(B, t => `${t.g} · ${t.b} · ${t.mg}`) || '–', v(A, t => (t.g * 3 + t.b) / t.ok), v(B, t => (t.g * 3 + t.b) / t.ok)),
        sat('Attığı gol / maç', v(A, t => f1(t.at / t.ok)) || '–', v(B, t => f1(t.at / t.ok)) || '–', v(A, t => t.at / t.ok), v(B, t => t.at / t.ok)),
        sat('Yediği gol / maç', v(A, t => f1(t.ye / t.ok)) || '–', v(B, t => f1(t.ye / t.ok)) || '–', v(A, t => t.ye / t.ok), v(B, t => t.ye / t.ok), 1),
        sat('Gol attığı maç', v(A, t => `${t.ok - t.fts}/${t.ok}`) || '–', v(B, t => `${t.ok - t.fts}/${t.ok}`) || '–', v(A, t => (t.ok - t.fts) / t.ok), v(B, t => (t.ok - t.fts) / t.ok)),
        sat('Gol yediği maç', v(A, t => `${t.ok - t.cs}/${t.ok}`) || '–', v(B, t => `${t.ok - t.cs}/${t.ok}`) || '–', v(A, t => (t.ok - t.cs) / t.ok), v(B, t => (t.ok - t.cs) / t.ok), 1),
        (A && A.yer.ok) || (B && B.yer.ok) ? sat('Evinde · deplasmanda', A && A.yer.ok ? `${A.yer.g}G ${A.yer.b}B ${A.yer.m}M` : '–', B && B.yer.ok ? `${B.yer.g}G ${B.yer.b}B ${B.yer.m}M` : '–', A && A.yer.ok ? (A.yer.g * 3 + A.yer.b) / A.yer.ok : null, B && B.yer.ok ? (B.yer.g * 3 + B.yer.b) / B.yer.ok : null) : '',
      ];
      out.push(card('kman kman-fk', `<h3 class="kmb">Form karşılaştırması <small>son maçlar</small></h3><div class="kman-th"><div>${bd(m.h)}<b>${E(m.h)}</b>${hp(A)}</div><div>${bd(m.a)}<b>${E(m.a)}</b>${hp(B)}</div></div>${rows.join('')}<p class="kman-n">Rozetler soldan sağa eskiden yeniye; en sağdaki son maç. Yeşil: o satırda daha iyi olan taraf.</p>`));
    }
    // 4) gol pazarlari
    if (A || B || !m.np) {
      const pz = [['Ü1.5', '1,5 üst (2+ gol)', 'u15'], ['Ü2.5', '2,5 üst (3+ gol)', 'u25'], ['Ü3.5', '3,5 üst (4+ gol)', 'u35'], ['KG Var', 'Karşılıklı gol', 'kg']];
      const hc = (v, ok) => v == null ? '<div class="kman-gc"><b>–</b></div>' : `<div class="kman-gc"><b>%${v}</b><i><u style="width:${v}%"></u></i>${ok ? `<small>${ok}</small>` : ''}</div>`;
      const rw = pz.map(([k, ad, f]) => { const mp = !m.np && typeof kprob === 'function' ? kprob(m, k) : null; return `<div class="kman-gr"><span>${ad}</span>${hc(A ? yz(A[f], A.ok) : null, A ? A[f] + '/' + A.ok : '')}${hc(B ? yz(B[f], B.ok) : null, B ? B[f] + '/' + B.ok : '')}${hc(mp ? Math.round(mp * 100) : null, '')}</div>`; }).join('');
      out.push(card('kman kman-gp', `<h3 class="kmb">Gol pazarları</h3><div class="kman-gr kman-gh"><span></span><div>${bd(m.h)}</div><div>${bd(m.a)}</div><div>Tahmin</div></div>${rw}<p class="kman-n">Takım sütunları: son maçlarında o pazarın kaç kez tuttuğu. Tahmin: bu maç için modelin verdiği ihtimal.</p>`));
    }
    // 5) aralarindaki maclar
    if (Array.isArray(hh) && hh.length) {
      const kz = n => hh.filter(r => (r.h === n && r.x > r.y) || (r.a === n && r.y > r.x)).length, br = hh.filter(r => r.x === r.y).length, gl = hh.reduce((a, r) => a + (+r.x || 0) + (+r.y || 0), 0), u = hh.filter(r => (+r.x) + (+r.y) > 2.5).length, kg = hh.filter(r => +r.x > 0 && +r.y > 0).length;
      out.push(card('kman kman-hh', `<h3 class="kmb">Aralarındaki maçlar <small>son ${hh.length}</small></h3><div class="kman-hs"><div><span class="kman-hsi">${bd(m.h)}</span><b>${kz(m.h)}</b><small>Galibiyet</small></div><div><span class="kman-hsi kman-hsb" title="Beraberlik"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/></svg></span><b>${br}</b><small>Beraberlik</small></div><div><span class="kman-hsi">${bd(m.a)}</span><b>${kz(m.a)}</b><small>Galibiyet</small></div></div><div class="kman-hk"><span>Maç başı <b>${f1(gl / hh.length)}</b> gol</span><span>2,5 üst <b>${u}/${hh.length}</b></span><span>Karşılıklı gol <b>${kg}/${hh.length}</b></span></div>${hh.slice(0, 5).map(r => `<div class="kmh2s"><small>${E(r.d || '')}</small><span class="${r.x > r.y ? 'b' : ''}">${E(r.h)}${bd(r.h)}</span><i class="kmh2sk">${r.x} - ${r.y}</i><span class="${r.y > r.x ? 'b' : ''}">${bd(r.a)}${E(r.a)}</span></div>`).join('')}`));
    }
    if (mod && mod[0] === '+') return mod.slice(1).split(',').map(w => out.find(h => h.includes('kman kman-' + w + '"')) || '').join('');
    if (!out.length) return card('kman', '<h3 class="kmb">Analiz</h3><p class="kmbos">Bu maç için analiz verisi yok.</p>');
    return out.join('') + '<p class="kman-uy">İstatistiksel analiz; bahis tavsiyesi değildir. Hiçbir bahis risksiz değildir.</p>';
  }
  function formKarti(m) {
    const sat = n => formListesi(n, m).map(r => `<div class="kmfs"><span data-tm="${E(r.ev)}" title="${E(r.ev)}">${bd(r.ev)}<em>${E(r.ev)}</em></span><i class="kmhap ${sonuc(r.r)}">${r.sk}</i><span data-tm="${E(r.dep)}" title="${E(r.dep)}">${bd(r.dep)}<em>${E(r.dep)}</em></span></div>`).join('') || '<p class="kmbos">Form verisi yok.</p>';
    return card('kmform', `<h3 class="kmb orta">Takım formu</h3><div class="kmiki"><div>${sat(m.h)}</div><div>${sat(m.a)}</div></div>`);
  }
  // Karsilasmalar (FotMob H2H): galibiyet/beraberlik ozeti + son maclar
  let H2HA = '';
  function h2hKarti(m) {
    try {
      const ix = typeof idxH2h === 'function' ? idxH2h(m) : null;
      if (ix && ix.l.length) {
        const a = takimId(m.h), b = takimId(m.a), l = ix.l;
        const kaz = id => l.filter(x => (+x[3] === id && +x[5] > +x[6]) || (+x[4] === id && +x[6] > +x[5])).length, ber = l.filter(x => +x[5] === +x[6]).length;
        const ka = kaz(a), kb = kaz(b), hep = H2HA === key(m), SAY = 10;
        const yar = [...new Set(l.map(x => x[1]))], yctx = 'h2h:' + key(m), ysec = yzSec(yctx, yar);
        const ozet = yzCip(yctx, yar, k => l.filter(x => x[1] === k).length, l.length, ysec);
        const ilk = l[l.length - 1];
        const lg = ysec ? l.filter(x => x[1] === ysec) : l;
        return card('kmh2h kmh2h-ix', '<h3 class="kmb orta">Karşılaşmalar <small>' + l.length + ' maç · ' + new Date(Date.parse(ilk[0])).getFullYear() + '’den beri</small></h3>'
          + (DAR.matches ? '<div class="kmy-hz"><span>' + bd(m.h, 1) + '</span><div class="kmy-hn"><div><b>' + ka + '</b><small>Galibiyet</small></div><div><b>' + ber + '</b><small>Beraberlik</small></div><div><b>' + kb + '</b><small>Galibiyet</small></div></div><span>' + bd(m.a, 1) + '</span></div>'
          : '<div class="kmh2o"><div>' + bd(m.h, 1) + '<b>' + ka + '</b><small>Galibiyet</small></div><div><b>' + ber + '</b><small>Beraberlik</small></div><div>' + bd(m.a, 1) + '<b>' + kb + '</b><small>Galibiyet</small></div></div>'
          + '<div class="kmh2bar"><i class="h" style="flex:' + ka + '"></i><i class="b" style="flex:' + ber + '"></i><i class="a" style="flex:' + kb + '"></i></div>')
          + ozet + lg.slice(0, hep ? lg.length : SAY).map(x => idxSatir(x, ix.t, null)).join('')
          + (lg.length > SAY ? '<button type="button" class="kmh2t" data-kmh2t="' + E(key(m)) + '">' + (hep ? 'Daha az göster' : 'Tümünü göster (' + lg.length + ')') + '</button>' : '') + APIKAY);
      }
    } catch (e) { }
    let l = null, tmK = false; try { l = HH[[m.h, m.a].sort().join('|')]; } catch (e) { }
    if (!Array.isArray(l) || !l.length) { l = tmH2h(m); tmK = true; if (!l) return ''; }
    const kaz = n => l.filter(r => (r.h === n && r.x > r.y) || (r.a === n && r.y > r.x)).length, ber = l.filter(r => r.x === r.y).length;
    const sat = r => `<div class="kmh2s"><small>${E(r.d || '')}</small><span class="${r.x > r.y ? 'b' : ''}">${E(r.h)}${bd(r.h)}</span><i class="kmh2sk">${r.x} - ${r.y}</i><span class="${r.y > r.x ? 'b' : ''}">${bd(r.a)}${E(r.a)}</span></div>`;
    return card('kmh2h', `<h3 class="kmb orta">Karşılaşmalar <small>son ${l.length} maç</small></h3>
      <div class="kmh2o"><div>${bd(m.h, 1)}<b>${kaz(m.h)}</b><small>Galibiyet</small></div><div><span class="kmh2el" title="Beraberlik"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/></svg></span><b>${ber}</b><small>Beraberlik</small></div><div>${bd(m.a, 1)}<b>${kaz(m.a)}</b><small>Galibiyet</small></div></div>
      <div class="kmh2bar"><i class="h" style="flex:${kaz(m.h)}"></i><i class="b" style="flex:${ber}"></i><i class="a" style="flex:${kaz(m.a)}"></i></div>
      ${l.slice(0, 6).map(sat).join('')}${tmK ? TMKAY : ''}`);
  }
  // Maclar sekmesi: iki takimin son maclari, tum yarismalar (FotMob form listesi gibi), ev/deplasman suzgeci
  let SMF = 'tum';
  function sonMaclarKarti(m) {
    // 7 Ara 2026: kupa/Avrupa macinda o turnuvadaki son maclar (data/api/<C>/<S>/fixtures.json, istek yok)
    const yrs = m && m.c && !APIL.has(m.c) ? m.c : null;
    if (!yrs && SMF === 'yrs') SMF = 'tum';
    if (yrs) try { apiJ(`${yrs}/${APIS}/fixtures.json`); } catch (e) { } // onden yukle: sekmeye gecince bos->dolu gidip gelmesin
    const yrsL = n => {
      const j = apiJ(`${yrs}/${APIS}/fixtures.json`), ids = apiIds(); if (!j || !Array.isArray(j.m)) return [];
      const id = +(takimId(n) || (window.kmTeamId && kmTeamId(n)) || 0); if (!id) return [];
      const rev = {}; if (ids) Object.entries(ids).forEach(([a, b]) => { if (!rev[b]) rev[b] = a; });
      const ad = k => (+k === id ? n : rev[k] || tkKanon((j.tn || {})[k] || String(k)));
      return j.m.filter(x => (+x[2] === id || +x[3] === id) && BITTI.has(x[6]) && x[4] != null && x[5] != null && Date.parse(x[1]) < +m.t)
        .sort((p, q) => q[1].localeCompare(p[1])).map(x => { const H = +x[2] === id, f = +(H ? x[4] : x[5]), c = +(H ? x[5] : x[4]); return { lc: yrs, t: x[1], wt: turAd(x[7]), H: H ? 1 : 0, o: ad(H ? x[3] : x[2]), f, c, r: f > c ? 'G' : f < c ? 'M' : 'B' }; });
    };
    // 7 Ara 2026: Tumu = tum yarismalar (lig + kupa + Avrupa). Kaynak: takim dizini (data/api/takim/<id>.json) ya da
    // ek lig takimi icin ek-form.json k listesi; ikisi de yoksa lig kaydi (SLG). Satir: {lc yarisma, t, wt tur, H, o rakip, f, c, r}
    const tumL = n => {
      const ren = (f, c) => f > c ? 'G' : f < c ? 'M' : 'B', once = x => Date.parse(x) < +m.t;
      const e = ekfBul(n);
      if (e && Array.isArray(e[1].k)) return e[1].k.filter(x => once(x.t)).map(x => { const H = x.h === e[0] || x.h === n, f = H ? x.x : x.y, c = H ? x.y : x.x; return { lc: x.c, ln: /^L\d+$/.test(x.c) ? e[1].lig : '', t: x.t, wt: turAd(x.r), H: H ? 1 : 0, o: tkKanon(H ? x.a : x.h), f, c, r: ren(f, c) }; });
      const id = +(takimId(n) || 0), j = id ? takimIdx(n) : null, ids = apiIds();
      if (j && Array.isArray(j.m)) {
        const rev = {}; if (ids) Object.entries(ids).forEach(([a, b]) => { if (!rev[b]) rev[b] = a; });
        const ad = k => (+k === id ? n : rev[k] || (j.t || {})[k] || String(k));
        return j.m.filter(z => BITTI.has(z[7]) && z[5] != null && z[6] != null && once(z[0])).sort((p, q) => Date.parse(q[0]) - Date.parse(p[0]))
          .map(z => { const H = +z[3] === id, f = +(H ? z[5] : z[6]), c = +(H ? z[6] : z[5]); return { lc: z[1], t: z[0], wt: turAd(z[8]), H: H ? 1 : 0, o: ad(H ? z[4] : z[3]), f, c, r: ren(f, c) }; });
      }
      return son5(n).length ? (SLG[n] || []).slice().reverse() : ekSlg(n);
    };
    // mac sayfasi baglantisi: R'de ayni (yarisma, ev, dep, skor) bitmis mac; yoksa ve R'de o anahtar hic yoksa YOKM (tiklaninca R'ye eklenir)
    const macK = (lc, ev, dep, gh, ga, t) => {
      try {
        if (!lc || /^L\d+$/.test(lc)) return '';
        const mk = R.find(x => x.c === lc && ayniId(x.h, ev) && ayniId(x.a, dep) && (s => s.k === 'ft' && s.sc && +s.sc[0] === gh && +s.sc[1] === ga)(stt(x)));
        return mk ? key(mk) : ''; // 7 Ara 2026: yalniz sistemde (R) olan mac acilir; sahte (YOKM) mac sayfasi yok
      } catch (e) { return ''; }
    };
    const kol = (n, H) => {
      let l = SMF === 'yrs' ? yrsL(n) : tumL(n);
      // 7 Ara 2026: tarihi degismis (one alinan/ertelenen) lig macinin haftasi siradan kopuk gorunur ("23. Hafta" 14'ten sonra):
      // ayni yarismadaki en yakin 4 macin hafta medyanindan 2'den fazla sapan satir tarihle gosterilir, hafta title'da
      try {
        const hn = r => { const q = /^(\d+)\. Hafta$/.exec(r.wt || ''); return q ? +q[1] : null; }, gr = {};
        // sezon arasi (45 gunden uzun bosluk) grubu boler: gecen sezonun 37. haftasi bu sezonun 1-2'siyle karsilastirilmaz
        const son = {};
        l.forEach(r => { if (hn(r) == null) return; const k = r.lc || '', t = Date.parse(r.t); if (!son[k] || Math.abs(son[k].t - t) > 45 * 864e5) { son[k] = { t, g: [] }; gr[k + '#' + t] = son[k].g; } son[k].t = t; son[k].g.push(r); });
        Object.values(gr).forEach(g => g.forEach((r, i) => {
          const v = g.slice(Math.max(0, i - 2), i).concat(g.slice(i + 1, i + 3)).map(hn).sort((a, b) => a - b); if (v.length < 2) return;
          const md = (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2; if (Math.abs(hn(r) - md) > 2) r.ky = 1;
        }));
      } catch (er) { }
      if (SMF === 'yer') l = l.filter(r => r.H === H);
      l = l.slice(0, 10);
      const sat = r => { const ev = r.H ? n : r.o, dep = r.H ? r.o : n, sk = r.H ? `${r.f} - ${r.c}` : `${r.c} - ${r.f}`, gh = r.H ? +r.f : +r.c, ga = r.H ? +r.c : +r.f;
        const lc = r.lc || (SMF === 'yrs' ? yrs : (TM[n] || {}).l), mk = macK(lc, ev, dep, gh, ga, r.t);
        const lid = !r.lc ? null : /^L\d+$/.test(r.lc) ? +r.lc.slice(1) : window.kmLigId ? kmLigId(r.lc) : null, lad = r.ln || (r.lc ? ligAd(r.lc) : '');
        // 7 Ara 2026: haftalar yarismalar arasi karisik gorunuyordu; her satirda tarih, yarisma + tur title'da
        const td = (r.t || r.d) ? new Date(Date.parse(r.t || r.d)) : null, tkt = td && !isNaN(td) ? td.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', ...(td.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) }) : '';
        const trd = r.wt || (r.w ? r.w + '. hafta' : '');
        const tur = tkt ? E(tkt) : E(trd);
        const ttl = [lad, tkt && trd ? trd + (r.ky ? ' (tarihi değişti)' : '') : ''].filter(Boolean).join(' · ');
        return `<div class="kmsm2"><small${ttl ? ` title="${E(ttl)}"` : ''}>${lid ? `<img class="kmsm2l" src="${kmLigLogoUrl(lid)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="kmLogoYerelHata(this)||this.remove()">` : ''}${tur}</small><span class="${ev === n ? 'b' : ''}" data-tm="${E(ev)}"><em>${E(ev)}</em>${bd(ev)}</span><i class="kmhap ${sonuc(r.r)}"${mk ? ` data-kmm="${E(mk)}" title="Maç sayfası"` : ''}>${sk}</i><span class="${dep === n ? 'b' : ''}" data-tm="${E(dep)}">${bd(dep)}<em>${E(dep)}</em></span></div>`; };
      const alt = SMF === 'yrs' ? E(ligAd(yrs)) : SMF === 'yer' ? (H ? 'evinde · tüm maçlar' : 'deplasmanda · tüm maçlar') : 'tüm maçlar';
      return `<div><div class="kmdl-b">${bd(n)}<b>${E(n)}</b><span>${alt}</span></div>${l.length ? l.map(sat).join('') : `<p class="kmbos">${SMF === 'yrs' ? 'Bu turnuvada kayıtlı maçı yok.' : 'Kayıtlı maç yok.'}</p>`}</div>`;
    };
    return card('kmsonm', `<div class="kmb2"><h3 class="kmb">Son maçlar</h3><div class="kmsuz"><button data-kmsmf="tum" class="${SMF === 'tum' ? 'on' : ''}">Tümü</button>${yrs ? `<button data-kmsmf="yrs" class="${SMF === 'yrs' ? 'on' : ''}">${E(ligAd(yrs))}</button>` : ''}<button data-kmsmf="yer" class="${SMF === 'yer' ? 'on' : ''}">${DAR.matches ? 'Ev · Deplasman' : `${E(m.h)} evinde · ${E(m.a)} deplasmanda`}</button></div></div><div class="kmiki">${kol(m.h, 1)}${kol(m.a, 0)}</div>`);
  }
  function olaylarKarti(m) {
    const v = LVD[key(m)];
    if (!v || !(v.ev || []).length) return '';
    return card('kmolay', `<h3 class="kmb">Maç özeti <small>${E(v.m || '')} · ${E(v.at || '')}</small></h3>${evh(v.ev || [], m)}<p class="kmkay">Kaynak: ${E(KY(v.src))}</p>`);
  }
  // piyasa beklentisi (bahisci paylari cikarilmis ortalama olasilik; js/fixtures-api.js KMX.oddsCard)
  const piyasa = m => { try { return (window.KMX && typeof KMX.oddsCard === "function" && KMX.oddsCard(m)) || ""; } catch (e) { return ""; } };
  function kimKazanir(m) {
    if (m.np || !m.p) return '';
    let a, b, c; try { [a, b, c] = pa(m); } catch (e) { [a, b, c] = m.p; }
    const P = [a, b, c], f = P.indexOf(Math.max(a, b, c));
    return card('kmkim', `<h3 class="kmb orta">Kim kazanır? <small>model</small></h3>
      <div class="kmkim-r"><div>${bd(m.h, 1)}</div><div><span class="kmx">X</span></div><div>${bd(m.a, 1)}</div></div>
      <div class="kmkim-o">${P.map((p, i) => `<div class="${i === f ? 'f' : ''}"><small>${['1', 'X', '2'][i]}</small><b>%${Math.round(p * 100)}</b><em>adil ${p > 0 ? (1 / p).toFixed(2) : '–'}</em></div>`).join('')}</div>
      ${kadroEtkiNotu(m)}<p class="kmkay">Model tahmin oranı: piyasa oranı değildir.</p>`);
  }
  // kadro etkisi (29 Kas 2026; tools/kadro-etki.mjs m.kf/m.ke): eksik/rotasyon oyunculari tahmine yansir, resmi 11 ile kesinlesir
  function kadroEtkiNotu(m) {
    const k = m.ke; if (!k || !((k.h || []).length || (k.a || []).length)) return m.lk ? '<p class="kmkay">Resmi 11 ile kesinleşti.</p>' : '';
    const s = (t, l) => l && l.length ? `<b>${E(t)}:</b> ${l.map(E).join(', ')}` : '';
    const ls = [s(m.h, k.h), s(m.a, k.a)].filter(Boolean).join(' · ');
    return `<p class="kmkay">${k.k === 'xi' ? 'Resmi 11’de olmayan düzenli oyuncular' : 'Eksikler (haber ve sakat listesi)'}: ${ls}. ${m.lk ? 'Tahmin resmi 11 ile kesinleşti.' : 'Tahmin buna göre güncellendi; resmi 11 gelince kesinleşir.'}</p>`;
  }
  function stadKarti(v) {
    if (!v || !v.name) return '';
    const s = [];
    if (v.cap) s.push(`<div class="kmsr"><span>Kapasite</span><b>${E(Number(v.cap).toLocaleString(typeof LANG!=='undefined'&&LANG==='en'?LOCALE:'tr-TR'))}</b></div>`);
    if (v.surface) s.push(`<div class="kmsr"><span>Zemin</span><b>${E(v.surface)}</b></div>`);
    if (v.weather) s.push(`<div class="kmsr"><span>Hava</span><b>${E(v.weather)}</b></div>`);
    return card('kmstad', `<div class="kmstad-b">${ic.konum}<div><b>${E(v.name)}</b><small>${E(v.city || '')}</small></div></div>${s.join('')}`);
  }
  // hakem: mac kaydindaki ad (details m[id].ref ya da latest.json rf) + Transfermarkt hakem istatistigi (KMTM.ref)
  let RFM = null;
  function hakemAdi(m) {
    try { const e = window.KMX && KMX.byKey && KMX.byKey[key(m)]; if (e && e.ref) return e.ref; } catch (x) { }
    if (RFM === null) { RFM = {}; fetch('data/fixtures/latest.json', { cache: 'default' }).then(r => r.ok ? r.json() : null).then(j => { (j && j.m || []).forEach(x => { if (x.rf) RFM[[x.c, x.h, x.a].join('|')] = x.rf; }); if (Object.keys(RFM).length) { try { render(); } catch (e) { } } }).catch(() => { }); }
    return RFM[key(m)] || '';
  }
  function hakemTm(m) {
    const ad = hakemAdi(m); if (!ad) return null;
    const ap = hakemApi(ad); if (ap) return ap; // 5 yillik API mac verisi (data/api/hakemler.json) varsa o
    const r = window.KMTM ? tmV('r' + ad, () => KMTM.ref(ad)) : null;
    const f = v => v == null ? null : String((+v).toFixed(2)).replace('.', ',');
    return r ? { name: r.n || ad, g: r.g, yc: f(r.y), rc: f(r.r), src: 'Transfermarkt verileri (2023 sonrası, en az 15 maç)' } : { name: ad };
  }
  function hakemKarti(r) {
    if (!r || !r.name) return '';
    const k = (l, v) => v == null ? '' : `<div><small>${l}</small><b>${E(v)}</b><span>/ maç</span></div>`;
    return card('kmhakem', `<h3 class="kmb">Hakem</h3><div class="kmhk"><b>${E(r.name)}</b><small>${E(r.country || (r.g ? r.g + ' maç' + (r.pen != null ? ' (2021 sonrası)' : ' (2023 sonrası)') : ''))}</small></div>${(r.yc != null || r.fouls != null || r.rc != null) ? `<div class="kmhk2">${k('Sarı kart', r.yc)}${k('Kırmızı kart', r.rc)}${k('Penaltı', r.pen)}${k('Faul', r.fouls)}</div>` : ''}${r.ev != null ? `<p class="kmhkev">Yönettiği maçlarda ev sahibi galibiyeti: <b>%${r.ev}</b></p>` : ''}${r.src ? `<p class="kmkay">Kaynak: ${E(KY(r.src))}</p>` : ''}`);
  }
  function bilgiKarti(m) {
    const x = xm(m), lu = LU[key(m)];
    if (x.insights && x.insights.length) return card('kmbilgi', `<h3 class="kmb orta">Bilgiler</h3>${x.insights.map(i => `<div class="kmbi">${i.tm ? bd(i.tm) : '<span></span>'}<p>${E(i.x)}</p></div>`).join('')}${x.src ? `<p class="kmkay">Kaynak: ${E(KY(x.src))}</p>` : ''}`);
    if (lu && lu.why) return card('kmbilgi', `<h3 class="kmb orta">Maç notu</h3><div class="kmbi"><span></span><p>${E(lu.why)}</p></div>${lu.src ? `<p class="kmkay">Kaynak: ${E(KY(lu.src))}</p>` : ''}`);
    return '';
  }
  // eski detail0 ciktisindan secilen parcalar (tahminler, haberler, sekme icerigi)
  function eskiParcalar(m, eski) {
    const t = document.createElement('div'); t.innerHTML = eski;
    const al = s => { const e = t.querySelector(s); if (!e) return ''; const h = e.outerHTML; e.remove(); return h; };
    const bas = t.querySelector('.dh2'); if (bas) bas.remove();
    return { tbx: al('.tbx'), nwb: al('.nwb'), kalan: t.innerHTML };
  }
  // ================= ISTATISTIK SEKMESI (FotMob duzeni) =================
  // Takim: STX[k].t (API takim istatistikleri) + oyuncu verisinden toplananlar (live.px varsa). Oyuncu: live.px, yoksa STX.p (sinirli).
  const EVR = '#D63630', DPR = '#4668D6';
  let OIS = 'onem', OSS = { k: 'r', y: -1 };
  let DV = 'tum';
  function devreVeri(m) { const X = window.KMX, e = X && X.byKey && X.byKey[key(m)], th = e && e.live && e.live.th; if (!th) return null; const ok = v => Array.isArray(v) && v.length; return ok(th['1']) || ok(th['2']) ? th : null; }
  function pxVeri(m) {
    pxHazir();
    const X = window.KMX, e = X && X.byKey && X.byKey[key(m)], px = e && e.live && e.live.px;
    if (px && (px.h || px.a)) return { tam: true, h: px.h || [], a: px.a || [] };
    const st = stxOf(m); if (!st || !st.p) return null;
    const cv = r => ({ n: r[0], r: +r[2] > 0 ? +r[2] : null, min: r[3] === '' ? null : +r[3], g: +r[4] || 0, a: +r[5] || 0, y: /Y/.test(r[9] || '') ? 1 : 0, rd: /R/.test(r[9] || '') ? 1 : 0 });
    return { tam: false, h: (st.p.h || []).map(cv), a: (st.p.a || []).map(cv) };
  }
  const topla = (l, f) => l.reduce((s, p) => s + (+p[f] || 0), 0);
  function istatSatir(ad, a, b, o) {
    o = o || {};
    if (a == null || b == null || (Number.isNaN(+a) && typeof a !== 'string')) return '';
    const na = o.na != null ? +o.na : +a, nb = o.nb != null ? +o.nb : +b;
    const ust = o.az ? (na < nb ? 1 : nb < na ? 2 : 0) : (na > nb ? 1 : nb > na ? 2 : 0);
    const f = v => (typeof v === 'number' && v % 1 ? v.toFixed(2).replace('.', ',') : E(v));
    return `<div class="kmois"><span class="${ust === 1 ? 'on' : ''}" style="--tc:${EVR}">${f(a)}</span><em>${E(ad)}</em><span class="${ust === 2 ? 'on' : ''}" style="--tc:${DPR}">${f(b)}</span></div>`;
  }
  function istatGrup(baslik, satirlar) { const h = satirlar.join(''); return h ? `<div class="kmisg"><h4>${E(baslik)}</h4>${h}</div>` : ''; }
  // kulup maclari: maca ait istatistik yokken iki takimin sezon ozeti (TM tablo satiri + PS oyuncu istatistikleri)
  function kulupIstatKarti(m) {
    // 20 Kas 2026: iki takim karsilastirmali (istatistik sekmesi satirlari), golcu/asist listesi fotograf ya da forma no ile, birimli
    const f1 = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',');
    const veri = n => { const t = TM[n], s = PS[m.c + '|' + n]; if (!t) return null; const ok = (t.w || 0) + (t.d || 0) + (t.o || 0); if (!ok) return null; return { t, s: s && s.p ? s : null, ok, sari: s && s.p ? s.p.reduce((u, x) => u + (x[5] || 0), 0) : null }; };
    const A = veri(m.h), B = veri(m.a); if (!A || !B) return '';
    const S = (ad, va, vb, o) => istatSatir(ad, va, vb, o);
    const gb = t => `<div class="kmsez-gh"><span>${bd(m.h)}</span><h4>${t}</h4><span>${bd(m.a)}</span></div>`;
    const grup = (t, l) => { const h = l.join(''); return h ? `<div class="kmisg">${gb(t)}${h}</div>` : ''; };
    // farkli liglerdeki takimlarda (kupa) sira ve puan kiyaslanmaz: renk yok, lig adi yazilir
    const fl = A.t.l !== B.t.l, nt = fl ? { na: 0, nb: 0 } : {};
    const lig = grup('Lig durumu', [
      fl ? S('Lig', N[A.t.l] || A.t.l, N[B.t.l] || B.t.l, nt) : '', S('Lig sırası', A.t.r + '.', B.t.r + '.', fl ? nt : { na: A.t.r, nb: B.t.r, az: 1 }), S('Puan', A.t.p, B.t.p, nt),
      S('Galibiyet', A.t.w, B.t.w), S('Beraberlik', A.t.d, B.t.d, { na: 0, nb: 0 }), S('Mağlubiyet', A.t.o, B.t.o, { az: 1 })]);
    const gol = grup('Goller ve disiplin', [
      S('Attığı gol', A.t.f, B.t.f), S('Maç başı attığı', f1(A.t.f / A.ok), f1(B.t.f / B.ok), { na: A.t.f / A.ok, nb: B.t.f / B.ok }),
      S('Yediği gol', A.t.a, B.t.a, { az: 1 }), S('Maç başı yediği', f1(A.t.a / A.ok), f1(B.t.a / B.ok), { na: A.t.a / A.ok, nb: B.t.a / B.ok, az: 1 }),
      S('Averaj', (A.t.f - A.t.a > 0 ? '+' : '') + (A.t.f - A.t.a), (B.t.f - B.t.a > 0 ? '+' : '') + (B.t.f - B.t.a), { na: A.t.f - A.t.a, nb: B.t.f - B.t.a }),
      A.sari != null && B.sari != null ? S('Sarı kart', A.sari, B.sari, { az: 1 }) : '']);
    const oy = (n, d, i, birim) => {
      const l = d.s ? d.s.p.filter(x => x[i] > 0).sort((x, y) => y[i] - x[i] || x[2] - y[2]).slice(0, 3) : [];
      if (!l.length) return '<p class="kmbos">Veri yok.</p>';
      const [ka, kb] = renk(n), mx = l[0][i];
      return l.map(x => { const e = oyuncuEk(m, n, x[0], x[7]); return `<div class="kmsez-p"><span class="kmav" style="--ka:${ka};--kb:${kb}"><i>${E(e.no || basH(x[0]))}</i>${fotoImg(fotoUrl(n, { n: x[0], id: e.id }))}</span><div><b class="kmpln" data-pn="${E(n + '|' + x[0])}">${E(x[0])}</b><small>${x[1]} maç · ${x[2]} dk</small><i class="kmsez-bar"><u style="width:${Math.round(x[i] / mx * 100)}%"></u></i></div><em>${x[i]}<small>${birim}</small></em></div>`; }).join('');
    };
    const blok = (bas, i, birim) => `<div class="kmsez-b">${gb(bas)}<div class="kmiki"><div><p class="kmsez-tk">${bd(m.h)}<b>${E(m.h)}</b></p>${oy(m.h, A, i, birim)}</div><div><p class="kmsez-tk">${bd(m.a)}<b>${E(m.a)}</b></p>${oy(m.a, B, i, birim)}</div></div></div>`;
    return card('kmistat kmsez', `<div class="kmsez-bas"><h3 class="kmb orta">Sezon istatistikleri</h3></div>
      <div class="kmisw"><div class="kmisk">${lig}</div><div class="kmisk">${gol}</div></div>
      ${A.s || B.s ? blok('En çok gol atanlar', 3, 'gol') + blok('En çok asist yapanlar', 4, 'asist') : ''}
      <p class="kmkay">Lig maçları, bu sezon. Renkli değer o satırda daha iyi olan takımı gösterir. Bu maça ait istatistikler maç başladıktan sonra kaynak verdikçe görünür. Kaynak: Transfermarkt, ge.globo.</p>`);
  }

  // sut/pas gibi istatistik yayinlanmayan maclar (or. Turkiye Kupasi): mac olaylarindan sayilan istatistikler (23 Ara 2026)
  function olayIstatKarti(m) {
    const X = window.KMX, e = X && X.byKey && X.byKey[key(m)], l = e && e.live, k = stt(m).k; if (!l || !Array.isArray(l.ev) || !Array.isArray(l.g) || (k !== 'ft' && k !== 'live')) return '';
    const say = f => ['h', 'a'].map(s => l.ev.filter(x => x.s === s && f(x)).length), S = (ad, v, o) => istatSatir(ad, v[0], v[1], o);
    const g2 = l.ht ? [l.g[0] - l.ht[0], l.g[1] - l.ht[1]] : null, dak = f => ['h', 'a'].map(s => { const x = l.ev.find(q => q.k === 'g' && q.s === s); return x ? x.m + "'" : '–'; });
    const gol = istatGrup('Goller', [S('Gol', l.g), l.ht ? S('İlk yarı golü', l.ht) : '', g2 && (k === 'ft' || g2[0] || g2[1]) ? S('İkinci yarı golü', g2) : '', l.g[0] || l.g[1] ? S('İlk golün dakikası', dak(), { na: 0, nb: 0 }) : '', S('Penaltı golü', say(x => x.k === 'g' && /\(penaltı\)/.test(x.a))), S('Asist', say(x => x.k === 'g' && x.b))]);
    const kart = istatGrup('Kartlar ve değişiklikler', [S('Sarı kartlar', say(x => x.k === 'y'), { az: 1 }), S('Kırmızı kartlar', say(x => x.k === 'r'), { az: 1 }), S('Oyuncu değişikliği', say(x => x.k === 's'), { na: 0, nb: 0 })]);
    return card('kmistat', `<h3 class="kmb orta">Maç istatistikleri</h3><div class="kmisw"><div class="kmisk">${gol}</div><div class="kmisk">${kart}</div></div>
      <p class="kmkay">Bu maç için topa sahip olma, şut ve pas verisi yayınlanmadı; tablo maçın olaylarından hesaplandı. Kaynak: API-Football</p>`);
  }
  // lig tablosu sitede olmayan rakip (kupada 2./3. Lig takimi vb.): iki takimin son maclarindan karsilastirma (23 Ara 2026)
  function sonMacIstatKarti(m) {
    const A = anzIst(m.h, m), B = anzIst(m.a, m); if (!A || !B) return '';
    const f1 = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ','), o1 = (ad, k, o) => istatSatir(ad, f1(A[k] / A.ok), f1(B[k] / B.ok), { na: A[k] / A.ok, nb: B[k] / B.ok, ...o }), kac = (ad, k, o) => istatSatir(ad, `${A[k]}/${A.ok}`, `${B[k]}/${B.ok}`, { na: A[k] / A.ok, nb: B[k] / B.ok, ...o });
    return card('kmistat', `<h3 class="kmb orta">Son maçların istatistikleri</h3><div class="kmisw"><div class="kmisk">${istatGrup('Sonuçlar', [kac('Galibiyet', 'g'), kac('Beraberlik', 'b', { na: 0, nb: 0 }), kac('Mağlubiyet', 'mg', { az: 1 })])}</div><div class="kmisk">${istatGrup('Goller', [o1('Maç başı attığı', 'at'), o1('Maç başı yediği', 'ye', { az: 1 }), kac('Gol yemediği maç', 'cs'), kac('Karşılıklı gol', 'kg', { na: 0, nb: 0 })])}</div></div>
      <p class="kmkay">İki takımın son maçları (tüm yarışmalar). Takımlar farklı liglerde olabilir. Kaynak: API-Football</p>`);
  }
  function istatistikSekmesi(m) {
    const st = stxOf(m), th = devreVeri(m);
    if (DV !== 'tum' && !(th && Array.isArray(th[DV]) && th[DV].length)) DV = 'tum';
    const t = DV !== 'tum' ? th[DV] : (st && Array.isArray(st.t) ? st.t : []);
    const px1 = pxVeri(m), px0 = px1 && (px1.h.length || px1.a.length) ? px1 : null, px = DV === 'tum' ? px0 : (px0 ? { tam: false, h: [], a: [] } : null);
    const secici = th ? `<div class="kmdvs">${[['tum', 'Tümü'], ['1', '1.'], ['2', '2.']].filter(([k]) => k === 'tum' || (Array.isArray(th[k]) && th[k].length)).map(([k, l]) => `<button data-kmdv="${k}" class="${DV === k ? 'on' : ''}">${l}</button>`).join('')}</div>` : '';
    if (!t.length && !px) { const o = olayIstatKarti(m) + (kulupIstatKarti(m) || sonMacIstatKarti(m)); if (o) return o; }
    if (!t.length && !px) return card('kmistat', `<h3 class="kmb">İstatistikler</h3><p class="kmbos">Bu maç için istatistik verisi yok. Maç başladıktan sonra kaynak verdikçe görünür.</p>`);
    const T = re => { const r = t.find(x => re.test(x[0])); return r ? [r[1], r[2]] : null; };
    const S = (ad, re, o) => { const v = T(re); return v ? istatSatir(ad, v[0], v[1], o) : ''; };
    const yuzde = (x, y) => y > 0 ? Math.round(x / y * 100) : null;
    const P = px && px.tam ? px : null, ph = P ? P.h : [], pa = P ? P.a : [];
    const PT = (f) => P ? [topla(ph, f), topla(pa, f)] : null;
    const PS2 = (ad, f, o) => { const v = PT(f); return v ? istatSatir(ad, v[0], v[1], o) : ''; };
    const oran = (ad, fx, fy) => { if (!P) return ''; const a = topla(ph, fx), at = topla(ph, fy), b = topla(pa, fx), bt = topla(pa, fy); if (!at && !bt) return ''; return istatSatir(ad, `${a} (%${yuzde(a, at) ?? 0})`, `${b} (%${yuzde(b, bt) ?? 0})`, { na: a, nb: b }); };
    const pas = T(/^Toplam pas/i), isp = T(/İsabetli pas/i);
    const pos = T(/Topla oynama/i);
    const onem = [
      pos ? `<div class="kmoip"><small>Topa sahip olma</small><div class="kmoibar"><b style="flex:${+pos[0]};--tc:${EVR}">%${E(pos[0])}</b><b style="flex:${+pos[1]};--tc:${DPR}">%${E(pos[1])}</b></div></div>` : '',
      S('Beklenen goller (xG)', /Beklenen gol/i), S('Toplam şut', /^Şut$/i), S('İsabetli şut', /İsabetli şut/i),
      pas && isp ? istatSatir('Tutarlı pas', `${isp[0]} (%${yuzde(isp[0], pas[0])})`, `${isp[1]} (%${yuzde(isp[1], pas[1])})`, { na: isp[0], nb: isp[1] }) : '',
      S('Sarı kartlar', /Sarı kart/i, { az: 1 }), S('Korner', /Korner/i),
    ];
    const G = {
      xg: istatGrup('Beklenen goller (xG)', [S('Beklenen goller (xG)', /Beklenen gol/i), S('Kalecinin önlediği gol', /önlenen|önlediği/i)]),
      sut: istatGrup('Şut', [S('Toplam şut', /^Şut$/i), S('İsabetsiz şut', /İsabetsiz şut/i), S('İsabetli şut', /İsabetli şut/i), S('Engellenen şut', /Engellenen şut/i), S('Ceza sahasından şut', /Ceza sahası içi/i), S('Ceza sahası dışından şut', /Ceza sahası dışı/i)]),
      pas: istatGrup('Pas', [S('Pas', /^Toplam pas/i), pas && isp ? istatSatir('Tutarlı pas', `${isp[0]} (%${yuzde(isp[0], pas[0])})`, `${isp[1]} (%${yuzde(isp[1], pas[1])})`, { na: isp[0], nb: isp[1] }) : '', PS2('Kilit pas', 'kp'), S('Korner', /Korner/i), S('Ofsayt', /Ofsayt/i, { az: 1 })]),
      sav: istatGrup('Savunma', [PS2('Top çalma', 'tk'), PS2('Top kapma', 'int'), PS2('Blok', 'bl'), S('Kaleci kurtarışı', /Kaleci kurtarış/i)]),
      muc: istatGrup('Mücadele', [oran('Kazanılan ikili mücadele', 'dw', 'du'), oran('Başarılı çalım', 'drs', 'dra'), PS2('Kazanılan faul', 'fd')]),
      cez: istatGrup('Cezalar', [S('Sarı kartlar', /Sarı kart/i, { az: 1 }), S('Kırmızı kartlar', /Kırmızı kart/i, { az: 1 }), S('Faul', /^Faul$/i, { az: 1 }), S('Serbest vuruş', /Serbest vuruş/i)]),
    };
    if (DAR.matches) {
      // telefon: her grup ayri kart; Sut grubunda isabetsiz/isabetli sut ic ice kale kutusu
      const off = T(/İsabetsiz şut/i), on = T(/İsabetli şut/i);
      const kale = off && on ? `<div class="kmkale">${istatSatir('İsabetsiz şut', off[0], off[1])}<div class="kmkale-i">${istatSatir('İsabetli şut', on[0], on[1])}</div></div>` : '';
      const sut = istatGrup('Şut', [S('Toplam şut', /^Şut$/i), kale, S('Engellenen şut', /Engellenen şut/i), S('Ceza sahasından şut', /Ceza sahası içi/i), S('Ceza sahası dışından şut', /Ceza sahası dışı/i)]);
      const tek = t.length ? `${secici}<div class="kmisw tek"><div class="kmisg kmisg1"><h4>Önemli istatistik</h4>${onem.join('')}</div>${G.xg}${sut}${G.pas}${G.sav}${G.muc}${G.cez}</div>
        <p class="kmkay">Kaynak: API-Football</p>` : '';
      return (tek ? `<section class="kmistat kmistm">${tek}</section>` : '') + oyuncuIstatTablosu(m, px0, DV !== 'tum');
    }
    const takim = t.length ? card('kmistat', `${secici}<div class="kmisw"><div class="kmisk"><div class="kmisg kmisg1"><h4>Önemli istatistik</h4>${onem.join('')}</div>${G.pas}${G.cez}</div><div class="kmisk">${G.xg}${G.sut}${G.sav}${G.muc}</div></div>
      <p class="kmkay">Kaynak: API-Football</p>`) : '';
    return takim + oyuncuIstatTablosu(m, px0, DV !== 'tum');
  }
  // oyuncu istatistikleri tablosu (sekmeli, siralanabilir)
  function oyuncuIstatTablosu(m, px, devreNot) {
    if (!px) return '';
    const sat = [...px.h.map(p => ({ ...p, s: 'h' })), ...px.a.map(p => ({ ...p, s: 'a' }))].filter(p => p.min > 0 || p.r);
    if (!sat.length) return '';
    const yz = (x, y) => (y > 0 ? `${x}/${y}` : '0');
    const def = p => (+p.tk || 0) + (+p.int || 0) + (+p.bl || 0);
    const SEK = px.tam ? {
      onem: ['Önemli istatistik', [['r', 'Puan⁠'], ['min', 'Oyun süresi'], ['g', 'Goller'], ['a', 'Asistler'], ['sh', 'Şut'], ['kp', 'Kilit pas'], ['def', 'Defansif hamleler', def]]],
      hucum: ['Hücum', [['g', 'Goller'], ['sh', 'Şut'], ['sot', 'İsabetli şut'], ['drs', 'Başarılı çalım', p => p.drs, p => yz(p.drs || 0, p.dra || 0)], ['fd', 'Kazanılan faul'], ['off', 'Ofsayt'], ['pw', 'Kazanılan penaltı']]],
      pas: ['Pas', [['ps', 'Pas'], ['pa', 'İsabetli pas', p => p.pa, p => p.ps ? `${p.pa || 0} (%${Math.round((p.pa || 0) / p.ps * 100)})` : '0'], ['kp', 'Kilit pas'], ['a', 'Asistler']]],
      savunma: ['Savunma', [['tk', 'Top çalma'], ['int', 'Top kapma'], ['bl', 'Blok'], ['dp', 'Çalımlanma'], ['fc', 'Yapılan faul'], ['pc', 'Penaltıya sebep']]],
      mucadele: ['Mücadele', [['dw', 'Kazanılan ikili', p => p.dw, p => yz(p.dw || 0, p.du || 0)], ['du', 'İkili mücadele'], ['drs', 'Başarılı çalım'], ['fd', 'Kazanılan faul'], ['fc', 'Yapılan faul']]],
      kaleci: ['Kaleci', [['sv', 'Kurtarış'], ['gc', 'Yenen gol'], ['psv', 'Kurtarılan penaltı'], ['min', 'Oyun süresi']]],
    } : { onem: ['Önemli istatistik', [['r', 'Puan⁠'], ['min', 'Oyun süresi'], ['g', 'Goller'], ['a', 'Asistler'], ['y', 'Sarı kart']]] };
    if (!SEK[OIS]) OIS = 'onem';
    let liste = sat; if (OIS === 'kaleci') liste = sat.filter(p => p.pos === 'G');
    const kol = SEK[OIS][1], k = kol.find(c => c[0] === OSS.k) || kol[0], kd = k[2] || (p => p[k[0]]);
    liste = liste.slice().sort((x, y) => ((+kd(y) || 0) - (+kd(x) || 0)) * (OSS.y === 1 ? -1 : 1));
    const enIyi = sat.reduce((b, p) => (p.r && (!b || p.r > b.r) ? p : b), null);
    const takim = s => s === 'h' ? m.h : m.a;
    const hucre = (p, c) => { if (c[0] === 'r') return p.r ? puanHap(p.r, p === enIyi) : '–'; const v = c[3] ? c[3](p) : (c[2] ? c[2](p) : p[c[0]]); return v == null || v === '' ? '–' : E(v); };
    // telefon: FotMob gibi kategori basina ilk 3 oyuncu kartlari; tam tablo "Tümünü gör" altinda
    let ust3 = '';
    if (DAR.matches) {
      const KAT = [['Puan⁠', p => p.r, v => (+v).toFixed(1).replace('.', ',')], ['Gol', p => p.g], ['Asist', p => p.a], ['Toplam şut', p => p.sh], ['İsabetli pas', p => p.pa], ['Kilit pas', p => p.kp], ['Başarılı çalım', p => p.drs], ['Top çalma', p => p.tk], ['Kaleci kurtarışı', p => p.sv]];
      ust3 = KAT.map(([ad, f, fmt]) => {
        const l = sat.filter(p => +f(p) > 0).sort((x, y) => +f(y) - +f(x)).slice(0, 3);
        if (!l.length) return '';
        return card('kmust3', `<h3 class="kmb">${E(ad)}</h3>${l.map((p, i) => { const tm = takim(p.s), [a, b] = renk(tm), v = f(p);
          return `<div class="kmu3"><em>${l.findIndex(q => +f(q) === +v) + 1}</em><span class="kmav" style="--ka:${a};--kb:${b}"><i>${E(basH(p.n))}</i>${fotoImg(fotoUrl(tm, p))}<span class="kmu3t">${bd(tm)}</span></span><b class="kmpln" data-pn="${E(tm + '|' + p.n)}">${E(p.n)}</b><strong class="${i === 0 ? 'on ' + p.s : ''}" style="--tc:${p.s === 'h' ? EVR : DPR}">${E(fmt ? fmt(v) : v)}</strong></div>`; }).join('')}`);
      }).join('');
      if (ust3) ust3 = `<h2 class="kmu3b">Oyuncu istatistikleri</h2>${ust3}`;
    }
    const oyuncu = p => { const tm = takim(p.s), [a, b] = renk(tm); return `<td class="kmotn"><span class="kmav" style="--ka:${a};--kb:${b}"><i>${E(basH(p.n))}</i>${fotoImg(fotoUrl(tm, p))}</span><span class="kmotb">${bd(tm)}</span><b class="kmpln" data-pn="${E(tm + '|' + p.n)}">${E(p.n)}</b></td>`; };
    return ust3 + card('kmoist2' + (ust3 ? ' kmoistm' : ''), `<h3 class="kmb">${ust3 ? 'Tüm oyuncular' : 'Oyuncu istatistikleri'}</h3>
      ${Object.keys(SEK).length > 1 ? `<div class="kmsuz kmoisk">${Object.entries(SEK).map(([id, [ad]]) => `<button data-kmois="${id}" class="${OIS === id ? 'on' : ''}">${E(ad)}</button>`).join('')}</div>` : ''}
      <div class="kmotw"><table class="kmot"><thead><tr><th class="kmotn">Oyuncu</th>${kol.map(c => `<th data-kmoss="${c[0]}" class="${c === k ? 'on' : ''}">${E(c[1])}${c === k ? (OSS.y === 1 ? ' ▴' : ' ▾') : ''}</th>`).join('')}</tr></thead>
      <tbody>${liste.map(p => `<tr>${oyuncu(p)}${kol.map(c => `<td>${hucre(p, c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      ${devreNot ? '<p class="kmkay">Oyuncu istatistikleri maçın tamamı içindir (kaynak devreye bölmüyor).</p>' : ''}      ${px.tam ? '' : '<p class="kmkay">Ayrıntılı oyuncu istatistikleri (şut, pas, mücadele) bu maç için henüz yok; puan, dakika, gol, asist ve kart gösteriliyor.</p>'}`);
  }

  // ---- Analiz sekmesi v2 (29 Kas 2026): hizli bakis kartlari + derin analiz ----
  // Mac sonucu: oran (varsa odds.b, yoksa adil 1/ihtimal) + model ihtimali tek kartta (Kim kazanir + Piyasa beklentisi yerine)
  function macSonucu(m) {
    let P = null; if (!m.np && m.p) { try { P = pa(m); } catch (e) { P = m.p; } }
    const K = ['1', 'X', '2'], O = K.map(k => typeof B365 === 'function' ? B365(m, k) : null), varO = O.some(Boolean);
    if (!P && !varO) return '';
    const f = P ? P.indexOf(Math.max(...P)) : -1;
    const kut = K.map((k, i) => { const p = P ? P[i] : null, o = O[i] || (p > 0 ? Math.max(1.01, 1 / p) : null);
      return `<div class="kmy-ob${i === f ? ' kmy-f' : ''}"><div class="kmy-obr"><span>${k}</span><b>${o ? (+o).toFixed(2) : '–'}</b></div>${p != null ? `<i class="kmy-pb"><u style="width:${Math.round(p * 100)}%"></u></i><small>Model %${Math.round(p * 100)}</small>` : '<small>Model verisi yok</small>'}</div>`; }).join('');
    return card('kmy-ms', `<h3 class="kmb">Maç sonucu <small>oran · model ihtimali</small></h3><div class="kmy-od">${kut}</div>${P ? kadroEtkiNotu(m) : ''}<p class="kmkay">${varO ? 'Oranlar anlık değişebilir.' : 'Oran verisi yok; adil oran (1/ihtimal) gösteriliyor.'} Hiçbir bahis risksiz değildir.</p>`);
  }
  // Puan durumu: yalniz iki takimin satiri
  function puanMini(m) {
    const tb = tabloSatir(m.c) || [], l = tb.filter(x => x.n === m.h || x.n === m.a).sort((a, b) => a.r - b.r);
    if (l.length < 2) return '';
    const av = x => { const v = (+x.f || 0) - (+x.a || 0); return v > 0 ? '+' + v : v < 0 ? '−' + Math.abs(v) : '0'; }, om = x => (+x.w || 0) + (+x.d || 0) + (+x.l || 0);
    return card('kmy-pm', `<div class="kmy-bas"><h3 class="kmb">Puan durumu</h3><button type="button" class="kmy-lnk" data-dt="z">Tablo ›</button></div>
      <div class="kmy-ptw"><table class="kmy-pt"><thead><tr><th>#</th><th>Takım</th><th>O</th><th>A</th><th>Y</th><th>AV</th><th>P</th><th class="kmy-fm">Son 5</th></tr></thead><tbody>${l.map(x => { let f = []; try { f = formYar(m.c, x.n) || []; } catch (e) { } return `<tr><td>${x.r}</td><td><span data-tm="${E(x.n)}">${bd(x.n)}<em>${E(x.n)}</em></span></td><td>${om(x) || '–'}</td><td>${+x.f || 0}</td><td>${+x.a || 0}</td><td>${av(x)}</td><td><b>${x.p}</b></td><td class="kmy-fm">${f.length ? f.slice(-5).map(r => `<i class="kmy-k ${sonuc(r.r)}" title="${E(r.t || '')}">${r.r}</i>`).join('') : '–'}</td></tr>`; }).join('')}</tbody></table></div><p class="kmkay">O: oynadığı · A: attığı · Y: yediği gol · AV: averaj · P: puan · Son 5: soldan sağa eskiden yeniye.</p>`);
  }
  // Karsilasmalar: buyuk ozet + yatay kaydirilan skor kutulari; kayit yoksa eski kart (indeks verisi)
  function h2hYatay(m) {
    let l = null; try { l = HH[[m.h, m.a].sort().join('|')]; } catch (e) { }
    if (!Array.isArray(l) || !l.length) return h2hKarti(m);
    const kz = n => l.filter(r => (r.h === n && +r.x > +r.y) || (r.a === n && +r.y > +r.x)).length, br = l.filter(r => +r.x === +r.y).length;
    const gl = l.reduce((a, r) => a + (+r.x || 0) + (+r.y || 0), 0), u = l.filter(r => (+r.x) + (+r.y) > 2.5).length, kg = l.filter(r => +r.x > 0 && +r.y > 0).length;
    return card('kmy-hh', `<h3 class="kmb orta">Aralarındaki maçlar <small>son ${l.length}</small></h3>
      <div class="kmy-hz"><span>${bd(m.h, 1)}</span><div class="kmy-hn"><div><b>${kz(m.h)}</b><small>Galibiyet</small></div><div><b>${br}</b><small>Beraberlik</small></div><div><b>${kz(m.a)}</b><small>Galibiyet</small></div></div><span>${bd(m.a, 1)}</span></div>
      <div class="kmy-cps">${l.map(r => `<div class="kmy-cp"><div>${bd(r.h)}<b>${+r.x} - ${+r.y}</b>${bd(r.a)}</div><small>${E(r.d || '')}</small></div>`).join('')}</div>
      <div class="kmy-hk"><span>Maç başı <b>${(Math.round(gl / l.length * 10) / 10).toFixed(1).replace('.', ',')}</b> gol</span><span>2,5 üst <b>${u}/${l.length}</b></span><span>Karşılıklı gol <b>${kg}/${l.length}</b></span></div>
      <button type="button" class="kmy-lnk orta" data-dt="m">Tüm karşılaşmalar ›</button>`);
  }
  // Mac bilgisi: lig/hafta, tarih + takvime ekle (.ics), stadyum, hakem, yayin; veri olmayan satir cikmaz
  function macBilgiListe(m) {
    const x = xm(m), tur = x.round || m.rd, v = x.venue || {}, hk = (x.ref && x.ref.name) || hakemAdi(m), r = [];
    const sat = (i, a, b, ek) => `<li><i class="kmy-bi">${i}</i><div><b>${a}</b>${b ? `<small>${b}</small>` : ''}</div>${ek || ''}</li>`;
    r.push(sat(ligLg(m.c, 'kucuk'), E(ligAd(m.c)), tur ? E(tur) : ''));
    let ics = '';
    if (m.t && stt(m).k === 'wait') { const z = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), t0 = Date.parse(m.t);
      const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Simuleto//TR', 'BEGIN:VEVENT', 'UID:' + encodeURIComponent(key(m)) + '@simuleto.com', 'DTSTAMP:' + z(Date.now()), 'DTSTART:' + z(t0), 'DTEND:' + z(t0 + 105 * 60000), 'SUMMARY:' + m.h + ' - ' + m.a, 'DESCRIPTION:' + ligAd(m.c) + ' · simuleto.com', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      ics = `<a class="kmy-lnk" href="data:text/calendar;charset=utf-8,${encodeURIComponent(txt)}" download="mac.ics">Takvime ekle ›</a>`; }
    r.push(sat(ic.tarih, E(gunEtiket(m.t) || uzunTarih(m.t)) + ' · ' + hm(m.t), '', ics));
    if (v.name) r.push(sat(ic.stad || ic.konum, E(v.name), E([v.city, v.cap ? Number(v.cap).toLocaleString(typeof LANG!=='undefined'&&LANG==='en'?LOCALE:'tr-TR') + ' kişi' : ''].filter(Boolean).join(' · '))));
    if (hk) r.push(sat(ic.hakem || '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="7" r="3.5"/><path d="M5 21c1-4 4-6 7-6s6 2 7 6"/></svg>', E(hk), 'Hakem'));
    if (x.tv) r.push(sat(ic.tv, E(x.tv), 'Yayın'));
    return card('kmy-mb', `<h3 class="kmb">Maç bilgisi</h3><ul class="kmy-bl">${r.join('')}</ul>`);
  }
  const ANZ_UY = '<p class="kman-uy">İstatistiksel analiz; bahis tavsiyesi değildir. Hiçbir bahis risksiz değildir.</p>';
  const eskiDetail = detail;
  window.detail = function (m) {
    PXM = m; try { if (typeof pxHazir === 'function') pxHazir(); } catch (e) { }
    const eski = eskiDetail(m);
    if (!MQ.matches) return eski;
    const p = eskiParcalar(m, eski), x = xm(m);
    if (DAR.matches) {
      // telefon: tek akis (FotMob mobil sirasi); sag sutun kartlari Bilgiler sekmesinin icinde
      let ana;
      if (dt === 'a') ana = macSonucu(m) + puanMini(m) + analizSekmesi(m, '+fk') + h2hYatay(m) + analizSekmesi(m, '+oc,gp,on') + ANZ_UY;
      else if (dt === 'p') ana = onemliIstatistik(m) + (etkinlikler(m) || olaylarKarti(m)) + macBilgiKarti(m) + stadKarti(x.venue) + hakemKarti(x.ref || hakemTm(m)) + tabloLig(m.c, [m.h, m.a]) + sonrakiMac(m) + formKarti(m) + kimKazanir(m) + piyasa(m) + h2hKarti(m) + analizSekmesi(m, 'oneri') + (typeof kpBox === 'function' ? kpBox(m) : '') + bilgiKarti(m) + (takimNotlari(new Set([m.h, m.a]), 'Haberler ve takım notları') || p.nwb);
      else if (dt === 'z' && tabloSatir(m.c).length) ana = tabloLig(m.c, [m.h, m.a]);
      else if (dt === 'k') ana = kadroKarti(m);
      else if (dt === 'i') ana = istatistikSekmesi(m);
      else if (dt === 'm') ana = (h2hKarti(m) || card('kmh2h', '<h3 class="kmb">Karşılaşmalar</h3><p class="kmbos">Bu iki takımın kayıtlı karşılaşması yok.</p>')) + sonMaclarKarti(m);
      else ana = `<div class="kmeski">${p.kalan}</div>`;
      return sahaFoto(macBaslikMobil(m) + ana);
    }
    const yan = dt === 'a' ? `<div class="mside">${analizSekmesi(m, 'oneri')}${piyasa(m)}${macBilgiListe(m)}${stadKarti(x.venue)}${bilgiKarti(m)}${takimNotlari(new Set([m.h, m.a]), 'Haberler ve takım notları') || p.nwb}</div>` : `<div class="mside">${kimKazanir(m)}${piyasa(m)}${dt === 'a' || dt === 'p' ? analizSekmesi(m, 'oneri') : ''}${stadKarti(x.venue)}${hakemKarti(x.ref || hakemTm(m))}${bilgiKarti(m)}${takimNotlari(new Set([m.h, m.a]), 'Haberler ve takım notları') || p.nwb}</div>`;
    let ana;
    if (dt === 'a') ana = macSonucu(m) + puanMini(m) + analizSekmesi(m, '+fk') + h2hYatay(m) + analizSekmesi(m, '+oc,gp') + ANZ_UY;
    else if (dt === 'p') ana = onemliIstatistik(m) + (etkinlikler(m) || olaylarKarti(m)) + kadroKarti(m) + formKarti(m) + sonrakiMac(m) + h2hKarti(m) + (typeof kpBox === 'function' ? kpBox(m) : '');
    else if (dt === 'z' && tabloSatir(m.c).length) ana = tabloLig(m.c, [m.h, m.a]);
    else if (dt === 'k') ana = kadroKarti(m);
    else if (dt === 'i') ana = istatistikSekmesi(m);
    else if (dt === 'm') ana = sonMaclarKarti(m) + h2hKarti(m);
    else ana = `<div class="kmeski">${p.kalan}</div>`;
    return sahaFoto(macBaslik(m) + ana + yan);
  };
  // sahadaki oyunculara fotograf (adres varsa); yuklenince forma dairesinin yerini alir
  function sahaFoto(html) {
    if (!(window.KMX && typeof KMX.photo === 'function')) return html;
    const t = document.createElement('template'); t.innerHTML = html;
    t.content.querySelectorAll('.kmsaha .pp[data-pn]').forEach(pp => {
      const [tm, nm] = pp.dataset.pn.split('|'), u = fotoUrl(tm, { n: nm }), sh = pp.querySelector('.sh');
      if (u && sh) sh.insertAdjacentHTML('beforeend', fotoImg(u));
    });
    return t.innerHTML;
  }

  // ================= TAKIM SAYFASI =================
  let TT = 'o', TTn = '';
  function macSatiri(x, n) {
    const s = stt(x), orta = s.sc ? `<b>${s.sc[0]} - ${s.sc[1]}</b>` : `<b>${hm(x.t)}</b>`;
    return `<div class="kmms" data-kmm="${E(key(x))}"><div class="kmms-u"><span>${E(kisaTarih(x.t))}</span><span>${E(ligAd(x.c))}</span></div>
      <div class="kmms-s"><span class="${x.h === n ? 'b' : ''}">${E(x.h)}${bd(x.h)}</span>${orta}<span class="${x.a === n ? 'b' : ''}">${bd(x.a)}${E(x.a)}</span></div></div>`;
  }
  // Sezon secici (2 Ara 2026): tarayicinin beyaz yerel listesi yerine site tasariminda acilir menu. tur: 't' takim sayfasi, 'l' lig sayfasi
  function sezMenu(tur, cur, opts) {
    const sec = opts.find(o => +o[0] === +cur) || opts[0];
    return `<div class="kmszd"><button type="button" class="kmsezon kmszb" data-kmszac aria-haspopup="true" aria-expanded="false" aria-label="Sezon">${E(sec[1])}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg></button><div class="kmszm" role="menu" hidden>${opts.map(o => `<button type="button" role="menuitem" data-kmszt="${tur}" data-kmszv="${o[0]}" class="${+o[0] === +cur ? 'on' : ''}">${E(o[1])}</button>`).join('')}</div></div>`;
  }
  document.addEventListener('click', e => {
    const ac = e.target.closest && e.target.closest('[data-kmszac]'), acik = document.querySelector('.kmszd.kmszd-acik');
    if (ac) { e.preventDefault(); e.stopPropagation(); const d = ac.parentElement, on = !d.classList.contains('kmszd-acik'); if (acik && acik !== d) { acik.classList.remove('kmszd-acik'); acik.querySelector('.kmszm').hidden = true; } d.classList.toggle('kmszd-acik', on); d.querySelector('.kmszm').hidden = !on; ac.setAttribute('aria-expanded', on); return; }
    const v = e.target.closest && e.target.closest('[data-kmszv]');
    if (v) { e.preventDefault(); e.stopPropagation(); const y = +v.dataset.kmszv || 0; if (v.dataset.kmszt === 't') TY = { n: QX, y }; else LGS.y = y; try { render(); } catch (x) { } return; }
    if (acik && !acik.contains(e.target)) { acik.classList.remove('kmszd-acik'); acik.querySelector('.kmszm').hidden = true; acik.querySelector('[data-kmszac]').setAttribute('aria-expanded', 'false'); }
  }, true);
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; const acik = document.querySelector('.kmszd.kmszd-acik'); if (acik) { acik.classList.remove('kmszd-acik'); acik.querySelector('.kmszm').hidden = true; const b = acik.querySelector('[data-kmszac]'); b.setAttribute('aria-expanded', 'false'); b.focus(); } });
  function takimSezSec(n) {
    let l = []; try { l = takimSezonlar(n); } catch (e) { }
    if (!l.length) return '';
    const c = takimLig(n) || '', y = TY.n === n ? TY.y : 0;
    return sezMenu('t', y, [[0, sezAd({ c, s: APIS })]].concat(l.map(s => [s, sezAd({ c, s })])));
  }
  function takimBaslik(n) {
    const t = TM[n] || {}, x = xt(n);
    const ul = x.country || ulke(t.l || (R.find(m => m.h === n || m.a === n) || {}).c || '');
    return `<div class="kmc kmth">
      <div class="kmth-u">${bd(n, 1)}<div><h2>${E(n)}</h2><small>${E(ul)}</small></div><div class="kmth-b">${takimSezSec(n)}<button class="kmtakip${FAV.has(n) ? ' on' : ''}" data-kmfav="${E(n)}">${FAV.has(n) ? '★ Favoride' : '☆ Favorilere ekle'}</button></div></div>
      <div class="kmsek">${[['o', 'Genel bakış'], ['t', 'Tablo'], ['m', 'Maçlar'], ['k', 'Kadro'], ['i', 'Oyuncu istatistikleri']].map(([k, l]) => `<button data-kmtt="${k}" class="${TT === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    </div>`;
  }
  function formKutusu(n) {
    let f = son5(n), lig = f.length ? takimLig(n) : ''; if (!f.length) { const v = milliV(n); if (v) f = milliSon5(n, v); }
    if (!f.length) f = ekSlg(n).slice(0, 5).reverse(); // ek lig takimi (ligi sitede yok)
    if (!f.length) try { const e = ekfBul(n); if (e && Array.isArray(e[1].k)) f = e[1].k.filter(x => Date.parse(x.t) < Date.now()).slice(0, 5).map(x => { const H = x.h === e[0] || x.h === n, a = H ? x.x : x.y, b = H ? x.y : x.x; return { H: H ? 1 : 0, o: tkKanon(H ? x.a : x.h), f: a, c: b, r: a > b ? 'G' : a < b ? 'M' : 'B' }; }).reverse(); } catch (er) { } // ligi kaynakta yok: kupa maclari
    // form maci tiklaninca mac sayfasi (1 Ara 2026): R'de ayni ev/deplasman eslesmesinin en son oynanmis kaydi;
    // R'de yoksa (eski hafta) takim dosyasindaki oynanmis satirdan saat alinir, YOKM'a yazilir; tiklaninca R'ye eklenir
    const now = Date.now(), macA = r => {
      const h = r.H ? n : r.o, a = r.H ? r.o : n, x = R.filter(x => x.h === h && x.a === a && x.t && x.t.getTime() < now).sort((p, q) => q.t - p.t)[0];
      if (x) return kmmA(x);
      const y = lig && eskiMac(lig, h, a, r.H ? r.f + '-' + r.c : r.c + '-' + r.f);
      return y ? ` data-kmm="${E(y.k)}"` : '';
    };
    return card('kmtform', `<h3 class="kmb">Takım formu</h3>${f.length ? `<div class="kmtf">${f.map(r => `<div${macA(r)}><i class="kmhap ${sonuc(r.r)}">${r.H ? `${r.f} - ${r.c}` : `${r.c} - ${r.f}`}</i>${bd(r.o, 1)}<small>${E(r.o)}</small></div>`).join('')}</div>` : '<p class="kmbos">Kayıtlı lig maçı yok.</p>'}`);
  }
  // devam eden mac (1 Ara 2026): takimin o an canli maci varsa Sonraki mac yerine gosterilir; bitince siradaki (wait) mac doner
  function devamEden(n, cls) {
    const m = R.filter(x => (x.h === n || x.a === n) && (stt(x).k === 'live' || stt(x).k === 'on') && !stt(x).old).sort((p, q) => q.t - p.t)[0];
    if (!m) return '';
    const s = stt(m), sc = s.sc || ['0', '0'], dk = typeof lmin === 'function' ? lmin(m) : 'Canlı';
    return card(cls, `<div class="kmb2"><h3 class="kmb">Devam eden</h3><small class="kmb2-lig" data-kmgolig="${E(m.c)}">${ligLg(m.c, 'kucuk')}${E(ligAd(m.c))}</small></div>
      <div class="kmsm" data-kmm="${E(key(m))}"><div>${bd(m.h, 1)}<b>${E(m.h)}</b></div><div class="kmsm-o"><b>${E(sc[0])} - ${E(sc[1])}</b><span class="kmdk">${E(dk)}</span></div><div>${bd(m.a, 1)}<b>${E(m.a)}</b></div></div>`);
  }
  function sonrakiKutusu(n) {
    const de = devamEden(n, 'kmsonraki'); if (de) return de;
    const x = siradaki(n);
    if (!x) {
      // gelecek mac yoksa son oynanan mac (gercek skor)
      { const ms = milliSonraki(n); if (ms) return ms; }
      const son = R.filter(m => (m.h === n || m.a === n) && stt(m).k === 'ft').sort((p, q) => q.t - p.t)[0];
      if (!son) return card('kmsonraki', `<h3 class="kmb">Sonraki maç</h3><p class="kmbos">Takvimde sıradaki maç yok.</p>`);
      const sc = stt(son).sc || ['-', '-'];
      return card('kmsonraki', `<div class="kmb2"><h3 class="kmb">Son maç</h3><small>${E(ligAd(son.c))}</small></div>
        <div class="kmsm" data-kmm="${E(key(son))}"><div>${bd(son.h, 1)}<b>${E(son.h)}</b></div><div class="kmsm-o"><b>${sc[0]} - ${sc[1]}</b><small>${E(kisaTarih(son.t))}</small></div><div>${bd(son.a, 1)}<b>${E(son.a)}</b></div></div>
        <p class="kmkay">Takvimde sıradaki maç yok; son oynanan maç gösteriliyor.</p>`);
    }
    return card('kmsonraki', `<div class="kmb2"><h3 class="kmb">Sonraki maç</h3><small class="kmb2-lig" data-kmgolig="${E(x.c)}">${ligLg(x.c, 'kucuk')}${E(ligAd(x.c))}</small></div>
      <div class="kmsm"${kmmA(x)}><div>${bd(x.h, 1)}<b>${E(x.h)}</b></div><div class="kmsm-o"><b>${hm(x.t)}</b><small>${E(gunEtiket(x.t) || kisaTarih(x.t))}</small></div><div>${bd(x.a, 1)}<b>${E(x.a)}</b></div></div>`);
  }
  // yarismanin puan tablosu satirlari: lig (TM), Sampiyonlar Ligi (clT), Avrupa/Konferans Ligi (EUS)
  // ---- Anlik tablo: mac bittigi an (RES'te FT) sonuc puan tablosuna islenir; veri dosyasi yenilenmesini beklemez. Tum ligler (gelecektekiler dahil):
  // 1) Mac kaydindan hesaplanan lig (her takimin SLG uzunlugu = oynadigi mac): eksik biten mac addH ile SLG'ye eklenir, lig TM'si SLG'den yeniden hesaplanir.
  //    SEEN anahtari sayesinde ayni mac iki kez islenmez; veri dosyasi ayni maci getirdiginde addH onu atlar.
  // 2) Resmi puan durumundan gelen lig (or. BRA): TM'ye dokunulmaz; takimin son 7 gunde biten lig maclari oynadigi mac sayisini asiyorsa
  //    yalniz aradaki fark (en fazla 3 mac) satira eklenir, tablo yeniden siralanir. Fazla/supheli farkta hicbir sey eklenmez (cift sayim yok).
  // 3) UEFA lig asamasi (CL/EL/ECL): biten mac CLR/EUR'da yoksa ve iki takim da tabloda olup lig asamasi mac sayisini doldurmadiysa eklenir.
  const anlikFt = m => { const s = stt(m); return s.k === 'ft' && s.sc && Number.isFinite(+s.sc[0]) && Number.isFinite(+s.sc[1]) ? [+s.sc[0], +s.sc[1]] : null; };
  function anlikSlg(c, lig) {
    if (typeof SLG === 'undefined' || typeof SEEN === 'undefined' || typeof addH !== 'function') return false;
    if (!lig.every(([n, v]) => (SLG[n] || []).length === v.w + v.d + v.o)) return false;
    const tk = new Set(lig.map(([n]) => n)); let yeni = 0;
    R.forEach(m => {
      if (m.c !== c || !tk.has(m.h) || !tk.has(m.a) || SEEN.has([c, m.h, m.a].join('|'))) return;
      const sc = anlikFt(m); if (!sc) return;
      const t = m.t instanceof Date ? m.t : new Date(m.t);
      yeni += addH(`${c}|${m.h}|${m.a}|${sc[0]}|${sc[1]}|${isNaN(t) ? '' : t.toISOString().slice(0, 10)}`);
    });
    if (yeni) {
      lig.forEach(([n, v]) => { let w = 0, d = 0, o = 0, f = 0, a = 0; SLG[n].forEach(r => { f += r.f; a += r.c; r.r === 'G' ? w++ : r.r === 'B' ? d++ : o++; }); Object.assign(v, { w, d, o, f, a, p: w * 3 + d }); });
      lig.slice().sort((x, y) => y[1].p - x[1].p || (y[1].f - y[1].a) - (x[1].f - x[1].a) || y[1].f - x[1].f).forEach(([, v], i) => { v.r = i + 1; });
    }
    return true;
  }
  // sayfa acikken bitisi gorulen maclar: { anahtar: { takim: o anki oynanan mac } }; resmi tablo o takimi guncelleyince (mac sayisi artinca) kendiliginden duser
  const ANLG = {}, ANLB = {};
  function anlikResmi(c, rows) {
    const sinir = Date.now() - 7 * 864e5; let deg = false;
    const pl0 = {}; rows.forEach(v => { pl0[v.n] = v.w + v.d + v.l; });
    R.forEach(m => {
      if (m.c !== c || !(m.h in pl0) || !(m.a in pl0)) return;
      const k = [c, m.h, m.a].join('|');
      if (!anlikFt(m)) { if (stt(m).k === 'wait' || stt(m).k === 'live') ANLG[k] = 1; return; }
      if (ANLG[k] && !ANLB[k]) ANLB[k] = { [m.h]: pl0[m.h], [m.a]: pl0[m.a] };
    });
    const out = rows.map(v => {
      const pl = pl0[v.n], ms = R.filter(m => m.c === c && (m.h === v.n || m.a === v.n) && anlikFt(m)).sort((x, y) => x.t - y.t);
      const fark = ms.length - pl;
      const ek = (fark >= 1 && fark <= 3 && !ms.slice(-fark).some(m => m.t < sinir)) ? ms.slice(-fark) : [];
      ms.forEach(m => { const b = ANLB[[c, m.h, m.a].join('|')]; if (b && b[v.n] === pl && !ek.includes(m)) ek.push(m); });
      if (!ek.length) return v;
      const y = { ...v }; ek.forEach(m => { const sc = anlikFt(m), ev = m.h === v.n, f = ev ? sc[0] : sc[1], a = ev ? sc[1] : sc[0]; y.f += f; y.a += a; if (f > a) { y.w++; y.p += 3; } else if (f === a) { y.d++; y.p++; } else y.l++; });
      deg = true; return y;
    });
    if (!deg) return rows;
    // esitlik: BRA/MLS'de once galibiyet sayisi; sonra averaj, atilan gol, en son resmi sira (degismeyen esitlikte resmi sira korunur)
    const w1 = c === 'BRA' || c === 'MLS';
    return out.sort((x, y) => y.p - x.p || (w1 ? y.w - x.w : 0) || (y.f - y.a) - (x.f - x.a) || y.f - x.f || x.r - y.r).map((v, i) => ({ ...v, r: i + 1 }));
  }
  function anlikKupa(c) {
    try {
      const max = c === 'ECL' ? 6 : 8;
      if (c === 'CL' && typeof CLR !== 'undefined') {
        const say = {}; CLR.forEach(r => { say[r.h] = (say[r.h] || 0) + 1; say[r.a] = (say[r.a] || 0) + 1; });
        R.forEach(m => { if (m.c !== 'CL' || !(m.h in say) || !(m.a in say) || say[m.h] >= max || say[m.a] >= max || CLR.some(r => r.h === m.h && r.a === m.a)) return; const sc = anlikFt(m); if (!sc) return; CLR.push({ d: '', h: m.h, a: m.a, x: sc[0], y: sc[1] }); say[m.h]++; say[m.a]++; });
      } else if ((c === 'EL' || c === 'ECL') && typeof EUR !== 'undefined' && EUR[c] && typeof euS === 'function') {
        const sat = String(EUR[c]).split('\n').filter(Boolean), var_ = new Set(sat.map(z => z.split('|').slice(0, 2).join('|'))), say = {};
        sat.forEach(z => { const [h, a] = z.split('|'); say[h] = (say[h] || 0) + 1; say[a] = (say[a] || 0) + 1; });
        let n = 0;
        R.forEach(m => { if (m.c !== c || !(m.h in say) || !(m.a in say) || say[m.h] >= max || say[m.a] >= max || var_.has(m.h + '|' + m.a)) return; const sc = anlikFt(m); if (!sc) return; EUR[c] += `\n${m.h}|${m.a}|${sc[0]}|${sc[1]}`; var_.add(m.h + '|' + m.a); say[m.h]++; say[m.a]++; n++; });
        if (n) EUS[c] = euS(c);
      }
    } catch (e) { }
  }
  function tabloSatir(c) {
    try {
      const lig = Object.entries(TM).filter(([, v]) => v.l === c);
      if (lig.length) {
        let resmi = true; try { resmi = !anlikSlg(c, lig); } catch (e) { }
        const rows = lig.sort((a, b) => a[1].r - b[1].r).map(([n, v]) => ({ n, r: v.r, w: v.w, d: v.d, l: v.o, f: v.f, a: v.a, p: v.p }));
        if (!resmi) return rows;
        try { return anlikResmi(c, rows); } catch (e) { return rows; }
      }
      if (c === 'CL' || c === 'EL' || c === 'ECL') anlikKupa(c);
      if (c === 'CL' && typeof clT === 'function') return clT().map(([r, n, w, d, l, f, a, p]) => ({ n, r, w, d, l, f, a, p }));
      if (typeof EUS !== 'undefined' && EUS[c]) return Object.entries(EUS[c]).sort((x, y) => y[1].p - x[1].p || (y[1].f - y[1].c) - (x[1].f - x[1].c) || y[1].f - x[1].f || y[1].w - x[1].w).map(([n, q], k) => ({ n, r: k + 1, w: q.w, d: q.d, l: q.l, f: q.f, a: q.c, p: q.p }));
    } catch (e) { }
    return [];
  }
  // takimin o yarismadaki son 5 sonucu (G/B/M): lig SLG, CL CLR, EL/ECL EUR
  function formYar(c, n) {
    const ren = (gf, ga) => gf > ga ? 'G' : gf < ga ? 'M' : 'B';
    try {
      if (TM[n] && TM[n].l === c && !son5(n).length && TM[n].fm) return TM[n].fm.split('').map(x => ({ r: x, t: 'Son 5 maç (dış kaynak: ge.globo)' }));
      if (TM[n] && TM[n].l === c) return son5(n).map(r => ({ r: r.r, t: (r.H ? n + ' ' + r.f + '-' + r.c + ' ' + r.o : r.o + ' ' + r.c + '-' + r.f + ' ' + n), h: r.H ? n : r.o, a: r.H ? r.o : n, x: r.H ? r.f : r.c, y: r.H ? r.c : r.f }));
      let l = [];
      if (c === 'CL' && typeof CLR !== 'undefined') l = CLR.filter(r => r.h === n || r.a === n).map(r => ({ h: r.h, a: r.a, x: +r.x, y: +r.y }));
      else if (typeof EUR !== 'undefined' && EUR[c]) l = String(EUR[c]).split('\n').map(z => { const [h, a, x, y] = z.split('|'); return { h, a, x: +x, y: +y }; }).filter(r => r.h === n || r.a === n);
      return l.slice(-5).map(r => ({ r: r.h === n ? ren(r.x, r.y) : ren(r.y, r.x), t: r.h + ' ' + r.x + '-' + r.y + ' ' + r.a, h: r.h, a: r.a, x: r.x, y: r.y }));
    } catch (e) { return []; }
  }
  // Lig fiksturu (data/api/<C>/<S>/fixtures.json, istek yok): R'de henuz olmayan gelecek lig maclari np (olasilik yok) olarak eklenir;
  // boylece tablodaki "Sonraki" sutunu tum takimlar icin dolar ve mac sayfasi acilabilir.
  function apiGelecek(c, istek) {
    if (!APIL.has(c)) return;
    const fx = apiJ(`${c}/${APIS}/fixtures.json`), ids = apiIds();
    if (!fx || !Array.isArray(fx.m) || !ids) return;
    const rAd = new Set(); R.forEach(x => { if (x.c === c) { rAd.add(x.h); rAd.add(x.a); } });
    const tAd = new Set(tabloSatir(c).map(v => v.n)), ad = {}, puan = n => (rAd.has(n) ? 2 : 0) + (tAd.has(n) ? 1 : 0);
    Object.entries(ids).forEach(([n, id]) => { if (!ad[id] || puan(n) > puan(ad[id])) ad[id] = n; });
    // yalnizca R'de bekleyen lig maci olmayan takimlarin SIRADAKI maci eklenir (tahmin karnesi/listeler sismesin)
    const now = Date.now(), tam = new Set();
    R.forEach(x => { if (x.c === c && +x.t > now - 3 * 3600e3 && stt(x).k !== 'ft') { tam.add(takimId(x.h) || x.h); tam.add(takimId(x.a) || x.a); } });
    fx.m.filter(r => (r[6] === 'NS' || r[6] === 'TBD') && Date.parse(r[1]) > now).sort((p, q) => Date.parse(p[1]) - Date.parse(q[1])).forEach(r => {
      const t = new Date(r[1]), h = ad[r[2]], a = ad[r[3]]; if (!h || !a) return;
      if (tam.has(r[2]) && tam.has(r[3]) && [c, h, a].join("|") !== istek) return;
      tam.add(r[2]); tam.add(r[3]);
      if (R.some(x => x.c === c && Math.abs(+x.t - +t) < 864e5 && (ayniId(x.h, h) || ayniId(x.a, a) || ayniId(x.h, a) || ayniId(x.a, h)))) return;
      R.push({ c, t, h, a, p: [1 / 3, 1 / 3, 1 / 3], np: true, api: r[0] });
    });
  }
  // dogrudan acilan mac linki (#/mac/SL/ev/dep) R'de yoksa: lig fiksturunu yukleyip ekle (adres.js cagirir)
  window.kmApiMac = det => new Promise(ok => {
    const c = String(det).split('|')[0]; if (!APIL.has(c)) return ok(false);
    let n = 0; const dene = () => {
      const fx = apiJ(`${c}/${APIS}/fixtures.json`), ids = apiIds();
      if ((fx === undefined || !ids) && ++n < 40) return setTimeout(dene, 200);
      try { apiGelecek(c, det); } catch (e) { }
      ok(R.some(x => key(x) === det));
    };
    dene();
  });
  // ayni takim mi: ad esit ya da API kimligi ayni (or. "Amed" / "Amedspor")
  const ayniId = (x, y) => x === y || (!!takimId(x) && takimId(x) === takimId(y));
  // canli puan: takim su an bu ligde canli oynuyorsa maç oncesi puan + anlik sonuc (G +3, B +1, M +0) marka mavisiyle gosterilir
  function canliMac(c, k) {
    try {
      const m = R.find(x => x.c === c && (ayniId(x.h, k) || ayniId(x.a, k)) && stt(x).k === 'live' && !stt(x).old);
      const s = m && stt(m).sc;
      if (!s || s.length < 2 || !Number.isFinite(+s[0]) || !Number.isFinite(+s[1])) return null;
      const ev = ayniId(m.h, k), f = ev ? +s[0] : +s[1], a = ev ? +s[1] : +s[0];
      return { m, s, f, a, w: f > a ? 1 : 0, ek: f > a ? 3 : f === a ? 1 : 0 };
    } catch (e) { return null; }
  }
  function canliPuan(c, k, p) {
    const x = canliMac(c, k);
    if (!x) return `<b>${p}</b>`;
    return `<b class="kmcp" title="Canlı: ${E(x.m.h)} ${x.s[0]}-${x.s[1]} ${E(x.m.a)} · maç öncesi ${p} puan">${p + x.ek}</b>`;
  }
  // anlik siralama: canli mac varken tum tablo canli puana gore yeniden siralanir (puan, BRA/MLS'de galibiyet, averaj, atilan gol, mac oncesi sira)
  function canliSira(c, rows) {
    let var_ = false;
    const l = rows.map(v => { const x = canliMac(c, v.n); if (x) var_ = true; return { v, p: v.p + (x ? x.ek : 0), w: v.w + (x ? x.w : 0), gd: v.f - v.a + (x ? x.f - x.a : 0), gf: v.f + (x ? x.f : 0) }; });
    if (!var_) return rows;
    const w1 = c === 'BRA' || c === 'MLS';
    return l.sort((x, y) => y.p - x.p || (w1 ? y.w - x.w : 0) || y.gd - x.gd || y.gf - x.gf || x.v.r - y.v.r).map((o, i) => ({ ...o.v, r: i + 1 }));
  }
  // R'de olmayan oynanmis lig maci (eski hafta): takim dosyasindan saat alinir, YOKM'a yazilir; tiklaninca R'ye eklenir
  function eskiMac(c, h, a, sk) {
    try {
      const now = Date.now(), hi = takimId(h), ai = takimId(a); if (!hi || !ai) return null;
      const j = takimIdx(h) || takimIdx(a); if (!j || !Array.isArray(j.m)) return null;
      const row = j.m.filter(z => +z[3] === hi && +z[4] === ai && Date.parse(z[0]) < now).sort((p, q) => Date.parse(q[0]) - Date.parse(p[0]))[0]; if (!row) return null;
      const k = c + '|' + h + '|' + a, t = new Date(Date.parse(row[0]));
      YOKM[k] = { c, h, a, t, s: sk };
      return { k, t };
    } catch (e) { return null; }
  }
  // form karesi (1 Ara 2026): uzerine gelince tarih + ev logo skor logo deplasman ipucu (kmFormIpucu), tiklaninca mac sayfasi
  function formKare(c, r) {
    if (!r.h || !r.a) return `<i class="kmkare ${sonuc(r.r)}" title="${E(r.t)}">${r.r}</i>`;
    const now = Date.now(), m = R.filter(x => x.c === c && x.h === r.h && x.a === r.a && x.t && x.t.getTime() < now).sort((p, q) => q.t - p.t)[0] || eskiMac(c, r.h, r.a, r.x + '-' + r.y);
    const gun = m ? (gunEtiket(m.t) || m.t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })) : '';
    return `<i class="kmkare ${sonuc(r.r)}"${m ? (m.k ? ` data-kmm="${E(m.k)}"` : kmmA(m)) : ''} data-kmfh="${E(r.h)}" data-kmfa="${E(r.a)}" data-kmfs="${E(r.x + ' - ' + r.y)}" data-kmfd="${E(gun)}" aria-label="${E(r.t)}">${r.r}</i>`;
  }
  // dokunmatik (1 Ara 2026): ilk dokunus yalnizca ipucunu acar; ipucuna (ya da ayni kareye tekrar) dokununca mac sayfasi
  (() => {
    let tip = null, acik = null;
    const dokun = matchMedia('(hover: none)');
    const kapat = () => { if (tip) tip.hidden = true; acik = null; };
    const goster = k => {
      if (!tip) { tip = document.createElement('div'); tip.className = 'kmftip'; document.body.appendChild(tip); }
      const d = k.dataset, dk = dokun.matches && d.kmm;
      tip.innerHTML = `${d.kmfd ? `<small>${E(d.kmfd)}</small>` : ''}<div><span>${E(d.kmfh)}</span>${bd(d.kmfh)}<b>${E(d.kmfs)}</b>${bd(d.kmfa)}<span>${E(d.kmfa)}</span></div>${dk ? '<em>Maça git ›</em>' : ''}`;
      if (dk) tip.dataset.kmm = d.kmm; else delete tip.dataset.kmm;
      tip.classList.toggle('kmftip-dk', !!dokun.matches);
      tip.hidden = false;
      const b = k.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
      tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 - w / 2)) + 'px';
      tip.style.top = (b.top - h - 8 >= 8 ? b.top - h - 8 : b.bottom + 8) + 'px';
    };
    document.addEventListener('mouseover', e => {
      if (dokun.matches) return;
      const k = e.target.closest && e.target.closest('.kmkare[data-kmfh]');
      if (!k) { kapat(); return; }
      goster(k);
    });
    document.addEventListener('click', e => {
      if (!dokun.matches) { kapat(); return; }
      if (tip && !tip.hidden && tip.contains(e.target)) { setTimeout(kapat, 0); return; } // data-kmm: ortak dinleyici mac sayfasini acar
      const k = e.target.closest && e.target.closest('.kmkare[data-kmfh]');
      if (k && acik !== k) { e.preventDefault(); e.stopImmediatePropagation(); goster(k); acik = k; return; }
      kapat();
    }, true);
    addEventListener('scroll', kapat, true);
  })();
  function tabloLig(c, vurgu) {
    let rows = tabloSatir(c); const hl = new Set(vurgu || []);
    if (!rows.length) return '';
    try { rows = canliSira(c, rows); } catch (e) { }
    try { apiGelecek(c); } catch (e) { }
    const satir = v => {
      const k = v.n, f = formYar(c, k), nx = R.filter(x => x.c === c && (ayniId(x.h, k) || ayniId(x.a, k)) && stt(x).k === 'wait').sort((p, q) => p.t - q.t)[0] || siradaki(k), op = nx ? (ayniId(nx.h, k) ? nx.a : nx.h) : '';
      if (nx && nx.yok) YOKM[key(nx)] = nx;
      const nxh = nx ? `<td class="nx" data-kmm="${E(key(nx))}" title="${E(nx.h + ' – ' + nx.a)} · ${E(uzunTarih(nx.t))}, ${hm(nx.t)} · ${E(ligAd(nx.c))}">${bd(op)}</td>` : '<td class="nx"></td>';
      return `<tr class="${hl.has(k) ? 'hl' : ''}"><td>${v.r}</td><td class="tk" data-tm="${E(k)}">${bd(k)}<span>${E(k)}</span></td><td>${v.w + v.d + v.l}</td><td>${v.w}</td><td>${v.d}</td><td>${v.l}</td><td>${v.f}-${v.a}</td><td>${v.f - v.a > 0 ? '+' : ''}${v.f - v.a}</td><td>${canliPuan(c, k, v.p)}</td>
        <td class="fm">${f.map(r => formKare(c, r)).join('')}</td>${nxh}</tr>`;
    };
    const tv = DAR.matches ? `<div class="kmtv"><button data-kmtv="k" class="on">Kısa</button><button data-kmtv="t">Tam</button><button data-kmtv="f">Form</button></div>` : '';
    return card('kmtablo', `${tv}<h3 class="kmb">${DAR.matches ? ligLg(c, 'orta') : ''}${E(ligAd(c))}</h3><table><thead><tr><th>#</th><th class="tk">Takım</th><th>O</th><th>G</th><th>B</th><th>M</th><th>+/-</th><th>AV</th><th>PUAN</th><th>Form</th><th>Sonraki</th></tr></thead><tbody>${rows.map(satir).join('')}</tbody></table>`);
  }
  function tabloKutusu(n, vurgu) {
    const t = TM[n];
    const h = t && t.l ? tabloLig(t.l, vurgu || [n]) : '';
    if (!h) { const v = milliV(n), mt = v ? milliE28(n, v) + milliTablo(n, v) : ''; if (mt) return mt; }
    // 15 Ara 2026: ligi sitede olmayan takim (kupada alt lig takimi): ek-form.json lt tablosu (bitmis lig maclarindan hesap)
    if (!h) try {
      const e = ekfBul(n), t = e && e[1].li && EKLT[e[1].li];
      if (t) return card('kmtablo', `<h3 class="kmb">${E(t.ad)}</h3><table><thead><tr><th>#</th><th class="tk">Takım</th><th>O</th><th>G</th><th>B</th><th>M</th><th>+/-</th><th>AV</th><th>PUAN</th></tr></thead><tbody>${t.r.map((v, i) => `<tr class="${v[0] === e[0] ? 'hl' : ''}"><td>${i + 1}</td><td class="tk">${bd(v[0])}<span>${E(v[0])}</span></td><td>${v[1]}</td><td>${v[2]}</td><td>${v[3]}</td><td>${v[4]}</td><td>${v[5]}-${v[6]}</td><td>${v[5] - v[6] > 0 ? '+' : ''}${v[5] - v[6]}</td><td>${v[7]}</td></tr>`).join('')}</tbody></table>`);
    } catch (er) { }
    return h || card('kmtablo', `<h3 class="kmb">Puan durumu</h3><p class="kmbos">${ekfBul(n) ? 'Bu takımın ligi kaynakta yok (amatör/bölgesel lig); maçları Maçlar sekmesinde.' : 'Bu takım için lig puan durumu verisi yok.'}</p>`);
  }
  function oyuncuKutusu(n) {
    const t = TM[n] || {}, ps = (typeof PS !== 'undefined') && (PS[(t.l || '') + '|' + n] || PS[Object.keys(PS).find(k => k.endsWith('|' + n))]);
    if (!ps || !Array.isArray(ps.p) || !ps.p.length) return '';
    const top = (i, ad) => { const l = ps.p.filter(p => +p[i] > 0).sort((a, b) => b[i] - a[i]).slice(0, 3); return `<div><h4>${ad}</h4>${l.length ? l.map(p => `<div class="kmoy"><span>${E(p[0])}</span><b>${p[i]}</b></div>`).join('') : '<p class="kmbos">Yok</p>'}</div>`; };
    return card('kmoyuncu', `<div class="kmuc">${top(3, 'En çok gol atan')}${top(4, 'En çok asist yapan')}${top(5, 'En çok sarı kart')}</div>${ps.src ? `<p class="kmkay">Kaynak: ${E(KY(ps.src))}</p>` : ''}`);
  }
  function hocaKutusu(n) {
    const h = xt(n).coachHist;
    if (!Array.isArray(h) || !h.length) return '';
    return card('kmhoca2', `<h3 class="kmb">Antrenör kazanma yüzdesi</h3><small class="kmmut">Maç başına puan</small><div class="kmhg">${h.map(c => `<div><div class="kmbar"><b>%${E(c.pct)}</b><small>${E(c.ppg)} Puan</small></div><span>${E(c.n)}</span><small>${E(c.s || '')}</small></div>`).join('')}</div>`);
  }
  function sezonKutusu(n) {
    const t = TM[n];
    if (!t) { const v = milliV(n); return v ? milliSezon(n, v) : ''; }
    const rec = (typeof SLG !== 'undefined' && SLG[n]) || [];
    const yer = H => { const l = rec.filter(r => r.H === H); if (!l.length) return ''; const w = l.filter(r => r.r === 'G').length, d = l.filter(r => r.r === 'B').length; return `<div class="kmsr"><span>${H ? 'Evinde' : 'Deplasmanda'}</span><b>${w}G ${d}B ${l.length - w - d}M</b></div>`; };
    return card('kmsezkart', `<h3 class="kmb">Sezon istatistikleri</h3><div class="kmsr"><span>Lig sırası</span><b>${t.r}.</b></div><div class="kmsr"><span>Puan</span><b>${t.p}</b></div><div class="kmsr"><span>G / B / M</span><b>${t.w} / ${t.d} / ${t.o}</b></div><div class="kmsr"><span>Atılan / Yenilen</span><b>${t.f} / ${t.a}</b></div>${yer(1)}${yer(0)}`);
  }
  function maclarKutusu(n) {
    const tum = R.filter(x => x.h === n || x.a === n).sort((a, b) => a.t - b.t);
    // gelecek: yalniz baslamamis/oynanan maclar; skoru bulunamayan gecmis mac (unk), ertelenen (pst), eski canli dahil degil
    const gel = tum.filter(x => { const s = stt(x); return s.k === 'wait' || s.k === 'on' || (s.k === 'live' && !s.old); }).slice(0, 5), bit = tum.filter(x => stt(x).k === 'ft').slice(-5).reverse();
    if (MKSn !== n) { MKSn = n; MKS = gel.length ? 'gel' : 'bit'; }
    if (MKS === 'gel' && !gel.length && bit.length) MKS = 'bit';
    const l = MKS === 'gel' ? gel : bit;
    const ok = (yon, akt) => `<button class="kmok" data-kmms="${yon}" ${akt ? '' : 'disabled'} aria-label="${yon === 'bit' ? 'Oynanan maçlar' : 'Gelecek maçlar'}">${yon === 'bit' ? '‹' : '›'}</button>`;
    return card('kmmaclar', `<div class="kmmh">${ok('bit', MKS === 'gel' && bit.length)}<div><h3>Maçlar</h3><small>${MKS === 'gel' ? 'Gelecek' : 'Oynanan'}</small></div>${ok('gel', MKS === 'bit' && gel.length)}</div>
      ${l.length ? l.map(x => macSatiri(x, n)).join('') : `<p class="kmbos">${MKS === 'gel' ? 'Takvimde sıradaki maç yok.' : 'Oynanan maç yok.'}</p>`}`);
  }
  // ---- takim sayfasi ek kartlari (FotMob) ----
  function takimOyunculari(n) { return oyuncuIndeksi().L.filter(e => e.team === n); }
  // puan ortalamasi: yalniz secilen yarisma (c) ya da milli takim maclari haric tum kulup yarismalari
  const MILLI_YAR = new Set(['UNL', 'WCQ', 'EURO', 'WC', 'FRI', 'NAT']);
  function sezonPuani(e, c) { const s = sezonKaydi(e, e.team); if (!s || !s.c) return null; let rs = 0, rn = 0; Object.entries(s.c).forEach(([k, v]) => { if (c ? k !== c : MILLI_YAR.has(k)) return; rs += +v.rs || 0; rn += +v.rn || 0; }); return rn ? { o: rs / rn, n: rn } : null; }
  // Son ilk 11: once API resmi 11 (luRaw), yoksa takimin son kayitli macindaki ilk 11 (PS m.x) ve mevkileri
  function sonIlk11(n) {
    const X = window.KMX, L = takimOyunculari(n);
    const tekAd = (x, y) => { const p = adN(x), q = adN(y); return (p.length === 1 || q.length === 1) && p.length && q.length && p[p.length - 1] === q[q.length - 1]; };
    const bul = ad => L.find(e => ayniAd(e.n, ad) || ayniAd(e.ad, ad)) || L.find(e => adN(e.n).join(' ') === adN(ad).join(' ')) || (L.filter(e => tekAd(e.n, ad)).length === 1 ? L.find(e => tekAd(e.n, ad)) : null);
    let son = null;
    if (X && X.byKey) Object.values(X.byKey).forEach(m => { if (!m || !m.luRaw) return; const s = m.h === n ? 'h' : m.a === n ? 'a' : null; if (!s || !m.luRaw[s]) return; const t = Date.parse(m.t) || 0; if (!son || t > son.t) son = { t, raw: m.luRaw[s], m, s }; });
    if (son && (son.raw.xi || []).length >= 10) {
      const satir = {}; son.raw.xi.forEach(p => { const r = +String(p.grid || '0:0').split(':')[0] || 0; (satir[r] = satir[r] || []).push(p); });
      pxHazir(); const px = son.m.live && son.m.live.px && son.m.live.px[son.s] || [];
      return { kay: 'API-Football (resmi ilk 11, ' + kisaTarih(son.t) + ')', satirlar: Object.keys(satir).map(Number).sort((a, b) => b - a).map(r => satir[r].sort((a, b) => (+String(b.grid).split(':')[1]) - (+String(a.grid).split(':')[1])).map(p => { const e = bul(p.n); const q = px.find(z => (p.id && z.id === p.id) || ayniAd(z.n, p.n)); return { n: e ? e.n : p.n, e: e || { team: n, n: p.n, ad: p.n, id: p.id }, no: p.no, r: q && q.r }; })) };
    }
    const ps = typeof PS !== 'undefined' ? Object.keys(PS).filter(k => k.endsWith('|' + n)).map(k => PS[k]) : [];
    let ms = null; ps.forEach(T => (T.m || []).forEach(m => { if ((m.x || []).length >= 11 && !ms) ms = { m, T }; }));
    if (!ms) return null;
    const grp = { F: [], O: [], D: [], K: [] };
    ms.m.x.slice(0, 11).forEach(ad => { const e = bul(ad); const pr = e && e.ps && e.ps.p; const pos = (pr && pr[6]) || (e && e.pos) || 'O'; (grp[pos] || grp.O).push({ n: e ? e.n : ad, e: e || { team: n, n: ad, ad } }); });
    return { kay: (ms.T.src || 'kayıtlı maç') + ' · ' + (ms.m.d || '') + ' ' + (ms.m.t || ''), satirlar: ['F', 'O', 'D', 'K'].map(k => grp[k]).filter(l => l.length) };
  }
  function ilk11Karti(n) {
    const s = sonIlk11(n); if (!s) return '';
    const [a, b] = renk(n);
    const kisi = o => { const e = o.e, pr = e.ps && e.ps.p, g = pr ? +pr[3] || 0 : 0, as = pr ? +pr[4] || 0 : 0, sp = !o.r ? sezonPuani(e) : null, pu = o.r || (sp && sp.o);
      return `<div class="kmi1p" ${e.ps ? `data-pl="${E(e.key)}"` : `data-pn="${E(n + '|' + (e.ad || e.n))}"`}>${pu ? puanHap((+pu).toFixed(1)) : ''}<span class="kmav buyuk" style="--ka:${a};--kb:${b}"><i>${E(o.no || basH(o.n))}</i>${fotoImg(fotoUrl(n, { id: e.id, ph: e.ph, n: e.ad || e.n }))}</span>${g || as ? `<span class="kmi1s">${as ? `<em title="Asist">${icon.krampon}${as}</em>` : ''}${g ? `<em title="Gol">${icon.gol}${g}</em>` : ''}</span>` : ''}<b>${o.no ? `<i>${E(o.no)}</i> ` : ''}${E(String(o.n).split(' ').pop())}</b></div>`; };
    return card('kmi1', `<div class="kmb2"><h3 class="kmb">Sezon istatistikleri</h3><small>Son ilk 11</small></div><div class="kmi1s-saha"><i class="kmi1-ceza"></i>${s.satirlar.map(r => `<div class="kmi1r">${r.map(kisi).join('')}</div>`).join('')}</div><p class="kmkay">Kaynak: ${E(KY(s.kay))}</p>`);
  }
  // en cok puan / gol / asist (FotMob uc sutun)
  function enCoklarKarti(n) {
    { const v = milliV(n), h = v && milliEnCok(n, v); if (h) return h; }
    const L = takimOyunculari(n).filter(e => e.ps);
    if (!L.length) return '';
    const sat = (e, v) => `<div class="kmec" data-pl="${E(e.key)}"><span class="kmav" style="--ka:${renk(n)[0]};--kb:${renk(n)[1]}"><i>${E(basH(e.n))}</i>${fotoImg(fotoUrl(n, { id: e.id, ph: e.ph, n: e.ad }))}</span><div><b>${E(e.n)}</b><small>${bd(n)}${E(n)}</small></div><em>${v}</em></div>`;
    const kol = (ad, l) => `<div><h4>${ad}</h4>${l.length ? l.map(([e, v]) => sat(e, v)).join('') : '<p class="kmbos">Veri yok.</p>'}</div>`;
    const top = (f, k) => L.map(e => [e, f(e)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, k || 3);
    const pu = L.map(e => [e, sezonPuani(e)]).filter(x => x[1]).sort((a, b) => b[1].o - a[1].o).slice(0, 3).map(([e, p]) => [e, puanHap(p.o.toFixed(2))]);
    return card('kmec3', `<div class="kmuc">${pu.length ? kol('En çok puan alan', pu) : kol('En çok süre alan', top(e => +e.ps.p[2]))}${kol('En çok gol atan', top(e => +e.ps.p[3]))}${kol('En çok asist yapan', top(e => +e.ps.p[4]))}</div>
      <p class="kmkay">Kaynak: ${E(KY((PS[L[0].ps.tk] || {}).src))}</p>`);
  }
  // Kadro sekmesi: mevkiye gore gruplu, fotografli
  function kadroSekmesi(n) {
    const L = takimOyunculari(n);
    if (!L.length) return card('kmkdr', `<h3 class="kmb">Kadro</h3><p class="kmbos">Bu takım için oyuncu verisi yok.</p>`);
    const pos = e => (e.ps && e.ps.p[6]) || e.pos || '';
    const GR = [['K', 'Kaleciler'], ['D', 'Defans'], ['O', 'Orta saha'], ['F', 'Forvet'], ['', 'Mevkisi bilinmeyen']];
    const [a, b] = renk(n);
    const kisi = e => { const p = e.ps && e.ps.p; return `<div class="kmkd" ${e.ps ? `data-pl="${E(e.key)}"` : `data-pn="${E(n + '|' + e.ad)}"`}><span class="kmav" style="--ka:${a};--kb:${b}"><i>${E(basH(e.n))}</i>${fotoImg(fotoUrl(n, { id: e.id, ph: e.ph, n: e.ad }))}</span><div><b>${E(e.n)}</b><small>${[e.no ? '#' + e.no : '', e.a ? e.a + ' yaş' : '', e.milli && e.milli !== n ? e.milli : ''].filter(Boolean).map(E).join(' · ')}</small></div>${p ? `<span class="kmkd-s"><em title="Maç">${p[1]}</em><em title="Gol">${p[3]}</em><em title="Asist">${p[4]}</em></span>` : ''}</div>`; };
    return GR.map(([k, ad]) => { const l = L.filter(e => pos(e) === k); return l.length ? card('kmkdr', `<div class="kmb2"><h3 class="kmb">${ad}</h3><small>Maç · Gol · Asist</small></div><div class="kmkdg">${l.map(kisi).join('')}</div>`) : ''; }).join('');
  }
  // Oyuncu istatistikleri sekmesi
  function oyuncuIstatSekmesi(n) {
    { const v = milliV(n), h = v && milliIstat(n, v); if (h) return h; }
    const L = takimOyunculari(n).filter(e => e.ps);
    if (!L.length) return card('kmois3', `<h3 class="kmb">Oyuncu istatistikleri</h3><p class="kmbos">${ekfBul(n) ? 'Kaynakta bu takımın maçları için oyuncu verisi (ilk 11, gol, kart) yok.' : 'Bu takım için oyuncu istatistiği yok.'}</p>`);
    const sat = (e, v) => `<div class="kmec" data-pl="${E(e.key)}"><span class="kmav" style="--ka:${renk(n)[0]};--kb:${renk(n)[1]}"><i>${E(basH(e.n))}</i>${fotoImg(fotoUrl(n, { id: e.id, ph: e.ph, n: e.ad }))}</span><div><b>${E(e.n)}</b></div><em>${v}</em></div>`;
    const kol = (ad, f) => { const l = L.map(e => [e, f(e)]).filter(x => +x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 5); return card('kmois3', `<h3 class="kmb">${ad}</h3>${l.length ? l.map(([e, v]) => sat(e, v)).join('') : '<p class="kmbos">Veri yok.</p>'}`); };
    const pu = L.map(e => [e, sezonPuani(e)]).filter(x => x[1]).sort((a, b) => b[1].o - a[1].o).slice(0, 5);
    return `<div class="kmois3g">${kol('Goller', e => +e.ps.p[3])}${kol('Asistler', e => +e.ps.p[4])}${kol('Gol + asist', e => (+e.ps.p[3]) + (+e.ps.p[4]))}${kol('Oyun süresi', e => +e.ps.p[2])}${kol('Maçlar', e => +e.ps.p[1])}${kol('Sarı kartlar', e => +e.ps.p[5])}
      ${pu.length ? card('kmois3', `<h3 class="kmb">Ortalama puan <small>sitede biriken maçlar</small></h3>${pu.map(([e, p]) => sat(e, puanHap(p.o.toFixed(2)))).join('')}`) : ''}</div>
      <p class="kmkay">Kaynak: ${E(KY((PS[L[0].ps.tk] || {}).src))}</p>`;
  }
  // ---- takim Maclar sekmesi (FotMob): 10'luk sayfali tum maclar + sonraki mac karsilastirmasi + takim tahmin karnesi ----
  let TMS = { n: '', i: -1 };
  // takim maclari: turnuva filtresi (ctx: takim|sezon). Cipler tiklaninca yalniz o turnuvanin maclari
  let YZF = { n: '', k: '' };
  // ek lig kodu (L<id>) -> kisa lig adi (ek-form.json)
  const ekLigAd = k => { for (const v of Object.values(EKF)) if (Array.isArray(v.k) && v.k.some(x => x.c === k)) return String(v.lig || k).split(' · ').pop(); return k; };
  const yzSec = (ctx, yar) => (YZF.n === ctx && yar.includes(YZF.k) ? YZF.k : '');
  const yzCip = (ctx, yar, say, top, akt) => yar.length > 1 ? '<div class="kmtm-yz" role="tablist">' + '<button type="button" class="' + (akt ? '' : 'on') + '" data-kmyz="" data-kmyzc="' + E(ctx) + '">Tümü <b>' + top + '</b></button>'
    + yar.map(k => '<button type="button" class="' + (akt === k ? 'on' : '') + '" data-kmyz="' + E(k) + '" data-kmyzc="' + E(ctx) + '">' + (/^L\d+$/.test(k) ? E(ekLigAd(k)) : ligLg(k, 'kucuk') + E(yarAd(k))) + ' <b>' + say(k) + '</b></button>').join('') + '</div>' : '';
  function takimTumMaclari(n) {
    const l = R.filter(m => m.h === n || m.a === n).map(m => ({ m, t: m.t }));
    const var_ = new Set(l.map(x => x.m.h + '|' + x.m.a + '|' + new Date(x.t).toISOString().slice(0, 10)));
    BITEN.forEach(x => { if (x.h !== n && x.a !== n) return; const t = Date.parse(x.t); if (!t || var_.has(x.h + '|' + x.a + '|' + new Date(t).toISOString().slice(0, 10))) return; l.push({ b: x, t }); });
    // 15 Ara 2026: ligi sitede olmayan takim: ek-form.json k (lig + kupa, en cok 20 bitmis mac)
    try { const e = ekfBul(n); if (e && Array.isArray(e[1].k)) e[1].k.forEach(x => { const t = Date.parse(x.t), h = x.h === e[0] ? n : tkKanon(x.h), a = x.a === e[0] ? n : tkKanon(x.a); if (!t || l.some(y => Math.abs(y.t - t) < 864e5 && ((y.m && y.m.h === h) || (y.b && y.b.h === h)))) return; l.push({ b: { h, a, t: x.t, x: x.x, y: x.y, c: x.c, ln: /^L\d+$/.test(x.c) ? e[1].lig : '' }, t }); }); } catch (er) { }
    l.sort((a, b) => a.t - b.t);
    // tarihi bilinmeyen eski lig maclari (SLG, hafta numarali): R'de ayni rakip/yer/skor yoksa listenin basina
    const T = TM[n], ilk = l.length ? l[0].t : Date.now();
    const esk = ((typeof SLG !== 'undefined' && SLG[n]) || []).filter(r => !l.some(x => x.m && x.m.c === (T && T.l) && (r.H ? x.m.a === r.o : x.m.h === r.o) && stt(x.m).k === 'ft'))
      .map((r, i) => ({ s: r, t: ilk - (1000 - i) * 60e3 }));
    return esk.concat(l);
  }
  // guncel sezon: takim dizinindeki tum maclar (tum turnuvalar) + tahminli/kayitli maclar (tiklanabilir olanlar onlar)
  function takimGuncelMaclar(n) {
    const eski = takimTumMaclari(n), j = takimIdx(n), id = takimId(n);
    const ix = ((j && j.m) || []).filter(x => +x[2] === APIS);
    if (!ix.length) return eski;
    const ids = x => x.m ? [takimId(x.m.h), takimId(x.m.a)] : x.b ? [takimId(x.b.h), takimId(x.b.a)] : [];
    const kul = new Set(), out = [];
    ix.forEach(row => {
      const t = Date.parse(row[0]);
      const k = eski.findIndex((x, i) => !kul.has(i) && (x.m || x.b) && Math.abs(x.t - t) < 2 * 864e5 && (([h, a]) => h === +row[3] && a === +row[4])(ids(x)));
      if (k >= 0) { kul.add(k); out.push(Object.assign({}, eski[k], { c: row[1] })); } else out.push({ i: row, it: j.t, t, c: row[1] });
    });
    const bas = Math.min(...out.map(o => o.t)) - 20 * 864e5;
    eski.forEach((x, i) => { if (!kul.has(i) && (x.m || x.b) && x.t >= bas && !(id && out.some(o => o.i && Math.abs(o.t - x.t) < 2 * 864e5 && ids(x).includes(+o.i[3]) && ids(x).includes(+o.i[4])))) out.push(x); });
    return out.sort((a, b) => a.t - b.t);
  }
  function takimMaclarKarti(n) {
    const hep = takimGuncelMaclar(n), SAY = 10;
    if (!hep.length) return card('kmtm', `<h3 class="kmb">Maçlar</h3><p class="kmbos">Bu takım için maç verisi yok.</p>`);
    const cOf = x => x.c || (x.m ? x.m.c : x.b ? x.b.c : (TM[n] || {}).l);
    const ctx = n + '|cur', yar = [...new Set(hep.map(cOf).filter(Boolean))], akt = yzSec(ctx, yar);
    const l = akt ? hep.filter(x => cOf(x) === akt) : hep, tk = n + '|' + akt;
    if (TMS.n !== tk || TMS.i < 0) { let g = l.findIndex(x => x.m ? stt(x.m).k !== 'ft' : x.i ? !BITTI.has(x.i[7]) : false); if (g < 0) g = l.length; TMS = { n: tk, i: Math.max(0, Math.min(g - 3, l.length - SAY)) }; }
    const sayfa = l.slice(TMS.i, TMS.i + SAY);
    const sat = x => {
      if (x.i) return idxSatir(x.i, x.it || {}, n);
      const m = x.m, b = x.b, r0 = x.s, T0 = TM[n] || {};
      const c = m ? m.c : b ? b.c : T0.l, h = m ? m.h : b ? b.h : (r0.H ? n : r0.o), a = m ? m.a : b ? b.a : (r0.H ? r0.o : n);
      let sc = null, k = 'wait'; if (m) { const s = stt(m); sc = s.sc; k = s.k; } else if (b) { sc = [b.x, b.y]; k = 'ft'; } else { sc = r0.H ? [r0.f, r0.c] : [r0.c, r0.f]; k = 'ft'; }
      let rz = ''; if (sc && k === 'ft') { const gf = +(h === n ? sc[0] : sc[1]), ga = +(h === n ? sc[1] : sc[0]); rz = gf > ga ? 'g' : gf < ga ? 'm' : 'b'; }
      const orta = sc ? `<i class="kmhap ${rz || 'canli'}">${E(sc[0])} - ${E(sc[1])}</i>` : `<b class="kmtm-s">${hm(x.t)}</b>`;
      return `<div class="kmtm-r"${m ? ` data-kmm="${E(key(m))}"` : ''}><div class="kmtm-u"><small>${r0 ? (r0.w ? E(r0.w) + '. hafta' : 'Lig maçı') : E(kisaTarih(x.t))}</small><small class="kmtm-l">${b && b.ln ? E(b.ln) : E(ligAd(c))}${b && b.ln ? '' : ligLg(c, 'kucuk')}</small></div>
        <div class="kmtm-m"><span data-tm="${E(h)}">${E(h)}${bd(h)}</span>${orta}<span data-tm="${E(a)}">${bd(a)}${E(a)}</span></div></div>`;
    };
    const ok = (yon, akt) => `<button class="kmok" data-kmtms="${yon}" ${akt ? '' : 'disabled'} aria-label="${yon < 0 ? 'Önceki maçlar' : 'Sonraki maçlar'}">${yon < 0 ? '‹' : '›'}</button>`;
    return card('kmtm', `<div class="kmmh">${ok(-1, TMS.i > 0)}<div><h3>Maçlar</h3><small>${TMS.i + 1}–${Math.min(TMS.i + SAY, l.length)} / ${l.length}</small></div>${ok(1, TMS.i + SAY < l.length)}</div>${yzCip(ctx, yar, k => hep.filter(x => cOf(x) === k).length, hep.length, akt)}${sayfa.map(sat).join('')}`);
  }
  function sonrakiKarsilastir(n) {
    const de = devamEden(n, 'kmsonraki kmsk2'); if (de) return de;
    const x = siradaki(n); if (!x) return sonrakiKutusu(n);
    const ist = t => { const T = TM[t]; if (!T) return null; const o = T.w + T.d + T.o; return o ? { r: T.r, g: T.f / o, y: T.a / o } : null; };
    const h = ist(x.h), a = ist(x.a);
    const f2 = v => v.toFixed(2).replace('.', ',');
    const sat = (ad, vh, va, az, fmt) => vh == null || va == null ? '' : istatSatir(ad, fmt(vh), fmt(va), { na: vh, nb: va, az });
    const tablo = h && a ? sat('Tablodaki sıra', h.r, a.r, 1, v => v) + sat('Maç başına gol', h.g, a.g, 0, f2) + sat('Maç başına yenilen gol', h.y, a.y, 1, f2) : '';
    return card('kmsonraki kmsk2', `<div class="kmb2"><h3 class="kmb">Sonraki maç</h3><small class="kmb2-lig" data-kmgolig="${E(x.c)}">${ligLg(x.c, 'kucuk')}${E(ligAd(x.c))}</small></div>
      <div class="kmsm"${kmmA(x)}><div>${bd(x.h, 1)}<b>${E(x.h)}</b></div><div class="kmsm-o"><b>${hm(x.t)}</b><small>${E(gunEtiket(x.t) || kisaTarih(x.t))}</small></div><div>${bd(x.a, 1)}<b>${E(x.a)}</b></div></div>
      ${tablo ? `<div class="kmsk2-t">${tablo}</div>` : ''}`);
  }
  // oyuncu bilgisi: once kimlikle foot.json, yoksa ad ile lig dosyasi data/players/foot-ad/<LIG>.json ("Takim|Ad"; tembel yuklenir)
  const FAD = {}, FADyuk = {};
  function fadYukle(lig) {
    if (!lig || FAD[lig] || FADyuk[lig]) return; FADyuk[lig] = 1;
    fetch('data/players/foot-ad/' + encodeURIComponent(lig) + '.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => { FAD[lig] = j || {}; if (j) { try { render(); } catch (e) { } } }).catch(() => { FAD[lig] = {}; });
  }
  const kfOf = e => {
    if (!e) return {};
    // kimlik kaydi (foot.json) once; eksik alanlari (deger, dogum vb.) ad kaydindan (foot-ad) tamamlanir
    const k = e.id && window.KMFOOT && window.KMFOOT[e.id];
    const kay = [e.ps].concat(e.diger || []).filter(Boolean);
    for (const x of kay) { const lig = String(x.tk || '').split('|')[0]; if (!lig) continue; if (!FAD[lig]) { fadYukle(lig); continue; } const v = FAD[lig][x.team + '|' + x.p[0]]; if (v) return k ? Object.assign({}, v, k) : v; }
    return k || {};
  };
  const yasHesap = b => { const d = b ? new Date(b + 'T12:00:00Z') : null; return d && !isNaN(d) ? Math.floor((Date.now() - d) / 315576e5) : null; };
  const degerYaz = v => { v = +v; if (!(v > 0)) return ''; if (v >= 1e6) { const m = v / 1e6; return '€' + (m >= 10 ? Math.round(m) : (Math.round(m * 10) / 10).toString().replace('.', ',')) + ' Mn'; } return '€' + Math.round(v / 1e3) + ' B'; };
  // ================= TRANSFERMARKT EK VERILERI (window.KMTM, data/tm; Kaggle CC0, 2025/26 sezonu sonuna kadar) =================
  // KMTM Promise doner; burada sonuc onbellege alinir ve gelince sayfa yeniden cizilir (ilk cizimde kart yoksa bos gecilir).
  const TMC = {};
  function tmV(anahtar, yap) {
    if (anahtar in TMC) return TMC[anahtar];
    TMC[anahtar] = undefined;
    try { Promise.resolve(yap()).then(v => { TMC[anahtar] = v || null; try { render(); } catch (e) { } }, () => { TMC[anahtar] = null; }); } catch (e) { TMC[anahtar] = null; }
    return undefined;
  }
  // Mac basi oyuncu istatistigi (live.px) yayinda details.json'dan ayrilir (tools/build-site.mjs -> data/fixtures/details-px.json).
  // Gereken sayfada bir kez yuklenir, KMX kayitlarina geri eklenir ve sayfa yeniden cizilir. Yerelde px zaten details.json'da.
  function pxHazir() {
    const X = window.KMX; if (!X || !X.at || !X.byKey) return;
    tmV('px:' + X.at, () => Object.values(X.byKey).some(e => e && e.live && e.live.px) ? null
      : fetch('data/fixtures/details-px.json').then(r => r.ok ? r.json() : null).then(j => {
        if (!j || !j.p) return null;
        Object.keys(j.p).forEach(k => { const e = X.byKey[k]; if (e && e.live && !e.live.px) e.live.px = j.p[k]; });
        X.ekv = (X.ekv || 0) + 1; // oyuncuIndeksi yenilensin
        return true;
      }).catch(() => null));
  }
  const TMKAY = '<p class="kmkay">Kaynak: Transfermarkt</p>';
  const binEur = v => degerYaz((+v || 0) * 1000);
  const ayYil = s => { const [y, m] = String(s || '').split('-'); return y ? new Date(Date.UTC(+y, (+m || 1) - 1, 1)).toLocaleDateString('tr-TR', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : ''; };
  const tarihTr = s => { const d = s ? new Date(s + 'T12:00:00Z') : null; return d && !isNaN(d) ? d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
  const SPTR = { 'Goalkeeper': 'Kaleci', 'Centre-Back': 'Stoper', 'Left-Back': 'Sol bek', 'Right-Back': 'Sağ bek', 'Defensive Midfield': 'Ön libero', 'Central Midfield': 'Merkez orta saha', 'Attacking Midfield': 'Ofansif orta saha', 'Left Midfield': 'Sol orta saha', 'Right Midfield': 'Sağ orta saha', 'Left Winger': 'Sol kanat', 'Right Winger': 'Sağ kanat', 'Centre-Forward': 'Santrfor', 'Second Striker': 'İkinci forvet' };
  function tmOyuncu(e) { const t = +kfOf(e).t; return t && window.KMTM ? tmV('p' + t, () => KMTM.player(t)) : null; }
  // ---- Transfermarkt kulup adi -> uygulama takim adi (logo, renk, baglanti icin) ----
  const TMSTOP = new Set(['fc', 'cf', 'rcd', 'ac', 'sc', 'sk', 'fk', 'as', 'ss', 'us', 'calcio', 'club', 'de', 'cfc', 'afc', 'ssc', 'sv', 'vfl', 'vfb', 'tsg', 'rc', 'cd', 'ud', 'sd', 'ca', 'ogc', 'losc', 'aj', 'bv', 'psv', 'kf', 'ks', 'nk', 'gnk', 'hnk', 'bk', 'if', 'aik', 'sl', 'jk', 'pae', 'gfc', 'krc', 'kv', 'kaa', 'rsc', 'royal', 'spor', 'kulubu', 'c', 'd', 'f', '1', '04', '05', '07', '09', '1846', '1899', '1900', '1907', '1909', '1910', '1913']);
  const tmTok = s => adN(s).filter(w => !TMSTOP.has(w) && !/^\d+$/.test(w));
  const TMADC = {};
  const tmLogoMap = () => tmV('clublogo', () => fetch('data/tm/clublogo.json').then(r => r.ok ? r.json() : null));
  const tmKulupAd = () => tmV('clubnames', () => fetch('data/tm/club-names.json').then(r => r.ok ? r.json() : null));
  function kulupLogo(ad, app) {
    if (app) return bd(app);
    const m = tmLogoMap(), id = m && m[ad];
    return id ? `<span class="bd kmkr-yb">${E(basH(ad || '?'))}<img class="tlg" src="${kmTakimLogo(id)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onload="(this.parentNode||this).classList.add('hl')" onerror="kmLogoYerelHata(this)||this.remove()"></span>` : `<span class="bd kmkr-yb">${E(basH(ad || '?'))}</span>`;
  }
  // Transfermarkt'in farkli yazdigi kulup adlari -> uygulamadaki ad (otomatik eslesmenin bulamadiklari)
  const TMALIAS = { 'Nottm Forest': 'N. Forest', 'Spurs': 'Tottenham', 'Sparta Prague': 'Sparta Praha', 'AC Sparta Prague': 'Sparta Praha', 'Fortuna Sittardia Combinatie': 'Fortuna Sittard', 'Oud-Heverlee Leuven': 'OH Leuven', 'H. Beer Sheva': 'Hapoel Beer-Sheva', 'Hapoel Beer Sheva': 'Hapoel Beer-Sheva', 'Union Saint-Gilloise': 'Union SG', 'Royale Union Saint-Gilloise': 'Union SG', 'Sint-Truiden': 'STVV', 'Sint-Truidense VV': 'STVV' };
  function tmAdApp(ad) {
    if (!ad) return null; if (ad in TMADC) return TMADC[ad];
    // resmi tam ad -> uygulamadaki kisa ad (Manchester City -> Man City): ayni kulup iki ayri takim gibi gorunmesin
    if (TMALIAS[ad]) return (TMADC[ad] = TMALIAS[ad]);
    if (TAM_KULUP[ad]) return (TMADC[ad] = ad);
    { const ters = Object.keys(TAM_KULUP).find(k => adN(TAM_KULUP[k]).join(' ') === adN(ad).join(' ')); if (ters) return (TMADC[ad] = ters); }
    { const m = tmLogoMap(), ids = tmV('idsjson', () => fetch('data/teams/ids.json').then(r => r.ok ? r.json() : null));
      if (m === undefined || ids === undefined) return null;
      const id = m && m[ad]; if (id && ids && ids.t) { const n = Object.keys(ids.t).find(k => +ids.t[k] === +id); if (n) return (TMADC[ad] = n); } }
    const tk = tmTok(ad); let bul = null;
    // kulubun API kimligi biliniyorsa baska kimlikli uygulama takimina eslenmez (Inter Miami CF -> Inter olmasin, 23 Kas 2026)
    const tmId = (() => { const m = tmLogoMap(); return m && m[ad] ? +m[ad] : 0; })();
    if (tk.length) {
      const adaylar = new Set(Object.keys(TM)); R.forEach(m => { adaylar.add(m.h); adaylar.add(m.a); });
      const ids = tmV('idsjson', () => fetch('data/teams/ids.json').then(r => r.ok ? r.json() : null)); if (ids && ids.t) Object.keys(ids.t).forEach(n => adaylar.add(n)); else if (ids === undefined) return null;
      const idOk = n => !(tmId && ids && ids.t && ids.t[n] && +ids.t[n] !== tmId);
      // TM adinda fazla sozcuk varsa (Inter Miami CF ~ Inter) tek sozcuklu uygulama adina yalnizca altyapi/yedek ekiyle eslenir
      const ekOk = w => /^(u|sub|s|y)?\d{2}$|^(ii|iii|b|c|yth|youth|jugend|jgd|reserves?|res|academy|primavera|juniors?)$/.test(w);
      const L = [...adaylar].filter(idOk).filter(n => { const u = tmTok(n); return u.length && ((u.every(w => tk.includes(w)) && (u.length > 1 || tk.every(w => u.includes(w) || ekOk(w)))) || tk.every(w => u.includes(w))); });
      // kisaltma: kelime kelime on ek (Man City ~ Manchester City, Nott'm ~ Nottingham)
      if (!L.length) [...adaylar].filter(idOk).forEach(n => { const u = tmTok(n); if (u.length && u.length === tk.length && u.every((w, i) => w.length >= 3 && (tk[i].startsWith(w) || w.startsWith(tk[i])))) L.push(n); });
      bul = L.sort((a, b) => (TM[b] ? 1 : 0) - (TM[a] ? 1 : 0) || a.length - b.length)[0] || null;
    }
    return (TMADC[ad] = bul);
  }
  const PALET = ['#4668D6', '#D63630', '#2f9e63', '#e3a21c', '#8e5bd6', '#1fa3b8', '#d6589a', '#7a8b99'];
  function kulupRenk(app, i) { try { const c = app && TC[app]; if (c) { const a = c[0], b = c[1]; const lum = h => { const x = String(h).replace('#', ''); const f = x.length === 3 ? x.split('').map(y => y + y).join('') : x; const [r, g, bb] = [0, 2, 4].map(j => parseInt(f.substr(j, 2), 16) || 0); return r * 0.3 + g * 0.59 + bb * 0.11; }; const l = lum(a); return (l < 45 || l > 225) && b && lum(b) >= 45 && lum(b) <= 225 ? b : (l > 225 ? '#9aa5b1' : a); } } catch (e) { } return PALET[i % PALET.length]; }
  // kulup zaman cizelgesi: transferlerden (eski -> yeni) donemler; kiralik: bedelsiz ve 18 ay icinde ayni kulube donus
  function kulupDonemleri(p, e) {
    const tr = (p.tr || []).slice().sort((a, b) => String(a[0]).localeCompare(String(b[0])));
    const D = [];
    if (tr.length) D.push({ ad: tr[0][1], bas: null, bit: tr[0][0] });
    tr.forEach((r, i) => {
      const donus = +r[3] === 0 && tr.slice(0, i).some(x => x[1] === r[2] && x[2] === r[1] && +x[3] === 0 && (Date.parse(r[0]) - Date.parse(x[0])) < 548 * 864e5);
      const geri = tr.slice(i + 1).find(x => x[1] === r[2] && x[2] === r[1]);
      const kiralik = +r[3] === 0 && geri && (Date.parse(geri[0]) - Date.parse(r[0])) < 548 * 864e5;
      const gencten = GENC.test(String(r[1]).replace(/\./g, ' '));
      D.push({ ad: r[2], bas: r[0], bit: tr[i + 1] ? tr[i + 1][0] : null, donus, not: donus ? 'Kiralıktan dönüş' : gencten ? '' : kiralik ? 'Kiralandı' : (+r[3] === 0 ? 'Bedelsiz Transfer' : '') });
    });
    // profesyonel kariyer: genclik/yedek takimlari cikar, art arda ayni kulup donemlerini birlestir
    // kulupsuz donem (Without Club vb.) gosterilmez
    for (let i = D.length - 1; i >= 0; i--) if (GENC.test(String(D[i].ad).replace(/\./g, ' ')) || KULUPSUZ.test(String(D[i].ad))) { if (KULUPSUZ.test(String(D[i].ad)) && D[i - 1] && !D[i - 1].bit) D[i - 1].bit = D[i].bit; D.splice(i, 1); }
    D.forEach(d => { d.app = tmAdApp(d.ad); });
    for (let i = D.length - 1; i > 0; i--) { const a = D[i - 1], b = D[i]; if ((a.app || a.ad) === (b.app || b.ad) && !b.not) { a.bit = b.bit; D.splice(i, 1); } }
    // guncel kulup (uygulama verisi): son donem degilse eklenir
    const son = D[D.length - 1];
    if (e && e.team && TM[e.team] && (!son || son.app !== e.team)) { if (son && !son.bit) son.bit = (new Date().getFullYear()) + '-06-30'; D.push({ ad: e.team, app: e.team, bas: son && son.bit && Date.parse(son.bit) > Date.parse(son.bas || 0) ? son.bit : null, bit: null, guncel: 1 }); }
    return D;
  }
  const GENC = /\b(u\s?\d{2}|yth|youth|jugend|primavera|juvenil|juv|reserves?|juniors?|academy|ii|b)\b/i;
  const KULUPSUZ = /without club|vereinslos|sin equipo|sans club|career break|retired|unknown|kul[uü]ps[uü]z/i;
  const kulupAn = (D, t) => { let k = D[0]; for (const d of D) { if (d.bas && Date.parse(d.bas) <= t) k = d; } return k; };
  // deger grafigi: kulup donemine gore renkli alan + cizgi, transfer noktalarinda kulup logosu, uzerine gelince deger
  function degerGrafik(p, e) {
    const v = p.v || [];
    const l = v.filter(x => x && x[0] && +x[1] > 0); if (l.length < 2) return '';
    const D = kulupDonemleri(p, e);
    const W = 1000, H = 220, P = 6, t = l.map(x => Date.UTC(+x[0].slice(0, 4), +x[0].slice(5, 7) - 1, 15)), mx = Math.max(...l.map(x => +x[1])) * 1.08;
    let T1 = t[t.length - 1];
    const X = tt => P + (tt - t[0]) / ((T1 - t[0]) || 1) * (W - 2 * P), Y = val => H - P - (val / mx) * (H - 2 * P);
    const nk = l.map((x, i) => { const d = kulupAn(D, t[i]); return { x: X(t[i]), y: Y(+x[1]), v: +x[1], t: t[i], d }; });
    // transfer verisi eskiyse (oyuncu sonra guncel kulube gitti): guncel kulup donemi transfer tarihinden bugune son bilinen degerle, kendi renginde
    { const gk = D[D.length - 1], sn = nk[nk.length - 1]; if (gk && sn && e && e.team && (gk.guncel || gk.app === e.team) && sn.d !== gk) { const t1 = Math.max(Date.now(), sn.t + 60 * 864e5), tb = gk.bas && Date.parse(gk.bas) > sn.t && Date.parse(gk.bas) < t1 ? Date.parse(gk.bas) : sn.t + (t1 - sn.t) / 2; T1 = t1; nk.forEach(n => { n.x = X(n.t); }); nk.push({ x: X(tb), y: sn.y, v: sn.v, t: tb, d: gk, ek: 1 }, { x: X(t1), y: sn.y, v: sn.v, t: t1, d: gk, ek: 1 }); } }
    // donemlere bol
    const parca = []; const kkk = d => d && (d.app || ((tmLogoMap() || {})[d.ad] ? 'L' + tmLogoMap()[d.ad] : d.ad)); nk.forEach(n => { const s = parca[parca.length - 1]; if (!s || kkk(s.d) !== kkk(n.d)) { if (s) s.n.push(n); parca.push({ d: n.d, n: [n] }); } else s.n.push(n); });
    const renkler = new Map(); let ri = 0; parca.forEach(s => { const k = s.d && (s.d.app || s.d.ad); if (!renkler.has(k)) renkler.set(k, kulupRenk(s.d && s.d.app, ri++)); s.r = renkler.get(k); });
    const yol = s => s.n.map((n, i) => `${i ? 'L' : 'M'}${n.x.toFixed(1)},${n.y.toFixed(1)}`).join(' ');
    const svg = parca.map(s => `<path d="${yol(s)} L${s.n[s.n.length - 1].x.toFixed(1)},${H - P} L${s.n[0].x.toFixed(1)},${H - P} Z" fill="${s.r}" fill-opacity=".22"/><path d="${yol(s)}" fill="none" stroke="${s.r}" stroke-width="2.4" vector-effect="non-scaling-stroke"/>`).join('');
    const y0 = new Date(t[0]).getUTCFullYear() + 1, y1 = new Date(T1).getUTCFullYear(), adim = Math.max(1, Math.ceil((y1 - y0 + 1) / (matchMedia('(max-width:600px)').matches ? 6 : 11))); // dar ekranda yil etiketleri cakismasin
    const xe = []; for (let y = y0; y <= y1; y += adim) xe.push(`<span style="left:${(X(Date.UTC(y, 0)) / W * 100).toFixed(2)}%">${y}</span>`);
    const ye = [0, 0.25, 0.5, 0.75, 1].map(f => `<span style="top:${(Y(mx / 1.08 * f) / H * 100).toFixed(2)}%">${E(f ? binEur(mx / 1.08 * f) : '€0')}</span>`);
    const logo = parca.map(s => { const own = s.n.filter(x => kkk(x.d) === kkk(s.d)), n = (own.length ? own : s.n).reduce((b, x) => x.y < b.y ? x : b, (own.length ? own : s.n)[0]); const a = s.d && (s.d.app || s.d.ad); return `<span class="kmdeg-lg" style="left:${(n.x / W * 100).toFixed(2)}%;top:${(n.y / H * 100).toFixed(2)}%">${kulupLogo(s.d && s.d.ad, s.d && s.d.app)}</span>`; }).join('');
    // ek noktalar (guncel kulup donemi) uzerine gelinince de secilir: tarih transfer ayi, deger son bilinen deger
    const tbAy = (nk.find(n => n.ek) || {}).t;
    const veri = nk.map(n => [+(n.x / W * 100).toFixed(2), +(n.y / H * 100).toFixed(2), n.v, new Date(n.ek ? tbAy : n.t).toISOString().slice(0, 7), (n.d && (n.d.app || n.d.ad)) || '', renkler.get(n.d && (n.d.app || n.d.ad)) || '#888']);
    const enY = l.reduce((b, x) => +x[1] > +b[1] ? x : b, l[0]), sonV = l[l.length - 1];
    return card('kmdeg', `<div class="kmdeg-u"><h3 class="kmb">Transfer değeri: ${E(binEur(sonV[1]))}</h3><small>En yüksek: ${E(binEur(enY[1]))} (${E(ayYil(enY[0]))})</small></div>
      <div class="kmdeg-w"><div class="kmdeg-y">${ye.join('')}</div><div class="kmdeg-a" data-kmdeg='${E(JSON.stringify(veri))}'><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${[0.25, 0.5, 0.75, 1].map(f => `<line x1="0" x2="${W}" y1="${Y(mx / 1.08 * f).toFixed(1)}" y2="${Y(mx / 1.08 * f).toFixed(1)}" class="kz"/>`).join('')}${svg}</svg>${logo}<i class="kmdeg-cz" hidden></i><div class="kmdeg-ip" hidden></div></div></div>
      <div class="kmdeg-x">${xe.join('')}</div>${TMKAY}`);
  }
  // Kariyer karti (FotMob): Kulup sekmesi (donemler, mac/gol) ve Sezon sekmesi (sezon sezon kulup, mac, gol, asist, puan)
  let KRS = 'k';
  function kariyerKarti(p, e) {
    const D = kulupDonemleri(p, e), st = (p.st || []).slice();
    const sezonKulup = y => kulupAn(D, Date.UTC(+y, 9, 1));
    const ps = e.ps && e.ps.p, sp = sezonPuani(e);
    const simdiY = (() => { const n = new Date(); return n.getUTCMonth() >= 6 ? n.getUTCFullYear() : n.getUTCFullYear() - 1; })();
    const cn = tmKulupAd() || {};
    const anahtar = d => d ? (d.app || adN(d.ad).join(' ')) : '';
    const donemBul = (ad, y) => { const app = tmAdApp(ad), k = app || adN(ad).join(' '); const t0 = Date.UTC(+y, 6, 1), t1 = Date.UTC(+y + 1, 5, 30);
      const L = D.filter(d => anahtar(d) === k); return L.find(d => (!d.bas || Date.parse(d.bas) <= t1) && (!d.bit || Date.parse(d.bit) >= t0)) || L[L.length - 1] || { ad, app }; };
    const sezonlar = st.filter(r => !(r[7] != null && cn[r[7]] && GENC.test(String(cn[r[7]]).replace(/\./g, ' ')))).map(r => ({ y: +r[0], d: r[7] != null && cn[r[7]] ? donemBul(cn[r[7]], r[0]) : sezonKulup(r[0]), m: r[1], g: r[2], a: r[3] }));
    if (ps && !sezonlar.some(s => s.y === simdiY)) sezonlar.push({ y: simdiY, d: D.slice().reverse().find(d => d.app === e.team) || { ad: e.team, app: e.team }, m: +ps[1] || 0, g: +ps[3] || 0, a: +ps[4] || 0, pu: sp && sp.o, simdi: 1 });
    // ayni sezon + ayni kulup satirlari (kaynakta bolunmus) toplanir
    for (let i = sezonlar.length - 1; i >= 0; i--) { const x = sezonlar[i], j = sezonlar.findIndex(y => y !== x && y.y === x.y && y.d === x.d); if (j >= 0 && j < i) { const y = sezonlar[j]; y.m = (+y.m || 0) + (+x.m || 0); y.g = (+y.g || 0) + (+x.g || 0); y.a = (+y.a || 0) + (+x.a || 0); sezonlar.splice(i, 1); } }
    sezonlar.sort((a, b) => b.y - a.y);
    // donem istatistigi: sezonun kulubu bu donemse toplanir
    D.forEach(d => { d.m = 0; d.g = 0; d.var = false; });
    sezonlar.forEach(s => { const d = s.d; if (d && D.includes(d)) { d.m += +s.m || 0; d.g += +s.g || 0; d.var = true; } else { const dd = D.find(x => x.app === (s.d && s.d.app)); if (dd) { dd.m += +s.m || 0; dd.g += +s.g || 0; dd.var = true; } } });
    const ar = s => s ? new Date(s + 'T12:00:00Z').toLocaleDateString('tr-TR', { month: 'short', year: 'numeric' }) : '';
    const lg = d => kulupLogo(d && d.ad, d && d.app);
    const adH = d => d && d.app ? `<b data-tm="${E(d.app)}">${E(kulupAd(d.app))}</b>` : `<b>${E((d && d.ad) || '?')}</b>`;
    const kul = D.slice().reverse().filter(d => (d.bas || d.bit || d.guncel) && !(d.donus && !d.var && d.bit && (Date.parse(d.bit) - Date.parse(d.bas)) < 120 * 864e5)).map(d => `<div class="kmkr-s"><span class="kmkr-l">${lg(d)}</span><div>${adH(d)}${d.not ? ` <em>(${E(d.not)})</em>` : ''}<small>${d.bas ? ar(d.bas) : (d.guncel ? `${simdiY}/${String(simdiY + 1).slice(2)}` : '')}${d.bas || d.guncel ? ' - ' : ''}${d.bit ? ar(d.bit) : 'şimdi'}</small></div><em class="kmkr-n">${d.var ? d.m : '–'}</em><em class="kmkr-n">${d.var ? d.g : '–'}</em></div>`).join('');
    const sez = sezonlar.map(s => `<div class="kmkr-s"><span class="kmkr-l">${lg(s.d)}</span><div>${adH(s.d)}<small>${s.y}/${s.y + 1}</small></div><em class="kmkr-n">${s.m ?? '–'}</em><em class="kmkr-n">${s.g ?? '–'}</em><em class="kmkr-n">${s.a ?? '–'}</em></div>`).join('');
    const ust = KRS === 'k' ? `<div class="kmkr-b"><span>Profesyonel kariyer</span><i title="Maç">${icon.mac}</i><i title="Gol">${icon.gol}</i></div>` : `<div class="kmkr-b s"><span>Profesyonel kariyer</span><i title="Maç">${icon.mac}</i><i title="Gol">${icon.gol}</i><i title="Asist">${icon.krampon}</i></div>`;
    return card('kmkr', `<h3 class="kmb">Kariyer</h3><div class="kmsek kmkr-t"><button data-kmkrs="k" class="${KRS === 'k' ? 'on' : ''}">Kulüp</button><button data-kmkrs="s" class="${KRS === 's' ? 'on' : ''}">Sezon</button></div>${ust}<div class="kmkr-ic ${KRS}">${KRS === 'k' ? kul : sez}</div>
      <p class="kmkay">Kaynak: Transfermarkt</p>`);
  }
  function tmOyuncuKartlari(e) {
    const p = tmOyuncu(e); if (!p) return { deg: '', sez: '', yan: '', bilgi: [] };
    const bilgi = [];
    if (p.cx) bilgi.push([tarihTr(p.cx), 'Sözleşme bitişi']);
    if (p.ic && +p.ic[0] > 0) bilgi.push([`${p.ic[0]} maç · ${p.ic[1] || 0} gol`, 'Milli takımda']);
    return { deg: degerGrafik(p, e), sez: '', yan: kariyerKarti(p, e), bilgi, sp: SPTR[p.sp] || p.sp || '' };
  }
  // deger grafigi: fare ya da parmakla (surukleyerek) kulup, tarih, deger; imlec parmagi kesintisiz izler
  const degGizle = haric => document.querySelectorAll('.kmdeg-a').forEach(x => { if (x !== haric) { const c = x.querySelector('.kmdeg-cz'), ip = x.querySelector('.kmdeg-ip'); if (c) c.hidden = true; if (ip) ip.hidden = true; } });
  function degGoster(a, clientX) {
    let L = a._kmL; if (!L) { try { L = a._kmL = JSON.parse(a.dataset.kmdeg); } catch (x) { return; } }
    const r = a.getBoundingClientRect(); if (!r.width) return;
    const px = Math.min(Math.max((clientX - r.left) / r.width * 100, L[0][0]), L[L.length - 1][0]);
    const n = L.reduce((b, x) => Math.abs(x[0] - px) < Math.abs(b[0] - px) ? x : b, L[0]);
    const cz = a.querySelector('.kmdeg-cz'), ip = a.querySelector('.kmdeg-ip');
    cz.hidden = false; cz.style.left = px + '%';
    ip.hidden = false;
    if (a._kmN !== n || !ip.innerHTML) { a._kmN = n; ip.innerHTML = `<span>${n[4] ? kulupLogo(n[4], (TM[n[4]] || R.some(m => m.h === n[4] || m.a === n[4])) ? n[4] : null) : ''}<b style="color:${n[5]}">${E(kulupAd(n[4]))}</b><small>${E(ayYil(n[3]))}</small></span><em style="background:${n[5]}">${E(binEur(n[2]))}</em>`; }
    // kutu grafigin (ve ekranin) disina tasmasin: genisligine gore piksel olarak sinirla
    { const w = r.width, iw = ip.offsetWidth, sol = Math.max(-r.left + 8, -40), sag = Math.min(window.innerWidth - r.left - 8, w + 40); let x = px / 100 * w; x = iw >= sag - sol ? (sol + sag) / 2 : Math.min(Math.max(x, sol + iw / 2), sag - iw / 2); ip.style.left = x + 'px'; }
  }
  // tarayici pointermove'u zaten kare basina birlestirir; dogrudan cizilir
  const degPlan = (a, x) => degGoster(a, x);
  document.addEventListener('mousemove', ev => {
    const a = ev.target.closest && ev.target.closest('[data-kmdeg]'); degGizle(a); if (a) degPlan(a, ev.clientX);
  });
  // dokunmatik: dokununca ve parmak surukledikce akar (dikey kaydirma serbest: touch-action pan-y)
  document.addEventListener('pointerdown', ev => {
    if (ev.pointerType === 'mouse') return;
    const a = ev.target.closest && ev.target.closest('[data-kmdeg]'); degGizle(a); if (!a) return;
    a._kmP = ev.pointerId; try { a.setPointerCapture(ev.pointerId); } catch (x) { } degPlan(a, ev.clientX);
  }, { passive: true });
  document.addEventListener('pointermove', ev => {
    if (ev.pointerType === 'mouse') return;
    const a = ev.target.closest && ev.target.closest('[data-kmdeg]'); if (a && a._kmP === ev.pointerId) degPlan(a, ev.clientX);
  }, { passive: true });
  const degBirak = ev => { const a = ev.target.closest && ev.target.closest('[data-kmdeg]'); if (a && a._kmP === ev.pointerId) a._kmP = null; };
  document.addEventListener('pointerup', degBirak, { passive: true });
  document.addEventListener('pointercancel', degBirak, { passive: true });
  // takim / milli takim bilgisi
  function tmTakimHarita() { return tmV('teammap', () => fetch('data/tm/teammap.json').then(r => r.ok ? r.json() : null)); }
  function tmKulup(n) {
    if (!window.KMTM) return null; const m = tmTakimHarita(); if (!m) return null;
    const k = Object.keys(m).find(x => x.endsWith('|' + n) && (!TM[n] || x.startsWith(TM[n].l + '|'))) || Object.keys(m).find(x => x.endsWith('|' + n)); if (!k) return null;
    const [lig] = k.split('|'); return tmV('c' + k, () => KMTM.club(lig, n));
  }
  function tmMilli(n) { return window.KMTM ? tmV('n' + n, () => KMTM.nation(n)) : null; }
  function tmTakimId(n) { const c = tmKulup(n); if (c && c.id) return c.id; const t = tmMilli(n); return t && t.id ? String(t.id) : null; }
  // dis kaynakli lig (window.KMLX, data/standings/<LIG>.json): Transfermarkt verisi yoksa stadyum ve teknik direktor
  function disKulup(n) {
    const l = TM[n] && TM[n].l, sd = l && window.KMLX && window.KMLX[l], r = sd && (sd.rows || []).find(x => x.n === n);
    return r && (r.st || r.co) ? { st: r.st, se: r.cap, co: r.co, dis: 1 } : null;
  }
  function takimBilgiKarti(n) {
    const c = tmKulup(n) || disKulup(n), t = c ? null : tmMilli(n), mv = c ? null : milliV(n); const s = [];
    const sr = (a, b) => b == null || b === '' ? '' : `<div class="kmsr"><span>${a}</span><b>${b}</b></div>`;
    if (c) s.push(sr('Stadyum', c.st ? E(c.st) + (c.se ? ` <small>${Number(c.se).toLocaleString(typeof LANG!=='undefined'&&LANG==='en'?LOCALE:'tr-TR')} kişi</small>` : '') : ''), sr('Yaş ortalaması', c.ag ? String(c.ag).replace('.', ',') : ''), sr('Yabancı oyuncu', c.fo != null ? '%' + String(c.fo).replace('.', ',') : ''), sr('Teknik direktör', (c.dis || c.cw) && c.co ? E(c.co) : ''), sr('Milli oyuncu', c.nt), sr('En sık diziliş', c.dz ? E(String(c.dz).replace(/\s*flat|\s*diamond/i, '')) : ''));
    else if (t || mv) {
      const T = t || {}, sq = (mv && mv.sq) || [], yl = sq.map(p => +p[2]).filter(x => x > 0), g = mv && milliG(mv);
      const ag = T.ag || (yl.length ? Math.round(yl.reduce((a, b) => a + b, 0) / yl.length * 10) / 10 : null);
      s.push(sr('FIFA sırası', T.rk ? T.rk + '.' : ''), sr('Kadro değeri', milliDeger(n, mv)), sr('Yaş ortalaması', ag ? String(ag).replace('.', ',') : ''), sr('Kadro', sq.length ? sq.length + ' oyuncu' : T.sz ? T.sz + ' oyuncu' : ''),
        sr('Teknik direktör', mv && mv.co && mv.co.n ? E(mv.co.n) : ''), sr('En sık diziliş', g && g.diz && g.diz[0] ? `${E(g.diz[0][0])} <small>(son 2 yıl, ${g.diz[0][1]} maç)</small>` : ''));
    }
    const h = s.join(''); return h ? card('kmtbil', `<h3 class="kmb">${c ? 'Kulüp bilgileri' : 'Milli takım bilgileri'}</h3>${h}${c && c.dis ? '' : c ? TMKAY : '<p class="kmkay">Kaynak: Transfermarkt (değer, FIFA sırası), API-Football (kadro, diziliş)</p>'}`) : '';
  }
  // karsilikli maclar (Transfermarkt): API'nin HH verisi yoksa
  const TMYAR = { GB1: 'Premier League', ES1: 'LaLiga', IT1: 'Serie A', L1: 'Bundesliga', FR1: 'Ligue 1', TR1: 'Süper Lig', NL1: 'Eredivisie', PO1: 'Liga Portugal', BE1: 'Jupiler Pro League', SC1: 'Scottish Premiership', SA1: 'Saudi Pro League', CL: 'Şampiyonlar Ligi', EL: 'Avrupa Ligi', UCOL: 'Konferans Ligi', ECLQ: 'Konferans Ligi eleme', CLQ: 'Şampiyonlar Ligi eleme', ELQ: 'Avrupa Ligi eleme', USC: 'Süper Kupa', TRP: 'Türkiye Kupası', FAC: 'FA Cup', CDR: 'Copa del Rey', CIT: 'Coppa Italia', DFB: 'DFB-Pokal', FRCH: 'Coupe de France' };
  function tmH2h(m) {
    if (!window.KMTM) return null; const a = tmTakimId(m.h), b = tmTakimId(m.a); if (!a || !b) return null;
    const l = tmV('h' + a + '-' + b, () => KMTM.h2h(a, b)); if (!Array.isArray(l) || !l.length) return null;
    return l.map(r => { const ev = +r[2] === 1; return { d: tarihTr(r[0]), c: TMYAR[r[1]] || r[1], h: ev ? m.h : m.a, a: ev ? m.a : m.h, x: ev ? +r[3] : +r[4], y: ev ? +r[4] : +r[3] }; });
  }
  // Kadro sekmesi (FotMob tablo): oyuncu, pozisyon, milli takim, forma, yas, mac/gol/asist; antrenor ustte
  const POSAD = { K: 'Kaleci', D: 'Defans', O: 'Orta saha', F: 'Forvet' };
  // kadro tablosu siralamasi (20 Kas 2026): varsayilan kaleci -> defans -> orta saha -> forvet; basliga dokununca o sutuna gore
  // (sayi: en coktan en aza, yazi: A-Z), ikinci dokunus tersine cevirir. Degeri olmayan oyuncular hep en altta.
  let KSRT = { k: '', d: 1 };
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-ksrt]'); if (!b) return;
    ev.preventDefault(); ev.stopPropagation();
    const k = b.dataset.ksrt;
    if (k === 'p') KSRT = KSRT.k === '' ? { k: 'p', d: -1 } : { k: '', d: 1 };
    else KSRT = KSRT.k === k ? { k, d: -KSRT.d } : { k, d: (k === 'o' || k === 'u') ? 1 : -1 };
    const y = window.scrollY; try { render(); window.scrollTo(0, y); } catch (e) { }
  }, true);
  function kadroTablosu(n) {
    { const v = milliV(n), h = v && milliKadro(n, v); if (h) return h; }
    const L = takimOyunculari(n);
    if (!L.length) return card('kmkdt', `<h3 class="kmb">Kadro</h3><p class="kmbos">Bu takım için oyuncu verisi yok.</p>`);
    const pos = e => (e.ps && e.ps.p[6]) || e.pos || '';
    const sira = { K: 0, D: 1, O: 2, F: 3, '': 4 };
    const ulke = e => kfOf(e).n || (e.milli && e.milli !== n ? e.milli : '') || (e.ps && e.ps.p[11]) || '';
    const forma = e => kfOf(e).no || (!e.milli || e.milli === n ? e.no : null) || (e.ps && +e.ps.p[7] > 0 ? e.ps.p[7] : null);
    const yas = e => yasHesap(kfOf(e).b) || e.a || (e.ps && +e.ps.p[10] > 0 && +e.ps.p[10] < 60 ? e.ps.p[10] : null);
    const sayi = v => { const x = parseFloat(v); return Number.isFinite(x) ? x : null; };
    const DEG = { o: e => e.n || null, u: e => ulke(e) || null, f: e => sayi(forma(e)), y: e => sayi(yas(e)), m: e => e.ps ? sayi(e.ps.p[1]) : null, g: e => e.ps ? sayi(e.ps.p[3]) : null, a: e => e.ps ? sayi(e.ps.p[4]) : null };
    const varsay = (a, b) => sira[pos(a)] - sira[pos(b)] || (+a.no || 99) - (+b.no || 99) || a.n.localeCompare(b.n, 'tr');
    const l = L.slice().sort((a, b) => {
      if (KSRT.k === 'p') return -varsay(a, b);
      const f = DEG[KSRT.k]; if (!f) return varsay(a, b);
      const x = f(a), y = f(b);
      if (x == null || y == null) return x == null && y == null ? varsay(a, b) : x == null ? 1 : -1;
      const c = typeof x === 'string' ? x.localeCompare(y, 'tr') : x - y;
      return (c * KSRT.d) || varsay(a, b);
    });
    const th = (k, t, cls) => { const on = KSRT.k === k || (k === 'p' && KSRT.k === ''), ok = !on ? '↕' : (k === 'p' ? (KSRT.k === '' ? '↓' : '↑') : KSRT.d < 0 ? '↓' : '↑'); return `<th${cls ? ` class="${cls}"` : ''}><button type="button" class="kmsrt${on ? ' on' : ''}" data-ksrt="${k}" title="Sırala">${t}<i>${ok}</i></button></th>`; };
    let hoca = ''; try { const X = window.KMX; let son = null; Object.values(X.byKey || {}).forEach(m => { const s = m.h === n ? 'h' : m.a === n ? 'a' : null; if (s && m.lu && m.lu[s] && m.lu[s].co && (!son || Date.parse(m.t) > son.t)) son = { t: Date.parse(m.t), co: m.lu[s].co }; }); hoca = (son && son.co) || xt(n).coach || (disKulup(n) || {}).co || (() => { const k = tmKulup(n); return k && (k.dis || k.cw) && k.co || ''; })(); } catch (e) { }
    const [ka, kb] = renk(n);
    const ulkeH = e => { const u = kfOf(e).n || (e.milli && e.milli !== n ? e.milli : '') || (e.ps && e.ps.p[11]) || ''; return u ? `<span class="kmuy" data-tm="${E(u)}">${bd(u)}<span>${E(u)}</span></span>` : '<span class="kmmut">–</span>'; };
    const sat = e => `<tr ${e.ps ? `data-pl="${E(e.key)}"` : `data-pn="${E(n + '|' + e.ad)}"`}><td class="kmkdt-o"><div class="kmkdt-w"><span class="kmav" style="--ka:${ka};--kb:${kb}"><i>${E(basH(e.n))}</i>${fotoImg(fotoUrl(n, { id: e.id, ph: e.ph, n: e.ad }))}</span><b>${E(e.n).replace(/-/g, "\u2011").replace(/\u00b4/g, "\u2019")}</b></div></td><td>${E(POSAD[pos(e)] || '–')}</td><td class="kmkdt-u">${ulkeH(e)}</td><td>${(() => { const k = kfOf(e).no || (!e.milli || e.milli === n ? e.no : null) || (e.ps && +e.ps.p[7] > 0 ? e.ps.p[7] : null); return k ? E(k) : '–'; })()}</td><td>${(() => { const y = yasHesap(kfOf(e).b) || e.a || (e.ps && +e.ps.p[10] > 0 && +e.ps.p[10] < 60 ? e.ps.p[10] : null); return y ? E(y) : '–'; })()}</td><td>${e.ps ? E(e.ps.p[1]) : '–'}</td><td>${e.ps ? E(e.ps.p[3]) : '–'}</td><td>${e.ps ? E(e.ps.p[4]) : '–'}</td></tr>`;
    return card('kmkdt', `<table class="kmkdt-t"><thead><tr>${th('o', 'Oyuncu', 'kmkdt-o')}${th('p', 'Pozisyon')}${th('u', 'Uyruk')}${th('f', 'Forma')}${th('y', 'Yaş')}${th('m', 'Maç')}${th('g', 'Gol')}${th('a', 'Asist')}</tr></thead><tbody>
      ${hoca && KSRT.k === '' ? `<tr class="kmkdt-h"><td class="kmkdt-o"><div class="kmkdt-w"><span class="kmav" style="--ka:${ka};--kb:${kb}"><i>${E(basH(hoca))}</i>${fotoImg(hocaFoto(n, hoca))}</span><b>${E(hoca)}</b></div></td><td>Antrenör</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>` : ''}${l.map(sat).join('')}</tbody></table>
      <p class="kmkay">Kaynak: Transfermarkt</p>`);
  }
  let MKS = 'gel', MKSn = '';
  const eskiTeamView = teamView;
  // arama sonucunda oyuncular: birlesik dizinden (tam ad, kisaltma, milli takim oyunculari dahil)
  function aramaOyuncu() {
    const q = String(Q || '').trim(); if (q.length < 3 || (QX && Q === QX) || String(QX || '').startsWith('@p:')) return;
    const l = oyuncuArama(q), app = document.getElementById('app'); if (!app) return;
    const eski = [...app.querySelectorAll('.box')].find(b => { const h = b.querySelector('h3'); return h && (b.classList.contains('kmoyara') || h.textContent.trim() === 'Oyuncular'); });
    if (!l.length) return;
    const h = '<div class="box kmoyara"><h3>Oyuncular</h3><div class="chips wrap">' + l.map(e => '<button ' + (e.ps ? 'data-pl="' + E(e.key) + '"' : 'data-pn="' + E(e.team + '|' + e.ad) + '"') + '>' + E(e.n) + ' · ' + E(e.team) + (e.milli && e.milli !== e.team ? ' · ' + E(e.milli) : '') + '</button>').join('') + '</div></div>';
    if (eski) eski.outerHTML = h; else app.insertAdjacentHTML('beforeend', h);
  }
  // oyuncu tiklamalari: hangi listeden gelirse gelsin ayni (birlesik) oyuncu sayfasi acilir
  window.addEventListener('click', ev => {
    const pxn = ev.target.closest && ev.target.closest('[data-pxn]');
    if (pxn) { if (window.kmPxTik && kmPxTik(pxn.dataset.pxn)) { ev.preventDefault(); ev.stopImmediatePropagation(); return; } try { const e = oyuncuBul(pxn.dataset.pxn); if (e && e.key && typeof plOpen === 'function') { ev.preventDefault(); ev.stopImmediatePropagation(); plOpen(e.key, e.n); } } catch (x) { } return; }
    const pn = ev.target.closest && ev.target.closest('[data-pn]'); if (!pn || typeof plOpen !== 'function') return;
    if (pn.closest('.kmpx')) { if (window.kmPxKapat) kmPxKapat(); }
    else if (pn.closest('.kmkadro') && window.kmPxTik && kmPxTik(pn.dataset.pn)) { ev.preventDefault(); ev.stopImmediatePropagation(); return; }
    try { const e = oyuncuBul(pn.dataset.pn); if (!e || !e.key) return; ev.preventDefault(); ev.stopImmediatePropagation(); plOpen(e.key, e.n); } catch (x) { }
  }, true);
  window.teamView = function () {
    if (QX && Q === QX && !QX.startsWith('@p:')) { const k = tkKanon(QX); if (k !== QX) { Q = QX = k; const q = document.getElementById('q'); if (q) q.value = k; } }
    if (MQ.matches && QX && QX.startsWith('@p:')) { const a = document.getElementById('app'); a.classList.remove('kmeskitv'); a.innerHTML = oyuncuSayfasi(QX.slice(3)); return; }
    const tek = QX && Q === QX && !QX.startsWith('@p:') && (typeof lgm !== 'function' || lgm(Q).length !== 1 || R.some(m => m.h === QX || m.a === QX));
    if (!MQ.matches || !tek) { eskiTeamView(); try { aramaOyuncu(); } catch (e) { } return; }
    const n = QX;
    if (TTn !== n) { TTn = n; TT = 'o'; }
    if (TY.n !== n) TY = { n, y: 0 };
    {
      document.getElementById('app').classList.remove('kmeskitv');
      const x = xt(n);
      let ic;
      if (TY.y) ic = takimGecmisSezon(n, TY.y);
      else if (TT === 't') ic = tabloKutusu(n) + takimGecmis(n) + `<div class="mside">${sezonKutusu(n)}</div>`;
      else if (TT === 'k') ic = kadroTablosu(n);
      else if (TT === 'm') ic = takimMaclarKarti(n) + `<div class="mside">${sonrakiKarsilastir(n)}${tahminKarnesi(R.filter(m => m.h === n || m.a === n), n, 'Bu takım için kayıtlı tahmin yok.')}</div>`;
      else if (TT === 'i') ic = oyuncuIstatSekmesi(n);
      else ic = `<div class="kmiki2">${formKutusu(n)}${sonrakiKutusu(n)}</div>` + tabloKutusu(n) + hocaKutusu(n) + takimApiSezon(n) + enCoklarKarti(n)
        + `<div class="mside">${takimNotlari(new Set([n]))}${ilk11Karti(n)}${maclarKutusu(n)}${takimBilgiKarti(n)}${takimKulupApi(n, !!(x.venue && x.venue.name))}${stadKarti(x.venue)}${sezonKutusu(n)}${takimGecmis(n)}</div>`;
      document.getElementById('app').innerHTML = takimBaslik(n) + ic;
    }
  };

  // ================= OYUNCU SAYFASI (FotMob duzeni, yalnizca temel bilgiler) =================
  // Veri: PS["lig|takim"].p (sezon toplamlari), PS[...].m (mac mac kayit), KMX.sq (davet listesi: yas, forma, foto).
  // Bilinmeyen alan gosterilmez; veri uydurulmaz.
  const MEVKI = { K: 'Kaleci', D: 'Defans', O: 'Orta saha', F: 'Forvet' };
  const nz = x => (typeof nzq === 'function' ? nzq(String(x || '')) : String(x || '').toLowerCase());
  // sitede biriken oyuncu toplamlari (veri oturumu): {at, done, p:{<id>|n:<takim>:<ad>: {n,tm,no,pos,ph,c:{<lig>:{m,min,rs,rn,g,a,...}}}}}
  let SEZ = null;
  // 1 Ara 2026 hiz: ana sayfa kullanmaz; ilk ekran acildiktan sonra iner (acilista bant genisligi yarismasin)
  (window.kmSonra || (f => setTimeout(f, 1500)))(() => {
    fetch('data/players/foot.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => { if (j) window.KMFOOT = j; }).catch(() => { });
    fetch('data/players/season.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => { if (j && j.p) { SEZ = j; try { render(); } catch (e) { } } }).catch(() => { });
  });
  function sezonKaydi(e, team) {
    if (!SEZ || !SEZ.p) return null;
    if (e.id && SEZ.p[e.id]) return SEZ.p[e.id];
    for (const n of [e.ad, e.n, ...(e.adlar || [])]) { const k = SEZ.p['n:' + team + ':' + n] || (e.milli && SEZ.p['n:' + e.milli + ':' + n]); if (k) return k; }
    return null;
  }
  // ---- birlesik oyuncu dizini: kulup istatistigi (PS) + API oyunculari (kadro listesi, resmi 11, mac verisi) ----
  // Ayni oyuncu tek kayitta: once API kimligi, sonra takim + soyad/ilk harf (tek eslesme sart). Tam ad: PS adi ya da mac olaylarindaki ad.
  let OYI = null;
  const APIMEV = { G: 'K', D: 'D', M: 'O', F: 'F' };
  function oyuncuIndeksi() {
    const X = window.KMX || {}, sqs = X.sq || {}, bk = X.byKey || {};
    const gecis = tmV('gecis', () => fetch('data/players/gecis.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null));
    const gz = new Set((gecis && gecis.gizle) || []);
    const gzL = [...gz].map(k => { const p = k.split('|'); return { t: p[1], n: p.slice(2).join('|') }; });
    const sig = (gecis === undefined ? 'g0' : 'g1') + (X.at || '') + '|' + (X.ekv || 0) + '|' + Object.keys(typeof PS !== 'undefined' ? PS : {}).length + '|' + Object.keys(sqs).length + '|' + Object.keys(bk).length + '|' + Object.keys(typeof LVD !== 'undefined' ? LVD : {}).length + '|' + (SEZ && SEZ.p ? Object.keys(SEZ.p).length : 0);
    if (OYI && OYI.sig === sig) return OYI;
    const L = [], grup = new Map(), kupa = c => ['CL', 'EL', 'ECL', 'UNL'].includes(c);
    (typeof plAll === 'function' ? plAll() : []).forEach(x => {
      const g = x.team + '|' + adN(x.p[0]).join(' ') + (x.p[10] ? '|' + x.p[10] : ''), o = grup.get(g); // ayni takimda ayni adli iki API oyuncusu ayri kayit
      if (!o) { const e = { key: x.k, n: x.p[0], ad: x.p[0], team: x.team, c: x.c, ps: x, id: x.p[10] || null }; grup.set(g, e); L.push(e); }
      else if (kupa(o.c) && !kupa(x.c)) { o.key = x.k; o.c = x.c; o.ps = x; }
    });
    // ayni tam ad (en az iki kelime) birden cok kulupte: sezon icinde transfer; en cok mac oynadigi kulup ana kayit
    // takim degistiren oyuncu (data/players/gecis.json "LIG|Takim|Ad"): eski takim kaydi gizli; yeni takim ana kayit, eski istatistik diger olarak kalir
    L.forEach(e => { e.gizli = gz.has(e.ps.c + '|' + e.ps.team + '|' + e.ps.p[0]); });
    { const ta = new Map(); L.forEach(e => { if (e.id) return; /* API kimligi olan kayit (data/players/api.json) adla birlestirilmez: ayni ad farkli oyuncu olabilir; transfer ay listesinden */ const k = adN(e.n).join(' '); if (k.split(' ').length >= 2 || gz.size) (ta.get(k) || ta.set(k, []).get(k)).push(e); });
      ta.forEach(l => { if (l.length < 2) return; if (adN(l[0].n).length < 2) { const vis = l.filter(x => !x.gizli); l.filter(x => x.gizli).forEach(h => { const c = vis.filter(v => v.ps.p[6] === h.ps.p[6]); const t = c.length === 1 ? c[0] : (vis.length === 1 ? vis[0] : null); if (t) (t.diger = t.diger || []).push(h.ps); }); return; } l.sort((x, y) => (x.gizli ? 1 : 0) - (y.gizli ? 1 : 0) || (+y.ps.p[1] || 0) - (+x.ps.p[1] || 0)); const ana = l[0]; ana.diger = l.slice(1).map(x => x.ps); l.slice(1).forEach(x => { const i = L.indexOf(x); if (i >= 0) L.splice(i, 1); }); }); }
    for (let i = L.length - 1; i >= 0; i--) if (L[i].gizli) L.splice(i, 1);
    const psTakim = new Set(L.map(e => e.team).concat(L.flatMap(e => (e.diger || []).map(x => x.team))));
    const soy = {}; L.forEach(e => { const t = adN(e.n); const s = t[t.length - 1]; (soy[s] = soy[s] || []).push(e); });
    // API oyunculari
    // 29 Kas 2026: api.find dogrusal aramasi (~15 bin kayit, O(n^2)) ilk aramada sayfayi saniyelerce donduruyordu;
    // ayni sonuc (ilk eslesen kayit) kimlik ve takim dizinleriyle bulunur.
    const api = [], apiId = new Map(), apiTm = new Map();
    const idYaz = (o, id) => { o.id = id; if (id) { const v = apiId.get(id); if (!v || v._i > o._i) apiId.set(id, o); } };
    const ekle = (team, p, pos, yas) => {
      if (!p || !p.n || !team) return;
      let o = p.id ? apiId.get(p.id) || null : null;
      const tl = apiTm.get(team);
      if (tl) for (const q of tl) { if (o && q._i > o._i) break; if (ayniAd(q.n, p.n)) { o = q; break; } }
      if (!o) { o = { team, n: p.n, _i: api.length, id: null }; api.push(o); (tl || apiTm.set(team, []).get(team)).push(o); }
      if (!o.id && p.id) idYaz(o, p.id); o.ph = o.ph || p.ph || null; o.no = o.no || p.no || null; o.a = o.a || (yas ? p.a : null) || null; o.pos = o.pos || pos || null;
    };
    Object.values(sqs).forEach(s => (s && s.p || []).forEach(p => ekle(s.n, p, p.p, 1)));
    pxHazir(); Object.values(bk).forEach(e => { if (!e) return; ['h', 'a'].forEach(s => {
      const tm = e[s], r = e.luRaw && e.luRaw[s];
      if (r) [...(r.xi || []), ...(r.bn || [])].forEach(p => ekle(tm, p, APIMEV[p.pos]));
      ((e.live && e.live.px && e.live.px[s]) || []).forEach(p => ekle(tm, p, APIMEV[p.pos]));
    }); });
    // kalici kimlikler: eski maclar veriden dusunce foto kaybolmasin (season.json + bu cihazda daha once gorulenler)
    if (SEZ && SEZ.p) Object.entries(SEZ.p).forEach(([k, v]) => { if (v && v.tm && /^\d+$/.test(k)) ekle(v.tm, { id: +k, n: v.n, ph: v.ph, no: v.no }, APIMEV[v.pos] || v.pos); });
    try {
      const PK = 'kmPlIds', bel = JSON.parse(localStorage.getItem(PK) || '{}'); let deg = false;
      api.forEach(o => { const k = o.team + '|' + o.n; if (o.id) { if (bel[k] !== o.id) { bel[k] = o.id; deg = true; } } else if (bel[k]) idYaz(o, bel[k]); });
      Object.entries(bel).forEach(([k, id]) => { const i = k.indexOf('|'), tm = k.slice(0, i), n = k.slice(i + 1); if (!apiId.has(id)) ekle(tm, { id, n }); });
      if (deg) localStorage.setItem(PK, JSON.stringify(bel));
    } catch (x) { }
    // mac olaylarindaki tam adlar (takima gore)
    const evAd = {};
    try { Object.entries(LVD).forEach(([k, v]) => { const [, h, a] = k.split('|'); (v && v.ev || []).forEach(ev => { const tm = ev.s === 'a' ? a : ev.s === 'h' ? h : null; if (tm) [ev.a, ev.b].forEach(n => { if (n) (evAd[tm] = evAd[tm] || new Set()).add(n); }); }); }); } catch (e) { }
    const evAdL = {}; Object.keys(evAd).forEach(tm => { evAdL[tm] = [...evAd[tm]].filter(x => !/\./.test(x) && adN(x).length > 1); });
    const tamAd = (tm, n) => { const c = (evAdL[tm] || []).filter(x => ayniAd(x, n)); return c.length === 1 ? c[0] : null; };
    const idM = new Map(); L.forEach(e => { if (e.id && !idM.has(e.id)) idM.set(e.id, e); });
    api.forEach(o => {
      const t = adN(o.n), s = t[t.length - 1], tam = tamAd(o.team, o.n);
      const kulupBag = psTakim.has(o.team) || !!TM[o.team];
      const idE = o.id && idM.has(o.id) ? [idM.get(o.id)] : [];
      let ad = idE.length ? idE : (soy[s] || []).filter(e => ayniAd(e.n, o.n) && (!kulupBag || e.team === o.team) && !(e.id && o.id && e.id !== o.id && !(+o.no > 0 && e.ps && +e.ps.p[7] === +o.no))); // 15 Ara 2026: API ayni oyuncuya iki kimlik verebiliyor; ayni ad + ayni forma no ise tek oyuncu
      if (ad.length > 1 && tam) ad = ad.filter(e => adN(e.n).join(' ') === adN(tam).join(' '));
      if (ad.length === 1) {
        const e = ad[0];
        if (kulupBag) { e.id = e.id || o.id; e.ph = e.ph || o.ph; e.no = e.no || o.no; e.a = e.a || o.a; e.pos = e.pos || o.pos; }
        else { e.milli = o.team; e.milliNo = o.no; e.id = e.id || o.id; e.ph = e.ph || o.ph; e.a = e.a || o.a; e.pos = e.pos || o.pos; }
        (e.adlar = e.adlar || []).push(o.n);
      } else {
        if (gzL.some(g => g.t === o.team && ayniAd(g.n, o.n))) return; // eski takimdaki (gecis.json) oyuncu
        L.push({ key: o.team + '|' + o.n, n: tam || o.n, ad: o.n, adlar: [o.n], team: o.team, milli: kulupBag ? null : o.team, milliNo: kulupBag ? null : o.no, id: o.id, ph: o.ph, no: kulupBag ? o.no : null, a: o.a, pos: o.pos });
      }
    });
    OYI = { sig, L };
    return OYI;
  }
  function oyuncuBul(v) {
    const L = oyuncuIndeksi().L;
    if (String(v).includes('#')) {
      const e = L.find(x => x.key === v || (x.diger || []).some(d => d.k === v)); if (e) return e;
      const x = (typeof plAll === 'function' ? plAll() : []).find(y => y.k === v);
      if (x) return L.find(y => y.ps && y.team === x.team && ayniAd(y.n, x.p[0])) || { key: v, n: x.p[0], ad: x.p[0], team: x.team, c: x.c, ps: x };
    }
    const a = String(v).split('|'), t = a[0], n = a.slice(1).join('|');
    const uy = x => x.team === t || x.milli === t;
    return L.find(x => uy(x) && (x.ad === n || x.n === n || (x.adlar || []).includes(n))) || L.find(x => uy(x) && ayniAd(x.n, n)) || { key: v, n, ad: n, team: t };
  }
  // API mac verisindeki (details.json live.px) maclari: milli takim + PS'te olmayan kulup maclari
  const AYK = { oca: 0, sub: 1, şub: 1, mar: 2, nis: 3, may: 4, haz: 5, tem: 6, agu: 7, ağu: 7, eyl: 8, eki: 9, kas: 10, ara: 11 };
  const psTarih = d => { const m = String(d || '').trim().split(/\s+/); if (m.length < 2) return 0; const ay = AYK[m[1].toLowerCase().slice(0, 3)]; if (ay == null) return 0; const n = new Date(); let y = n.getFullYear(); if (ay > n.getMonth() + 1) y--; return Date.UTC(y, ay, +m[0]); };
  // mac tablosu: yarisma sekmeleri (yan yana kutular)
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-kmmt]'); if (!b) return; const c = b.closest('.kmpmc'); if (!c) return;
    c.querySelectorAll('[data-kmmt]').forEach(x => x.classList.toggle('on', x === b));
    c.querySelectorAll('.kmmg').forEach((g, i) => { g.hidden = i !== +b.dataset.kmmt; });
  });
  // mac tablosu sayfalama (her yarisma tablosu 10 mac)
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('[data-kmpg]'); if (!b) return; const w = b.closest('.kmmg'); if (!w) return;
    const pg = +w.dataset.pg || 1, p = Math.max(0, Math.min(pg - 1, (+w.dataset.p || 0) + (+b.dataset.kmpg)));
    w.dataset.p = p; w.querySelectorAll('tbody tr').forEach((r, i) => { r.hidden = !(i >= p * 10 && i < p * 10 + 10); });
    const n = w.querySelector('.kmmn b'); if (n) n.textContent = (p + 1) + '/' + pg;
    const bs = w.querySelectorAll('[data-kmpg]'); bs[0].disabled = p === 0; bs[1].disabled = p >= pg - 1;
  });
  function apiMaclari(e, ps) {
    pxHazir(); const X = window.KMX, out = []; if (!X || !X.byKey) return out;
    Object.values(X.byKey).forEach(m => {
      if (!m || !m.live || !m.live.px) return;
      ['h', 'a'].forEach(s => {
        const tm = m[s]; if (tm !== e.milli && tm !== e.team) return;
        const p = (m.live.px[s] || []).find(q => (e.id && q.id === e.id) || ayniAd(q.n, e.ad) || ayniAd(q.n, e.n)); if (!p) return;
        const t = Date.parse(m.t) || 0, rakip = s === 'h' ? m.a : m.h, g = m.live.g || [];
        if (ps.some(r => r.t && Math.abs(r.t - t) < 2 * 864e5 && r.rakip === rakip)) return;
        const bas = m.luRaw && m.luRaw[s] && (m.luRaw[s].xi || []).some(q => (p.id && q.id === p.id) || ayniAd(q.n, p.n));
        const gf = s === 'h' ? g[0] : g[1], ga = s === 'h' ? g[1] : g[0];
        out.push({ t, d: new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }), c: ligAd(m.c), rakip, ev: s === 'h', skor: g.length ? g[0] + ' - ' + g[1] : '', r: g.length ? (gf > ga ? 'G' : gf < ga ? 'M' : 'B') : '', dk: p.min, dur: bas ? 'İlk 11' : 'Yedek', g: p.g || 0, a: p.a || 0, y: p.y || 0, pu: p.r, bilinmez: false });
      });
    });
    return out;
  }
  // mac mac: oyuncunun dakikasi, gol, asist, kart (yalnizca kaynakta olanlar)
  const tkSoz = x => nz(x).replace(/[^a-z0-9çğıöşüäéñ ]/g, ' ').split(' ').filter(w => w && !['fc', 'sc', 'cf', 'ac', 'afc', 'sk', 'fk', 'cd', 'sv'].includes(w));
  function ayniTk(a, b) { if (a === b) return true; const x = tkSoz(a), y = tkSoz(b); return x.length > 0 && x.length === y.length && x.every((w, i) => w.startsWith(y[i]) || y[i].startsWith(w)); }
  function oyuncuMaclari(o) {
    const is = x => (typeof plMt === 'function' ? plMt(o.nm, x) : nz(x) === nz(o.nm));
    const kay = [[o.t, o.team]].concat(((o.e && o.e.diger) || []).map(d => [PS[d.tk] || {}, d.team]));
    const ps = kay.flatMap(([T, takim], ki) => ((T && T.m) || []).map(m => {
      const sk = String(m.t || '').match(/^(.*) (\d+)-(\d+) (.*)$/);
      // takim adi kayitta farkli yazilabilir (Man City / Manchester City): ayni takim sayilir, rakip diger taraf olur
      const ev = sk ? (sk[1] === takim || (!ayniTk(sk[4], takim) && ayniTk(sk[1], takim))) : true, rakip = sk ? (ev ? sk[4] : sk[1]) : (m.t || '');
      const skor = sk ? sk[2] + ' - ' + sk[3] : '';
      const ux = (m.x || []).some(is), ui = (m.u || []).find(u => is(u[0])), uo = (m.u || []).find(u => is(u[1]));
      let dk = null, dur = '';
      if ((m.x || []).length) {
        if (ux) { dur = 'İlk 11'; dk = uo ? Math.min(90, +uo[2]) : (m.uc ? 90 : null); }
        else if (ui) { dur = 'Yedek'; dk = Math.max(1, 90 - (+ui[2] || 0)); }
        else if (m.uc) dur = 'Oynamadı';
      } else if (ui) { dur = 'Yedek'; dk = Math.max(1, 90 - (+ui[2] || 0)); }
      const g = (m.g || []).filter(x => is(x[0])).length, a = (m.g || []).filter(x => x[2] && is(x[2])).length, y = (m.y || []).filter(x => is(x[0])).length;
      return { t: psTarih(m.d), d: m.d, c: m.c, rakip, ev, skor, r: m.r, dk, dur, g, a, y, bilinmez: !(m.x || []).length && !ui && !g && !a && !y, ki };
    }).filter(r => !r.ki || (!r.bilinmez && r.dur !== 'Oynamadı')));
    // maci mac ayrinti dosyasi (data/players/mlog.json, Sofascore; API ucretsiz planda gecmis maclari vermiyor): yalniz verisi bilinmeyen satirlar, rakip + skor ayniysa ve oyuncu o maci kadrosunda bulunuyorsa doldurulur
    // 26 Kas 2026: oyuncu istatistigi yalnizca API-Football; Sofascore (mlog) kullanilmaz
    { const ML = null;
      if (ML && ML.t) ps.forEach(r => {
        const L = ML.t[kay[r.ki || 0][1]]; if (!L) return;
        const e = L.find(x => x.s === r.skor && ayniTk(x.r, r.rakip)); if (!e) return;
        if (!r.t) r.t = e.t; // tarih: maci kaydindaki baslama saati (siralama icin)
        if (!(r.bilinmez || r.dk == null)) return;
        const q = e.p.find(x => is(x[0]));
        const xk = !q && e.x && Object.keys(e.x).find(k => is(k)); // kaynaktaki eksik oyuncu listesi: sakat / cezali
        if (xk) { r.dur = e.x[xk]; r.dk = null; r.g = 0; r.a = 0; r.y = 0; r.pu = undefined; r.bilinmez = false; r.ml = 1; return; }
        if (!q) { // kadro listesi tam (21) ve oyuncu baska bir maci listesinde bulunuyorsa (ad eslesmesi calisiyor) bu macta kadroda degil
          if (e.p.length >= 21 && L.some(x => x.p.some(y => is(y[0])))) { r.dur = 'Kadroda yok'; r.dk = null; r.g = 0; r.a = 0; r.y = 0; r.pu = undefined; r.bilinmez = false; r.ml = 1; }
          return; }
        const oynadi = q[2] != null;
        r.dur = q[1] === 'E' ? 'İlk 11' : oynadi ? 'Yedek' : 'Oynamadı'; r.dk = oynadi ? q[2] : null;
        r.g = q[3] || 0; r.a = q[4] || 0; r.y = q[5] || 0; r.pu = q[7] != null ? q[7] : undefined; r.bilinmez = false; r.ml = 1;
      });
      // sezon basindan beri: uygulamada satiri olmayan maclar, oyuncu oynadiysa eklenir (hafta sirasiyla, tarih yazilmaz)
      if (ML && ML.t) { const L = ML.t[o.team]; if (L) [...L].reverse().forEach(e => {
        if (ps.some(r => !r.ki && r.skor === e.s && ayniTk(r.rakip, e.r))) return;
        const q = e.p.find(x => is(x[0])); if (!q || q[2] == null) return;
        const [x, y] = e.s.split(' - ').map(Number), gf = e.ev ? x : y, ga = e.ev ? y : x;
        ps.push({ t: e.t || 0, d: e.c === 'CL' ? e.d : e.w + '. hafta', c: e.c === 'CL' ? 'Şampiyonlar Ligi' : 'Süper Lig', rakip: e.r, ev: !!e.ev, skor: e.s, r: gf > ga ? 'G' : gf < ga ? 'M' : 'B', dk: q[2], dur: q[1] === 'E' ? 'İlk 11' : 'Yedek', g: q[3] || 0, a: q[4] || 0, y: q[5] || 0, pu: q[7] != null ? q[7] : undefined, bilinmez: false, ki: 0, ml: 1 });
      }); }
    }
    return ps.concat(apiMaclari(o.e, ps)).sort((x, y) => (y.t || 0) - (x.t || 0));
  }
  // oyuncu: takimin guncel sezondaki tum bitmis maclari (takim dizini); oyuncu verisi olmayanlar "–", tahminli maclar tiklanabilir
  function oyuncuTumMaclar(o, ml) {
    const id = o.team ? takimId(o.team) : null, j = id ? takimIdx(o.team) : null;
    const ix = ((j && j.m) || []).filter(x => +x[2] === APIS && BITTI.has(x[7]) && x[5] != null);
    if (!ix.length) return ml;
    const kul = new Set(), out = ml.slice(), tt = j.t || {};
    const rBul = (x, t) => (typeof R !== 'undefined' ? R : []).find(m => Math.abs(+new Date(m.t) - t) < 2 * 864e5 && takimId(m.h) === +x[3] && takimId(m.a) === +x[4]);
    ix.forEach(x => {
      const ev = +x[3] === id, rk = tt[ev ? x[4] : x[3]] || '', skor = x[5] + ' - ' + x[6], t = Date.parse(x[0]), rm = rBul(x, t), kmm = rm ? key(rm) : '';
      const k = ml.findIndex((m, i) => !kul.has(i) && !m.ki && m.skor === skor && ayniTk(m.rakip, rk));
      if (k >= 0) { kul.add(k); out[k] = Object.assign({}, ml[k], { c: yarAd(x[1]), t: ml[k].t || t, kmm }); return; }
      const gf = +(ev ? x[5] : x[6]), ga = +(ev ? x[6] : x[5]), tr = turAd(x[8]);
      out.push({ t, d: /Hafta$/.test(tr) ? tr.replace('Hafta', 'hafta') : kisaTarih(t), c: yarAd(x[1]), rakip: rk, ev, skor, r: gf > ga ? 'G' : gf < ga ? 'M' : 'B', dk: null, dur: '', g: 0, a: 0, y: 0, bilinmez: true, ki: 0, kmm });
    });
    return out.sort((x, y) => (y.t || 0) - (x.t || 0));
  }
  // API mac mac kaydi (data/api/oyuncu/<takimId>.json, tools/player-matches.mjs; tum sezon, kulup + milli takim).
  // Tablodaki satirlar (tarih +-36 sa ve skor ayni) doldurulur; kayitta olup tabloda olmayan, oynadigi maclar eklenir.
  // Takimin macinda oyuncunun satiri yoksa (oyuncu o takimda en az bir mac oynamissa) "Oynamadı". Doner: yarisma toplamlari.
  function oyuncuPmUygula(e, team, milliAd, ml) {
    const top = [];
    if (!e || !e.id) return top;
    const ids = [[takimId(team), 0], [milliAd ? takimId(milliAd) : null, 1]].filter((x, i, a) => x[0] && a.findIndex(y => y[0] === x[0]) === i);
    ids.forEach(([tid, milli]) => {
      const j = apiJ('oyuncu/' + tid + '.json'); if (!j || !j.m || !j.p) return;
      const q = j.p[e.id]; if (!q) return;
      const by = new Map(q[1].map(r => [String(r[0]), r]));
      Object.entries(j.m).sort((x, y) => String(y[1][1]).localeCompare(String(x[1][1]))).forEach(([fid, b]) => {
        const r = by.get(fid), t = Date.parse(b[1]), skor = b[4] + ' - ' + b[5];
        const k = ml.findIndex(m => !m.apm && m.skor === skor && m.t && Math.abs(m.t - t) < 36 * 3600e3);
        const dol = (m) => {
          if (r) Object.assign(m, { dk: r[1], dur: r[12] === 1 ? 'Yedek' : r[12] === 0 ? 'İlk 11' : (m.dur && m.dur !== 'Oynamadı' ? m.dur : ''), g: r[3] || 0, a: r[4] || 0, y: r[5] || 0, pu: r[2] != null ? r[2] : undefined, bilinmez: false, apm: 1 });
          else if (m.bilinmez || m.dk == null) Object.assign(m, { dk: null, dur: m.dur && m.dur !== '' ? m.dur : 'Oynamadı', g: 0, a: 0, y: 0, pu: undefined, bilinmez: false, apm: 1 });
        };
        if (k >= 0) { const m = ml[k] = Object.assign({}, ml[k]); dol(m); if (!m.t) m.t = t; }
        else if (r) {
          const ev = +b[2] === +tid, rk = (j.t || {})[ev ? b[3] : b[2]] || '', gf = +(ev ? b[4] : b[5]), ga = +(ev ? b[5] : b[4]), tr = turAd(b[6]);
          const m = { t, d: /Hafta$/.test(tr) ? tr.replace('Hafta', 'hafta') : kisaTarih(t), c: yarAd(b[0]), rakip: tkKanon(rk), ev, skor, r: gf > ga ? 'G' : gf < ga ? 'M' : 'B', ki: 0 };
          dol(m); ml.push(m);
        }
      });
      // yarisma toplamlari (yalniz oynadigi maclar)
      const C = {};
      q[1].forEach(r => { const b = j.m[r[0]]; if (!b) return; const v = C[b[0]] || (C[b[0]] = { c: b[0], milli, m: 0, min: 0, g: 0, a: 0, y: 0, r: 0, sh: 0, kp: 0, tk: 0, sv: 0, rs: 0, rn: 0 });
        v.m++; v.min += +r[1] || 0; v.g += +r[3] || 0; v.a += +r[4] || 0; v.y += +r[5] || 0; v.r += +r[6] || 0; v.sh += +r[7] || 0; v.kp += +r[9] || 0; v.tk += +r[10] || 0; v.sv += +r[11] || 0; if (r[2] > 0) { v.rs += +r[2]; v.rn++; } });
      Object.values(C).sort((x, y) => y.m - x.m).forEach(v => top.push(v));
    });
    ml.sort((x, y) => (y.t || 0) - (x.t || 0));
    return top;
  }
  function oyuncuVeri(v) {
    const e = oyuncuBul(v), x = e.ps;
    const p = x ? x.p : null, c = x ? x.c : (e.c || ''), team = e.team;
    const t = (x && typeof PS !== 'undefined' && PS[x.tk]) || {};
    return { e, p, team, nm: e.n, c, t };
  }
  // kulubun resmi tam adi (uygulamadaki kisa adlar icin); listede olmayan ad aynen kalir
  const TAM_KULUP = { 'Man City': 'Manchester City', 'Man United': 'Manchester United', 'N. Forest': 'Nottingham Forest', 'C. Palace': 'Crystal Palace', 'Leeds': 'Leeds United', 'Newcastle': 'Newcastle United', 'Brighton': 'Brighton & Hove Albion', 'West Ham': 'West Ham United', 'Wolves': 'Wolverhampton', 'Tottenham': 'Tottenham Hotspur', 'Leicester': 'Leicester City', 'Ipswich': 'Ipswich Town', 'PSG': 'Paris Saint-Germain', 'Milan': 'AC Milan', 'Leverkusen': 'Bayer Leverkusen', 'M’gladbach': 'Borussia Mönchengladbach', 'Dortmund': 'Borussia Dortmund', 'Bayern': 'Bayern Münih', 'Leipzig': 'RB Leipzig', 'Frankfurt': 'Eintracht Frankfurt', 'Celta': 'Celta Vigo', 'Betis': 'Real Betis', 'Athletic': 'Athletic Bilbao', 'Sporting': 'Sporting CP', 'PSV': 'PSV Eindhoven', 'Dundee Utd': 'Dundee United', 'Hull': 'Hull City', 'Coventry': 'Coventry City', 'Mainz': 'Mainz 05', 'Schalke': 'Schalke 04', 'Köln': '1. FC Köln', 'Hamburg': 'Hamburger SV', 'Union SG': 'Union Saint-Gilloise', 'STVV': 'Sint-Truiden', 'Rayo': 'Rayo Vallecano', 'Atletico Madrid': 'Atlético Madrid', 'Alaves': 'Alavés', 'Malaga': 'Málaga', 'Shakhtar': 'Shakhtar Donetsk', 'Guimarães': 'Vitória Guimarães', 'Atletico MG': 'Atlético Mineiro', 'Vasco DA Gama': 'Vasco da Gama' };
  // gosterim: tam ad; dar yerde yaygin kisaltma (desktop.js tamAdUygula). Veri anahtarlari kisa adla kalir.
  const DAR_KULUP = { 'Man United': 'Man Utd', 'Atletico Madrid': 'Atlético', 'Brighton': 'Brighton', 'Union SG': 'Union SG', 'Vasco DA Gama': 'Vasco' };
  window.KMTAM = TAM_KULUP; window.KMDAR = DAR_KULUP;
  const kulupAd = n => TAM_KULUP[n] || n;
  function oyuncuSayfasi(v) {
    const o = oyuncuVeri(v), e = o.e, p = o.p, [r1] = renk(o.team);
    const posK = (p && p[6]) || e.pos || '', mev = MEVKI[posK] || '';
    const foto = fotoUrl(o.team, { id: e.id, ph: e.ph, n: e.ad });
    const geri = (typeof NAVS !== 'undefined' && NAVS.length) ? `<button class="kmgeri" data-kmpgeri="1">${ic.geri}<span>Geri</span></button>` : '';
    const bas = `<div class="kmc kmph"><div class="kmph-u" style="--tr:${E(r1)}">${geri}
        <div class="kmph-f${foto ? '' : ' yok'}"><span>${E(basH(o.nm))}</span>${fotoImg(foto)}</div>
        <div><h2>${E(o.nm)}</h2>${o.team ? `<a class="kmph-t" data-tm="${E(o.team)}">${bd(o.team)}<span>${E(kulupAd(o.team))}</span></a>` : ''}</div></div>`;
    const bilgi = [];
    // kisisel bilgi: yalnizca kaynakta olan alanlar (boy/dogum/ayak data/players/bio.json -> window.KMBIO, oyuncu kimligine gore)
    const bio = (e.id && window.KMBIO && (window.KMBIO.p || window.KMBIO)[e.id]) || {};
    // kulup forma numarasi (PS p[7]; 0 = kaynakta yok), yoksa kulup kadrosundan
    // bio.json 2024 sezonundan gelebilir (eski numara olabilir): en son kaynak o
    const kf0 = kfOf(e);
    const forma = (+kf0.no > 0 ? kf0.no : null) ?? (p && +p[7] > 0 ? p[7] : null) ?? (+e.no > 0 ? e.no : null) ?? (+bio.no > 0 ? bio.no : null);
    const kfh = kf0.h || 0;
    if (bio.h || kfh) bilgi.push([String(bio.h || kfh).replace(/\s*cm$/i, '') + ' cm', 'Boy']);
    if (forma != null && forma !== '') bilgi.push([forma, 'Forma']);
    const dgS = bio.b || kf0.b, dg = dgS ? new Date(dgS + 'T12:00:00Z') : null, dgOk = dg && !isNaN(dg);
    const yas = dgOk ? Math.floor((Date.now() - dg) / 315576e5) : e.a;
    if (yas) bilgi.push([yas + ' yaş', dgOk ? dg.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Yaş']);
    // data/players/foot.json (Wikidata, tools/foot-wikidata.mjs; ada gore eslesme, yalnizca kesin tek aday)
    const kf = kf0;
    const ayak = { right: 'Sağ', left: 'Sol', both: 'Her ikisi', sag: 'Sağ', sol: 'Sol' }[String(bio.foot || kf.f || '').toLowerCase()];
    // tercih ettigi ayak her zaman gosterilir; kaynakta yoksa "veri yok" (uydurulmaz)
    bilgi.push([ayak ? E(ayak) : '<span class="kmph-yok">veri yok</span>', 'Tercih ettiği ayak', 1]);
    const tl = TM[o.team]; // sag sutundaki Takim kutusu kullanir (bilgi satirina lig sirasi eklenmez)
    // ulke: bayrak + ad, tiklayinca milli takim sayfasi (yalnizca milli takim kadrosundan biliniyorsa)
    const ulk = kf.n || (e.milli && e.milli !== o.team ? e.milli : '');
    if (ulk) bilgi.push([`${bd(ulk)}<span>${E(ulk)}</span>`, 'Ülke', 1, ulk]);
    const dg$ = degerYaz(kf.v);
    bilgi.push([dg$ ? E(dg$) : '<span class="kmph-yok">veri yok</span>', 'Transfer değeri', 1]);
    const tmk = tmOyuncuKartlari(e); tmk.bilgi.forEach(b => bilgi.push(b));
    const apo = oyuncuApi(e, o.team); apo.bilgi.forEach(b => { if (!(b[1] === 'Uyruk' && ulk)) bilgi.push(b); }); // Ulke satiri varsa uyruk tekrar yazilmaz // API-Football: kilo, dogum yeri, uyruk
    const nokta = { K: [50, 88], D: [50, 68], O: [50, 46], F: [50, 18] }[posK] || null;
    const saha = nokta ? `<div class="kmph-saha"><i class="ce"></i><i class="ku"></i><i class="ka"></i><b style="left:${nokta[0]}%;top:${nokta[1]}%">${({ Kaleci: 'KL', Defans: 'DF', 'Orta saha': 'OS', Forvet: 'FV' })[mev] || ''}</b></div>` : '';
    const ust = `<div class="kmph-g"><div class="kmph-b">${bilgi.length ? bilgi.map(([a, b, h, tk]) => `<div${tk ? ` class="kmph-lk" data-tm="${E(tk)}" title="${E(tk)} milli takımı"` : ''}><b${h ? ' class="kmph-n"' : ''}>${h ? a : E(a)}</b><small>${b}</small></div>`).join('') : '<p class="kmbos">Kişisel bilgi verisi yok.</p>'}</div>
        <div class="kmph-m"><h4>Mevki</h4>${mev || tmk.sp ? `<b>${E(tmk.sp || mev)}</b>` : '<p class="kmbos">veri yok</p>'}${saha}</div></div>${(kf.b || kf.v || kf.n || kf.no) ? '<p class="kmkay kmph-kay">Kaynak: Transfermarkt</p>' : ''}</div>`;
    const ml = oyuncuTumMaclar(o, oyuncuMaclari(o));
    const pmA = oyuncuPmUygula(e, o.team, (e.milli && e.milli !== o.team) ? e.milli : (kf.n && kf.n !== o.team ? kf.n : null), ml);
    const api = ml.filter(m => m.pu !== undefined && !m.ml && !m.apm); // mlog (Sofascore) ve API mac kaydi satirlari bu karti uretmez: sezon kartlari zaten var
    const kut = (a, b) => `<div><b>${a}</b><small>${b}</small></div>`;
    const f2 = n => (Math.round(n * 100) / 100).toFixed(2).replace('.', ',');
    let sezon;
    // API mac kaydi (tum sezon, kulup) varsa ozet kart ondan: tum yarismalar toplami (statz kaydi yalnizca lig ve eski olabiliyor)
    const pmK = pmA.filter(v => !v.milli);
    // takimin oyuncu verisi olmayan biten maclari (data/players/api.json e): sayilmadi, kartta acikca yazilir
    const tEk = (Object.entries(typeof PS !== 'undefined' ? PS : {}).find(([k]) => k.split('|').slice(1).join('|') === o.team) || [])[1], eks = (tEk && tEk.e) || {};
    const eksNot = c => { const l = (c ? [c] : Object.keys(eks)).filter(x => eks[x] > 0), n = l.reduce((s, x) => s + eks[x], 0); return n ? `<p class="kmkay">Takımın ${n} maçında${c ? '' : ' (' + l.map(x => E(yarAd(x))).join(', ') + ')'} oyuncu verisi yok; bu maçlar sayılmadı.</p>` : ''; };
    if (pmK.length) {
      const S = k => pmK.reduce((s, v) => s + (+v[k] || 0), 0), dk = S('min'), g = S('g'), a = S('a'), ek = [];
      if (dk >= 180) { ek.push(kut(f2(g / (dk / 90)), '90 dk\'da gol')); ek.push(kut(f2((g + a) / (dk / 90)), '90 dk\'da gol+asist')); }
      sezon = card('kmpsz', `<h3 class="kmb">Sezon performansı <small>${E(kulupAd(o.team))}${pmK.length > 1 ? ' · tüm yarışmalar' : ''}</small></h3><div class="kmph-s">${kut(g, 'Goller')}${kut(a, 'Asistler')}${kut(S('m'), 'Maçlar')}${kut(dk, 'Oyun süresi')}
        <div><b><i class="kmkrt s"></i>${S('y')}</b><small>Sarı kartlar</small></div>${ek.join('')}</div>
        ${eksNot()}<p class="kmkay">Kaynak: API-Football</p>`);
    } else if (p) {
      const m90 = p[2] / 90, ek = [];
      if (p[6] === 'K') { if (p[8] != null) ek.push(kut(p[8], 'Gol yemeden')); if (p[9] != null) ek.push(kut(p[9], 'Yediği gol')); }
      if (p[2] >= 180) { ek.push(kut(f2(p[3] / m90), '90 dk\'da gol')); ek.push(kut(f2((p[3] + p[4]) / m90), '90 dk\'da gol+asist')); }
      sezon = card('kmpsz', `<h3 class="kmb">Sezon performansı <small>${E(kulupAd(o.team))}</small></h3><div class="kmph-s">${kut(p[3], 'Goller')}${kut(p[4], 'Asistler')}${kut(p[1], 'Maçlar')}${kut(p[2], 'Oyun süresi')}
        <div><b><i class="kmkrt s"></i>${p[5]}</b><small>Sarı kartlar</small></div>${ek.join('')}</div>
        ${eksNot()}<p class="kmkay">Kaynak: API-Football</p>`);
    } else sezon = '';
    // eski takim karti (API-Football, oyuncu kimligiyle): bu sezon oynayip takimdan ayrilanlar (data/players/api.json ay listesi)
    if (e.id) Object.entries(typeof PS !== 'undefined' ? PS : {}).forEach(([k, T]) => { const tk = k.split('|').slice(1).join('|'); if (tk === o.team) return; const q = (T.ay || []).find(r => r[6] === e.id); if (!q) return;
      sezon += card('kmpsz', `<h3 class="kmb">Sezon performansı <small>${E(tk)} · ayrılmadan önce</small></h3><div class="kmph-s">${kut(q[3], 'Goller')}${kut(q[4], 'Asistler')}${kut(q[1], 'Maçlar')}${kut(q[2], 'Oyun süresi')}<div><b><i class="kmkrt s"></i>${q[5]}</b><small>Sarı kartlar</small></div></div><p class="kmkay">Kaynak: API-Football</p>`); });
    // sitede biriken maclar (data/players/season.json): yarisma yarisma toplam; varsa maç verisinden hesaplananin yerine gecer
    const sz = sezonKaydi(e, o.team);
    // API mac kaydi (tum sezon) varsa o yarismanin karti ondan; sitede biriken (season.json) yalnizca kaydi olmayan yarismalar icin
    const pmC = new Set(pmA.map(a => a.c));
    pmA.forEach(v => {
      const t2 = (x, ad) => x == null ? '' : kut(x, ad);
      const ort = v.rn > 0 ? v.rs / v.rn : null, kl = (sz && sz.pos || e.pos) === 'G' || (sz && sz.pos || e.pos) === 'K' || v.sv > 0;
      sezon += card('kmpsz', `<h3 class="kmb">${E(yarAd(v.c))} <small>${v.milli ? 'milli takım · ' : ''}bu sezon (${v.m} maç)</small></h3><div class="kmph-s">${t2(v.g, 'Goller')}${t2(v.a, 'Asistler')}${t2(v.m, 'Maçlar')}${t2(v.min, 'Oyun süresi')}
        ${ort ? `<div><b>${puanHap(ort.toFixed(1))}</b><small>Ortalama puan</small></div>` : ''}${kl ? t2(v.sv, 'Kurtarış') : t2(v.sh, 'Şut') + t2(v.kp, 'Kilit pas')}${t2(v.tk, 'Top çalma')}<div><b><i class="kmkrt s"></i>${v.y}</b><small>Sarı kartlar</small></div>${v.r ? `<div><b><i class="kmkrt k"></i>${v.r}</b><small>Kırmızı kartlar</small></div>` : ''}</div>
        ${v.milli ? '' : eksNot(v.c)}<p class="kmkay">Kaynak: API-Football</p>`);
    });
    if (sz && sz.c) Object.entries(sz.c).forEach(([c, v]) => {
      if (pmC.has(c)) return;
      const t2 = (x, ad) => x == null ? '' : kut(x, ad);
      const ort = v.rn > 0 ? v.rs / v.rn : null, kl = (sz.pos || e.pos) === 'G' || (sz.pos || e.pos) === 'K';
      sezon += card('kmpsz', `<h3 class="kmb">${E(ligAd(c))} <small>sitede biriken maçlar (${v.m || 0} maç)</small></h3><div class="kmph-s">${t2(v.g, 'Goller')}${t2(v.a, 'Asistler')}${t2(v.m, 'Maçlar')}${t2(v.min, 'Oyun süresi')}
        ${ort ? `<div><b>${puanHap(ort.toFixed(1))}</b><small>Ortalama puan</small></div>` : ''}${kl ? t2(v.sv, 'Kurtarış') + t2(v.gc, 'Yenen gol') : t2(v.sh, 'Şut') + t2(v.kp, 'Kilit pas')}${t2(v.tk, 'Top çalma')}<div><b><i class="kmkrt s"></i>${v.y || 0}</b><small>Sarı kartlar</small></div></div>
        <p class="kmkay">Kaynak: API-Football</p>`);
    });
    const mil = sz || pmA.length ? [] : api.filter(m => true);
    if (mil.length) {
      const pu = mil.map(m => +m.pu).filter(x => x > 0), ort = pu.length ? pu.reduce((a, b) => a + b, 0) / pu.length : null;
      sezon += card('kmpsz', `<h3 class="kmb">${p ? 'Kayıtlı maçlar' : 'Sezon performansı'} <small>maç verisinden (${mil.length} maç)</small></h3><div class="kmph-s">${kut(mil.reduce((s, m) => s + m.g, 0), 'Goller')}${kut(mil.reduce((s, m) => s + m.a, 0), 'Asistler')}${kut(mil.length, 'Maçlar')}${kut(mil.reduce((s, m) => s + (+m.dk || 0), 0), 'Oyun süresi')}
        ${ort ? `<div><b>${puanHap(ort.toFixed(1))}</b><small>Ortalama puan</small></div>` : ''}<div><b><i class="kmkrt s"></i>${mil.reduce((s, m) => s + m.y, 0)}</b><small>Sarı kartlar</small></div></div>
        <p class="kmkay">Kaynak: API-Football</p>`);
    }
    if (!sezon) sezon = card('kmpsz', `<h3 class="kmb">Sezon performansı</h3><p class="kmbos">Bu oyuncu için istatistik verisi yok.</p>`);
    const tire = x => x == null || x === '' ? '–' : x;
    // maclar yarisma bazinda ayri tablolar; her tablo en fazla 10 mac, ileri/geri dugmesiyle sayfalanir
    const mSatir = (m, i) => `<tr data-i="${i}"${i >= 10 ? ' hidden' : ''}${m.kmm ? ` data-kmm="${E(m.kmm)}"` : ''}${m.bilinmez ? ' class="bz"' : ''}>
        <td><span>${E(m.d)}</span><small>${E(m.c || '')}</small></td><td class="tk"${m.rakip ? ` data-tm="${E(tkKanon(m.rakip))}"` : ''}>${m.rakip ? bd(tkKanon(m.rakip)) : ''}<span>${E(tkKanon(m.rakip))}</span></td>
        <td class="sk">${m.r ? `<i class="kmkare ${sonuc(m.r)}">${E(m.r)}</i>` : ''}<span>${E(m.skor)}</span></td>
        <td>${E(m.dur || '–')}</td><td>${tire(m.dk)}</td><td>${m.bilinmez ? '–' : m.g}</td><td>${m.bilinmez ? '–' : m.a}</td><td>${m.bilinmez ? '–' : m.y}</td><td>${m.pu ? puanHap(m.pu) : '–'}</td></tr>`;
    const mGrup = []; ml.forEach(m => { const k = m.c || 'Diğer'; let g = mGrup.find(x => x.k === k); if (!g) mGrup.push(g = { k, a: [] }); g.a.push(m); });
    if (mGrup.length > 1) mGrup.unshift({ k: 'Tümü', a: ml });
    const mTablo = (g, gi) => { const pg = Math.ceil(g.a.length / 10); return `<div class="kmmg" data-pg="${pg}" data-p="0"${gi ? ' hidden' : ''}>${pg > 1 ? '<div class="kmmh">' : ''}${pg > 1 ? `<span class="kmmn"><button type="button" data-kmpg="-1" disabled aria-label="Önceki">‹</button><b>1/${pg}</b><button type="button" data-kmpg="1" aria-label="Sonraki">›</button></span></div>` : ''}<table><thead><tr><th>Tarih</th><th class="tk">Rakip</th><th></th><th>Durum</th><th title="Oynadığı dakika">Dk</th><th title="Gol">Gol</th><th title="Asist">Ast</th><th title="Sarı kart"><i class="kmkrt s"></i></th><th>Puan</th></tr></thead><tbody>${g.a.map(mSatir).join('')}</tbody></table></div>`; };
    const maclar = ml.length ? card('kmpmc', `<h3 class="kmb">Maç istatistikleri</h3><div class="kmmt">${mGrup.map((g, gi) => `<button type="button" data-kmmt="${gi}" class="${gi ? '' : 'on'}">${E(g.k)}<small>${g.a.length}</small></button>`).join('')}</div>${mGrup.map(mTablo).join('')}
        <p class="kmkay">Kaynak: API-Football${ml.some(m => m.ml) ? ", Sofascore" : ""}</p>`) : '';
    const nx = o.team ? siradaki(o.team) : null;
    const takim = o.team ? card('kmpyan', `<h3 class="kmb">Takım</h3><div class="kmpy" data-tm="${E(o.team)}">${bd(o.team, 1)}<div><b>${E(kulupAd(o.team))}</b><small>${tl && tl.l ? E(ligAd(tl.l)) + ' · ' + tl.r + '. sıra' : ''}</small></div></div>
        ${nx ? `<div class="kmpy-nx"${kmmA(nx)}><small>Sonraki maç</small><span>${E(nx.h)} – ${E(nx.a)}</span><small>${E(kisaTarih(nx.t))}, ${hm(nx.t)} · ${E(ligAd(nx.c))}</small></div>` : ''}`) : '';
    // milli takim: son kadro (API) ya da Transfermarkt milli mac sayisi (cagrilmayan milli oyuncu da gorunur, 'Son kadroda yok')
    const tmI = (typeof tmOyuncu === 'function' && tmOyuncu(e)) || {}, mic = tmI.ic && +tmI.ic[0] > 0 ? tmI.ic : null;
    // son kadro: tum milli kadrolardan oyuncu kimligi -> takim haritasi (data/api/oyuncu/milli-kadro.json, player-matches.mjs <- fetch-milli.mjs)
    // haritada varsa "Son kadroda" (+ milli numara); ulkesinin kadrosu haritada olup kendisi yoksa "Son kadroda yok"; harita yoksa eski eslesme (e.milli)
    const MK = apiJ('oyuncu/milli-kadro.json'), mk = MK && MK.p && e.id ? MK.p[e.id] : null;
    const mkAd = mk && MK.t ? MK.t[mk[0]] : null;
    let mA = (e.milli && e.milli !== o.team) ? e.milli : (kf.n && kf.n !== o.team ? kf.n : null);
    if (mkAd) mA = mkAd; // kulup kaydi olmayan (yalniz milli kadrodan bilinen) oyuncuda da kutu gorunur
    const mVar = MK && MK.t && mA ? Object.values(MK.t).includes(mA) : false;
    const sonK = mkAd && mkAd === mA ? true : (mVar && e.id ? false : !!(e.milli && e.milli !== o.team)), mT = sonK || mic ? mA : null;
    const mNo = (mk && mkAd === mA ? mk[1] : null) || (e.milli === mA ? e.milliNo : null);
    const mnx = sonK ? siradaki(mT) : null;
    const milli = mT ? card('kmpyan', `<h3 class="kmb">Milli takım</h3><div class="kmpy" data-tm="${E(mT)}">${bd(mT, 1)}<div><b>${E(mT)}</b><small>${[sonK ? 'Son kadroda' + (mNo ? ' · ' + mNo + ' numara' : '') : 'Son kadroda yok', mic ? mic[0] + ' maç · ' + (mic[1] || 0) + ' gol' : ''].filter(Boolean).map(E).join(' · ')}</small></div></div>
        ${mnx ? `<div class="kmpy-nx"${kmmA(mnx)}><small>Sonraki maç</small><span>${E(mnx.h)} – ${E(mnx.a)}</span><small>${E(kisaTarih(mnx.t))}, ${hm(mnx.t)} · ${E(ligAd(mnx.c))}</small></div>` : ''}`) : '';
    return bas + ust + tmk.deg + sezon + maclar + tmk.sez + `<div class="mside">${takim}${milli}${tmk.yan}${apo.kart}</div>`;
  }
  // arama: birlesik dizinden oyuncular (tam ad ya da kisaltma)
  // telefon arama ekrani icin: oyuncu sonuclari (anahtar, ad, takim, foto adresi)
  // arama kutusu acilinca (klavye acilirken) oyuncu dizini onceden kurulur; yazarken donma olmaz
  // gecis.json gelmeden kurulan dizin, dosya gelince yeniden kurulurdu: once dosya beklenir (en fazla 3 sn)
  const oyIsit = () => { const t0 = Date.now(); const w = () => { if (TMC.gecis === undefined && Date.now() - t0 < 3000) { if (!('gecis' in TMC)) tmV('gecis', () => fetch('data/players/gecis.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null)); return setTimeout(w, 80); } try { oyuncuArama('qqq'); } catch (x) { } }; setTimeout(w, 60); };
  document.addEventListener('focusin', e => { const t = e.target; if (t && t.tagName === 'INPUT' && (t.id === 'q' || (t.closest && t.closest('#kmarae')))) oyIsit(); });
  document.addEventListener('click', e => { if (e.target && e.target.closest && e.target.closest('#kmara')) oyIsit(); }, true);
  window.kmOyuncuAra = q => { try { return oyuncuArama(q).map(e => ({ k: e.key, n: e.ad || e.n, tm: e.team, f: fotoUrl(e.team, { id: e.id, ph: e.ph, n: e.ad }) })); } catch (x) { return []; } };
  function oyuncuArama(q) {
    const qn = adN(q).join(' '); if (qn.length < 3) return [];
    const L = oyuncuIndeksi().L;
    return L.filter(e => adJ(e.n).includes(qn) || (e.adlar || [e.ad]).some(a => adJ(a).includes(qn))).slice(0, 16);
  }

  // lig sag sutunu: en cok gol / asist (uygulamanin oyuncu istatistiklerinden, PS["lig|takim"])
  function ligYan(c) {
    if (typeof PS === 'undefined') return '';
    const oy = []; let kay = '';
    Object.keys(PS).filter(k => k.startsWith(c + '|')).forEach(k => { const t = k.slice(c.length + 1), v = PS[k]; if (!v || !Array.isArray(v.p)) return; if (!kay && v.src) kay = v.src; v.p.forEach(p => oy.push({ n: p[0], t, g: +p[3] || 0, a: +p[4] || 0 })); });
    if (!oy.length) return '';
    const genel = /tüm yarışmalar|lig ve kupa/i.test(kay);
    if (genel && !Object.keys(TM).some(n => TM[n].l === c)) return '';
    const ek = genel ? ' <small>tüm yarışmalar</small>' : '';
    const liste = (alan, ad) => { const l = oy.filter(p => p[alan] > 0).sort((x, y) => y[alan] - x[alan]).slice(0, 5); return l.length ? card('kmlyan', `<h3 class="kmb">${ad}</h3>${l.map((p, i) => `<div class="kmly"><span>${i + 1}</span>${bd(p.t)}<div><b class="kmpln" data-pn="${E(p.t + '|' + p.n)}">${E(p.n)}</b><small data-tm="${E(p.t)}">${E(p.t)}</small></div><em>${p[alan]}</em></div>`).join('')}`) : ''; };
    const h = liste('g', 'En çok gol' + ek) + liste('a', 'En çok asist' + ek);
    return h ? `<div class="mside">${h}${kay ? `<p class="kmkay kmlkay">Kaynak: ${E(KY(kay))}</p>` : ''}</div>` : '';
  }
  // ---- lig sayfasi: en coklar (uc sutun) ve gunluk fikstur ----
  function ligEnCoklar(c) {
    const L = oyuncuIndeksi().L.filter(e => e.ps && e.c === c);
    if (!L.length) return '';
    const kay = (PS[L[0].ps.tk] || {}).src || '';
    const genel = /tüm yarışmalar|lig ve kupa/i.test(kay);
    if (genel && !Object.keys(TM).some(n => TM[n].l === c)) return '';
    const sat = (e, v) => { const [a, b] = renk(e.team); return `<div class="kmec" data-pl="${E(e.key)}"><span class="kmav" style="--ka:${a};--kb:${b}"><i>${E(basH(e.n))}</i>${fotoImg(fotoUrl(e.team, { id: e.id, ph: e.ph, n: e.ad }))}</span><div><b>${E(e.n)}</b><small>${bd(e.team)}${E(e.team)}</small></div><em>${v}</em></div>`; };
    const kol = (ad, l) => `<div><h4>${ad}</h4>${l.length ? l.map(([e, v]) => sat(e, v)).join('') : '<p class="kmbos">Veri yok.</p>'}</div>`;
    const top = f => L.map(e => [e, f(e)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const pu = L.map(e => [e, sezonPuani(e, c)]).filter(x => x[1] && x[1].n >= 1).sort((a, b) => b[1].o - a[1].o).slice(0, 3).map(([e, p]) => [e, puanHap(p.o.toFixed(2))]);
    return card('kmec3', `<div class="kmuc">${pu.length ? kol('En çok puan alan', pu) : kol('En çok süre alan', top(e => +e.ps.p[2]))}${kol('En çok gol atan', top(e => +e.ps.p[3]))}${kol('En çok asist yapan', top(e => +e.ps.p[4]))}</div>
      <p class="kmkay">Kaynak: ${E(KY(kay))}</p>`);
  }
  // dis kaynakli lig (data/standings/<LIG>.json -> window.KMLX): oyuncu verisi yokken en coklar kutusu; ligEnCoklar ile ayni gorunum (foto yok, bas harf)
  function ligEnCoklarDis(c) {
    const sd = window.KMLX && window.KMLX[c]; if (!sd || !sd.scorers) return '';
    const sat = x => { const [a, b] = renk(x[1]); return `<div class="kmec"><span class="kmav" style="--ka:${a};--kb:${b}"><i>${E(basH(x[0]))}</i></span><div><b>${E(x[0])}</b><small>${bd(x[1])}${E(x[1])}</small></div><em>${x[2]}</em></div>`; };
    const kol = (ad, l) => `<div><h4>${ad}</h4>${l && l.length ? l.slice(0, 3).map(sat).join('') : '<p class="kmbos">Veri yok.</p>'}</div>`;
    return card('kmec3', `<div class="kmuc">${kol('En çok gol atan', sd.scorers)}${kol('En çok asist yapan', sd.assists)}${kol('En çok gol yemeyen kaleci', sd.cs)}</div><p class="kmkay">Kaynak: ${E(sd.src || '')}</p>`);
  }
  // lig tahmin karnesi: uygulamanin lgStats hesabiyla ayni (LGR kayitlari + pso sonucu), risk bandina gore
  function ligTahminKarti(c) { return tahminKarnesi(R.filter(x => x.c === c), ligAd(c), 'Bu lig için kayıtlı tahmin yok.'); }
  function tahminKarnesi(ML, alt, bos) {
    if (typeof LGR === 'undefined' || typeof pso !== 'function') return '';
    const B = [['Düşük riskli', p => p >= 0.7], ['Dengeli', p => p >= 0.45 && p < 0.7], ['Yüksek oran', p => p < 0.45]];
    const t = { tot: 0, h: 0, m: 0, w: 0 }, b = B.map(() => ({ tot: 0, h: 0, m: 0 }));
    const RA = window.kmRecAll ? kmRecAll() : LGR; ML.forEach(mm => { const k = [mm.c, mm.h, mm.a].join('|'); RA.filter(r => r.mk === k).forEach(r => {
      t.tot++; const z = pso(mm, { k: r.k, p: r.p }); const i = B.findIndex(x => x[1](+r.p || 0));
      if (i >= 0) b[i].tot++;
      if (z === 'hit') { t.h++; if (i >= 0) b[i].h++; } else if (z === 'miss') { t.m++; if (i >= 0) b[i].m++; } else t.w++;
    }); });
    if (!t.tot) return card('kmkarne', `<div class="kmmh kmmh1"><div><h3>Tahmin karnesi</h3><small>${E(alt)}</small></div></div><p class="kmbos">${E(bos)}</p>`);
    const bit = t.h + t.m, yz = bit ? Math.round(t.h / bit * 100) : null;
    const sat = (ad, x) => { const s = x.h + x.m; return `<div class="kmkn"><span>${ad}</span><em>${x.tot}</em><em>${s ? `${x.h}/${s}` : '–'}</em><b class="${s ? (x.h / s >= 0.7 ? 'g' : x.h / s >= 0.5 ? 'o' : 'k') : ''}">${s ? '%' + Math.round(x.h / s * 100) : '–'}</b></div>`; };
    return card('kmkarne', `<div class="kmmh kmmh1"><div><h3>Tahmin karnesi</h3><small>${E(alt)}</small></div></div>
      <div class="kmkn-o"><b>${yz == null ? '–' : '%' + yz}</b><small>${bit ? `${t.h} / ${bit} tahmin tuttu` : 'Henüz sonuçlanan tahmin yok'}</small></div>
      ${bit ? `<div class="kmkn-bar"><i style="flex:${t.h}"></i><i style="flex:${t.m}"></i>${t.w ? `<i style="flex:${t.w}"></i>` : ''}</div><div class="kmkn-l"><span><i class="g"></i>Tuttu ${t.h}</span><span><i class="k"></i>Tutmadı ${t.m}</span>${t.w ? `<span><i></i>Bekliyor ${t.w}</span>` : ''}</div>` : ''}
      <div class="kmkn kmkn-b"><span></span><em>Tahmin</em><em>Tuttu</em><b>Oran</b></div>${B.map((x, i) => sat(x[0], b[i])).join('')}
      <p class="kmkay">Toplam ${t.tot} model tahmini; oran yalnızca sonuçlanan maçlardan. Bahis tavsiyesi değildir.</p>`);
  }
  // ---- takim notlari (NW): yalnizca takim ve lig sayfasinda; durumu bitmis notlar gizlenir ----
  // Kural: metindeki en gec tarih (6 Aralik, Ocak-Subat, "2026'da") gelecekteyse surer, gectiyse biter.
  // Tarih yoksa: uzun sakatlik/ameliyat 30 gun surer; diger notlar takim not tarihinden sonra mac oynayinca biter. En fazla 45 gun.
  const AYLAR = ['ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran', 'temmuz', 'agustos', 'eylul', 'ekim', 'kasim', 'aralik'];
  const AYK3 = AYLAR.map(a => a.slice(0, 3));
  function notBitis(x) {
    const t0 = Date.parse(x.d) || 0, d0 = new Date(t0), metin = adN(x.x).join(' ');
    const yil = ay => d0.getFullYear() + (ay < d0.getMonth() - 2 ? 1 : 0);
    let son = 0;
    for (const m of metin.matchAll(/(\d{1,2}) ([a-z]+)/g)) { const k = m[2].slice(0, 3), ay = AYK3.indexOf(k); if (ay >= 0 && (m[2].length === 3 || AYLAR[ay].startsWith(m[2].slice(0, 4)))) son = Math.max(son, Date.UTC(yil(ay), ay, +m[1], 23)); }
    for (const m of metin.matchAll(/\b(ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik)\b/g)) { const ay = AYLAR.indexOf(m[1]); son = Math.max(son, Date.UTC(yil(ay), ay + 1, 0, 23)); }
    for (const m of metin.matchAll(/\b(20\d\d) ?(da|de|ta|te|yilinda)? oynamayacak/g)) son = Math.max(son, Date.UTC(+m[1], 11, 31, 23));
    return { t0, son, uzun: /ameliyat|kopma|lezyon|kirik|uzun sure|sezonu kapat|iyilesme suresi|haftalarca|aylarca/.test(metin) };
  }
  function notSuruyor(x) {
    const now = Date.now(), b = notBitis(x);
    if (!b.t0 || now - b.t0 > 45 * 864e5) return false;
    if (b.son && b.son >= now) return true;
    if (b.uzun) return now - b.t0 <= 30 * 864e5;
    if (b.son) return false;
    return !R.some(m => (m.h === x.tm || m.a === x.tm) && m.t > b.t0 + 6 * 3600e3 && stt(m).k === 'ft');
  }
  function takimNotlari(takimlar, baslik) {
    let l = []; try { l = (typeof NW !== 'undefined' && Array.isArray(NW)) ? NW.filter(x => x && takimlar.has(x.tm) && notSuruyor(x)) : []; } catch (e) { }
    if (!l.length) return '';
    l.sort((a, b) => String(b.d || '').localeCompare(String(a.d || '')));
    const tarih = d => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d || ''); return m ? `${m[3]}.${m[2]}` : E(d || ''); };
    return `<section class="kmc dzhaber kmnot"><h3>${E(baslik || 'Takım notları')}</h3>${l.slice(0, 6).map(x => `<div class="dzhb"><div class="dzhb-u"><b data-tm="${E(x.tm)}">${bd(x.tm)}<span>${E(x.tm)}</span></b><small>${tarih(x.d)}</small></div><p${window.KMNT ? KMNT(x) : ''}>${E(window.KMNX ? KMNX(x) : x.x)}</p><small>Kaynak: ${E(KY(x.src))}</small></div>`).join('')}</section>`;
  }
  function ligTakimlari(c) { const s = new Set(Object.keys(TM).filter(n => TM[n].l === c)); R.forEach(m => { if (m.c === c) { s.add(m.h); s.add(m.a); } }); return s; }
  let LFX = { c: '', i: -1 };
  function ligFikstur(c) {
    const ms = R.filter(m => m.c === c).sort((a, b) => a.t - b.t);
    if (!ms.length) return '';
    const gun = []; ms.forEach(m => { const d = dk(m.t); let g = gun[gun.length - 1]; if (!g || g.d !== d) { g = { d, t: m.t, l: [] }; gun.push(g); } g.l.push(m); });
    if (LFX.c !== c || LFX.i < 0 || LFX.i >= gun.length) { const bug = Date.now() - 3 * 3600e3; let i = gun.findIndex(g => g.l.some(m => m.t >= bug || stt(m).k === 'wait' || stt(m).k === 'live')); if (i < 0) i = gun.length - 1; LFX = { c, i }; }
    const g = gun[LFX.i];
    const sat = m => { const s = stt(m); return `<div class="kmlf" data-kmm="${E(key(m))}"><span class="b">${E(m.h)}${bd(m.h)}</span><em>${s.sc ? `${E(s.sc[0])} - ${E(s.sc[1])}` : hm(m.t)}</em><span>${bd(m.a)}${E(m.a)}</span></div>`; };
    return card('kmlfk', `<div class="kmmh"><button class="kmok" data-kmlfx="-1" ${LFX.i > 0 ? '' : 'disabled'} aria-label="Önceki gün">‹</button><div><h3>${E(uzunTarih(g.t))}</h3><small>${E(ligAd(c))}${m0rd(g.l)}</small></div><button class="kmok" data-kmlfx="1" ${LFX.i < gun.length - 1 ? '' : 'disabled'} aria-label="Sonraki gün">›</button></div>${g.l.map(sat).join('')}`);
  }
  const m0rd = l => { const r = l.find(m => m.rd); return r ? ' · ' + E(r.rd) : ''; };
  // ================= LIG SAYFASI (masaustu, FotMob duzeni) =================
  // Baslik karti (logo, ad, ulke, sezon, Takip et) + sekmeler: Genel bakis / Tablo / Maclar. Sag sutun (.mside): haftalik fikstur + tahmin karnesi.
  // Bolge renkleri: lige ozel, arastirilmis kurallar (28 Kas 2026). Avrupa kotalari UEFA 2026 ulke siralamasina gore 2027-28 dagilimi
  // (Ing 1, Ita 2, Isp 3, Alm 4, Fra 5, Por 6, Hol 7, Bel 8, Tur 9, Isk 18); ayrintisi docs/ayrinti.md "Tablo bolgeleri".
  // Kupa galibi ve UEFA performans kotasi siralamayi kaydirabilir; tablo yalniz lig sirasina gore temel dagilimi gosterir.
  // [ilk, son, renk, (istege bagli etiket)]; listede olmayan ligde renk/aciklama yok (uydurma yok).
  const ZON = {
    PL: [[1, 4, 'cl'], [5, 5, 'el'], [18, 20, 'dus']], // 6. sira Konferans: EFL Kupasi galibine ait, lig sirasina degil
    LL: [[1, 4, 'cl'], [5, 5, 'el'], [6, 6, 'ecl'], [18, 20, 'dus']],
    SA: [[1, 4, 'cl'], [5, 5, 'el'], [6, 6, 'ecl'], [18, 20, 'dus']],
    BL: [[1, 4, 'cl'], [5, 5, 'el'], [6, 6, 'ecl'], [16, 16, 'po'], [17, 18, 'dus']],
    L1: [[1, 3, 'cl'], [4, 4, 'clq'], [5, 5, 'el'], [6, 6, 'ecl'], [16, 16, 'po'], [17, 18, 'dus']],
    POR: [[1, 2, 'cl'], [3, 3, 'clq'], [4, 4, 'elq'], [5, 5, 'ecl'], [16, 16, 'po'], [17, 18, 'dus']],
    ERE: [[1, 1, 'cl'], [2, 2, 'clq'], [3, 3, 'elq'], [4, 7, 'eclp'], [16, 16, 'po'], [17, 18, 'dus']],
    BEL: [[1, 1, 'cl'], [2, 2, 'clq'], [3, 3, 'elq'], [4, 4, 'ecl'], [17, 18, 'dus']], // 2026-27: play-off yok, 18 takim
    SL: [[1, 1, 'cl'], [2, 2, 'clq'], [3, 3, 'elq'], [4, 4, 'ecl'], [16, 18, 'dus']],
    // TFF 1. Lig (20 takim): 1-2 dogrudan Super Lig, 3-7 play-off (4-7, 5-6 tek mac; final tek mac), 17-20 2. Lig'e duser
    TFF: [[1, 2, 'cl', 'Süper Lig (doğrudan)'], [3, 7, 'el', 'Süper Lig play-off'], [17, 20, 'dus', '2. Lig\'e düşme']],
    SCO: [[1, 1, 'clq'], [2, 3, 'ecl'], [11, 11, 'po'], [12, 12, 'dus']],
    KSA: [[1, 4, 'cl', 'AFC Şampiyonlar Ligi Elit'], [5, 5, 'clq', 'AFC Şampiyonlar Ligi Elit Eleme'], [6, 6, 'el', 'AFC Şampiyonlar Ligi 2'], [7, 8, 'ecl', 'Körfez Kulüpler Şampiyonlar Ligi'], [16, 18, 'dus']],
    BRA: [[1, 4, 'cl', 'Libertadores'], [5, 5, 'clq', 'Libertadores Eleme'], [6, 11, 'el', 'Copa Sudamericana'], [17, 20, 'dus']],
    MX: [[1, 8, 'cl', 'Liguilla (çeyrek final)']], // Apertura 2026: play-in yok; Liga MX'te kume dusme yok
    // UEFA lig asamasi (36 takim, 2024-27 formati): 1-8 dogrudan son 16, 9-24 eleme play-off turu, 25-36 elenir (alt kupaya dusme yok)
    CL: [[1, 8, 'cl', 'Son 16 (doğrudan)'], [9, 24, 'po', 'Son 16 play-off turu'], [25, 36, 'dus', 'Elendi']],
    EL: [[1, 8, 'cl', 'Son 16 (doğrudan)'], [9, 24, 'po', 'Son 16 play-off turu'], [25, 36, 'dus', 'Elendi']],
    ECL: [[1, 8, 'cl', 'Son 16 (doğrudan)'], [9, 24, 'po', 'Son 16 play-off turu'], [25, 36, 'dus', 'Elendi']]
  };
  const ZNOT = { CL: 'Lig aşaması bitince kesinleşir.', EL: 'Lig aşaması bitince kesinleşir.', ECL: 'Lig aşaması bitince kesinleşir.', MX: '' };
  const ZAD = { cl: 'Şampiyonlar Ligi', clq: 'Şampiyonlar Ligi Eleme', el: 'Avrupa Ligi', elq: 'Avrupa Ligi Eleme', ecl: 'Konferans Ligi Eleme', eclp: 'Konferans Ligi play-off', po: 'Düşme play-off', dus: 'Küme düşme' };
  function ligTabloZ(c) {
    const h = tabloLig(c, []); if (!h) return '';
    const z = ZON[c]; if (!z) return h;
    const t = document.createElement('template'); t.innerHTML = h;
    const say = t.content.querySelectorAll('tbody tr').length;
    const zz = z.filter(x => x[0] <= say);
    t.content.querySelectorAll('tbody tr').forEach(tr => { const r = +((tr.firstElementChild || {}).textContent || 0); const b = zz.find(x => r >= x[0] && r <= x[1]); if (b) tr.classList.add('kmz-' + b[2]); });
    const sec = t.content.firstElementChild;
    if (sec && zz.length) sec.insertAdjacentHTML('beforeend', `<div class="kmzl">${zz.map(x => `<span><i class="kmz-${x[2]}"></i>${E(x[3] || ZAD[x[2]])}</span>`).join('')}${(c in ZNOT ? ZNOT[c] : 'Kupa sonuçları sıralamayı kaydırabilir.') ? `<small>${E(c in ZNOT ? ZNOT[c] : 'Kupa sonuçları sıralamayı kaydırabilir.')}</small>` : ''}</div>`);
    return t.innerHTML;
  }
  // ---- Tablo filtreleri (FotMob: Tumu / Ic saha / Deplasman / Son 5 mac). Yalniz eksiksiz mac kaydi olan liglerde; xG ve fikstur zorlugu verisi yok.
  function ligKayitlari(c) {
    const m = new Map(), ekle = (n, H, f, a) => { if (!m.has(n)) m.set(n, []); m.get(n).push({ H, f, a, r: f > a ? 'G' : f < a ? 'M' : 'B' }); };
    try {
      const tk = Object.entries(TM).filter(([, v]) => v.l === c);
      if (tk.length) {
        if (typeof SLG === 'undefined' || !tk.every(([n, v]) => (SLG[n] || []).length === v.w + v.d + v.o)) return null;
        tk.forEach(([n]) => SLG[n].forEach(r => ekle(n, !!r.H, +r.f, +r.c)));
        return m;
      }
      let l = [];
      if (c === 'CL' && typeof CLR !== 'undefined') l = CLR.map(r => ({ h: r.h, a: r.a, x: +r.x, y: +r.y }));
      else if (typeof EUR !== 'undefined' && EUR[c]) l = String(EUR[c]).split('\n').map(z => { const [h, a, x, y] = z.split('|'); return { h, a, x: +x, y: +y }; });
      l = l.filter(r => r.h && r.a && Number.isFinite(r.x) && Number.isFinite(r.y));
      if (!l.length) return null;
      l.forEach(r => { ekle(r.h, true, r.x, r.y); ekle(r.a, false, r.y, r.x); });
      return m;
    } catch (e) { return null; }
  }
  const TFILT = [['all', 'Tümü'], ['ev', 'İç Saha'], ['dep', 'Deplasman'], ['son5', 'Son 5 maç']];
  let LTF = { c: '', f: 'all' };
  function ligTabloFiltre(c, f) {
    const K = ligKayitlari(c); if (!K) return '';
    const sat = [];
    K.forEach((l0, n) => {
      const l = f === 'ev' ? l0.filter(x => x.H) : f === 'dep' ? l0.filter(x => !x.H) : f === 'son5' ? l0.slice(-5) : l0;
      const v = { n, w: 0, d: 0, l: 0, f: 0, a: 0, p: 0, fm: l.slice(-5) };
      l.forEach(x => { v.f += x.f; v.a += x.a; if (x.r === 'G') { v.w++; v.p += 3; } else if (x.r === 'B') { v.d++; v.p++; } else v.l++; });
      sat.push(v);
    });
    sat.sort((x, y) => y.p - x.p || (y.f - y.a) - (x.f - x.a) || y.f - x.f || x.n.localeCompare(y.n, 'tr'));
    const satir = (v, i) => {
      const k = v.n, nx = R.filter(x => x.c === c && (ayniId(x.h, k) || ayniId(x.a, k)) && stt(x).k === 'wait').sort((p, q) => p.t - q.t)[0], op = nx ? (ayniId(nx.h, k) ? nx.a : nx.h) : '';
      const nxh = nx ? `<td class="nx" data-kmm="${E(key(nx))}" title="${E(nx.h + ' – ' + nx.a)} · ${E(uzunTarih(nx.t))}, ${hm(nx.t)}">${bd(op)}</td>` : '<td class="nx"></td>';
      return `<tr><td>${i + 1}</td><td class="tk" data-tm="${E(k)}">${bd(k)}<span>${E(k)}</span></td><td>${v.w + v.d + v.l}</td><td>${v.w}</td><td>${v.d}</td><td>${v.l}</td><td>${v.f}-${v.a}</td><td>${v.f - v.a > 0 ? '+' : ''}${v.f - v.a}</td><td><b>${v.p}</b></td>
        <td class="fm">${v.fm.map(r => `<i class="kmkare ${sonuc(r.r)}">${r.r}</i>`).join('')}</td>${nxh}</tr>`;
    };
    return card('kmtablo', `<h3 class="kmb">${E(ligAd(c))}</h3><table><thead><tr><th>#</th><th class="tk">Takım</th><th>O</th><th>G</th><th>B</th><th>M</th><th>+/-</th><th>AV</th><th>PUAN</th><th>Form</th><th>Sonraki</th></tr></thead><tbody>${sat.map(satir).join('')}</tbody></table>`);
  }
  function ligTabloSekme(c) {
    if (LTF.c !== c) LTF = { c, f: 'all' };
    const var_ = !!ligKayitlari(c);
    const cips = var_ ? `<div class="kmtf-c">${TFILT.map(([k, ad]) => `<button type="button" data-kmtf="${k}" class="${LTF.f === k ? 'on' : ''}">${ad}</button>`).join('')}</div>` : '';
    const govde = LTF.f === 'all' || !var_ ? ligTabloZ(c) : ligTabloFiltre(c, LTF.f);
    if (!govde) return '';
    return cips ? govde.replace(/(<section[^>]*class="[^"]*kmtablo[^"]*"[^>]*>)/, '$1' + cips) : govde;
  }
  const haftaAd = rd => { const s = String(rd || ''); const m = /(\d+)\s*$/.exec(s); return /regular season|hafta/i.test(s) && m ? m[1] + '. Hafta' : (s || 'Maçlar'); };
  // API liglerinde tam sezon fiksturu (data/api/<C>/<S>/fixtures.json) esas alinir: tum maclar, gercek tarih ve hafta numarasi.
  // R'deki karsiligi (tahminli, tiklanabilir kayit) varsa o kullanilir; yoksa yalnizca gosterim kaydi (bt) olusur.
  const FXBIT = new Set(['FT', 'AET', 'PEN', 'AWD', 'WO']);
  function ligTurlarApi(c) {
    if (!APIL.has(c)) return null;
    const fx = apiJ(`${c}/${APIS}/fixtures.json`), ids = apiIds();
    if (!fx || !Array.isArray(fx.m) || !fx.m.length || !ids) return null;
    const rL = R.filter(m => m.c === c), rAd = new Set(); rL.forEach(x => { rAd.add(x.h); rAd.add(x.a); });
    const tAd = new Set(tabloSatir(c).map(v => v.n)), ad = {}, puan = n => (rAd.has(n) ? 2 : 0) + (tAd.has(n) ? 1 : 0);
    Object.entries(ids).forEach(([n, id]) => { if (!ad[id] || puan(n) > puan(ad[id])) ad[id] = n; });
    const kul = new Set(), ms = [];
    fx.m.forEach(r => {
      const t = Date.parse(r[1]); if (!t) return;
      const h = ad[r[2]] || (fx.tn && fx.tn[r[2]]), a = ad[r[3]] || (fx.tn && fx.tn[r[3]]); if (!h || !a) return;
      // ayni ev/deplasman eslesmesi; ertelenen macta R'deki eski tarihli kayit da eslesir (45 gun), tarih fiksturden alinir
      let ri = -1, en = 45 * 864e5;
      rL.forEach((x, i) => { const f = Math.abs(+x.t - t); if (!kul.has(i) && f < en && (ayniId(x.h, h) || ayniTk(x.h, h)) && (ayniId(x.a, a) || ayniTk(x.a, a))) { ri = i; en = f; } });
      let m;
      if (ri >= 0) { kul.add(ri); m = rL[ri]; if (Math.abs(+m.t - t) > 2 * 3600e3) m = Object.assign({}, m, { t: new Date(t) }); } else {
        m = { c, t: new Date(t), h, a, bt: 1 };
        const k = key(m); if (!RES[k] && FXBIT.has(r[6]) && r[4] != null && r[5] != null) RES[k] = r[4] + '-' + r[5];
      }
      ms.push({ m, t, w: r[7] != null && r[7] !== '' ? String(r[7]) : null });
    });
    // fiksturde karsiligi bulunmayan R kayitlari (ornegin farkli yazilmis ad) kaybolmasin: en yakin haftaya
    rL.forEach((x, i) => { if (!kul.has(i)) ms.push({ m: x, t: +x.t, w: null }); });
    ms.sort((p, q) => p.t - q.t);
    const l = [];
    ms.forEach(o => {
      let g = o.w != null ? l.find(x => x.w === o.w) : null;
      if (!g && o.w == null) g = l.slice().reverse().find(x => Math.abs(o.t - x.l[x.l.length - 1].t) <= 3.5 * 864e5) || null;
      if (!g) { g = { w: o.w, l: [] }; l.push(g); }
      g.l.push(o.m);
    });
    l.forEach(g => g.l.sort((p, q) => p.t - q.t));
    // ertelenen tek mac haftanin tarih araligini bozmasin: hafta zamani = medyan
    l.forEach(g => { g.md = +g.l[Math.floor(g.l.length / 2)].t; });
    l.sort((p, q) => p.md - q.md);
    return l;
  }
  function ligTurlar(c) {
    const ap = ligTurlarApi(c);
    if (ap) { ap.forEach(g => { const ic = g.l.filter(m => Math.abs(+m.t - g.md) <= 4 * 864e5); g.ad = turAralik(ic.length ? ic : g.l);g.alt = g.w != null ? turAd(g.w) : ''; }); return ap; }
    const ms = R.filter(m => m.c === c);
    // R'de olmayan biten lig maclari (finished.json; ornegin elle listenin bittigi ile API penceresi arasindaki gunler) eklenir
    BITEN.forEach(x => {
      if (!x || x.c !== c || !Number.isFinite(+x.x) || !Number.isFinite(+x.y)) return; const t = Date.parse(x.t); if (!t) return;
      if (ms.some(m => Math.abs(+m.t - t) < 3 * 3600e3 && (ayniTk(m.h, x.h) || ayniTk(m.a, x.a) || ayniId(m.h, x.h) || ayniId(m.a, x.a)))) return;
      const m = { c, t: new Date(t), h: tkKanon(x.h), a: tkKanon(x.a), bt: 1 }, k = key(m);
      if (!RES[k]) RES[k] = x.x + '-' + x.y; ms.push(m);
    });
    ms.sort((a, b) => a.t - b.t); const l = [];
    // tur bilgisi (rd) varsa hafta; yoksa birbirine 3,5 gunden yakin maclar ayni maç haftasi sayilir (etiket: tarih araligi)
    ms.forEach(m => {
      let g = m.rd ? l.find(x => x.k === m.rd) : null;
      if (!m.rd) { const s0 = l[l.length - 1]; if (s0 && !s0.rd && m.t - s0.l[s0.l.length - 1].t <= 3.5 * 864e5) g = s0; }
      if (!g) { g = { k: m.rd || ('t' + m.t), rd: !!m.rd, ad: m.rd ? haftaAd(m.rd) : '', l: [] }; l.push(g); }
      g.l.push(m);
    });
    l.forEach(g => { if (!g.ad) g.ad = turAralik(g.l); });
    return l;
  }
  function turAralik(ms) {
    const ay = t => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
    const t0 = ms[0].t, t1 = ms[ms.length - 1].t;
    return dk(t0) === dk(t1) ? ay(t0) : (new Date(t0).getMonth() === new Date(t1).getMonth() ? new Date(t0).getDate() + '–' + ay(t1) : ay(t0) + ' – ' + ay(t1));
  }
  const lfSatir = m => { const s = stt(m); return `<div class="kmlf"${m.bt ? '' : ` data-kmm="${E(key(m))}"`}><span class="b">${E(m.h)}${bd(m.h)}</span><em>${s.sc ? `${E(s.sc[0])} - ${E(s.sc[1])}` : hm(m.t)}</em><span>${bd(m.a)}${E(m.a)}</span></div>`; };
  const gunlere = ms => { const g = []; ms.forEach(m => { const d = dk(m.t); let x = g[g.length - 1]; if (!x || x.d !== d) { x = { d, t: m.t, l: [] }; g.push(x); } x.l.push(m); }); return g; };
  const gunBaslik = t => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' });
  const gunHtml = l => gunlere(l).map(d => `<div class="kmhf-g">${E(gunBaslik(d.t))}</div>${d.l.map(lfSatir).join('')}`).join('');
  let LHF = { c: '', i: -1 };
  function ligHafta(c) {
    const tr = ligTurlar(c); if (!tr.length) return '';
    if (LHF.c !== c || LHF.n !== tr.length || LHF.i < 0 || LHF.i >= tr.length) {
      // guncel hafta: bitmemis maci olan ilk hafta (medyani 4 gunden eski ertelenmis haftalar sayilmaz)
      const bug = Date.now() - 3 * 3600e3, esik = Date.now() - 4 * 864e5;
      let i = tr.findIndex(g => (g.md == null || g.md >= esik) && g.l.some(m => m.t >= bug || stt(m).k === 'wait' || stt(m).k === 'live')); if (i < 0) i = tr.length - 1;
      LHF = { c, i, n: tr.length };
    }
    const g = tr[LHF.i];
    return card('kmlfk kmhf', `<div class="kmmh"><button class="kmok" data-kmhf="-1" ${LHF.i > 0 ? '' : 'disabled'} aria-label="Önceki hafta">‹</button><div><h3>${E(g.ad)}</h3><small>${g.alt ? E(g.alt) + ' · ' : ''}${E(ligAd(c))}</small></div><button class="kmok" data-kmhf="1" ${LHF.i < tr.length - 1 ? '' : 'disabled'} aria-label="Sonraki hafta">›</button></div>${gunHtml(g.l)}`);
  }
  function ligMaclar(c) {
    const tr = ligTurlar(c); if (!tr.length) return card('kmlfk', '<p class="kmbos">Bu lig için kayıtlı maç yok.</p>');
    const son = Date.now() + 7 * 864e5; // tam fikstur: gelecekteki haftalar listeyi sisirmesin
    return tr.filter(g => +g.l[0].t <= son).reverse().map(g => card('kmlfk kmhf', `<div class="kmmh kmmh1"><div><h3>${E(g.ad)}</h3>${g.alt ? `<small>${E(g.alt)}</small>` : ''}</div></div>${gunHtml(g.l)}`)).join('');
  }
  let LGS = { c: '', s: 'o', y: 0 }; window.KMLigY = () => LGS.y; // gecmis sezon secili mi (gunun-kuponu.js)
  const sezonAd = () => { const d = new Date(), y = d.getUTCFullYear(); return d.getUTCMonth() >= 6 ? `${y}/${y + 1}` : `${y - 1}/${y}`; };
  // ===== API-Football gecmis ve sezon verisi (data/api, tools/fetch-history.mjs; 21 Kas 2026) =====
  // Dosyalar tembel yuklenir (tmV: gelince yeniden cizilir). Veri yoksa kart gizlenir; uydurma yok.
  const APIS = 2026, APIL = new Set(['SL', 'TFF', 'PL', 'LL', 'SA', 'BL', 'L1', 'ERE', 'POR', 'BEL', 'SCO', 'KSA', 'BRA', 'ARG', 'MLS', 'MX']);
  const apiJ = yol => tmV('api:' + yol, () => fetch('data/api/' + yol).then(r => r.ok ? r.json() : null).catch(() => null));
  const apiIds = () => { const j = tmV('idsjson', () => fetch('data/teams/ids.json').then(r => r.ok ? r.json() : null)); return (j && j.t) || null; };
  const takimId = n => { const t = apiIds(); return t ? (t[n] || null) : null; };
  // takim adi baska kaynakta farkli yazilmis olabilir (Manchester United / Man United): bilinen adlara esle
  const tkKanon = n => { const t = apiIds(); if (!n || !t || t[n] || (typeof TC !== 'undefined' && TC[n])) return n; const k = Object.keys(t).find(x => ayniTk(n, x)); return k || n; };
  window.kmTkKanon = tkKanon;
  const takimLig = n => { try { const l = TM[n] && TM[n].l; return APIL.has(l) ? l : null; } catch (e) { return null; } };
  const oyFoto = id => (+id > 0 ? `https://media.api-sports.io/football/players/${+id}.png` : '');
  const sezAd = s => (['BRA', 'ARG', 'MLS'].includes(s.c) ? String(s.s) : `${s.s}-${String(s.s + 1).slice(2)}`);
  const APIKAY = '<p class="kmkay">Kaynak: API-Football</p>';
  const sr2 = (a, b) => (b == null || b === '' ? '' : `<div class="kmsr"><span>${a}</span><b>${b}</b></div>`);
  // lig: gol / asist / sari / kirmizi kralligi (guncel sezon)
  let KRL = 0; // krallik sekmesi (mobil): 0 gol, 1 asist, 2 sari, 3 kirmizi
  function ligKrallar(c, sz) {
    if (!APIL.has(c)) return '';
    const SZ = sz || APIS;
    const t = apiJ(`${c}/${SZ}/top.json`); if (!t || !(t.g || []).length) return '';
    const sat = r => { const [a, b] = renk(r[3]); return `<div class="kmec" data-pn="${E(r[3] + '|' + r[1])}"><span class="kmav" style="--ka:${a};--kb:${b}"><i>${E(basH(r[1]))}</i>${fotoImg(oyFoto(r[0]))}</span><div><b>${E(r[1])}</b><small>${bd(r[3])}${E(r[3])}</small></div><em>${r[4]}</em></div>`; };
    const kol = (ad, l, i) => `<div class="${KRL === i ? 'on' : ''}"><h4>${ad}</h4>${(l || []).filter(r => r[4] > 0).slice(0, 5).map(sat).join('') || '<p class="kmbos">Veri yok.</p>'}</div>`;
    // mobilde dort liste alt alta cok uzuyordu: sekmeli (masaustunde sekmeler gizli, dort sutun)
    const AD = ['Gol', 'Asist', 'Sarı kart', 'Kırmızı kart'];
    const sek = `<div class="kmsek kmkral-t">${AD.map((a, i) => `<button type="button" data-kmkrl="${i}" class="${KRL === i ? 'on' : ''}">${a}</button>`).join('')}</div>`;
    return card('kmec3 kmkral', `<h3 class="kmb">Krallıklar <small>${E(sezAd({ c, s: SZ }))}</small></h3>${sek}<div class="kmuc kmuc4">${kol(AD[0], t.g, 0)}${kol(AD[1], t.a, 1)}${kol(AD[2], t.y, 2)}${kol(AD[3], t.r, 3)}</div>${APIKAY}`);
  }
  // lig: gecmis sezon secici (data/api/<C>/<S>/, istek yok). Yalnizca puan durumu dosyasi olan sezonlar listelenir.
  function ligSezonlar(c) {
    if (!APIL.has(c)) return [];
    const l = [];
    for (let s = APIS - 1; s >= APIS - 5; s--) { const st = apiJ(`${c}/${s}/standings.json`); if (st && st.rows && st.rows.length) l.push(s); }
    return l;
  }
  const haftaApi = h => (/^\d+$/.test(String(h || '')) ? h + '. Hafta' : haftaAd(h));
  function ligApiTablo(c, s, vurguId, kisa) {
    const st = apiJ(`${c}/${s}/standings.json`);
    const bas = `<h3 class="kmb">${DAR.matches ? ligLg(c, 'orta') : ''}${E(ligAd(c))} <small>${E(sezAd({ c, s }))}</small></h3>`;
    if (st === undefined) return card('kmtablo', bas + '<p class="kmbos">Yükleniyor…</p>');
    const rows = (st && st.rows) || [];
    if (!rows.length) return card('kmtablo', bas + '<p class="kmbos">Bu sezon için puan durumu verisi yok.</p>');
    const tv = DAR.matches ? `<div class="kmtv"><button data-kmtv="k" class="on">Kısa</button><button data-kmtv="t">Tam</button><button data-kmtv="f">Form</button></div>` : '';
    try { if (window.kmTeamIdEk) rows.forEach(v => kmTeamIdEk(v.n, +v.tid)); } catch (e) { }
    const satir = v => `<tr class="${vurguId && +v.tid === +vurguId ? 'hl' : ''}"><td>${v.r}</td><td class="tk" data-tm="${E(v.n)}">${bd(v.n)}<span>${E(v.n)}</span></td><td>${v.pl ?? (v.w + v.d + v.l)}</td><td>${v.w}</td><td>${v.d}</td><td>${v.l}</td><td>${v.f}-${v.a}</td><td>${v.gd > 0 ? '+' : ''}${v.gd ?? (v.f - v.a)}</td><td><b>${v.p}</b></td>
        <td class="fm">${String(v.form || '').slice(-5).split('').filter(r => /[GBM]/.test(r)).map(r => `<i class="kmkare ${sonuc(r)}">${r}</i>`).join('')}</td></tr>`;
    const grup = [...new Set(rows.map(r => r.gr || ''))];
    if (kisa) {
      const ks = v => `<tr class="${vurguId && +v.tid === +vurguId ? 'hl' : ''}"><td>${v.r}</td><td class="tk" data-tm="${E(v.n)}">${bd(v.n)}<span>${E(v.n)}</span></td><td>${v.pl ?? (v.w + v.d + v.l)}</td><td>${v.gd > 0 ? '+' : ''}${v.gd ?? (v.f - v.a)}</td><td><b>${v.p}</b></td></tr>`;
      const kt = l => `<table><thead><tr><th>#</th><th class="tk">Takım</th><th>O</th><th>AV</th><th>P</th></tr></thead><tbody>${l.map(ks).join('')}</tbody></table>`;
      return card('kmtablo kmtablo-k', bas + (grup.length > 1 ? grup.map(g => `<h4 class="kmgr">${E(g)}</h4>${kt(rows.filter(r => (r.gr || '') === g))}`).join('') : kt(rows)) + APIKAY);
    }
    const tbl = l => `<table><thead><tr><th>#</th><th class="tk">Takım</th><th>O</th><th>G</th><th>B</th><th>M</th><th>+/-</th><th>AV</th><th>PUAN</th><th>Form</th></tr></thead><tbody>${l.map(satir).join('')}</tbody></table>`;
    const govde = grup.length > 1 ? grup.map(g => `<h4 class="kmgr">${E(g)}</h4>${tbl(rows.filter(r => (r.gr || '') === g))}`).join('') : tbl(rows);
    return card('kmtablo', tv + bas + govde + APIKAY);
  }
  // ===== Takim basina tum maclar dizini (data/api/takim/<id>.json, tools/team-index.mjs; istek yok) =====
  // m: [tarihISO, C, S, evId, depId, evGol, depGol, durum, tur], t: { id: ad }
  const YAR = { SL: 'Süper Lig', TFF: 'Trendyol 1. Lig', PL: 'Premier Lig', LL: 'La Liga', SA: 'Serie A', BL: 'Bundesliga', L1: 'Ligue 1', ERE: 'Eredivisie', POR: 'Liga Portugal', BEL: 'Belçika Pro Lig', SCO: 'İskoçya Premiership', KSA: 'Suudi Pro Lig', BRA: 'Brezilya Serie A', ARG: 'Arjantin Ligi', MLS: 'MLS', MX: 'Liga MX',
    CL: 'Şampiyonlar Ligi', EL: 'Avrupa Ligi', ECL: 'Konferans Ligi', USC: 'UEFA Süper Kupa', FAC: 'FA Cup', EFL: 'İngiltere Lig Kupası', CDR: 'İspanya Kral Kupası', CIT: 'İtalya Kupası', DFB: 'Almanya Kupası', CDF: 'Fransa Kupası', TUK: 'Türkiye Kupası', KNV: 'Hollanda Kupası', TDP: 'Portekiz Kupası', BCP: 'Belçika Kupası', SFA: 'İskoçya Kupası', CBR: 'Brezilya Kupası', CAR: 'Arjantin Kupası',
    TRSK: 'Türkiye Süper Kupası', ENCS: 'Community Shield', ESSK: 'İspanya Süper Kupası', ITSK: 'İtalya Süper Kupası', DESK: 'Almanya Süper Kupası', FRTC: 'Fransa Süper Kupası', NLSK: 'Hollanda Süper Kupası', PTSK: 'Portekiz Süper Kupası', BESK: 'Belçika Süper Kupası', SASK: 'Suudi Süper Kupası', BRSC: 'Brezilya Süper Kupası', ARTC: 'Arjantin Şampiyonlar Kupası', ARSC: 'Arjantin Süper Kupası', MXCC: 'Campeón de Campeones',
    UNL: 'Uluslar Ligi', WC: 'Dünya Kupası', EURO: 'Avrupa Şampiyonası', WCQE: 'Dünya Kupası Avrupa Elemeleri', EUROQ: 'EURO Elemeleri', COPA: 'Copa América', WCQSA: 'Dünya Kupası G. Amerika Elemeleri', FRI: 'Hazırlık maçı' };
  const yarAd = c => YAR[c] || ligAd(c) || c;
  const turAd = r => {
    const t = String(r || '').trim(); if (!t) return '';
    let m;
    if ((m = /^(?:Regular Season|Apertura|Clausura|League Stage|Group Stage|1st Phase|2nd Phase)\s*-\s*(\d+)$/i.exec(t))) return m[1] + '. Hafta';
    if (/^\d+$/.test(t)) return t + '. Hafta';
    if ((m = /^Group\s+([A-Z0-9]+)(?:\s*-\s*\d+)?$/i.exec(t))) return 'Grup ' + m[1];
    const TR = [[/^Final$/i, 'Final'], [/^Semi-finals?$/i, 'Yarı final'], [/^Quarter-finals?$/i, 'Çeyrek final'], [/^Round of 16$/i, 'Son 16'], [/^Round of 32$/i, 'Son 32'], [/^Round of 64$/i, 'Son 64'], [/^(?:Knockout Round Play-offs|Play-offs?)$/i, 'Play-off'], [/^3rd Place Final$/i, 'Üçüncülük maçı'],
      [/^(\d)(?:st|nd|rd|th) Qualifying Round$/i, '$1. ön eleme'], [/^(\d)(?:st|nd|rd|th) Round$/i, '$1. tur'], [/^Preliminary Round$/i, 'Ön tur'], [/^8th Finals$/i, 'Son 16'], [/^Friendlies.*$/i, ''], [/^Friendly International$/i, ''], [/^League ([A-D]) - (\d+)$/i, '$1 Ligi · $2. Hafta']];
    for (const [re, tr] of TR) if (re.test(t)) return t.replace(re, tr);
    return t;
  };
  const takimIdx = n => { const id = takimId(n); return id ? apiJ('takim/' + id + '.json') : null; };
  const BITTI = new Set(['FT', 'AET', 'PEN']);
  // ---- milli takim sayfasi (25 Kas 2026): data/api/milli/<id>.json (tools/fetch-milli.mjs, tumu API-Football) ----
  // Kulup takimlari gibi form, puan durumu (turnuva grubu), kadro + antrenor, oyuncu istatistikleri. Kulup (TM[n]) ise kullanilmaz.
  function milliV(n) {
    if (TM[n] && TM[n].l) return null;
    const ix = apiJ('milli/index.json'); if (!ix || !ix.t) return null;
    let id = takimId(n); if (!id || !ix.t[id]) id = (Object.entries(ix.t).find(([, v]) => v === n) || [])[0];
    if (!id) return null;
    const v = apiJ('milli/' + id + '.json');
    return v && v.m ? v : null;
  }
  const milliBiten = v => (v.m || []).filter(r => BITTI.has(r[7]) && r[5] != null && r[6] != null);
  // son 5 resmi/hazirlik maci, eskiden yeniye (son5 bicimi: r, H, f, c, o)
  function milliSon5(n, v) {
    return milliBiten(v).slice(0, 5).reverse().map(r => { const H = r[3] === n || +takimId(r[3]) === v.id, f = H ? r[5] : r[6], c = H ? r[6] : r[5]; return { r: f > c ? 'G' : f < c ? 'M' : 'B', H, f, c, o: H ? r[4] : r[3] }; });
  }
  const grupAd = g => String(g || '').replace(/^League ([A-D]) - Group ([A-Z0-9]+)$/i, '$1 Ligi · $2 Grubu').replace(/^Group ([A-Z0-9]+)$/i, '$1 Grubu').replace(/^Group Stage$/i, 'Grup');
  const milliYarAd = c => (YAR[c] || (typeof N !== 'undefined' && N[c] && ligAd(c)) || String(c || ''));
  function milliTablo(n, v) {
    if (!v || !Array.isArray(v.tb) || !v.tb.length) return '';
    return v.tb.map(t => card('kmtablo', `<h3 class="kmb">${(YAR[t.c] || (typeof N !== 'undefined' && N[t.c])) ? ligLg(t.c, 'orta') : ''}${E(milliYarAd(t.c))}${t.gr ? ` <small class="kmmut">${E(grupAd(t.gr))}</small>` : ''}</h3><table><thead><tr><th>#</th><th class="tk">Takım</th><th>O</th><th>G</th><th>B</th><th>M</th><th>+/-</th><th>AV</th><th>PUAN</th></tr></thead><tbody>${t.rows.map(r => {
      const [s, ad, tid, o, g, b, m, a, y, p] = r, av = a - y;
      return `<tr class="${tid === v.id ? 'hl' : ''}"><td>${s}</td><td class="tk" data-tm="${E(ad)}">${bd(ad)}<span>${E(ad)}</span></td><td>${o}</td><td>${g}</td><td>${b}</td><td>${m}</td><td>${a}-${y}</td><td>${av > 0 ? '+' : ''}${av}</td><td><b>${p}</b></td></tr>`;
    }).join('')}</tbody></table><p class="kmkay">Kaynak: API-Football</p>`)).join('');
  }
  function milliSezon(n, v) {
    const l = milliBiten(v).filter(r => r[10] === v.s); if (!l.length) return '';
    let w = 0, d = 0, f = 0, c = 0; l.forEach(r => { const H = r[3] === n || +takimId(r[3]) === v.id, x = H ? r[5] : r[6], y = H ? r[6] : r[5]; f += x; c += y; if (x > y) w++; else if (x === y) d++; });
    const sr = (a, b) => `<div class="kmsr"><span>${a}</span><b>${b}</b></div>`;
    const tb = (v.tb || [])[0], sira = tb && (tb.rows.find(r => r[2] === v.id) || [])[0];
    return card('kmsezkart', `<h3 class="kmb">Sezon özeti <small class="kmmut">${E(v.s)}</small></h3>${sira ? sr(E(milliYarAd(tb.c)) + ' sırası', sira + '.') : ''}${sr('Maç', l.length)}${sr('G / B / M', `${w} / ${d} / ${l.length - w - d}`)}${sr('Atılan / Yenilen', `${f} / ${c}`)}${(v.diz || ((milliG(v) || {}).lu || {}).diz) ? sr('Son diziliş', E(v.diz || milliG(v).lu.diz)) : ''}${v.co && v.co.n ? sr('Teknik direktör', E(v.co.n)) : ''}`);
  }
  // ---- Euro 2028 elemeleri kurasi, turnuva gecmisi, son 2 yil istatistigi (8 Ara 2026) ----
  // data/api/milli/g/<id>.json + euro2028.json (tools/milli-gecmis.mjs; yerel API turnuva verisinden, istek harcamaz)
  const milliG = v => (v && v.id ? apiJ('milli/g/' + v.id + '.json') : null);
  const milliAdI = id => { const ix = apiJ('milli/index.json'); return (ix && ix.t && ix.t[id]) || String(id); };
  function milliE28(n, v) {
    if (!v || (v.tb || []).some(t => t.c === 'EUROQ')) return ''; // API grubu yayinladiysa milliTablo gosterir
    const k = apiJ('milli/euro2028.json'); if (!k || !k.gr) return '';
    const qf = k.qf && k.qf[v.id], gr = qf || Object.keys(k.gr).filter(g => k.gr[g].includes(v.id));
    if (!gr.length) return '';
    const tablo = g => {
      const rows = k.gr[g].map((x, i) => {
        const num = typeof x === 'number', ad = num ? milliAdI(x) : x, ben = num ? x === v.id : !!qf;
        return `<tr class="${ben ? 'hl' : ''}"><td>${i + 1}</td>${num ? `<td class="tk" data-tm="${E(ad)}">${bd(ad)}<span>${E(ad)}</span></td>` : `<td class="tk"><span class="kmtg-yer">${E(ad)}</span></td>`}<td>0</td><td>0</td><td>0</td><td>0</td><td>0-0</td><td>0</td><td><b>0</b></td></tr>`;
      }).join('');
      const yol = qf ? `<p class="kmkay">${E(n)}, Uluslar Ligi çeyrek finali sonucuna göre bu gruba ${/galibi/.test(k.gr[g][0]) ? 'kazanırsa' : 'kaybederse'} girer.</p>` : '';
      return card('kmtablo', `<h3 class="kmb">${ligLg('EUROQ', 'orta')}Euro 2028 Elemeleri <small class="kmmut">${E(g)} Grubu</small></h3><table><thead><tr><th>#</th><th class="tk">Takım</th><th>O</th><th>G</th><th>B</th><th>M</th><th>+/-</th><th>AV</th><th>PUAN</th></tr></thead><tbody>${rows}</tbody></table>${yol}<p class="kmkay">Kura: UEFA, 6 Aralık 2026. Grup maçları 26 Mart 2027'de başlar, Kasım 2027'de biter; play-off Mart 2028. Fikstür ve puan durumu açıklanınca otomatik eklenir.</p>`);
    };
    return gr.map(tablo).join('');
  }
  // turnuva adi + yili (EUROQ 2023 -> Euro 2024 Elemeleri)
  const milliTurnuva = h => {
    const s = +h.s;
    return ({ EUROQ: `Euro ${s + 1} Elemeleri`, EURO: `Euro ${s === 2021 ? 2020 : s}`, WCQE: `Dünya Kupası ${s >= 2024 ? 2026 : 2022} Elemeleri`, WC: `Dünya Kupası ${s}`,
      UNL: `Uluslar Ligi ${s}-${String((s + 1) % 100).padStart(2, '0')}`, COPA: `Copa América ${s}`, WCQSA: `Dünya Kupası ${s} G. Amerika Elemeleri`, FRI: `Hazırlık maçları ${s}` })[h.c] || `${milliYarAd(h.c)} ${s}`;
  };
  const milliSonuc = h => {
    const ko = /^(Final|Semi-finals?|Quarter-finals?|Round of \d+|3rd Place Final|Play-offs?.*)$/i.test(h.son || '');
    const el = h.c === 'EUROQ' || h.c === 'WCQE' || h.c === 'WCQSA';
    if (ko) { const t = turAd(h.son) || h.son; return el ? (/^Play/i.test(h.son) ? 'Play-off' : 'Play-off · ' + t) : t; }
    if (h.r) return `${h.r}.${h.gr ? ` <small>${E(grupAd(h.gr))}</small>` : ''}`;
    return h.c === 'FRI' ? `${h.pl} maç` : '–';
  };
  function milliGecmis(n, v) {
    const g = milliG(v); if (!g || !Array.isArray(g.ht) || !g.ht.length) return '';
    const DUR = { PST: 'Ertelendi', CANC: 'İptal', ABD: 'Yarıda kaldı', AWD: 'Hükmen', WO: 'Hükmen', NS: '–', TBD: '–' };
    const tr2 = t => turAd(String(t || '').replace(/^Qualifying Round - /i, 'Group Stage - ').replace(/^Group ([A-Z]) - (d+)$/i, 'Group Stage - $2'));
    const mac = x => { const sk = x[4] != null && x[5] != null; return `<div class="kmlf kmtg-l"><span class="b">${E(x[2])}${bd(x[2])}</span><em>${sk ? `${x[4]} - ${x[5]}` : E(DUR[x[6]] || x[6] || '–')}<small>${E(new Date(x[1]).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }))}</small>${tr2(x[7]) ? `<small>${E(tr2(x[7]))}</small>` : ''}</em><span>${bd(x[3])}${E(x[3])}</span></div>`; };
    const sat = h => `<details class="kmtg"><summary><span class="kmtg-a">${h.c !== 'FRI' ? ligLg(h.c, 'kucuk') : ''}${E(milliTurnuva(h))}</span><span class="kmtg-s">${milliSonuc(h)}</span><span>${h.w}-${h.d}-${h.l}</span><span>${h.f}:${h.a}</span>${h.p != null ? `<b>${h.p} P</b>` : '<b></b>'}</summary><div class="kmtg-m">${h.m.slice().reverse().map(mac).join('')}</div></details>`;
    const L = g.ht.filter(h => h.c !== 'FRI'), F = g.ht.filter(h => h.c === 'FRI');
    return card('kmgecmis kmtgk', `<h3 class="kmb">Turnuva geçmişi <small>Euro, Dünya Kupası, elemeler, Uluslar Ligi</small></h3>
      <div class="kmtg-h"><span>Turnuva</span><span>Sonuç</span><span>G-B-M</span><span>Gol</span><span></span></div>${L.map(sat).join('')}
      ${F.length ? `<h4 class="kmdkh">Hazırlık maçları</h4>${F.map(sat).join('')}` : ''}<p class="kmkay">Satıra dokununca maçlar açılır. Kaynak: API-Football</p>`);
  }
  function milliApiSezon(n, v) {
    const g = milliG(v); if (!g || !g.oz || !g.oz.n) return '';
    const o = g.oz, d = g.gd || { n: 0 }, DL = ['0–15', '16–30', '31–45', '46–60', '61–75', '76–90'];
    const mx = Math.max(1, ...(d.a || []), ...(d.y || []));
    const bar = d.n ? `<div class="kmdkg">${DL.map((k, i) => `<div><span class="a" style="height:${Math.round(d.a[i] / mx * 100)}%" title="Attığı: ${d.a[i]}"></span><span class="y" style="height:${Math.round(d.y[i] / mx * 100)}%" title="Yediği: ${d.y[i]}"></span><small>${k}</small></div>`).join('')}</div><p class="kmdkl"><i class="a"></i>Attığı gol <i class="y"></i>Yediği gol</p>` : '';
    const f2 = x => x.toFixed(2).replace('.', ',');
    return card('kmsezapi', `<h3 class="kmb">Son 2 yıl istatistikleri <small>resmi + hazırlık</small></h3>
      ${sr2('Maç', o.n)}${sr2('G / B / M', `${o.w} / ${o.d} / ${o.l}`)}${sr2('Atılan / Yenilen', `${o.f} / ${o.a}`)}${sr2('Maç başı gol / yenilen', `${f2(o.f / o.n)} / ${f2(o.a / o.n)}`)}
      ${sr2('Gol yemeden biten', o.cs + ' maç')}${sr2('Gol atamadığı', o.fts + ' maç')}
      ${sr2('Dizilişler', (g.diz || []).slice(0, 3).map(x => `${E(x[0])} <small>(${x[1]})</small>`).join(', '))}
      ${bar ? `<h4 class="kmdkh">Gol dakikaları <small>${d.n} maç</small></h4>${bar}` : ''}${APIKAY}`);
  }
  // sonraki milli mac (uygulama takviminde yoksa API listesinden)
  function milliSonraki(n) {
    const v = milliV(n); if (!v) return '';
    const x = (v.m || []).filter(r => (r[7] === 'NS' || r[7] === 'TBD') && Date.parse(r[1]) > Date.now()).sort((a, b) => Date.parse(a[1]) - Date.parse(b[1]))[0];
    if (!x) return '';
    const t = Date.parse(x[1]), tur = turAd(x[8]);
    return card('kmsonraki', `<div class="kmb2"><h3 class="kmb">Sonraki maç</h3><small class="kmb2-lig">${ligLg(x[2], 'kucuk')}${E(milliYarAd(x[2]))}${tur ? ' · ' + E(tur) : ''}</small></div>
      <div class="kmsm"><div>${bd(x[3], 1)}<b>${E(x[3])}</b></div><div class="kmsm-o"><b>${hm(t)}</b><small>${E(kisaTarih(t))}</small></div><div>${bd(x[4], 1)}<b>${E(x[4])}</b></div></div>`);
  }
  // kadro degeri: Transfermarkt milli takim toplami; yoksa kadrodaki bilinen oyuncu degerleri (kac oyuncudan oldugu yazilir)
  function milliDeger(n, v) {
    const t = tmMilli(n); if (t && t.mv) return E(degerYaz(t.mv));
    if (!v || !window.KMFOOT) return '';
    let s = 0, k = 0; (v.sq || []).forEach(p => { const f = window.KMFOOT[p[0]]; if (f && +f.v > 0) { s += +f.v; k++; } });
    return k ? `${E(degerYaz(s))} <small>${k}/${(v.sq || []).length} oyuncu</small>` : '';
  }
  // oyuncu: API kaydi + (varsa) birlesik dizindeki kulup kaydi (tam ad, kulup istatistik sayfasi)
  // API /players eksik donerse (Macaristan 2026: 2 oyuncu) sezon istatistigi mac basi oyuncu verisinden (milli/g st) tamamlanir
  function milliSt(v) {
    const g = milliG(v), gs = (g && String(g.sz) === String(v.s) && g.st) || {}, vs = v.st || {};
    const nV = Object.keys(vs).length, nG = Object.keys(gs).length;
    if (!nG) return vs;
    if (nV < nG * 0.5) { const o = {}; for (const [k, x] of Object.entries(gs)) o[k] = x.slice(0, 9).concat([(vs[k] && vs[k][9]) || x[9] || '']); return o; }
    const o = Object.assign({}, vs); for (const k in gs) if (!o[k]) o[k] = gs[k]; return o;
  }
  function milliOyuncular(n, v) {
    const L = oyuncuIndeksi().L, sq = v.sq || [], st = milliSt(v), out = [], gor = new Set();
    const bag = (id, ad) => L.find(e => e.id && +e.id === +id) || null;
    const yap = (id, ad, yas, no, mv) => { const e = bag(id, ad), s = st[id]; gor.add(String(id)); return { id, api: ad, n: (e && e.n) || ad, e, yas, no, mv: mv || (s && s[9]) || '', s }; };
    sq.forEach(p => out.push(yap(p[0], p[1], p[2], p[3], p[4])));
    return { kadro: out, hepsi: out.concat(Object.keys(st).filter(id => !gor.has(id)).map(id => yap(+id, st[id][0], null, null, st[id][9]))) };
  }
  const milliTik = (n, o) => o.e && o.e.ps ? `data-pl="${E(o.e.key)}"` : `data-pn="${E(n + '|' + ((o.e && o.e.ad) || o.api))}"`;
  const milliAv = (n, o, cls) => { const [a, b] = renk(n); return `<span class="kmav${cls ? ' ' + cls : ''}" style="--ka:${a};--kb:${b}"><i>${E(basH(o.n))}</i>${fotoImg(fotoUrl(n, { id: o.id, n: o.api }))}</span>`; };
  function milliKadro(n, v) {
    const { kadro: K } = milliOyuncular(n, v);
    if (!K.length) return '';
    const sira = { K: 0, D: 1, O: 2, F: 3, '': 4 }, sayi = x => (x == null || x === '' ? null : +x);
    const DEG = { o: o => o.n, u: () => n, f: o => sayi(o.no), y: o => sayi(o.yas), m: o => o.s ? o.s[1] : null, g: o => o.s ? o.s[4] : null, a: o => o.s ? o.s[5] : null };
    const varsay = (a, b) => sira[a.mv || ''] - sira[b.mv || ''] || (+a.no || 99) - (+b.no || 99) || a.n.localeCompare(b.n, 'tr');
    const l = K.slice().sort((a, b) => {
      if (KSRT.k === 'p') return -varsay(a, b);
      const f = DEG[KSRT.k]; if (!f) return varsay(a, b);
      const x = f(a), y = f(b);
      if (x == null || y == null) return x == null && y == null ? varsay(a, b) : x == null ? 1 : -1;
      const c = typeof x === 'string' ? x.localeCompare(y, 'tr') : x - y;
      return (c * KSRT.d) || varsay(a, b);
    });
    const th = (k, t, cls) => { const on = KSRT.k === k || (k === 'p' && KSRT.k === ''), ok = !on ? '↕' : (k === 'p' ? (KSRT.k === '' ? '↓' : '↑') : KSRT.d < 0 ? '↓' : '↑'); return `<th${cls ? ` class="${cls}"` : ''}><button type="button" class="kmsrt${on ? ' on' : ''}" data-ksrt="${k}" title="Sırala">${t}<i>${ok}</i></button></th>`; };
    const tire = x => x == null || x === '' ? '–' : E(x);
    const sat = o => `<tr ${milliTik(n, o)}><td class="kmkdt-o"><div class="kmkdt-w">${milliAv(n, o)}<b>${E(o.n).replace(/-/g, '‑')}</b></div></td><td>${E(POSAD[o.mv] || '–')}</td><td class="kmkdt-u"><span class="kmuy" data-tm="${E(n)}">${bd(n)}<span>${E(n)}</span></span></td><td>${tire(o.no)}</td><td>${tire(o.yas)}</td><td>${o.s ? o.s[1] : 0}</td><td>${o.s ? o.s[4] : 0}</td><td>${o.s ? o.s[5] : 0}</td></tr>`;
    const [ka, kb] = renk(n), hoca = v.co && v.co.n;
    return card('kmkdt', `<table class="kmkdt-t"><thead><tr>${th('o', 'Oyuncu', 'kmkdt-o')}${th('p', 'Pozisyon')}${th('u', 'Uyruk')}${th('f', 'Forma')}${th('y', 'Yaş')}${th('m', 'Maç')}${th('g', 'Gol')}${th('a', 'Asist')}</tr></thead><tbody>
      ${hoca && KSRT.k === '' ? `<tr class="kmkdt-h"><td class="kmkdt-o"><div class="kmkdt-w"><span class="kmav" style="--ka:${ka};--kb:${kb}"><i>${E(basH(hoca))}</i>${fotoImg(hocaFoto(n, hoca))}</span><b>${E(hoca)}</b></div></td><td>Antrenör</td><td></td><td></td><td></td><td></td><td></td><td></td></tr>` : ''}${l.map(sat).join('')}</tbody></table>
      <p class="kmkay">Son davet listesi. Maç, gol ve asist: ${E(v.s)} sezonu milli maçlar (tüm turnuvalar). Kaynak: API-Football</p>`);
  }
  function milliIstat(n, v) {
    const { hepsi } = milliOyuncular(n, v), L = hepsi.filter(o => o.s);
    if (!L.length) return '';
    const sat = (o, x) => `<div class="kmec" ${milliTik(n, o)}>${milliAv(n, o)}<div><b>${E(o.n)}</b></div><em>${x}</em></div>`;
    const kol = (ad, f, fmt) => { const l = L.map(o => [o, f(o)]).filter(x => +x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 5); return card('kmois3', `<h3 class="kmb">${ad}</h3>${l.length ? l.map(([o, x]) => sat(o, fmt ? fmt(x) : x)).join('') : '<p class="kmbos">Veri yok.</p>'}`); };
    return `<div class="kmois3g">${kol('Goller', o => o.s[4])}${kol('Asistler', o => o.s[5])}${kol('Gol + asist', o => o.s[4] + o.s[5])}${kol('Oyun süresi', o => o.s[3])}${kol('Maçlar', o => o.s[1])}${kol('Sarı kartlar', o => o.s[6])}
      ${kol('Ortalama puan <small>en az 2 maç</small>', o => o.s[1] >= 2 ? +o.s[8] || 0 : 0, x => puanHap((+x).toFixed(2)))}</div>
      <p class="kmkay">${E(v.s)} sezonu milli maçlar (tüm turnuvalar). Kaynak: API-Football</p>`;
  }
  function milliEnCok(n, v) {
    const L = milliOyuncular(n, v).hepsi.filter(o => o.s);
    if (!L.length) return '';
    const sat = (o, x) => `<div class="kmec" ${milliTik(n, o)}>${milliAv(n, o)}<div><b>${E(o.n)}</b><small>${bd(n)}${E(n)}</small></div><em>${x}</em></div>`;
    const kol = (ad, l) => `<div><h4>${ad}</h4>${l.length ? l.map(([o, x]) => sat(o, x)).join('') : '<p class="kmbos">Veri yok.</p>'}</div>`;
    const top = f => L.map(o => [o, f(o)]).filter(x => +x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const pu = top(o => o.s[1] >= 2 ? +o.s[8] || 0 : 0).map(([o, x]) => [o, puanHap((+x).toFixed(2))]);
    return card('kmec3', `<div class="kmuc">${kol('En yüksek puan', pu)}${kol('En çok gol atan', top(o => o.s[4]))}${kol('En çok asist yapan', top(o => o.s[5]))}</div><p class="kmkay">${E(v.s)} sezonu milli maçlar. Kaynak: API-Football</p>`);
  }
  // tek satir (takim sayfasi ve karsilasmalar): ust satir tarih · tur + yarisma; alt satir skor
  function idxSatir(x, t, n) {
    const id = takimId(n), h = t[x[3]] || '–', a = t[x[4]] || '–', fin = BITTI.has(x[7]) && x[5] != null;
    try { if (window.kmTeamIdEk) { kmTeamIdEk(t[x[3]], +x[3]); kmTeamIdEk(t[x[4]], +x[4]); } } catch (e) { }
    let rz = ''; if (fin && id) { const gf = +x[3] === id ? +x[5] : +x[6], ga = +x[3] === id ? +x[6] : +x[5]; rz = gf > ga ? 'g' : gf < ga ? 'm' : 'b'; }
    const DUR = { PST: 'Ertelendi', CANC: 'İptal', ABD: 'Yarıda kaldı', AWD: 'Hükmen', WO: 'Hükmen' };
    const orta = fin ? (n ? '<i class="kmhap ' + (rz || 'b') + '">' : '<i class="kmh2sk">') + x[5] + ' - ' + x[6] + '</i>' : '<b class="kmtm-s">' + E(DUR[x[7]] || (x[7] === 'NS' || x[7] === 'TBD' ? hm(new Date(Date.parse(x[0]))) : x[7])) + '</b>';
    const pen = x[7] === 'PEN' ? ' · pen.' : x[7] === 'AET' ? ' · uzt.' : '';
    let tr = turAd(x[8]); if (DAR.matches && tr && !/hafta/i.test(tr)) tr = ''; // telefonda uzun tur adi (Play-offs - Semi-finals) yazilmaz
    return '<div class="kmtm-r"><div class="kmtm-u"><small>' + E(new Date(Date.parse(x[0])).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })) + (tr ? ' · ' + E(tr) : '') + pen + '</small><small class="kmtm-l">' + E(yarAd(x[1])) + ligLg(x[1], 'kucuk') + '</small></div>'
      + '<div class="kmtm-m"><span data-tm="' + E(h) + '"' + (!n && fin && +x[5] > +x[6] ? ' class="b"' : '') + '><em class="kmtm-ad">' + E(h) + '</em>' + bd(h) + '</span>' + orta + '<span data-tm="' + E(a) + '"' + (!n && fin && +x[6] > +x[5] ? ' class="b"' : '') + '>' + bd(a) + '<em class="kmtm-ad">' + E(a) + '</em></span></div></div>';
  }
  // takim: gecmis sezonlar (dizinde maci olan sezonlar, guncel haric)
  function takimSezonlar(n) {
    const j = takimIdx(n); if (!j || !j.m) return [];
    return [...new Set(j.m.map(x => +x[2]))].filter(s => s < APIS).sort((a, b) => b - a).slice(0, 5);
  }
  let TY = { n: '', y: 0 };
  function takimSezonMaclari(n, s, baslik) {
    const j = takimIdx(n);
    if (j === undefined) return card('kmtm', '<p class="kmbos">Yükleniyor…</p>');
    const hep = ((j && j.m) || []).filter(x => +x[2] === s);
    const c = takimLig(n) || (hep[0] && hep[0][1]);
    const ust = '<h3 class="kmb">' + E(baslik || 'Maçlar') + ' <small>' + E(sezAd({ c: c || '', s })) + ' · ' + hep.length + ' maç</small></h3>';
    if (!hep.length) return card('kmtm', ust + '<p class="kmbos">Bu sezon için maç verisi yok.</p>');
    const ctx = n + '|' + s, yar = [...new Set(hep.map(x => x[1]))], akt = yzSec(ctx, yar);
    const l = akt ? hep.filter(x => x[1] === akt) : hep;
    return card('kmtm kmtm-gs', ust + yzCip(ctx, yar, k => hep.filter(x => x[1] === k).length, hep.length, akt) + l.map(x => idxSatir(x, j.t || {}, n)).join('') + APIKAY);
  }
  function takimGecmisSezon(n, s) {
    const c = takimLig(n), id = takimId(n);
    const tablo = c ? ligApiTablo(c, s, id) : '', yanT = c ? ligApiTablo(c, s, id, 1) : '';
    if (TT === 't') return tablo || card('kmtablo', '<p class="kmbos">Bu sezon için puan durumu verisi yok.</p>');
    if (TT === 'm') return takimSezonMaclari(n, s);
    if (TT === 'k' || TT === 'i') return card('kmtm', '<p class="kmbos">Kadro ve oyuncu istatistikleri güncel sezonu gösterir. Güncel sezona dönmek için üstteki sezon seçiciyi kullan.</p>');
    return takimSezonMaclari(n, s, 'Sezonun maçları') + '<div class="mside">' + yanT + '</div>';
  }
  window.KMTakimY = () => (TY.n === QX ? TY.y : 0);
  // karsilasmalar: iki takimin dizindeki ortak maclari (tum yarismalar), yeniden eskiye
  function idxH2h(m) {
    const a = takimId(m.h), b = takimId(m.a); if (!a || !b) return null;
    const j = takimIdx(m.h); if (!j) return j; // undefined: yukleniyor
    const l = (j.m || []).filter(x => BITTI.has(x[7]) && x[5] != null && ((+x[3] === a && +x[4] === b) || (+x[3] === b && +x[4] === a)));
    return { l, t: j.t || {} };
  }
  function ligApiMaclar(c, s) {
    const fx = apiJ(`${c}/${s}/fixtures.json`), st = apiJ(`${c}/${s}/standings.json`);
    if (fx === undefined || st === undefined) return card('kmlfk', '<p class="kmbos">Yükleniyor…</p>');
    const l = (fx && fx.m) || [];
    if (!l.length) return card('kmlfk', '<p class="kmbos">Bu sezon için maç verisi yok.</p>');
    const ad = {}; ((st && st.rows) || []).forEach(r => { ad[r.tid] = r.n; });
    const tur = []; l.slice().sort((x, y) => Date.parse(x[1]) - Date.parse(y[1])).forEach(x => { let g = tur.find(t => t.k === x[7]); if (!g) { g = { k: x[7], l: [] }; tur.push(g); } g.l.push(x); });
    const DUR = { PST: 'Ertelendi', CANC: 'İptal', ABD: 'Yarıda kaldı', AWD: 'Hükmen', WO: 'Hükmen' };
    const sat = x => { const h = ad[x[2]] || '–', a = ad[x[3]] || '–', sk = x[4] != null && x[5] != null; return `<div class="kmlf"><span class="b">${E(h)}${bd(h)}</span><em>${sk ? `${x[4]} - ${x[5]}` : E(DUR[x[6]] || x[6] || '–')}</em><span>${bd(a)}${E(a)}</span></div>`; };
    const gunler = ms => { const g = []; ms.forEach(x => { const t = Date.parse(x[1]), d = dk(new Date(t)); let y = g[g.length - 1]; if (!y || y.d !== d) { y = { d, t, l: [] }; g.push(y); } y.l.push(x); }); return g; };
    return tur.reverse().map(g => card('kmlfk kmhf', `<div class="kmmh kmmh1"><div><h3>${E(haftaApi(g.k))}</h3><small>${E(sezAd({ c, s }))}</small></div></div>${gunler(g.l).map(d => `<div class="kmhf-g">${E(gunBaslik(d.t))}</div>${d.l.map(sat).join('')}`).join('')}`)).join('');
  }
  // takim: sezon istatistigi (gol dakikalari, gol yemeden, gol atamadan, seri, dizilisler)
  function takimApiSezon(n) {
    const c = takimLig(n), id = takimId(n);
    if (!c) { const v = milliV(n); return v ? milliApiSezon(n, v) : ''; }
    if (!id) return '';
    const t = apiJ(`${c}/${APIS}/teamstats.json`), s = t && t.t && t.t[id]; if (!s) return '';
    const top = a => (a || []).reduce((x, y) => x + (+y || 0), 0);
    const uz = k => /^(91|106)-/.test(k); // uzatma dilimleri lig icin anlamsiz
    const dk = Object.entries(s.gfm || {}).filter(([k]) => /^\d/.test(k) && !uz(k)), dy = Object.entries(s.gam || {}).filter(([k]) => /^\d/.test(k) && !uz(k));
    const mx = Math.max(1, ...dk.map(x => +x[1] || 0), ...dy.map(x => +x[1] || 0));
    const bar = dk.length ? `<div class="kmdkg">${dk.map(([k, v], i) => { const y = +((dy[i] || [])[1]) || 0; return `<div><span class="a" style="height:${Math.round((+v || 0) / mx * 100)}%" title="Attığı: ${+v || 0}"></span><span class="y" style="height:${Math.round(y / mx * 100)}%" title="Yediği: ${y}"></span><small>${E(k.replace('-', '–'))}</small></div>`; }).join('')}</div><p class="kmdkl"><i class="a"></i>Attığı gol <i class="y"></i>Yediği gol</p>` : '';
    const seri = s.seri || {};
    return card('kmsezapi', `<h3 class="kmb">Sezon istatistikleri <small>${E(sezAd({ c, s: APIS }))}</small></h3>
      ${sr2('Gol (ev / dep.)', s.gf ? `${top(s.gf)} <small>${s.gf[0] ?? 0} / ${s.gf[1] ?? 0}</small>` : '')}${sr2('Yenen gol (ev / dep.)', s.ga ? `${top(s.ga)} <small>${s.ga[0] ?? 0} / ${s.ga[1] ?? 0}</small>` : '')}
      ${sr2('Gol yemeden biten', s.cs ? top(s.cs) + ' maç' : '')}${sr2('Gol atamadığı', s.fts ? top(s.fts) + ' maç' : '')}
      ${sr2('En uzun galibiyet serisi', seri.wins ? seri.wins + ' maç' : '')}${sr2('En uzun mağlubiyet serisi', seri.loses ? seri.loses + ' maç' : '')}
      ${sr2('Penaltı (gol / kaçan)', s.pen ? `${s.pen[0] ?? 0} / ${s.pen[1] ?? 0}` : '')}
      ${sr2('Dizilişler', (s.diz || []).slice(0, 3).map(d => `${E(d[0])} <small>(${d[1]})</small>`).join(', '))}
      ${bar ? `<h4 class="kmdkh">Gol dakikaları</h4>${bar}` : ''}${APIKAY}`);
  }
  // takim: gecmis sezonlarda lig sirasi
  function takimGecmis(n) {
    const c = takimLig(n), id = takimId(n);
    if (!c) { const v = milliV(n); return v ? milliGecmis(n, v) : ''; }
    if (!id) return '';
    const sat = [];
    for (let s = APIS - 1; s >= APIS - 5; s--) {
      const st = apiJ(`${c}/${s}/standings.json`); if (st === undefined) return '';
      const r = st && st.rows && st.rows.find(x => x.tid === id); if (!r) continue;
      sat.push(`<tr><td>${E(sezAd({ c, s }))}</td><td><b>${r.r}.</b></td><td>${r.p}</td><td>${r.w}-${r.d}-${r.l}</td><td>${r.f}:${r.a}</td></tr>`);
    }
    return sat.length ? card('kmgecmis', `<h3 class="kmb">Geçmiş sezonlar <small>${E(ligAd(c))}</small></h3><table><thead><tr><th>Sezon</th><th>Sıra</th><th>P</th><th>G-B-M</th><th>Gol</th></tr></thead><tbody>${sat.join('')}</tbody></table>${APIKAY}`) : '';
  }
  // takim: teknik direktor + stadyum + transferler (data/api/clubs.json)
  function takimKulupApi(n, stadVar) {
    const id = takimId(n); if (!id) return '';
    const k = apiJ('clubs.json'), t = k && k.t && k.t[id]; if (!t) return '';
    const out = [];
    const v = t.v || {};
    const s = [sr2('Teknik direktör', t.co ? E(t.co.n) + (t.co.uy ? ` <small>${E(t.co.uy)}${t.co.yas ? ', ' + t.co.yas + ' yaş' : ''}</small>` : '') : ''),
      sr2('Kuruluş', t.kur || ''), stadVar ? '' : sr2('Stadyum', v.n ? E(v.n) + (v.kap ? ` <small>${Number(v.kap).toLocaleString(typeof LANG!=='undefined'&&LANG==='en'?LOCALE:'tr-TR')} kişi</small>` : '') : ''), stadVar ? '' : sr2('Şehir', v.sh ? E(v.sh) : '')].join('');
    if (s) out.push(card('kmtbil', `<h3 class="kmb">Kulüp</h3>${s}${APIKAY}`));
    const tr = (t.tr || []).filter(r => r[2] >= '2026-06-01');
    if (tr.length) {
      const gel = tr.filter(r => r[4] === id), git = tr.filter(r => r[6] === id);
      const tur = x => ({ 'N/A': '', Loan: 'kiralık', Free: 'bonservissiz', 'Back from Loan': 'kiralıktan dönüş' }[x] ?? (/€|\d/.test(String(x)) ? String(x) : ''));
      const sat = (r, kar) => `<div class="kmtrs"><b data-pn="${E(n + '|' + r[1])}">${E(r[1])}</b><small>${E(kar)}${tur(r[3]) ? ' · ' + E(tur(r[3])) : ''}</small></div>`;
      out.push(card('kmtrf', `<h3 class="kmb">Transferler <small>bu sezon</small></h3><div class="kmiki"><div><h4>Gelenler</h4>${gel.slice(0, 10).map(r => sat(r, r[7] || '')).join('') || '<p class="kmbos">Yok.</p>'}</div><div><h4>Gidenler</h4>${git.slice(0, 10).map(r => sat(r, r[5] || '')).join('') || '<p class="kmbos">Yok.</p>'}</div></div>${APIKAY}`));
    }
    return out.join('');
  }
  // API ulke adi (Ingilizce) -> Turkce (Intl ile; ISO disi adlar elle)
  let ULKM = null;
  const ulkeTr = ad => {
    const s = String(ad || '').trim(); if (!s || document.documentElement.lang === 'en') return s;
    if (!ULKM) {
      ULKM = { England: 'İngiltere', Scotland: 'İskoçya', Wales: 'Galler', 'Northern Ireland': 'Kuzey İrlanda', Kosovo: 'Kosova', Turkey: 'Türkiye', 'Türkiye': 'Türkiye' };
      try {
        const en = new Intl.DisplayNames(['en'], { type: 'region' }), tr = new Intl.DisplayNames(['tr'], { type: 'region' }), A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const kod = {}; for (const a of A) for (const b of A) { const k = a + b; try { const n = en.of(k); if (n && n !== k) kod[n] = k; } catch (e) { } }
        Object.assign(kod, { 'Republic of Ireland': 'IE', 'Korea Republic': 'KR', 'South Korea': 'KR', 'Korea DPR': 'KP', USA: 'US', 'United States': 'US', 'Congo DR': 'CD', 'DR Congo': 'CD', Congo: 'CG', 'Czech Republic': 'CZ', 'Ivory Coast': 'CI', "Côte d'Ivoire": 'CI', 'Bosnia and Herzegovina': 'BA', 'Cape Verde': 'CV', 'Cape Verde Islands': 'CV', 'Guinea-Bissau': 'GW', 'Trinidad and Tobago': 'TT', 'Antigua and Barbuda': 'AG', 'St. Kitts and Nevis': 'KN', 'Curacao': 'CW', 'North Macedonia': 'MK', 'FYR Macedonia': 'MK', 'Chinese Taipei': 'TW', 'China PR': 'CN', 'Hong Kong': 'HK', Macao: 'MO', Russia: 'RU', Iran: 'IR', Syria: 'SY', 'São Tomé and Príncipe': 'ST', Gambia: 'GM', Eswatini: 'SZ', Swaziland: 'SZ' });
        for (const [n, k] of Object.entries(kod)) if (!ULKM[n]) { try { ULKM[n] = tr.of(k); } catch (e) { } }
      } catch (e) { }
    }
    return ULKM[s] || s;
  };
  // oyuncu: profil (boy, kilo, uyruk, dogum yeri) + sakatlik gecmisi + kupalar
  function oyuncuApi(e, team) {
    const id = +e.id; if (!(id > 0)) return { bilgi: [], kart: '' };
    const c = takimLig(team), bilgi = [];
    const pl = c ? apiJ(`${c}/${APIS}/players.json`) : null, p = pl && pl.p && pl.p.find(x => x.id === id);
    if (p) {
      if (p.kilo) bilgi.push([String(p.kilo).replace(/\s*kg$/i, '') + ' kg', 'Kilo']);
      if (p.dy || p.du) bilgi.push([[p.dy, ulkeTr(p.du)].filter(Boolean).join(', '), 'Doğum yeri']);
      if (p.uy) bilgi.push([ulkeTr(p.uy), 'Uyruk']);
    }
    const ek = apiJ('oyuncu-ek.json'), x = ek && ek.p && ek.p[id];
    let kart = '';
    if (x && (x.sk || []).length) {
      const tarih = s => (s ? new Date(s + 'T12:00:00Z').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'devam ediyor');
      kart += card('kmsak', `<h3 class="kmb">Sakatlık geçmişi</h3>${x.sk.slice(0, 8).map(r => `<div class="kmsr"><span>${E(sakatTr(r[0]))}</span><b><small>${E(tarih(r[1]))} – ${E(tarih(r[2]))}</small></b></div>`).join('')}${APIKAY}`);
    }
    const ku = (x && x.ku || []).filter(r => /winner/i.test(r[3]));
    if (ku.length) {
      const grp = {}; ku.forEach(r => { (grp[r[0]] = grp[r[0]] || []).push(r[2]); });
      kart += card('kmkupa', `<h3 class="kmb">Kupalar <small>${ku.length} şampiyonluk</small></h3>${Object.entries(grp).sort((a, b) => b[1].length - a[1].length).slice(0, 10).map(([k, l]) => `<div class="kmsr"><span>${E(k)}</span><b>${l.length}× <small>${E(l.slice(0, 3).join(', '))}${l.length > 3 ? '…' : ''}</small></b></div>`).join('')}${APIKAY}`);
    }
    return { bilgi, kart };
  }
  // hakem: son 5 yilin maclarindan (data/api/hakemler.json); yoksa null
  function hakemApi(ad) {
    if (!ad) return null;
    const j = apiJ('hakemler.json'); if (!j || !j.h) return null;
    // ad bicimleri farkli olabilir ("Thomas Bramall" / "T. Bramall"): tam ad, yoksa bas harf + soyad (tek aday ise)
    const nz = x => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z. ]/g, '').trim();
    // ayni hakemin tum yazimlari toplanir (API ayni kisiyi bazen tam adla, bazen bas harfle yaziyor)
    const p = nz(ad).split(/\s+/), sy = p[p.length - 1], bh = (p[0] || '')[0];
    const ks = Object.keys(j.h).filter(k => { if (k === ad) return true; const q = nz(k).split(/\s+/); return q[q.length - 1] === sy && (q[0] || '')[0] === bh; });
    if (!ks.length) return null;
    const h = { n: 0, s: 0, k: 0, p: 0, e: 0 }; ks.forEach(k => { const x = j.h[k]; h.n += x.n; h.s += x.s; h.k += x.k; h.p += x.p; h.e += x.e; });
    if (h.n < 5) return null;
    const f = v => String((v / h.n).toFixed(2)).replace('.', ',');
    return { name: ad, g: h.n, yc: f(h.s), rc: f(h.k), pen: f(h.p), ev: Math.round(h.e / h.n * 100), src: `API-Football maç verileri (2021 sonrası, ${h.n} maç)` };
  }
  function ligBaslik(c) {
    const renk = (typeof C !== 'undefined' && C[c]) || 'var(--mut)';
    const kisa = (ligAd(c) || c).replace(/[^A-Za-zÇĞİÖŞÜçğıöşü ]/g, '').split(' ').filter(Boolean).map(w => w[0]).join('').slice(0, 3).toUpperCase();
    const rz = `<span class="kmlrz" style="background:${renk}">${E(kisa)}</span>`;
    const tk = !!(window.KMLig && window.KMLig.liste().includes(c));
    const sek = [['o', 'Genel bakış'], ['p', 'Tablo'], ['m', 'Maçlar']];
    const szl = ligSezonlar(c);
    const sezSec = szl.length ? sezMenu('l', LGS.y, [[0, sezAd({ c, s: APIS })]].concat(szl.map(s => [s, sezAd({ c, s })]))) : `<span class="kmsezon">${E(sezonAd())}</span>`;
    return `<div class="kmc kmth kmlh kmlh2"><div class="kmth-u"><button class="kmgeri" data-kmpgeri="1" aria-label="Geri">${ic.geri}<span>Geri</span></button>${typeof window.kmLigLogo === 'function' ? window.kmLigLogo(c, rz, 'buyuk') : rz}<div><h2>${E(ligAd(c))}</h2><small>${E(ulke(c) || '')}</small></div>
        <div class="kmlh2-b">${sezSec}<button type="button" class="kmltk${tk ? ' on' : ''}" data-kmltakip="${E(c)}">${tk ? 'Takip ediliyor' : 'Takip et'}</button></div></div>
      <div class="kmsek">${sek.map(([k, ad]) => `<button type="button" data-klt="${k}" class="${LGS.s === k ? 'on' : ''}">${ad}</button>`).join('')}</div></div>`;
  }
  if (typeof leagueView === 'function') {
    const eskiLeagueView = leagueView;
    window.leagueView = function (c) {
      if (!MQ.matches) return eskiLeagueView(c);
      try {
        if (LGS.c !== c) LGS = { c, s: 'o', y: 0 };
        const bas = ligBaslik(c), karne = ligTahminKarti(c), tablo = ligTabloZ(c);
        const tabloYok = card('kmtablo', `<h3 class="kmb">${E(ligAd(c))}</h3><p class="kmbos">Bu lig için puan durumu verisi yok.</p>`);
        if (LGS.y) { // gecmis sezon
          if (LGS.s === 'm') return bas + ligApiMaclar(c, LGS.y);
          return bas + ligApiTablo(c, LGS.y) + (LGS.s === 'p' ? '' : ligKrallar(c, LGS.y));
        }
        if (LGS.s === 'p') return bas + (ligTabloSekme(c) || tabloYok) + `<div class="mside">${ligHafta(c)}${karne}</div>`;
        if (LGS.s === 'm') return bas + ligMaclar(c) + `<div class="mside">${karne}</div>`;
        return bas + (tablo || '') + (ligKrallar(c) || ligEnCoklar(c) || ligEnCoklarDis(c)) + (tablo ? '' : ligMaclar(c)) + takimNotlari(ligTakimlari(c), 'Haberler ve takım notları') + `<div class="mside">${ligHafta(c)}${karne}</div>`;
      } catch (e) { try { console.warn("leagueView", e); } catch (x) { } return eskiLeagueView(c); }
    };
    document.addEventListener('click', e => {
      const t = e.target.closest && e.target.closest('[data-klt],[data-kmhf],[data-kmltakip],[data-kmtf]'); if (!t) return;
      e.preventDefault(); e.stopPropagation();
      if (t.dataset.klt) { LGS.s = t.dataset.klt; try { render(); window.scrollTo(0, 0); } catch (x) { } return; }
      if (t.dataset.kmtf) { LTF.f = t.dataset.kmtf; try { render(); } catch (x) { } return; }
      if (t.dataset.kmhf) { LHF.i += +t.dataset.kmhf; try { render(); } catch (x) { } return; }
      if (t.dataset.kmltakip && window.KMLig) { if (window.KMLig.degistir(t.dataset.kmltakip)) { try { KMHap(); } catch (x) { } try { render(); } catch (x) { } } }
    }, true);
    document.addEventListener('change', e => {
      const ts = e.target.closest && e.target.closest('[data-kmtsez]');
      if (ts) { TY = { n: QX, y: +ts.value || 0 }; try { render(); } catch (x) { } return; }
      const t = e.target.closest && e.target.closest('[data-kmsez]'); if (!t) return;
      LGS.y = +t.value || 0; try { render(); } catch (x) { }
    });
  }

  // ================= ARAMA ACILIR LISTESI (FotMob: Tumu / Takimlar / Ligler / Oyuncular / Maclar) =================
  // Masaustunde yazarken sayfa degismez; liste acilir. Enter: eski tam sonuc sayfasi. Esc ya da disari tiklama: kapanir.
  const ligLg = (c, cls) => (typeof window.kmLigLogo === 'function' ? window.kmLigLogo(c, `<i class="kmlnok" style="background:${(typeof C !== 'undefined' && C[c]) || 'var(--mut)'}"></i>`, cls) : '');
  let ARS = 'tum';
  const gunAy = t => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  function aramaVeri(q) {
    const qn = adN(q).join(' '); if (qn.length < 2) return null;
    const has = s => adN(s).join(' ').includes(qn);
    const takim = new Map();
    R.forEach(m => [m.h, m.a].forEach(n => { if (!takim.has(n)) takim.set(n, {}); const o = takim.get(n); o[m.c] = (o[m.c] || 0) + 1; }));
    Object.keys(TM).forEach(n => { if (!takim.has(n)) takim.set(n, {}); });
    const tl = [...takim.keys()].filter(has).map(n => { const t = TM[n]; const c = t && t.l ? t.l : Object.entries(takim.get(n)).sort((a, b) => b[1] - a[1]).map(x => x[0])[0]; return { n, c }; })
      .sort((a, b) => (adN(a.n).join(' ').startsWith(qn) ? 0 : 1) - (adN(b.n).join(' ').startsWith(qn) ? 0 : 1) || a.n.length - b.n.length).slice(0, 12);
    const ll = Object.keys(typeof LGNM !== 'undefined' ? LGNM : {}).filter(c => has(ligAd(c)) || has(LN[c] || '') || has(c) || ((typeof LGAN !== 'undefined' && LGAN[c]) || []).some(has)).slice(0, 8);
    const ol = oyuncuArama(q);
    const now = Date.now(), ad = new Set(tl.map(x => x.n));
    const ml = R.filter(m => ad.has(m.h) || ad.has(m.a)).sort((a, b) => Math.abs(a.t - now) - Math.abs(b.t - now)).slice(0, 10).sort((a, b) => a.t - b.t);
    return { tl, ll, ol, ml };
  }
  function aramaListe(q) {
    const v = aramaVeri(q);
    if (!v) return '';
    const tak = x => `<button class="kmar-s" data-tm="${E(x.n)}">${bd(x.n, 1)}<div><b>${E(x.n)}</b><small>${x.c ? E(ligAd(x.c)) : ''}</small></div></button>`;
    const lig = c => `<button class="kmar-s" data-kmlg="${E(c)}">${ligLg(c, 'orta')}<div><b>${E(ligAd(c))}</b><small>${E(ulke(c))}</small></div></button>`;
    const oyu = e => { const [a, b] = renk(e.team); return `<button class="kmar-s" ${e.ps ? `data-pl="${E(e.key)}"` : `data-pn="${E(e.team + '|' + e.ad)}"`}><span class="kmav" style="--ka:${a};--kb:${b}"><i>${E(basH(e.n))}</i>${fotoImg(fotoUrl(e.team, { id: e.id, ph: e.ph, n: e.ad }))}</span><div><b>${E(e.n)}</b><small>${E(e.team)}${e.milli && e.milli !== e.team ? ' · ' + E(e.milli) : ''}</small></div></button>`; };
    const mac = m => { const s = stt(m), sc = s.sc; return `<button class="kmar-m" data-kmm="${E(key(m))}"><small class="kmar-l">${ligLg(m.c, 'kucuk')}${E(ligAd(m.c))}</small><div class="kmar-mt"><span>${bd(m.h)}<b>${E(m.h)}</b><em>${sc ? E(sc[0]) : ''}</em></span><span>${bd(m.a)}<b>${E(m.a)}</b><em>${sc ? E(sc[1]) : ''}</em></span></div><div class="kmar-mz">${sc ? `<span>${E(gunAy(m.t))}</span><small>${s.k === 'ft' ? 'MS' : 'Canlı'}</small>` : `<span>${E(gunEtiket(m.t) || gunAy(m.t))}</span><small>${hm(m.t)}</small>`}</div></button>`; };
    const bol = (ad, html) => html ? `<div class="kmar-b"><h5>${ad}</h5>${html}</div>` : '';
    let ic = '';
    if (ARS === 'tum') ic = bol('Takımlar', v.tl.slice(0, 3).map(tak).join('')) + bol('Ligler', v.ll.slice(0, 2).map(lig).join('')) + bol('Oyuncular', v.ol.slice(0, 4).map(oyu).join('')) + bol('Maçlar', v.ml.slice(0, 4).map(mac).join(''));
    else if (ARS === 'tak') ic = v.tl.map(tak).join('');
    else if (ARS === 'lig') ic = v.ll.map(lig).join('');
    else if (ARS === 'oyu') ic = v.ol.map(oyu).join('');
    else ic = v.ml.map(mac).join('');
    const sek = [['tum', 'Tümü'], ['tak', 'Takımlar'], ['lig', 'Ligler'], ['oyu', 'Oyuncular'], ['mac', 'Maçlar']];
    return `<div class="kmar-sek">${sek.map(([k, l]) => `<button data-kmars="${k}" class="${ARS === k ? 'on' : ''}">${l}</button>`).join('')}</div><div class="kmar-ic">${ic || '<p class="kmbos">Sonuç yok.</p>'}</div>`;
  }
  function aramaKutu() {
    let k = document.getElementById('kmar');
    if (!k) { k = document.createElement('div'); k.id = 'kmar'; k.hidden = true; document.body.appendChild(k); }
    const q = document.getElementById('q'); if (q) { const r = q.getBoundingClientRect(); k.style.left = r.left + 'px'; k.style.top = (r.bottom + 8) + 'px'; }
    return k;
  }
  function aramaGoster() {
    const q = document.getElementById('q'), k = aramaKutu(); if (!q) return;
    const h = aramaListe(q.value.trim());
    if (!h) { k.hidden = true; return; }
    k.innerHTML = h; k.hidden = false;
  }
  // Enter / #/ara linki: yazilan seyin kendi sayfasi varsa (takim, lig, oyuncu) dogrudan oraya git; ozet arama sayfasi gosterilmez
  function aramaHedef(q) {
    const v = aramaVeri(q); if (!v) return null;
    const qn = adN(q).join(' '), n = s => adN(s || '').join(' ');
    const T = v.tl.map(x => ({ t: 'tm', k: x.n, a: [x.n] })), L = v.ll.map(c => ({ t: 'lg', k: c, a: [ligAd(c), LN[c] || '', c].concat((typeof LGAN !== 'undefined' && LGAN[c]) || []) })), P = v.ol.filter(e => e.key).map(e => ({ t: 'pl', k: e.key, ad: e.n, a: [e.n].concat(e.adlar || [e.ad]) }));
    const hep = T.concat(L, P);
    return hep.find(x => x.a.some(a => n(a) === qn)) || hep.find(x => x.a.some(a => n(a).startsWith(qn))) || hep[0] || null;
  }
  window.kmAramaGit = function (q, gecmis) {
    const h = aramaHedef(String(q || '').trim()); if (!h) return false;
    if (gecmis !== false) push();
    det = null; PMV = null; tab = 'k';
    if (h.t === 'tm') { Q = QX = h.k; }
    else if (h.t === 'lg') { Q = (window.kmLigQ ? window.kmLigQ(h.k) : LGNM[h.k]) || LGNM[h.k] || ''; QX = ''; LGT = 'p'; }
    else { Q = h.ad; QX = '@p:' + h.k; }
    const e = document.getElementById('q'); if (e) e.value = h.t === 'lg' ? (LGNM[h.k] || Q) : Q;
    render(); try { window.scrollTo(0, 0); } catch (x) { }
    return true;
  };
  const aramaKapat = () => { const k = document.getElementById('kmar'); if (k) k.hidden = true; };
  window.addEventListener('input', e => {
    if (!MQ.matches || !e.target || e.target.id !== 'q') return;
    e.stopPropagation();
    if (!e.target.value.trim()) { aramaKapat(); try { Q = ''; QX = ''; render(); } catch (x) { } return; }
    aramaGoster();
  }, true);
  window.addEventListener('keydown', e => {
    if (!MQ.matches || !e.target || e.target.id !== 'q') return;
    if (e.key === 'Escape') { aramaKapat(); return; }
    if (e.key === 'Enter') { aramaKapat(); try { if (window.kmAramaGit(e.target.value)) return; push(); det = null; PMV = null; tab = 'k'; Q = e.target.value; QX = ''; render(); } catch (x) { } }
  }, true);
  window.addEventListener('focusin', e => { if (MQ.matches && e.target && e.target.id === 'q' && e.target.value.trim()) aramaGoster(); });
  // lig adina dokunma: lig sayfasina git (Maclar listesi lig basligi, mac sayfasi ust satiri)
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-kmgolig]'); if (!t) return;
    e.preventDefault(); e.stopPropagation();
    const c = t.dataset.kmgolig;
    try { push(); det = null; PMV = null; Q = (window.kmLigQ ? window.kmLigQ(c) : LGNM[c]) || LGNM[c] || ''; QX = ''; LGT = 'p'; tab = 'k'; const q = document.getElementById('q'); if (q) q.value = LGNM[c] || Q; render(); window.scrollTo(0, 0); } catch (x) { }
  }, true);
  document.addEventListener('click', e => {
    const k = document.getElementById('kmar'); if (!k || k.hidden) return;
    const s = e.target.closest && e.target.closest('[data-kmars]');
    if (s) { e.preventDefault(); e.stopPropagation(); ARS = s.dataset.kmars; aramaGoster(); return; }
    const lg = e.target.closest && e.target.closest('[data-kmlg]');
    if (lg) { e.preventDefault(); e.stopPropagation(); aramaKapat(); const c = lg.dataset.kmlg; try { const nb = document.querySelector('nav button[data-t="l"]'); if (nb && tab !== 'l') nb.click(); Q = (window.kmLigQ ? window.kmLigQ(c) : LGNM[c]); QX = ''; const q = document.getElementById('q'); render(); if (q) q.value = LGNM[c] || Q; } catch (x) { } return; }
    if (e.target.closest && e.target.closest('#kmar')) { setTimeout(aramaKapat, 0); return; }
    if (!(e.target.closest && e.target.closest('#q'))) aramaKapat();
  }, true);
  addEventListener('resize', () => { const k = document.getElementById('kmar'); if (k && !k.hidden) aramaKutu(); });
  window.KM_DURUM_AL = () => ({ TT, TTn, TMS: Object.assign({}, TMS), OIS, OSS: Object.assign({}, OSS), DV, LFX: Object.assign({}, LFX), SMF, MKS, MKSn });
  window.KM_DURUM_VER = d => { if (!d) return; ({ TT, TTn, OIS, DV, SMF, MKS, MKSn } = d); TMS = Object.assign({}, d.TMS); OSS = Object.assign({}, d.OSS); LFX = Object.assign({}, d.LFX); };
  // ic ice tiklanabilirde (satir oyuncuya, hucredeki uyruk takima) en icteki data-tm kazanir
  window.addEventListener('click', ev => {
    const tm = ev.target.closest && ev.target.closest('[data-tm]'); if (!tm) return;
    const dis = tm.parentElement && tm.parentElement.closest('[data-pl],[data-pn],[data-kmm]'); if (!dis) return;
    ev.preventDefault(); ev.stopImmediatePropagation();
    try { push(); det = null; PMV = null; tab = 'k'; Q = tm.dataset.tm; QX = Q; const q = document.getElementById('q'); if (q) q.value = Q; render(); } catch (x) { }
  }, true);
  // ortak tiklamalar (yakalama asamasinda, uygulamanin belge dinleyicisinden once)
  document.addEventListener('click', e => {
    const mm = e.target.closest && e.target.closest('[data-kmm]');
    if (mm && !e.target.closest('[data-tm]')) {
      e.preventDefault();
      const k = mm.dataset.kmm, git = () => { try { push(); det = k; dt = dtFor(det); PMV = null; render(); scrollTo(0, 0); } catch (x) { } };
      // mac R'de yoksa (takim dosyasindan bulunan siradaki mac) once lig fiksturunu yukle
      const ekle = () => { const y = YOKM[k]; if (!y || R.some(x => key(x) === k)) return; R.push({ c: y.c, t: y.t, h: y.h, a: y.a, p: [1 / 3, 1 / 3, 1 / 3], np: true }); if (y.s && !RES[k]) RES[k] = y.s; };
      if (R.some(x => key(x) === k)) git();
      else if (window.kmApiMac) window.kmApiMac(k).then(ok => { if (!ok) ekle(); if (R.some(x => key(x) === k)) git(); });
      else { ekle(); git(); }
      return;
    }
    if (e.target.closest && e.target.closest('[data-kmpgeri]')) { e.preventDefault(); try { if (!back()) { Q = ''; QX = ''; render(); } } catch (x) { } return; }
    const tms = e.target.closest && e.target.closest('[data-kmtms]');
    if (tms) { if (!tms.disabled) { TMS.i = Math.max(0, TMS.i + 10 * (+tms.dataset.kmtms)); render(); } return; }
    const yz = e.target.closest && e.target.closest('[data-kmyz]');
    if (yz) { YZF = { n: yz.dataset.kmyzc, k: yz.dataset.kmyz }; TMS.i = -1; render(); return; }
    const krs = e.target.closest && e.target.closest('[data-kmkrs]');
    if (krs) { KRS = krs.dataset.kmkrs; render(); return; }
    const krl = e.target.closest && e.target.closest('[data-kmkrl]');
    if (krl) { KRL = +krl.dataset.kmkrl || 0; render(); return; }
    const lf = e.target.closest && e.target.closest('[data-kmlfx]');
    if (lf) { if (!lf.disabled) { LFX.i += +lf.dataset.kmlfx; render(); } return; }
    const dv = e.target.closest && e.target.closest('[data-kmdv]');
    if (dv) { DV = dv.dataset.kmdv; render(); return; }
    const oi = e.target.closest && e.target.closest('[data-kmois]');
    if (oi) { OIS = oi.dataset.kmois; OSS = { k: '', y: -1 }; render(); return; }
    const os = e.target.closest && e.target.closest('[data-kmoss]');
    if (os) { const kk = os.dataset.kmoss, cur = OSS.k || (os.classList.contains('on') ? kk : ''); OSS = cur === kk ? { k: kk, y: -OSS.y } : { k: kk, y: -1 }; render(); return; }
    const h2t = e.target.closest && e.target.closest('[data-kmh2t]');
    if (h2t) { H2HA = H2HA === h2t.dataset.kmh2t ? '' : h2t.dataset.kmh2t; render(); return; }
    const tt = e.target.closest && e.target.closest('[data-kmtt]');
    if (tt) { TT = tt.dataset.kmtt; render(); return; }
    const sf = e.target.closest && e.target.closest('[data-kmsmf]');
    if (sf) {
      // 7 Ara 2026: yalniz bu karti yerinde yenile (tum sayfa render'i satirlari/logolari gidip getiriyordu)
      SMF = sf.dataset.kmsmf; const el = sf.closest('.kmsonm');
      if (el && PXM) { try { const t = document.createElement('div'); t.innerHTML = sonMaclarKarti(PXM); const y = t.firstElementChild; if (y) { el.replaceWith(y); return; } } catch (er) { } }
      render(); return;
    }
    const ms = e.target.closest && e.target.closest('[data-kmms]');
    if (ms) { if (!ms.disabled) { MKS = ms.dataset.kmms; render(); } return; }
    const fv = e.target.closest && e.target.closest('[data-kmfav]');
    if (fv) { try { favTgl(fv.dataset.kmfav); } catch (x) { } render(); }
  }, true);
  MQ.addEventListener('change', () => { try { render(); } catch (e) { } });
  DAR.addEventListener('change', () => { try { render(); } catch (e) { } });
})();
