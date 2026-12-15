// Maç sonu X cevabı (11 Ara 2026): takip edilen takımın maçı bitince Simuleto'nun KİLİTLİ maç önü tahminlerini canlı
// siteden (simuleto.com, pops/labx) okur, dik 1080x1350 görsel + hazır tweet metni üretir, telefona ntfy bildirimi gönderir.
// Paylaşımı kullanıcı elle yapar (takımın maç sonu tweetine "Yanıtla"); X API ile otomatik cevap kurallara aykırı.
// BULUT (asıl, bilgisayar kapalıyken de):
//   --tetikle      : bulut-veri.yml (5 dk) içinde çalışır; takip edilen ve bitmek üzere olan (başlama +85 dk) her maç için
//                    mac-sonu-x.yml'yi bir kez başlatır (aynı maçın çalışan/başarılı işi varsa başlatmaz). İstek harcamaz.
//   --bekle --id=X : mac-sonu-x.yml; maçı API'den 30 sn'de bir sorar (maç başına ~30-40 istek), bitince görsel+bildirim.
// YEREL (yedek): parametresiz; Görev Zamanlayıcısı KuponMasasi-MacSonuX. API'ye sormaz, yalnız site "bitti" dediğinde ve
//   bildirim buluttan gitmemişse gönderir (ntfy etiketi m<id> ile kontrol).
// Ayar: tools/mac-sonu-x-takimlar.json (takım -> X hesabı). ntfy konusu GİZLİ: env NTFY_TOPIC (GitHub secret) ya da
//   yerelde sosyal/mac-sonu-x/ayar.json. Test: node tools/mac-sonu-x.mjs --id=<apiMacId> [--gonderme]
import fs from 'node:fs';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CI = !!process.env.GITHUB_ACTIONS;
const DIR = CI ? path.join(os.tmpdir(), 'mac-sonu-x') : path.join(ROOT, 'sosyal', 'mac-sonu-x');
const OUT = path.join(DIR, 'gorsel'), TMP = path.join(DIR, '_html');
for (const d of [OUT, TMP]) fs.mkdirSync(d, { recursive: true });
const SITE = 'https://simuleto.com';
const TARAYICI = [process.env.CHROME_YOL, '/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/usr/bin/chromium',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => p && fs.existsSync(p));
const LINUX = process.platform === 'linux' ? ['--no-sandbox'] : [];
const furl = p => 'file://' + (p.startsWith('/') ? '' : '/') + p.replace(/\\/g, '/').split('/').map(encodeURIComponent).join('/').replace(/^\/?([A-Za-z])%3A/, '/$1:');
const W = 1080, H = 1350, FIN = new Set(['FT', 'AET', 'PEN']), OYNANMAZ = new Set(['PST', 'CANC', 'ABD', 'AWD', 'WO']);
const arg = k => { const a = process.argv.find(x => x === `--${k}` || x.startsWith(`--${k}=`)); return a ? (a.split('=')[1] ?? true) : null; };
const bekle = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => { const s = `[${new Date().toISOString()}] ${a.join(' ')}`; console.log(s); if (!CI) fs.appendFileSync(path.join(DIR, 'log.txt'), s + '\n'); };

const AYAR = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'mac-sonu-x-takimlar.json'), 'utf8'));
const yerelAyar = path.join(ROOT, 'sosyal', 'mac-sonu-x', 'ayar.json');
const NTFY = process.env.NTFY_TOPIC || (fs.existsSync(yerelAyar) ? JSON.parse(fs.readFileSync(yerelAyar, 'utf8')).ntfy : '');
const izli = m => !!(AYAR.takimlar[m.h] || AYAR.takimlar[m.a]);
const dk = m => (Date.now() - Date.parse(m.t)) / 6e4;

// ntfy'da bu maçın bildirimi var mı (bulut ve yerel aynı maçı iki kez göndermesin)
async function gitti(m) {
  if (!NTFY) return false;
  try {
    const t = await (await fetch(`https://ntfy.sh/${NTFY}/json?poll=1&since=24h`)).text();
    return t.trim().split('\n').filter(Boolean).map(l => JSON.parse(l)).some(x => (x.tags || []).includes(`m${m.id}`) || (x.title || '').includes(`${m.h} `) && (x.title || '').endsWith(` ${m.a}`) || (x.title || '').endsWith(`${m.h}-${m.a}`));
  } catch { return false; }
}

// ---------- 1) bulut tetikleyici ----------
if (arg('tetikle')) {
  const lat = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'fixtures', 'latest.json'), 'utf8'));
  const ad = lat.m.filter(m => izli(m) && dk(m) >= 85 && dk(m) < 300 && !OYNANMAZ.has(m.st));
  if (!ad.length) { console.log('maç sonu: izlenecek maç yok'); process.exit(0); }
  const repo = process.env.GITHUB_REPOSITORY, H = { Authorization: 'Bearer ' + process.env.GH_TOKEN, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
  const once = new Date(Date.now() - 8 * 3600e3).toISOString();
  const runs = (await (await fetch(`https://api.github.com/repos/${repo}/actions/workflows/mac-sonu-x.yml/runs?per_page=100&created=%3E${once}`, { headers: H })).json()).workflow_runs || [];
  for (const m of ad) {
    const r = runs.filter(x => x.display_title === `ms-${m.id}`);
    if (r.some(x => x.status !== 'completed' || x.conclusion === 'success')) { console.log('maç sonu: zaten var', m.h, m.a); continue; }
    if (r.length >= 3) { console.log('maç sonu: 3 deneme başarısız, bırakıldı', m.h, m.a); continue; }
    const s = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/mac-sonu-x.yml/dispatches`, { method: 'POST', headers: H, body: JSON.stringify({ ref: 'main', inputs: { id: String(m.id) } }) });
    console.log('maç sonu: başlatıldı', m.h, m.a, s.status);
  }
  process.exit(0);
}

// ---------- 2) maç ve sonuç ----------
const lat = await (await fetch(`${SITE}/data/fixtures/latest.json?v=${Date.now()}`, { cache: 'no-store' })).json();
const id0 = arg('id');
const envText = fs.existsSync(path.join(ROOT, '.env')) ? fs.readFileSync(path.join(ROOT, '.env'), 'utf8') : '';
const KEY = process.env.API_FOOTBALL_KEY || envText.match(/^\s*API_FOOTBALL_KEY\s*=\s*["']?([^"'\r\n]+)/m)?.[1];
async function apiSor(ids) {
  const { pace } = await import('./api-pace.mjs'); await pace();
  const j = await (await fetch(`https://v3.football.api-sports.io/fixtures?ids=${ids.join('-')}`, { headers: { 'x-apisports-key': KEY } })).json();
  const o = {};
  for (const f of j.response || []) o[f.fixture.id] = { st: f.fixture.status.short, sc: [f.goals.home, f.goals.away], ht: f.score.halftime && f.score.halftime.home != null ? [f.score.halftime.home, f.score.halftime.away] : null };
  return o;
}
const API = {};
let aday;
if (arg('bekle')) {
  // bulut: maç bitene kadar 30 sn'de bir sor (en çok başlama +5 saat)
  const m = lat.m.find(x => x.id === +id0); if (!m) { log('maç yok', id0); process.exit(1); }
  if (await gitti(m)) { log('zaten gönderilmiş', m.h, m.a); process.exit(0); }
  if (!KEY) { log('API anahtarı yok'); process.exit(1); }
  for (;;) {
    let a = null; try { a = (await apiSor([m.id]))[m.id]; } catch (e) { log('API hatası:', e.message); }
    if (a && OYNANMAZ.has(a.st)) { log('oynanmadı:', a.st); process.exit(0); }
    if (a && FIN.has(a.st) && a.sc.every(Number.isInteger)) { API[m.id] = a; break; }
    if (dk(m) > 300) { log('süre doldu, maç bitmedi:', a && a.st); process.exit(1); }
    await bekle(30000);
  }
  aday = [m];
} else {
  // yerel yedek ya da elle test: site "bitti" dediği maçlar (API yok); --id ile API'den
  const izle = lat.m.filter(m => id0 ? m.id === +id0 : izli(m) && FIN.has(m.st) && dk(m) < 300);
  if (!izle.length) process.exit(0);
  if (id0 && KEY) Object.assign(API, await apiSor([+id0]).catch(() => ({})));
  for (const m of izle) if (!API[m.id] && FIN.has(m.st)) API[m.id] = { st: m.st, sc: m.sc, ht: null };
  aday = [];
  for (const m of izle) if (API[m.id] && FIN.has(API[m.id].st) && (id0 || !(await gitti(m)))) aday.push(m);
  if (!aday.length) process.exit(0);
}
log('aday:', aday.map(m => `${m.h}-${m.a}`).join(', '));
if (!TARAYICI) { log('tarayıcı yok'); process.exit(1); }

// ---------- canlı siteden tahminler (ekransız Edge, CDP) ----------
async function tahminler(ids) {
  const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'ms-x-'));
  const br = spawn(TARAYICI, ['--headless=new', ...LINUX, '--remote-debugging-port=0', `--user-data-dir=${profil}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
  br.on('error', () => {});
  try {
    let port = 0;
    for (let i = 0; i < 100 && !port; i++) { await bekle(200); try { port = +fs.readFileSync(path.join(profil, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
    if (!port) throw new Error('tarayıcı açılmadı');
    const sayfa = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
    const ws = new WebSocket(sayfa.webSocketDebuggerUrl);
    await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
    let n = 0; const P = {};
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) P[m.id]?.(m); };
    const cmd = (method, params = {}) => new Promise((r, x) => { const i = ++n, t = setTimeout(() => x(new Error('zaman aşımı ' + method)), 20000); P[i] = m => { clearTimeout(t); r(m); }; ws.send(JSON.stringify({ id: i, method, params })); });
    const ev = async x => (await cmd('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true })).result?.result?.value;
    await cmd('Page.enable');
    await cmd('Emulation.setTimezoneOverride', { timezoneId: 'Europe/Istanbul' });
    // İngilizce mod: labx Türkçe döner, DOM çevirisi (MutationObserver) İngilizcesini verir
    await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `try{localStorage.setItem('km_lang','en')}catch(e){}` });
    await cmd('Page.navigate', { url: `${SITE}/?v=${Date.now()}` });
    const hazir = `(typeof R!=='undefined'&&typeof pops==='function'&&${JSON.stringify(ids)}.every(i=>R.some(m=>m.api==i)))`;
    let ok = false;
    for (let i = 0; i < 150 && !ok; i++) { await bekle(200); ok = await ev(hazir).catch(() => false); }
    if (!ok) throw new Error('site/maç yüklenmedi');
    await bekle(3000);
    // sonuç API skoruyla değerlendirilir (site henüz "bitti" demese de); ilk yarı seçimleri API ya da site ilk yarı skoruyla
    const r = await ev(`(async()=>{const out={},SK=${JSON.stringify(Object.fromEntries(ids.map(i => [i, API[i]])))};for(const id of ${JSON.stringify(ids)}){const m=R.find(x=>x.api==id);const a=SK[id],x0=a.sc[0],y0=a.sc[1];
      const de=k=>{try{if(isI(k)){const h=a.ht||kht(m,[x0,y0]);if(!h)return'unk';return kxs(k,[h[0],h[1],x0-h[0],y0-h[1]])?'hit':'miss'}const v=hit(k,x0,y0);return v===true?'hit':v===false?'miss':'unk'}catch(e){return'unk'}};
      const s=pops(m).slice(0,3).map(x=>({k:x.k,p:x.p,tr:labx(x.k,m),z:de(x.k)}));const z={k:'ft',sc:a.sc};
      const box=document.createElement('div');box.style.cssText='position:fixed;left:-9999px';document.body.appendChild(box);
      s.forEach(x=>{const d=document.createElement('div');d.textContent=x.tr;box.appendChild(d)});
      await new Promise(r=>setTimeout(r,600));[...box.children].forEach((d,i)=>s[i].en=d.textContent);box.remove();
      out[id]={durum:z.k,sc:z.sc||null,s}}return out})()`);
    cmd('Browser.close').catch(() => {});
    return r;
  } finally {
    br.kill(); await bekle(300);
    try { fs.rmSync(profil, { recursive: true, force: true }); } catch {}
  }
}

// ---------- görsel ----------
const LOGO = furl(path.join(ROOT, 'icons', 'favicon.svg'));
const crest = id => `https://media.api-sports.io/football/teams/${id}.png`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CSS = `/* DESIGN.md Analist Defteri · gece zemin · dik 1080x1350 (4:5) · tek büyük rakam (tutan/toplam) */
:root{--ground:#10131c;--ink:#eef0f4;--rule-faint:#171b27;--rule:#262c3b;--muted:#8a90a0;--soft:#a9afbd;--blue:#8EAAEB;--win:#6fd09b;--loss:#f08a8a;
--f-body:Barlow,sans-serif;--f-num:'Barlow Condensed',sans-serif;--f-brand:Inter,sans-serif}
*{margin:0;padding:0;box-sizing:border-box}html,body{width:${W}px;height:${H}px;overflow:clip}
body{background:var(--ground);color:var(--ink);font-family:var(--f-body);font-variant-numeric:tabular-nums;position:relative;
 background-image:linear-gradient(var(--rule-faint) 1px,transparent 1px);background-size:100% 56px;background-position:0 28px}
.page{position:absolute;inset:0;padding:64px 72px 150px;display:flex;flex-direction:column;gap:0}
.top{display:flex;justify-content:space-between;align-items:center;height:36px}
.wm{display:flex;align-items:center;gap:12px;font:700 28px/1 var(--f-brand);letter-spacing:-.02em}.wm img{width:32px;height:32px}
.when{font:500 26px var(--f-body);color:var(--soft)}
.skor{margin-top:auto;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:24px;align-items:start;text-align:center}
.skor .tk img{width:112px;height:112px;object-fit:contain;display:block;margin:0 auto 16px}
.skor .tk b{font:700 32px/1.15 var(--f-body);overflow-wrap:break-word;text-wrap:balance}
.skor .s{font:800 150px/1 var(--f-num);padding-top:6px;white-space:nowrap}
.mid{margin-top:56px;padding-top:44px;border-top:2px solid var(--rule);display:flex;align-items:center;gap:40px}
.big{font:900 220px/.8 var(--f-num);letter-spacing:-.01em;white-space:nowrap}.big.ok{color:var(--win)}.big.md{color:var(--blue)}.big.no{color:var(--loss)}
.bas{font:700 44px/1.12 var(--f-body);text-wrap:balance}
.ttl{margin-top:52px;font:600 24px var(--f-body);color:var(--muted);margin-bottom:8px}
.t{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:20px;align-items:center;padding:22px 0;border-top:1px solid var(--rule)}
.t:last-child{border-bottom:1px solid var(--rule)}
.lst{margin-bottom:auto}
.t i{width:44px;height:44px;border-radius:8px;display:grid;place-items:center;font:800 28px var(--f-num);font-style:normal;color:var(--ground)}
.t i.hit{background:var(--win)}.t i.miss{background:var(--loss)}
.t span{font:600 30px/1.22 var(--f-body);overflow-wrap:break-word}.t em{font:700 34px var(--f-num);font-style:normal;color:var(--soft)}
.bot{position:absolute;left:72px;right:72px;bottom:52px;display:flex;flex-direction:column;gap:10px;font:500 21px/1.35 var(--f-body);color:var(--muted)}
.bot b{font:700 26px var(--f-brand);color:var(--ink)}`;
const FONTS = `<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700;800;900&family=Barlow:wght@500;600;700&family=Inter:wght@700&display=swap" rel="stylesheet">`;
const ek = n => n + '’' + ({ 0: 'ı', 1: 'i', 2: 'si', 3: 'ü', 4: 'ü', 5: 'i', 6: 'sı' })[n];
const yz = (p, dil) => dil === 'en' ? `${Math.round(p * 100)}%` : `%${Math.round(p * 100)}`;
const L = {
  tr: { bas: (t, n) => t === n ? `${n} tahminin ${ek(n)} de tuttu.` : t ? `${n} tahminin ${ek(t)} tuttu.` : 'Bu maçta tahminler tutmadı.',
    ttl: 'Simuleto maç önü tahminleri', bot: 'Tahminler maç başlamadan kilitlendi. Simülasyondur, hiçbir tahmin kesin değildir.', fin: 'Maç sonu' },
  en: { bas: (t, n) => t === n ? `All ${n} picks landed.` : t ? `${t} of ${n} picks landed.` : 'Our picks missed this time.',
    ttl: 'Simuleto pre-match picks', bot: 'Picks locked before kick-off. A simulation, no prediction is certain.', fin: 'Full time' },
};
function gorsel(m, T, dil) {
  const t = T.s.filter(x => x.z === 'hit').length, n = T.s.length, x = L[dil];
  const html = `<!doctype html><html lang="${dil}"><head><meta charset="utf-8">${FONTS}<style>${CSS}</style></head><body><div class="page">
<div class="top"><div class="wm"><img src="${LOGO}" alt="">simuleto</div><div class="when">${x.fin}</div></div>
<div class="skor"><div class="tk"><img src="${crest(m.hi)}" alt=""><b>${esc(m.h)}</b></div><div class="s">${T.sc[0]}-${T.sc[1]}</div><div class="tk"><img src="${crest(m.ai)}" alt=""><b>${esc(m.a)}</b></div></div>
<div class="mid"><div class="big ${t === n ? 'ok' : t ? 'md' : 'no'}">${t}/${n}</div><div class="bas">${esc(x.bas(t, n))}</div></div>
<div class="ttl">${x.ttl}</div><div class="lst">${T.s.map(s => `<div class="t"><i class="${s.z}">${s.z === 'hit' ? '✓' : '✗'}</i><span>${esc(dil === 'en' ? s.en : s.tr)}</span><em>${yz(s.p, dil)}</em></div>`).join('')}</div>
<div class="bot"><b>simuleto.com</b><span>${x.bot}</span></div></div></body></html>`;
  const ad = `${m.id}-${dil}`, f = path.join(TMP, ad + '.html'), png = path.join(OUT, ad + '.png');
  fs.writeFileSync(f, html); fs.rmSync(png, { force: true });
  execFileSync(TARAYICI, [`--user-data-dir=${path.join(TMP, 'p')}`, '--headless=new', ...LINUX, '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--window-size=${W},${H}`, '--allow-file-access-from-files', '--virtual-time-budget=15000', `--screenshot=${png}`, furl(f)], { stdio: 'ignore' });
  for (let i = 0; i < 60 && !fs.existsSync(png); i++) execFileSync(process.execPath, ['-e', 'setTimeout(()=>{},500)']); // Edge dosyayı geç yazabiliyor
  if (!fs.existsSync(png)) throw new Error('görsel üretilemedi ' + ad);
  return png;
}

function metin(m, T, dil) {
  const t = T.s.filter(x => x.z === 'hit').length, n = T.s.length, sk = `${m.h} ${T.sc[0]}-${T.sc[1]} ${m.a}`;
  const sat = T.s.map(s => `${s.z === 'hit' ? '✅' : '❌'} ${dil === 'en' ? s.en : s.tr} (${yz(s.p, dil)})`).join('\n');
  return dil === 'en'
    ? `${sk}. ${t === n ? `All ${n} of our pre-match picks landed.` : t ? `${t} of our ${n} pre-match picks landed.` : 'Our pre-match picks missed this one.'}\n\n${sat}\n\nNext matches 👉 simuleto.com`
    : `${sk}. ${t === n ? `Maç önü ${n} tahminimizin ${ek(n)} de tuttu.` : t ? `Maç önü ${n} tahminimizin ${ek(t)} tuttu.` : 'Bu maçta maç önü tahminlerimiz tutmadı.'}\n\n${sat}\n\nSıradaki maçlar 👉 simuleto.com`;
}

async function bildir(m, png, txt, dil) {
  const hs = [AYAR.takimlar[m.h], AYAR.takimlar[m.a]].filter(Boolean);
  const kul = (AYAR.turk.includes(m.h) && AYAR.takimlar[m.h]) || (AYAR.turk.includes(m.a) && AYAR.takimlar[m.a]) || hs[0];
  // iPhone'da ek dosyası "Dosyalar"a iniyor: görseli önce abonesi olmayan yan konuya yükleyip herkese açık adresini al,
  // bildirime "Fotoğrafı aç" butonu koy (Safari'de basılı tut -> Fotoğraflara Ekle / Kopyala).
  const yan = await fetch(`https://ntfy.sh/${NTFY}-gorsel?${new URLSearchParams({ filename: path.basename(png) })}`, { method: 'PUT', body: fs.readFileSync(png) });
  const yj = await yan.json().catch(() => ({})); const img = yj.attachment?.url;
  if (!yan.ok || !img) throw new Error('ntfy görsel ' + yan.status + ' ' + JSON.stringify(yj));
  const en = dil === 'en';
  const q = new URLSearchParams({ title: `${en ? 'Full time' : 'Maç bitti'}: ${m.h} ${API[m.id].sc[0]}-${API[m.id].sc[1]} ${m.a}`, message: txt, attach: img, filename: path.basename(png), tags: `soccer,m${m.id}`,
    click: img,
    // ntfy en fazla 3 buton: fotoğraf, metni kopyala, kulüp profili
    actions: JSON.stringify([{ action: 'view', label: en ? 'Open photo' : 'Fotoğrafı aç', url: img },
      { action: 'copy', label: en ? 'Copy text' : 'Metni kopyala', value: txt },
      ...(kul ? [{ action: 'view', label: '@' + kul, url: `https://x.com/${kul}` }] : [])]) });
  const r = await fetch(`https://ntfy.sh/${NTFY}?${q}`, { method: 'POST' });
  if (!r.ok) throw new Error('ntfy ' + r.status + ' ' + await r.text());
}

// ---------- X: @simuletoapp kendi sayfasında paylaşım (15 Ara 2026) ----------
// Başka hesaba YANIT atılmaz (X kuralı); kendi gönderisi + kulüp hesapları (@) + varsa maça özel etiket.
// OAuth 2.0 (yeni X uygulamalarında OAuth 1.0a yok). Secret: X_CLIENT_ID, X_CLIENT_SECRET, X_SIFRE.
// Yenileme belirteci şifreli tools/x-belirtec.enc'te; her yenilemede yenisi repoya yazılır. Kurulum: node tools/x-yetki.mjs
const XC = { id: process.env.X_CLIENT_ID, sec: process.env.X_CLIENT_SECRET, sifre: process.env.X_SIFRE };
const XENC = path.join(ROOT, 'tools', 'x-belirtec.enc');
const XVAR = !!(XC.id && XC.sec && XC.sifre && fs.existsSync(XENC));
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
async function xErisim() {
  const { coz, sifrele } = await import('./x-belirtec.mjs');
  for (let d = 1; d <= 6; d++) {
    if (CI) { try { git('pull', '-q', '--rebase', 'origin', 'main'); } catch (e) { log('git pull:', e.message.split('\n')[0]); } }
    const rt = coz(fs.readFileSync(XENC, 'utf8'), XC.sifre);
    const r = await fetch('https://api.x.com/2/oauth2/token', { method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: 'Basic ' + Buffer.from(`${XC.id}:${XC.sec}`).toString('base64') },
      body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: rt, client_id: XC.id }) });
    const j = await r.json().catch(() => ({}));
    if (j.access_token) {
      if (j.refresh_token) {
        fs.writeFileSync(XENC, sifrele(j.refresh_token, XC.sifre) + '\n');
        if (CI) for (let p = 1; p <= 5; p++) {
          try {
            if (p === 1) { git('add', 'tools/x-belirtec.enc'); git('commit', '-q', '-m', 'X belirteci yenile (bulut)'); }
            git('push', '-q', 'origin', 'HEAD:main'); break;
          } catch (e) { log('belirteç push', p, e.message.split('\n')[0]); try { git('pull', '-q', '--rebase', 'origin', 'main'); } catch {} await bekle(3000 * p); }
        }
      }
      return j.access_token;
    }
    log('X yenileme', d, r.status, j.error || '', j.error_description || '');
    await bekle(15000 + Math.random() * 15000); // başka iş aynı anda yenilediyse güncel dosyayı çekip dene
  }
  throw new Error('X erişim belirteci alınamadı (node tools/x-yetki.mjs ile yeniden yetki gerekebilir)');
}
// X ağırlıklı uzunluk: URL 23, emoji 2, diğerleri 1 (yaklaşık; sınır 280)
const xUzun = s => [...s.replace(/\b[\w-]+\.(com|net|org)(\/\S*)?/g, 'U'.repeat(23))].reduce((a, c) => a + (c.codePointAt(0) > 0x2000 ? 2 : 1), 0);
const ETIKET = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'mac-sonu-x-etiket.json'), 'utf8')).maclar || {}; } catch { return {}; } })();
function xMetin(m, T, dil) {
  const hs = [AYAR.takimlar[m.h], AYAR.takimlar[m.a]].filter(Boolean).map(h => '@' + h);
  const et = [ETIKET[m.id], ETIKET[`${m.h}-${m.a}`]].flat().filter(Boolean);
  const kuyruk = [hs.join(' '), et.join(' ')].filter(Boolean).join('\n');
  let txt = metin(m, T, dil); const ek2 = kuyruk ? '\n\n' + kuyruk : '';
  if (xUzun(txt + ek2) > 280) txt = txt.replace(/ \(%?[\d.,]+%?\)/g, '');          // önce yüzdeleri at
  while (xUzun(txt + ek2) > 280 && /\n[✅❌][^\n]*\n\n/.test(txt)) txt = txt.replace(/\n[✅❌][^\n]*(?=\n\n)/, ''); // sonra son tahmin satırları
  return txt + ek2;
}
async function xPaylas(png, txt) {
  const up = 'https://api.x.com/2/media/upload', fd = new FormData();
  fd.append('media', new Blob([fs.readFileSync(png)], { type: 'image/png' }), path.basename(png));
  fd.append('media_category', 'tweet_image');
  const r1 = await fetch(up, { method: 'POST', headers: { Authorization: AT }, body: fd });
  const j1 = await r1.json().catch(() => ({})); const mid = j1.data?.id || j1.media_id_string;
  if (!r1.ok || !mid) throw new Error('X medya ' + r1.status + ' ' + JSON.stringify(j1));
  const tu = 'https://api.x.com/2/tweets';
  const r2 = await fetch(tu, { method: 'POST', headers: { Authorization: AT, 'Content-Type': 'application/json' }, body: JSON.stringify({ text: txt, media: { media_ids: [String(mid)] } }) });
  const j2 = await r2.json().catch(() => ({}));
  if (!r2.ok || !j2.data?.id) throw new Error('X gönderi ' + r2.status + ' ' + JSON.stringify(j2));
  return j2.data.id;
}


// ---------- akış ----------
const T = await tahminler(aday.map(m => m.id));
let hata = 0;
for (const m of aday) {
  const x = T[m.id];
  if (!x || x.durum !== 'ft' || !x.sc || !x.s.length || x.s.some(s => s.z !== 'hit' && s.z !== 'miss')) { log('değerlendirilemedi:', m.h, m.a, JSON.stringify(x)); hata++; continue; }
  if (x.s.some(s => !s.tr || !s.en || /NaN|undefined/.test(s.tr + s.en))) { log('geçersiz etiket:', m.h, m.a, JSON.stringify(x.s)); hata++; continue; }
  const dil = AYAR.turk.includes(m.h) || AYAR.turk.includes(m.a) ? 'tr' : 'en';
  const png = gorsel(m, x, dil), txt = metin(m, x, dil);
  fs.writeFileSync(path.join(OUT, `${m.id}-${dil}.txt`), txt);
  log('hazır:', png); console.log(txt);
  const xt = xMetin(m, x, dil);
  fs.writeFileSync(path.join(OUT, `${m.id}-${dil}-x.txt`), xt);
  log('X metni (' + xUzun(xt) + '/280):'); console.log(xt);
  if (arg('gonderme')) continue;
  // X'e yalnız bulut işi (--bekle) paylaşır: yerel yedek aynı maçı ikinci kez paylaşmasın
  // X API ücretli (15 Ara 2026): kullanıcı şimdilik istemedi; X secret'ları eklenirse kendiliğinden devreye girer
  if ((arg('bekle') || arg('x')) && XVAR) {
    try { const tid = await xPaylas(png, xt); log('X paylaşıldı:', m.h, m.a, 'https://x.com/simuletoapp/status/' + tid); }
    catch (e) { log('X hata:', e.message); hata++; }
  }
  if (!NTFY) { log('ntfy konusu yok'); hata++; continue; }
  if ((!id0 || arg('bekle')) && await gitti(m)) { log('zaten gönderilmiş', m.h, m.a); continue; }
  await bildir(m, png, txt, dil); log('bildirim gönderildi:', m.h, m.a);
}
process.exit(hata ? 1 : 0);
