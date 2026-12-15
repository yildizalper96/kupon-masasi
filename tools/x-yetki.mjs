// X (Twitter) OAuth 2.0 yetkisi - BİR KEZ, kullanıcı kendi terminalinde çalıştırır (15 Ara 2026).
//   node tools/x-yetki.mjs
// 1) Developer Console'daki Client ID ve Client Secret'ı sorar (değerler ekrana/loga yazılmaz).
// 2) Tarayıcıda @simuletoapp için izin sayfasını açar; dönüş http://127.0.0.1:8765/callback ile yakalanır.
// 3) Yenileme belirtecini rastgele anahtarla AES-256-GCM şifreleyip tools/x-belirtec.enc'e yazar (repoya girer, şifreli).
// 4) GitHub'a eklenecek 3 secret'ı (X_CLIENT_ID, X_CLIENT_SECRET, X_SIFRE) git'e girmeyen yerel-notlar/x-gizli.txt'e yazar.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import readline from 'node:readline';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { sifrele } from './x-belirtec.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CB = 'http://127.0.0.1:8765/callback';
const SCOPE = 'tweet.read tweet.write users.read media.write offline.access';

function sor(soru) {
  return new Promise(res => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = s => { if (s.includes(soru)) process.stdout.write(s); else process.stdout.write('*'); };
    rl.question(soru, v => { rl.close(); process.stdout.write('\n'); res(v.trim()); });
  });
}

const cid = await sor('Client ID yapıştır: ');
const csec = await sor('Client Secret yapıştır: ');
if (!cid || !csec) { console.log('Boş değer, çıkıldı.'); process.exit(1); }

const ver = crypto.randomBytes(32).toString('base64url');
const chal = crypto.createHash('sha256').update(ver).digest('base64url');
const state = crypto.randomBytes(16).toString('hex');
const url = 'https://x.com/i/oauth2/authorize?' + new URLSearchParams({ response_type: 'code', client_id: cid, redirect_uri: CB, scope: SCOPE, state, code_challenge: chal, code_challenge_method: 'S256' });

const kod = await new Promise((res, rej) => {
  const sv = http.createServer((q, r) => {
    const u = new URL(q.url, CB);
    if (u.pathname !== '/callback') { r.end(); return; }
    const ok = u.searchParams.get('state') === state && u.searchParams.get('code');
    r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    r.end(ok ? '<h2>Tamam, bu sekmeyi kapatabilirsin.</h2>' : '<h2>Hata: ' + (u.searchParams.get('error') || 'state') + '</h2>');
    sv.close(); ok ? res(u.searchParams.get('code')) : rej(new Error('yetki reddedildi'));
  }).listen(8765, '127.0.0.1', () => {
    console.log('\nTarayıcıda X izin sayfası açılıyor. @simuletoapp hesabıyla "Authorize app" de.');
    execFile(process.platform === 'win32' ? 'explorer.exe' : 'xdg-open', [url]);
    console.log('Açılmazsa bu adresi tarayıcıya yapıştır:\n' + url + '\n');
  });
});

const tok = await (await fetch('https://api.x.com/2/oauth2/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded', Authorization: 'Basic ' + Buffer.from(`${cid}:${csec}`).toString('base64') },
  body: new URLSearchParams({ grant_type: 'authorization_code', code: kod, redirect_uri: CB, code_verifier: ver }),
})).json();
if (!tok.refresh_token) { console.log('Belirteç alınamadı:', tok.error || '', tok.error_description || ''); process.exit(1); }

const me = await (await fetch('https://api.x.com/2/users/me', { headers: { Authorization: 'Bearer ' + tok.access_token } })).json();
const anahtar = crypto.randomBytes(32).toString('base64');
fs.writeFileSync(path.join(ROOT, 'tools', 'x-belirtec.enc'), sifrele(tok.refresh_token, anahtar) + '\n');
fs.mkdirSync(path.join(ROOT, 'yerel-notlar'), { recursive: true });
const gizli = path.join(ROOT, 'yerel-notlar', 'x-gizli.txt');
fs.writeFileSync(gizli, `GitHub > repo > Settings > Secrets and variables > Actions > New repository secret\n(ad / değer olarak tek tek ekle; bu dosya git'e girmez, ekledikten sonra silebilirsin)\n\nX_CLIENT_ID\n${cid}\n\nX_CLIENT_SECRET\n${csec}\n\nX_SIFRE\n${anahtar}\n`);
console.log(`\nTamam. Yetki verilen hesap: @${me.data?.username || '?'}`);
console.log('Şifreli belirteç: tools/x-belirtec.enc');
console.log('GitHub secret listesi: yerel-notlar/x-gizli.txt (Not Defteri ile açılıyor)');
execFile('notepad.exe', [gizli]);
