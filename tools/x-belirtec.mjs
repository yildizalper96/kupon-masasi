// X OAuth 2.0 yenileme belirteci: şifreli dosya (tools/x-belirtec.enc) + anahtar secret X_SIFRE.
// X yenileme belirteci HER kullanımda değişir; bulut işi yenisini şifreleyip repoya geri yazar (aynı anda iki iş
// yenilerse eskisi geçersiz kalır -> en güncel dosyayı çekip tekrar dener).
import crypto from 'node:crypto';

export function sifrele(metin, anahtarB64) {
  const k = Buffer.from(anahtarB64, 'base64'), iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  const v = Buffer.concat([c.update(metin, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), v].map(b => b.toString('base64')).join('.');
}

export function coz(paket, anahtarB64) {
  const [iv, tag, v] = paket.trim().split('.').map(s => Buffer.from(s, 'base64'));
  const d = crypto.createDecipheriv('aes-256-gcm', Buffer.from(anahtarB64, 'base64'), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(v), d.final()]).toString('utf8');
}
