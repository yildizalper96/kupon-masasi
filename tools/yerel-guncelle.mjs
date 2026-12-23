// Veriyi KENDI bilgisayarindan ceker, yalnizca veri dosyalarini commit'leyip push eder (GitHub Actions API'ye istek atmaz).
// Kullanim: node tools/yerel-guncelle.mjs [live|full|due] [--no-push]
//   live: canli skor + ayrintilar | full: maclar + ayrintilar (gunde 1-3 kez) | due: yalnizca vakti gelmis ilk 11/ilk yari/mac sonu
// Guvenlik: yerelde push edilmemis baska commit varsa push ETMEZ (git push tum commit'leri yayinlar).
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const mode = process.argv.find(a => ['live', 'full', 'due', 'tetik', 'veri'].includes(a)) || 'live';
const noPush = process.argv.includes('--no-push');
const run = (cmd, args, opt = {}) => spawnSync(cmd, args, { cwd: root, stdio: 'inherit', ...opt });
const out = (cmd, args) => execFileSync(cmd, args, { cwd: root, encoding: 'utf8' }).trim();
const node = process.execPath;

console.log(`[${new Date().toISOString()}] Mod: ${mode}`);
// Ayni anda iki calisma olmasin (API hiz siniri): kilit dosyasi, 30 dk'dan eskiyse gecersiz
import fs from 'node:fs';
const LOCK = path.join(root, 'tools', 'cache', '.yerel-lock');
// kilidi birakan surec olmusse (Ctrl+C, kapanma) kilit gecersiz: yoksa 30 dk boyunca hic veri yayinlanmiyordu
const canli = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
try { if (Date.now() - fs.statSync(LOCK).mtimeMs < 30 * 60e3 && canli(+fs.readFileSync(LOCK, 'utf8'))) { console.log('Baska bir guncelleme calisiyor, cikiliyor.'); process.exit(3); /* 3: hic calismadi, yerel-tetik tekrar dener */ } } catch {}
fs.mkdirSync(path.dirname(LOCK), { recursive: true }); fs.writeFileSync(LOCK, String(process.pid));
process.on('exit', () => { try { fs.unlinkSync(LOCK); } catch {} });
const steps = {
  // Pro plan (21 Kas 2026): gunde 7500 istek. Yedek (reserve) yuksek tutulur ki kota bir hata dongusunde erimesin.
  full: [['tools/fetch-fixtures.mjs', '--max-pred=4'], ['tools/fetch-details.mjs', '--max=300', '--hours=36', '--reserve=1500', '--squads=40'], ['tools/fetch-dis-form.mjs', '--max=250', '--reserve=1500'], ['tools/fetch-milli.mjs', '--max=400', '--reserve=1500'], ['tools/fetch-ek-lig.mjs', '--reserve=2000']],
  live: [['tools/fetch-fixtures.mjs', '--live'], ['tools/fetch-details.mjs', '--max=150', '--hours=36', '--reserve=1500']],
  tetik: [['tools/fetch-fixtures.mjs', '--live'], ['tools/fetch-details.mjs', '--phases-only', '--max=80', '--hours=3', '--reserve=500']],
  due: [['tools/fetch-details.mjs', '--phases-only', '--max=80', '--hours=3', '--reserve=500']],
  veri: [], // istek yok: yalnizca islem + commit (bulutta gecmis cekiminden sonra)
}[mode];
for (const [s, ...a] of steps) run(node, [s, ...a]);
// API maca 1 saat kala kadro vermediyse yedek kaynak (yalniz DIS_KADRO=1 ise calisir; varsayilan kapali)
if (mode !== 'veri') run(node, ['tools/dis-kadro.mjs']);
// her maca saha dizilisi: dizilissiz resmi 11'ler + resmi 11 yoksa muhtemel 11 (e.mx). 'veri' modunda istek yok
run(node, ['tools/muhtemel.mjs', '--max=' + ({ full: 160, live: 80 }[mode] || (mode === 'veri' ? 0 : 20))]);
// kadro etkisi: eksik/rotasyon katsayisi + resmi 11 gelince son tahmin ve kilit (istek yok; model-guc'tan once, kilidi o da okur)
run(node, ['tools/kadro-etki.mjs']);
// biten maclar -> sezon kaydi (puan tablosu, form, son maclar; istek yok). Kota bitse de daha once cekilmis sonuclar islenir.
run(node, ['tools/sonuc-ekle.mjs']);
// gol kralligi: API cift sayimini mac olaylarindan duzelt (istek yok)
run(node, ['tools/top-from-events.mjs']);
// guc modeli: tum sonuclardan takim gucu -> yaklasan maclarin gol beklentisi (data/model/guc.json; istek yok)
run(node, ['tools/model-guc.mjs']);
// ek lig takimlarinin son lig maclari (data/fixtures/ek-form.json; mac sayfasi Maclar sekmesi; istek yok)
run(node, ['tools/ek-form.mjs']);
// takim basina tum maclar dizini (takim sayfasi gecmis sezonlar + karsilasmalar; istek yok)
if (mode === 'full') run(node, ['tools/team-index.mjs']);
// milli takim turnuva gecmisi, gol dakikalari, Euro 2028 kurasi (data/api/milli/g; istek yok; m-*.json yalniz yerelde)
if (mode === 'full') run(node, ['tools/milli-gecmis.mjs']);
// oyuncu mac mac kaydi (data/api/oyuncu/<takimId>.json; oyuncu sayfasi tablo + sezon kartlari; istek yok). Her calismada: son maclar details.json'dan girer
run(node, ['tools/player-matches.mjs']);
// oyuncu istatistik listesi yalnizca API-Football'dan (data/players/api.json; kadro tablolari + oyuncu sayfasi; istek yok)
run(node, ['tools/api-players.mjs']);
run(node, ['tools/api-bio.mjs', 'TFF']); // TM verisi olmayan lig: dogum/uyruk/boy API-Football oyuncu listesinden (data/players/foot-ad/TFF.json; istek yok)
if (mode === 'full') run(node, ['tools/keepalive.mjs']); // Supabase 1 hafta islemsizlikte durur
// yeni takimlarin kucuk logo kopyalari (img/t, img/l + js/logo-yerel.js; API istegi degil, yalniz Windows). Eksik yoksa hic indirmez.
if (mode === 'full' && process.platform === 'win32') run(node, ['tools/logo-kucult.mjs']);

const DATA = ['img', 'js/logo-yerel.js', 'data/history/all.json', 'data/fixtures','data/teams', 'data/players/season.json', 'data/players/api.json', 'data/players/foot-ad/TFF.json', 'data/lineups', 'data/results', 'data/standings', 'data/model', 'data/ek-lig', 'data/api', 'data/tm/api-teams.json', 'data/tm/clublogo.json'];
run('git', ['add', '--', ...DATA]);
if (!out('git', ['diff', '--cached', '--name-only'])) { console.log('Degisiklik yok.'); process.exit(0); }
run('git', ['commit', '-q', '-m', `Veri guncelle (${process.env.GITHUB_ACTIONS ? 'bulut' : 'yerel'}, ${mode})`]);
if (noPush) { console.log('--no-push: push edilmedi.'); process.exit(0); }

run('git', ['fetch', '-q', 'origin', 'main']);
// Push oncesi: bizim veri commit'imiz disinda yerel commit olmamali
const ahead = out('git', ['log', 'origin/main..HEAD', '--format=%s']).split('\n').filter(Boolean);
if (ahead.some(s => !s.startsWith('Veri guncelle ('))) { console.error('Push edilmemis baska commit var, push YAPILMADI:\n' + ahead.join('\n')); process.exit(2); } // 2: veri cekildi, push edilemedi
// Cakismada rebase YARIDA BIRAKILMAZ (27 Kas 2026: bulut isi cakisma isaretli latest.json'u yayinladi, site eski tahmini gosterdi).
// Bulutta depodaki surume donulur (yayin gecerli veriyle yapilir, sonraki calisma yeniden ceker); yerelde yalniz rebase geri alinir.
if (run('git', ['pull', '--rebase', '--autostash', '-q', 'origin', 'main']).status !== 0) {
  run('git', ['rebase', '--abort']);
  if (process.env.GITHUB_ACTIONS) run('git', ['reset', '-q', '--hard', 'origin/main']);
  else { run('git', ['reset', '-q', '--soft', 'HEAD~1']); run('git', ['checkout', '-q', 'origin/main', '--', ...DATA]); run('git', ['reset', '-q']); } // yerel veri commit'i geri alinir, veri depodaki surume doner; sonraki calisma yeniden ceker
  console.error('pull --rebase basarisiz (cakisma), geri alindi, push yapilmadi.'); process.exit(2);
}
process.exit(run('git', ['push', '-q', 'origin', 'main']).status === 0 ? 0 : 2);
