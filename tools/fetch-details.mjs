// Mac ayrintilari: kadro listesi (milli takimlar), ilk 11 + yedekler, sakatlar, piyasa beklentisi (oranlardan), karsilikli maclar.
// Kullanim: node tools/fetch-details.mjs [--max=30] [--reserve=10] [--hours=40]
// Girdi : data/fixtures/latest.json (fetch-fixtures.mjs cikti: id, lig kodu, uygulamadaki takim adlari, saat)
// Cikti : data/fixtures/details.json  { at, m:{ "<fixtureId>": {...} }, sq:{ "<takimId>": {...} } }
// Kota  : her cagri 1 istek; --max ust sinir, kalan kota --reserve altina inerse durur. /status istek sayilmaz.
// Not   : bahisci adi ve ham oran SAKLANMAZ; yalnizca bahiscilerin ortalama, marji cikarilmis olasiliklari.
import fs from 'node:fs';
import path from 'node:path';
import { pace } from './api-pace.mjs';
import { normalize, halves } from './match-phases.mjs';
import { addMatch } from './season-agg.mjs';

const root = path.resolve(import.meta.dirname, '..');
const arg = (k, d) => (process.argv.find(a => a.startsWith('--' + k + '='))?.split('=')[1]) ?? d;
const MAX = +arg('max', 30), RESERVE = +arg('reserve', 10), HOURS = +arg('hours', 40);
// --phases-only: yalnizca ilk 11 + mac asamalari (ilk yari / mac sonu); oran, h2h, eksik, kadro listesi cekilmez (sik dis tetikleme icin)
const PH = process.argv.includes('--phases-only');

const envText = fs.existsSync(path.join(root, '.env')) ? fs.readFileSync(path.join(root, '.env'), 'utf8') : '';
const KEY = process.env.API_FOOTBALL_KEY || envText.match(/^\s*API_FOOTBALL_KEY\s*=\s*["']?([^"'\r\n]+)/m)?.[1];
if (!KEY) { console.error('HATA: API_FOOTBALL_KEY yok.'); process.exit(1); }

const HOST = 'https://v3.football.api-sports.io';
let used = 0, remaining = null, gapMs = 7000, lastReq = 0;
async function api(p) {
  const wait = lastReq + gapMs - Date.now();
  if (lastReq && wait > 0) await new Promise(r => setTimeout(r, wait));
  lastReq = Date.now();
  await pace(); const r = await fetch(HOST + p, { headers: { 'x-apisports-key': KEY } });
  const pm = Number(r.headers.get('x-ratelimit-limit')); if (pm > 0) gapMs = Math.ceil(60000 / pm) + 500;
  used++;
  const j = await r.json();
  const er = j.errors && (Array.isArray(j.errors) ? j.errors : Object.values(j.errors));
  if (er && er.length) {
    // 429 / rateLimit: yavasla (ilerlemeli bekleme); 2. kez olursa calismayi durdur (askiya almayi onle)
    if (/rateLimit|Too many/i.test(JSON.stringify(j.errors))) { globalThis.__rl = (globalThis.__rl || 0) + 1; if (globalThis.__rl >= 2) { console.error('Hiz siniri 2 kez asildi, calisma durduruldu.'); process.exit(0); } await new Promise(r => setTimeout(r, 65000)); }
    throw new Error(p + ' -> ' + JSON.stringify(j.errors));
  }
  return j;
}
const left = () => (remaining === null ? 99 : remaining) - used;
const canSpend = () => used < MAX && left() > RESERVE;
// ilk 11 en degerli veri: yedek kotanin icine girebilir (en az 3 istek kalsin)
const canSpendLineup = () => used < MAX && left() > 3;

// ---- kota korumasi ----
{
  const st = await fetch(HOST + '/status', { headers: { 'x-apisports-key': KEY } }).then(r => r.json()).catch(() => null);
  const rq = st?.response?.requests;
  if (rq && Number.isFinite(rq.limit_day)) remaining = rq.limit_day - rq.current;
  console.log(`Kota: ${remaining === null ? '?' : remaining} kaldi, bu calistirmada en cok ${MAX} istek, ${RESERVE} yedek.`);
  // yedek kotaya girildiyse yalnizca ilk 11 cekilebilir (canSpendLineup); kota neredeyse bittiyse hic istek yapma
  if (remaining !== null && remaining <= 3) { console.log('Kota dolmak uzere, istek yapilmadi.'); process.exit(0); }
}

const latestPath = path.join(root, 'data', 'fixtures', 'latest.json');
const detPath = path.join(root, 'data', 'fixtures', 'details.json');
if (!fs.existsSync(latestPath)) { console.log('latest.json yok: once fetch-fixtures.mjs calistir.'); process.exit(0); }
const latest = JSON.parse(fs.readFileSync(latestPath, 'utf8'));
const D = fs.existsSync(detPath) ? JSON.parse(fs.readFileSync(detPath, 'utf8')) : { at: '', m: {}, sq: {} };
D.m = D.m || {}; D.sq = D.sq || {};

const now = Date.now();
const EURO = new Set(['CL', 'EL', 'ECL', 'USC']); // Avrupa kulup maclari: resmi 11 daha erken aciklanir (80 dk), digerlerinde 58 dk
const NATIONAL = new Set(['UNL']); // kadro listesi yalnizca milli takim maclari icin (kulupte ilk 11 yeterli)
const HRS = h => h * 3600e3;
const age = at => (at ? now - Date.parse(at) : Infinity);

// aday maclar: baslamasina HOURS saat kala ile baslamasindan 3 saat sonrasi arasi
const cand = latest.m
  .filter(m => { const t = Date.parse(m.t); return t > now - HRS(+arg('back', 30)) && t < now + HRS(HOURS); })
  .sort((a, b) => a.t.localeCompare(b.t));
console.log(`Aday mac: ${cand.length}`);

// ---- takim kimlikleri: ucretsiz plan "ids" parametresine izin vermez; gun basina tek istek (/fixtures?date=) ----
let needIds = cand.filter(m => !(D.m[m.id] && D.m[m.id].hid));
// takim kimlikleri data/teams/ids.json'da varsa istek harcama (tarih penceresi disindaki gecmis maclar icin de calisir)
try {
  const T = JSON.parse(fs.readFileSync(path.join(root, 'data/teams/ids.json'), 'utf8')).t || {};
  for (const m of needIds) if (T[m.h] && T[m.a]) D.m[m.id] = Object.assign(D.m[m.id] || {}, { k: `${m.c}|${m.h}|${m.a}`, c: m.c, h: m.h, a: m.a, t: m.t, hid: T[m.h], aid: T[m.a] });
} catch {}
needIds = cand.filter(m => !(D.m[m.id] && D.m[m.id].hid));
for (const day of [...new Set(needIds.map(m => m.t.slice(0, 10)))]) {
  if (!canSpend()) break;
  let j; try { j = await api('/fixtures?date=' + day + '&timezone=UTC'); } catch (e) { console.log('Tarih sorgusu atlandi: ' + day); continue; }
  for (const x of j.response) {
    const m = needIds.find(c => c.id === x.fixture.id); if (!m) continue;
    D.m[m.id] = Object.assign(D.m[m.id] || {}, { k: `${m.c}|${m.h}|${m.a}`, c: m.c, h: m.h, a: m.a, t: m.t, hid: x.teams.home.id, aid: x.teams.away.id });
  }
}

const avg = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null;
const r4 = x => Math.round(x * 10000) / 10000;
// bahisci oranlarindan marji cikarilmis ortalama olasilik
function marketFrom(resp) {
  const bms = resp?.[0]?.bookmakers || [];
  const pick = (name, vals) => {
    const rows = [];
    for (const b of bms) {
      const bet = b.bets.find(x => x.name === name); if (!bet) continue;
      const o = vals.map(v => Number(bet.values.find(z => String(z.value) === v)?.odd));
      if (o.some(x => !(x > 1))) continue;
      const q = o.map(x => 1 / x), s = q.reduce((a, c) => a + c, 0);
      rows.push(q.map(x => x / s));
    }
    return rows.length ? { p: vals.map((_, i) => r4(avg(rows.map(r => r[i])))), n: rows.length } : null;
  };
  const w = pick('Match Winner', ['Home', 'Draw', 'Away']);
  const ou = pick('Goals Over/Under', ['Over 2.5', 'Under 2.5']);
  const bt = pick('Both Teams Score', ['Yes', 'No']);
  const b = b365From(bms);
  return (w || ou || bt || b) ? { p: w && w.p, ou: ou && ou.p, bt: bt && bt.p, n: Math.max(w?.n || 0, ou?.n || 0, bt?.n || 0), b } : null;
}
// Sitede gosterilen oran: tek kaynak (Bet365) ham oranlari, uygulamanin secenek anahtarlarina gore. Kaynak adi veriye/siteye yazilmaz.
function b365From(bms) {
  const bk = bms.find(x => x.id === 8 || x.name === 'Bet365'); if (!bk) return null;
  const o = {}, put = (k, v) => { const n = Number(v); if (n > 1) o[k] = n; };
  const bet = n => bk.bets.find(x => x.name === n)?.values || [];
  for (const v of bet('Match Winner')) put({ Home: '1', Draw: 'X', Away: '2' }[v.value], v.odd);
  for (const v of bet('Double Chance')) put({ 'Home/Draw': '1X', 'Draw/Away': 'X2', 'Home/Away': '12' }[v.value], v.odd);
  for (const v of bet('Both Teams Score')) put({ Yes: 'KG Var', No: 'KG Yok' }[v.value], v.odd);
  for (const v of bet('Odd/Even')) put({ Odd: 'TEK', Even: 'CIFT' }[v.value], v.odd);
  const ou = (name, over, under) => { for (const v of bet(name)) { const r = /^(Over|Under) (\d+)\.5$/.exec(v.value); if (r) put(r[1] === 'Over' ? over(+r[2]) : under(+r[2]), v.odd); } };
  ou('Goals Over/Under', n => 'Ü' + n + '.5', n => 'A' + n + '.5');
  ou('Total - Home', n => 'EG' + (n + 1), n => 'EA' + n);
  ou('Total - Away', n => 'DG' + (n + 1), n => 'DA' + n);
  for (const v of bet('Total Goals/Both Teams To Score')) { const r = /^([ou])\/(yes|no) (\d)\.5$/.exec(v.value); if (r) put('KG' + (r[2] === 'yes' ? 'V' : 'Y') + '+' + (r[1] === 'o' ? 'Ü' : 'A') + r[3] + '.5', v.odd); }
  delete o.undefined;
  return Object.keys(o).length ? o : null;
}
const ddmmyyyy = iso => { const d = new Date(iso); return String(d.getUTCDate()).padStart(2, '0') + '.' + String(d.getUTCMonth() + 1).padStart(2, '0') + '.' + d.getUTCFullYear(); };
const POS = { Goalkeeper: 'K', Defender: 'D', Midfielder: 'O', Attacker: 'F' };
const log = [];
// ilk 11 + yedekler: /fixtures/lineups ya da /fixtures?id= cevabindaki lineups dizisinden (ikisi ayni bicim)
function luKoy(e, L) {
  if (!Array.isArray(L) || L.length !== 2 || !L.every(t => t && Array.isArray(t.startXI) && t.startXI.length)) return false;
  const side = t => {
    const xi = t.startXI.slice().sort((p, q) => { const [a1, a2] = String(p.player.grid || '9:9').split(':').map(Number), [b1, b2] = String(q.player.grid || '9:9').split(':').map(Number); return a1 - b1 || a2 - b2; });
    return { f: t.formation || '', xi: xi.map(p => p.player.name), bn: (t.substitutes || []).map(p => p.player.name), co: t.coach && t.coach.name || '' };
  };
  // paralel ham yapi (tasarim oturumu icin): oyuncu kimligi, numara, mevki, grid ("satir:sutun")
  const raw = t => {
    const o = p => ({ id: p.player.id || null, n: p.player.name, no: p.player.number || null, pos: p.player.pos || '', grid: p.player.grid || '' });
    return { f: t.formation || '', xi: t.startXI.map(o), bn: (t.substitutes || []).map(o) };
  };
  const hs = L.find(t => t.team && t.team.id === e.hid) || L[0], as = L.find(t => t.team && t.team.id === e.aid) || L[1];
  e.luRaw = { h: raw(hs), a: raw(as) };
  e.lu = { h: side(hs), a: side(as) }; e.luOk = true; e.luAt = new Date().toISOString();
  return true;
}

// takim/lig adlari latest.json ile ayni kalsin (adlandirma duzeltilirse eski kayit anahtari eski adla kalmasin)
for (const m of cand) { const e = D.m[m.id]; if (e) Object.assign(e, { k: m.c + '|' + m.h + '|' + m.a, c: m.c, h: m.h, a: m.a }); }

// ---- 1. oncelik: mac verisi. Ilk yari (baslamasindan 50-120 dk sonra, bir kez) ve mac sonu (125 dk sonra, bitene kadar en cok 4 deneme).
// Tek istek /fixtures?id= -> olaylar (gol, asist, kart, degisiklik), istatistik, oyuncu puanlari, skor. Ilk 11 gibi yedek kotaya girebilir;
// diger ayrintilardan ONCE yapilir ki maks. istek siniri bunlari yemesin.
for (const m of cand) {
  const e = D.m[m.id]; if (!e || !e.hid) continue;
  const mk = (now - Date.parse(m.t)) / 60000;
  const wantHT = mk >= 50 && mk < 120 && !e.htOk && !e.ftOk;
  const wantFT = mk >= 125 && !e.ftOk && (e.ftTry || 0) < 4;
  // mac bitmis ama resmi 11 eksik (or. veri birlestirmesinde silinmis): ayni istekle kadroyu da al, en cok 2 deneme
  const wantLU = mk >= 125 && e.ftOk && !e.luRaw && (e.luTry || 0) < 2;
  // 26 Kas 2026: mac suresince canli veri (olaylar, istatistik, skor) ~4 dk arayla; resmi 11 mac oncesi kacirildiysa (bilgisayar uykusu vb.) ayni istekle gelir
  const wantLive = mk >= 0 && mk < 125 && !e.ftOk && age(e.liveAt) > 4 * 60e3;
  if (!(wantHT || wantFT || wantLU || wantLive) || !canSpendLineup()) continue;
  if (wantLU && !wantFT) e.luTry = (e.luTry || 0) + 1;
  try {
    const j = await api('/fixtures?id=' + m.id);
    const f = j.response && j.response[0];
    if (f) {
      const lv = normalize(f, e.hid, e.aid);
      e.live = lv; e.liveAt = new Date().toISOString();
      if (f.fixture && f.fixture.referee) e.ref = String(f.fixture.referee).replace(/,.*$/, '').trim(); // hakem adi (ek istek yok; KMTM.ref bununla baglanir)
      if (!e.luRaw && luKoy(e, f.lineups)) log.push(`${m.h}-${m.a}: ilk 11 mac verisinden alindi`);
      if (lv.fin) {
        // devre bazli istatistik (1. / 2. yari): 1 ek istek, kota azsa atlanir (bir sonraki calistirmada thTry<2 ise tekrar denenir)
        if (canSpend() && !e.th && (e.thTry || 0) < 2) {
          try {
            const hj = await api('/fixtures/statistics?fixture=' + m.id + '&half=true');
            const th = halves(hj.response, e.hid, e.aid); e.thTry = (e.thTry || 0) + 1;
            if (th) { lv.th = th; e.th = true; }
          } catch (x) { log.push('devre istatistigi hata: ' + String(x.message).slice(0, 80)); }
        } else if (e.live && e.live.th) lv.th = e.live.th;
      }
      // sakat / cezali listesi mac oncesi hic alinamadiysa (mac pencereye gec girdi, kota) mac bitince bir kez al: kadro sekmesi bos kalmasin
      if (lv.fin && !e.injAt && canSpend()) {
        try {
          const ij = await api('/injuries?fixture=' + m.id);
          e.inj = ij.response.map(x => ({ s: x.team.id === e.hid ? 'h' : 'a', n: x.player.name, id: x.player.id, ty: x.player.type || '', r: x.player.reason || x.player.type || '' }));
          e.injAt = new Date().toISOString(); log.push(`${m.h}-${m.a}: eksik ${e.inj.length} (mac sonu)`);
        } catch (x) { log.push('eksik hata: ' + String(x.message).slice(0, 80)); }
      }
      if (lv.fin) { e.ftOk = true; try { addMatch(root, { id: m.id, c: m.c, h: e.h, a: e.a, live: lv }); } catch (x) { log.push('sezon toplami hata: ' + x.message); } log.push(`${m.h}-${m.a}: mac sonu alindi (${lv.g[0]}-${lv.g[1]}, ${lv.ev.length} olay)`); }
      else if (wantFT) { e.ftTry = (e.ftTry || 0) + 1; log.push(`${m.h}-${m.a}: mac henuz bitmedi (${lv.st})`); }
      else if (wantHT) { e.htOk = true; log.push(`${m.h}-${m.a}: ilk yari verisi alindi (${lv.st} ${lv.g[0]}-${lv.g[1]})`); }
      else log.push(`${m.h}-${m.a}: canli veri (${lv.st} ${lv.min ?? ''}' ${lv.g[0]}-${lv.g[1]})`);
    } else { if (wantFT) e.ftTry = (e.ftTry || 0) + 1; log.push(`${m.h}-${m.a}: ayrinti bos dondu`); }
  } catch (er) { log.push('mac verisi hata: ' + String(er.message).slice(0, 80)); }
}

// biten ama sakat / cezali listesi hic alinmamis maclar (eski kayitlar): her calistirmada en cok 4 tane tamamla
{ let n = 0;
  for (const m of cand) {
    const e = D.m[m.id]; if (!e || !e.hid || !e.ftOk || e.injAt || n >= 4 || !canSpend()) continue;
    n++;
    try {
      const ij = await api('/injuries?fixture=' + m.id);
      e.inj = ij.response.map(x => ({ s: x.team.id === e.hid ? 'h' : 'a', n: x.player.name, id: x.player.id, ty: x.player.type || '', r: x.player.reason || x.player.type || '' }));
      e.injAt = new Date().toISOString(); log.push(`${m.h}-${m.a}: eksik ${e.inj.length} (geriye donuk)`);
    } catch (x) { log.push('eksik hata: ' + String(x.message).slice(0, 80)); }
  }
}

// gec gelen veri (23 Ara 2026): bazi kupalarda (Turkiye, Belcika, Arjantin) API resmi 11'i mactan saatler/gunler SONRA yayinliyor; eskiden 2 denemeden
// sonra vazgecildigi icin bu maclar sonsuza dek kadrosuz kaliyordu. Biten ve ilk 11'i ya da istatistigi eksik maclar 20'li toplu istekle yeniden sorulur:
// ilk 3 gun 3 saatte bir, sonra 25 gune kadar gunde bir.
{
  const gun = e => (now - Date.parse(e.t)) / 864e5;
  const l = Object.entries(D.m).filter(([, e]) => e && e.hid && e.ftOk && (!e.luRaw || !(e.live && e.live.t && e.live.t.length)) && gun(e) > 0.1 && gun(e) < 25 && age(e.gecAt) > HRS(gun(e) < 3 ? 3 : 24))
    .sort((a, b) => b[1].t.localeCompare(a[1].t)).map(x => x[0]);
  let nLu = 0, nSt = 0;
  for (let i = 0; i < l.length && canSpend(); i += 20) {
    try {
      const j = await api('/fixtures?ids=' + l.slice(i, i + 20).join('-'));
      for (const f of j.response) {
        const e = D.m[f.fixture.id]; if (!e) continue;
        e.gecAt = new Date().toISOString();
        if (!e.luRaw && luKoy(e, f.lineups)) nLu++;
        if (!(e.live && e.live.t && e.live.t.length)) {
          const lv = normalize(f, e.hid, e.aid);
          if (lv.fin && lv.t && lv.t.length) { if (e.live && e.live.th) lv.th = e.live.th; e.live = lv; nSt++; try { addMatch(root, { id: +f.fixture.id, c: e.c, h: e.h, a: e.a, live: lv }); } catch (x) { log.push('sezon toplami hata: ' + x.message); } }
        }
      }
    } catch (er) { log.push('gec veri hata: ' + String(er.message).slice(0, 80)); break; }
  }
  if (l.length) log.push(`Gec gelen veri: ${l.length} mac soruldu, ilk 11 ${nLu}, istatistik ${nSt} yeni`);
}

for (const m of cand) {
  const e = D.m[m.id]; if (!e || !e.hid) continue;
  const ko = Date.parse(m.t);
  if (ko < now - 20 * 60e3) continue; // baslamis maca oran/karsilikli/eksik/kadro icin istek harcama
  const soon = ko < now + HRS(HOURS);

  // karsilikli maclar (haftada bir)
  if (!PH && canSpend() && age(e.h2hAt) > HRS(24 * 7)) {
    try {
      const j = await api(`/fixtures/headtohead?h2h=${e.hid}-${e.aid}`);
      const nm = { [e.hid]: e.h, [e.aid]: e.a };
      e.h2h = j.response.filter(x => ['FT', 'AET', 'PEN'].includes(x.fixture.status.short) && x.goals.home != null && nm[x.teams.home.id] && nm[x.teams.away.id])
        .sort((a, b) => b.fixture.date.localeCompare(a.fixture.date)).slice(0, 6)
        .map(x => ({ d: ddmmyyyy(x.fixture.date), h: nm[x.teams.home.id], a: nm[x.teams.away.id], x: x.goals.home, y: x.goals.away }));
      e.h2hAt = new Date().toISOString(); log.push(`${m.h}-${m.a}: karsilikli ${e.h2h.length} mac`);
    } catch (er) { log.push('h2h hata: ' + String(er.message).slice(0, 80)); }
  }

  // piyasa beklentisi (Pro plan: maca 6 saatten az kala 2 saatte bir, oncesinde 8 saatte bir)
  // KILIT (29 Kas 2026, kullanici karari; onceki 3 saat): oran resmi 11 aciklanmadan hemen once (maca 75 dk, Avrupa kupasi 95 dk kala) donar.
  // Son tahmin resmi 11 ile tools/kadro-etki.mjs'de verilir; resmi 11 surprizleri (rotasyon) oranda olmadigi icin orada eklenir.
  // Son 3 saatte oran 45 dk'da bir tazelenir (sakatlik/kadro haberleri piyasaya yansisin).
  const kilit = ko < now + (EURO.has(m.c) ? 95 : 75) * 60e3;
  if (!PH && soon && canSpend() && (kilit ? (!e.odds && ko > now) : age(e.oddsAt) > (ko < now + HRS(3) ? 45 * 60e3 : HRS(ko < now + HRS(6) ? 2 : 8)))) {
    try {
      const j = await api('/odds?fixture=' + m.id);
      const mk = marketFrom(j.response);
      e.odds = mk; e.oddsAt = new Date().toISOString();
      log.push(`${m.h}-${m.a}: oran ${mk ? mk.n + ' bahisci' : 'yok'}`);
    } catch (er) { log.push('oran hata: ' + String(er.message).slice(0, 80)); }
  }

  // sakatlar / cezalilar (6 saatte bir)
  if (!PH && soon && canSpend() && age(e.injAt) > HRS(6)) {
    try {
      const j = await api('/injuries?fixture=' + m.id);
      e.inj = j.response.map(x => ({ s: x.team.id === e.hid ? 'h' : 'a', n: x.player.name, id: x.player.id, ty: x.player.type || '', r: x.player.reason || x.player.type || '' }));
      e.injAt = new Date().toISOString(); log.push(`${m.h}-${m.a}: eksik ${e.inj.length}`);
    } catch (er) { log.push('eksik hata: ' + String(er.message).slice(0, 80)); }
  }

  // ilk 11 + yedekler (kullanici istegi 14 Kas): baslamasina 75 dk kala (Avrupa kulup maclari CL/EL/ECL/USC icin 90 dk kala) ile baslamasindan 15 dk sonrasi
  // kadro henuz aciklanmadiysa en az 3 dk arayla (8 Ara 2026: 6 dk her bulut turunda denemeyi engelliyordu) yeniden dene (sik tetiklemede bos istek yenmesin)
  if (!e.luOk && canSpendLineup() && ko < now + (EURO.has(m.c) ? 90 : 75) * 60e3 && ko > now - 15 * 60e3 && age(e.luTryAt) > 3 * 60e3) {
    e.luTryAt = new Date().toISOString();
    try {
      const j = await api('/fixtures/lineups?fixture=' + m.id);
      if (j.response.length === 2 && luKoy(e, j.response)) {
        log.push(`${m.h}-${m.a}: ilk 11 alindi (${e.lu.h.f} / ${e.lu.a.f})`);
      } else log.push(`${m.h}-${m.a}: ilk 11 henuz yok`);
    } catch (er) { log.push('ilk11 hata: ' + String(er.message).slice(0, 80)); }
  }

  // milli takim kadro listesi (3 gunde bir)
  if (!PH && NATIONAL.has(m.c) && soon) {
    for (const [tid, nm] of [[e.hid, e.h], [e.aid, e.a]]) {
      if (!canSpend()) break;
      const s = D.sq[tid];
      if (s && age(s.at) < HRS(72) && (!s.p.length || s.p[0].id)) continue; // eski kayitlarda oyuncu kimligi yoksa yeniden cek
      try {
        const j = await api('/players/squads?team=' + tid);
        const pl = j.response?.[0]?.players || [];
        D.sq[tid] = { n: nm, at: new Date().toISOString(), p: pl.map(p => ({ id: p.id || null, n: p.name, p: POS[p.position] || '', no: p.number || null, a: p.age || null, ph: p.photo || null })) };
        log.push(`${nm}: kadro listesi ${pl.length} oyuncu`);
      } catch (er) { log.push('kadro hata: ' + String(er.message).slice(0, 80)); }
    }
  }
}

// ---- kulup kadrolari (dusuk oncelik): --squads=N ile en cok N takim, yalnizca kalan kota 60'in ustundeyse; eksik olanlar once, sonra en eski.
// Oyuncu kimligi ve fotografi bu listeden gelir (milli takimlar zaten maca gore cekiliyor). Takim kimligi: data/teams/ids.json (uygulama adi -> kimlik)
{
  const NSQ = +arg('squads', 0);
  if (NSQ > 0) {
    let ids = {};
    try { ids = JSON.parse(fs.readFileSync(path.join(root, 'data', 'teams', 'ids.json'), 'utf8')).t || {}; } catch { }
    // oncelik (20 Kas 2026): 48 saat icinde maci olan takimlar (muhtemel 11 guncel kadroyla kurulsun, ayrilan oyuncu cikmis olsun), sonra eksik/en eski.
    // Maci yakin takimin kadrosu 3 gunden eskiyse yenilenir; digerleri 7 gun.
    const yakin = new Set();
    for (const m of latest.m || []) { const t = Date.parse(m.t); if (t > now - HRS(2) && t < now + HRS(48)) { yakin.add(m.h); yakin.add(m.a); } }
    // 15 Ara 2026: listemizde (ids.json) olmayan ama bultende maci olan kulup (kupada alt lig takimi vb.) da kadrosunu alir
    for (const m of latest.m || []) {
      if (NATIONAL.has(m.c)) continue; const t = Date.parse(m.t); if (!(t > now - HRS(2) && t < now + HRS(7 * 24))) continue;
      if (m.hi && !ids[m.h]) ids[m.h] = m.hi; if (m.ai && !ids[m.a]) ids[m.a] = m.ai;
    }
    const SQMIN = +arg('squad-min', 1500); // kalan kota bunun altina inince kadro cekimi durur
    const ONLY = String(arg('squad-teams', '')).split(',').map(x => x.trim()).filter(Boolean); // elle: yalnizca bu takimlar (uygulama adlari)
    const todo = Object.entries(ids)
      .filter(([nm, tid]) => ONLY.length ? ONLY.includes(nm) : (!D.sq[tid] || age(D.sq[tid].at) > HRS(yakin.has(nm) ? 72 : 24 * 7)))
      .sort((a, b) => (yakin.has(b[0]) - yakin.has(a[0])) || ((D.sq[a[1]] ? Date.parse(D.sq[a[1]].at) : 0) - (D.sq[b[1]] ? Date.parse(D.sq[b[1]].at) : 0)));
    let k = 0;
    for (const [nm, tid] of todo) {
      if (k >= NSQ || left() <= SQMIN || used >= MAX) break;
      try {
        const j = await api('/players/squads?team=' + tid);
        const pl = j.response?.[0]?.players || [];
        D.sq[tid] = { n: nm, at: new Date().toISOString(), p: pl.map(p => ({ id: p.id || null, n: p.name, p: POS[p.position] || '', no: p.number || null, a: p.age || null, ph: p.photo || null })) };
        log.push(`${nm}: kadro listesi ${pl.length} oyuncu (kulup/ek)`); k++;
      } catch (er) { log.push('kulup kadro hata: ' + String(er.message).slice(0, 80)); break; }
    }
  }
}

// kadro kaydini kucult: fotograf adresi kimlikten turetilebiliyorsa saklanmaz (istemci fotoUrl/KMX.photo kimlikten kurar), bos alanlar atilir
function kisa(o) {
  if (o.ph && o.id && o.ph === `https://media.api-sports.io/football/players/${o.id}.png`) delete o.ph;
  for (const k of Object.keys(o)) if (o[k] === null || o[k] === '') delete o[k];
  return o;
}
for (const s of Object.values(D.sq)) if (s && Array.isArray(s.p)) s.p = s.p.map(kisa);

D.at = new Date().toISOString();
// eski maclari temizle (baslamasindan 30 gun gecmis; 2 gun iken gecmis gunlerin skor/istatistik/kadrosu kayboluyordu)
// HICBIR MAC SILINMEZ (kullanici karari, 15 Kas 2026). Dosya buyurse eski aylar data/fixtures/arsiv/YYYY-MM.json'a tasinacak (yapilacak).
fs.writeFileSync(detPath, JSON.stringify(D));
console.log(log.join('\n'));
console.log(`\nHarcanan istek: ${used}, kalan gunluk (yaklasik): ${remaining === null ? '?' : remaining - used}. Mac: ${Object.keys(D.m).length}, takim kadrosu: ${Object.keys(D.sq).length}.`);
