// Hazir liste (4 Ara 2026 hiz): yayin paketindeki uygulamayi ekransiz tarayicida bir kez acar, bugunun mac listesinin
// ilk bolumunu alir ve index.html'e gomer. Ilk kez gelen ziyaretci listeyi kod inerken gorur; uygulama acilinca
// (index.html kapiAc) hazir liste kaldirilir. Tarayici yoksa ya da bir sey ters giderse index.html oldugu gibi kalir.
// Kullanim: tools/build-site.mjs cagirir (sw surumu hesaplandiktan SONRA: liste her yayinda degisir, surumu degistirmemeli).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { spawn } from 'node:child_process';

const TARAYICI = [
  process.env.CHROME_YOL,
  '/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/usr/bin/chromium',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
];
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
const YER = '<main id="app"></main>';
const bekle = ms => new Promise(r => setTimeout(r, ms));

function sunucu(kok) {
  const s = http.createServer((q, c) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(kok, p);
    if (!f.startsWith(kok) || p === '/sw.js') { c.writeHead(404).end(); return; }
    fs.readFile(f, (e, b) => { if (e) { c.writeHead(404).end(); return; } c.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }); c.end(b); });
  });
  return new Promise(r => s.listen(0, '127.0.0.1', () => r(s)));
}

// sayfada calisir: listenin ilk bolumu; gorseller bos yer tutucu (kodla bant genisligi yarismasin)
const AL = `(() => {
  const a = document.getElementById('app').cloneNode(true);
  a.querySelectorAll('script,iframe').forEach(e => e.remove());
  let lig = 0;
  [...a.children].forEach(e => { if (lig >= 3) e.remove(); else if (e.querySelector('.lg2')) lig++; }); // .lg2: lig basligi
  a.querySelectorAll('img').forEach(i => { i.removeAttribute('srcset'); i.setAttribute('src', 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'); i.removeAttribute('onerror'); i.removeAttribute('onload'); });
  // betiklerin sonradan ekledigi stiller (liste satirinin gorunumu bunlarda)
  const css = [...document.querySelectorAll('style')].filter(s => s.id !== 'kmgate').map(s => s.textContent || [...(s.sheet ? s.sheet.cssRules : [])].map(r => r.cssText).join('')).join('');
  return { html: a.innerHTML, sinif: a.className, mac: a.querySelectorAll('[data-m]').length, css, dil: document.documentElement.lang, kok: document.documentElement.style.cssText, govde: document.body.className };
})()`;

async function cek(kok) {
  const exe = TARAYICI.find(p => p && fs.existsSync(p));
  if (!exe) throw new Error('tarayici yok');
  if (typeof WebSocket === 'undefined') throw new Error('Node surumu eski (WebSocket yok)');
  const s = await sunucu(kok), profil = fs.mkdtempSync(path.join(os.tmpdir(), 'on-liste-'));
  const br = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profil}`, '--no-first-run', '--no-sandbox', 'about:blank'], { stdio: 'ignore' });
  br.on('error', () => {});
  try {
    let port = 0;
    for (let i = 0; i < 100 && !port; i++) { await bekle(200); try { port = +fs.readFileSync(path.join(profil, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {} }
    if (!port) throw new Error('tarayici acilmadi');
    const sayfa = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page');
    const ws = new WebSocket(sayfa.webSocketDebuggerUrl);
    await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
    let id = 0; const P = {};
    ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) P[m.id]?.(m); };
    const cmd = (method, params = {}) => new Promise((r, x) => { const i = ++id, t = setTimeout(() => x(new Error('zaman asimi ' + method)), 15000); P[i] = m => { clearTimeout(t); r(m); }; ws.send(JSON.stringify({ id: i, method, params })); });
    const ev = async x => (await cmd('Runtime.evaluate', { expression: x, returnByValue: true })).result?.result?.value;
    await cmd('Page.enable');
    await cmd('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await cmd('Emulation.setTimezoneOverride', { timezoneId: 'Europe/Istanbul' });
    // 2 Oca 2027: GitHub sunucusu ABD'de; ulke sorgusu (KMDIL ipBak) hazir listeyi Ingilizceye ceviriyordu. Hazir liste hep Turkce.
    await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('km_lang', 'tr') } catch (e) {}` });
    await cmd('Page.navigate', { url: `http://127.0.0.1:${s.address().port}/` });
    let acik = false;
    for (let i = 0; i < 150 && !acik; i++) { await bekle(200); acik = await ev(`!document.getElementById('kmgate') && document.querySelectorAll('#app [data-m]').length > 0`); }
    if (!acik) throw new Error('liste acilmadi');
    await bekle(4000); // tam ayrinti dosyasi ve son cizim
    const r = await ev(AL);
    cmd('Browser.close').catch(() => {});
    return r;
  } finally {
    s.close(); s.closeAllConnections?.();
    br.kill();
    await bekle(300);
    try { fs.rmSync(profil, { recursive: true, force: true }); } catch {}
  }
}

export async function gom(kok, kucult) {
  const f = path.join(kok, 'index.html'), html = fs.readFileSync(f, 'utf8');
  if (!html.includes(YER)) throw new Error('yer bulunamadi');
  const r = await cek(kok);
  if (!r || !r.mac || /NaN|undefined/.test(r.html.replace(/<[^>]*>/g, ' '))) throw new Error('liste gecersiz');
  if (r.dil !== 'tr') throw new Error('liste Turkce degil: ' + r.dil);
  const t = Date.now(), gun = new Date(t + 3 * 36e5).toISOString().slice(0, 10);
  // yalnizca: ilk ziyaret, ana sayfa, Turkiye saati, ayni gun, 3 saatten taze, dar ekran
  const css = kucult ? kucult(r.css) : r.css;
  // uygulama listeyi #dz sarmalinin icine tasir (desktop.js) ve liste stilleri '#dz ...' seciciliyle yazili
  const ek = `<div id="dz" data-on="1"><main id="app" data-on="1" class="${r.sinif}">${r.html}<style>${css.split('</').join('<' + String.fromCharCode(92) + '/')}</style></main></div><script>(function(){var o=document.querySelector('[data-on]'),n=new Date(),h=location.hash;var ok=!(navigator.serviceWorker&&navigator.serviceWorker.controller)&&location.pathname==='/'&&(h===''||h==='#/')&&n.getTimezoneOffset()===-180&&new Date(+n+108e5).toISOString().slice(0,10)==='${gun}'&&n-${t}<108e5&&innerWidth<1100;if(!ok){o.remove();return}document.documentElement.classList.add('kmon');'${r.govde.replace(/[^a-zA-Z0-9_ -]/g, '')}'.split(' ').forEach(function(c){if(c)document.body.classList.add(c)});function orta(){var s=o.querySelector('.kmgun .on'),k=s&&s.parentNode;while(k&&k!==o&&k.scrollWidth<=k.clientWidth)k=k.parentNode;if(k&&k!==o)k.scrollLeft+=s.getBoundingClientRect().left-k.getBoundingClientRect().left-(k.clientWidth-s.offsetWidth)/2}orta();requestAnimationFrame(orta)})()</script>`;
  const stil = `<style>html.kmon body>main#app:not([data-on]),html.kmon #dz:not([data-on]){position:absolute;left:0;right:0}html.kmon [data-on]{visibility:visible!important;pointer-events:none}html.kmon #kmld{display:none!important}main[data-on] img[src^="data:"]{opacity:0}main[data-on] :has(>img[src^="data:"]){background:transparent!important}</style>`;
  fs.writeFileSync(f, html.replace(YER, () => YER + ek).replace('</head>', () => stil + '</head>'));
  return { mac: r.mac, kb: Math.round(Buffer.byteLength(ek) / 1024) };
}
