// Beyaz kare arka planli logolari saydamlastirir (3 Ara 2026): node tools/logo-arkaplan.mjs [dosya...]
// img/t altindaki (lig logolari ve bayraklar haric; onlarda beyaz tasarimin parcasi) kucuk kopyalarda (tools/logo-kucult.mjs) koseler opak ve beyaza yakinsa, kenarlardan
// baslayan taşma dolgusuyla bagli beyaz alan saydam yapilir (or. Eyupspor). Logonun icindeki beyaz (kenara bagli olmayan) kalir.
// Kenardaki yumusak gecis pikselleri kismi saydam olur ve beyaz karisimi geri alinir (koyu zeminde beyaz hale kalmaz).
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');
const SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function coz(b) {
  if (!b.subarray(0, 8).equals(SIG)) return null;
  let o = 8, w = 0, h = 0, bd = 0, ct = 0, il = 0; const id = [];
  while (o < b.length) {
    const n = b.readUInt32BE(o), t = b.toString('latin1', o + 4, o + 8), d = b.subarray(o + 8, o + 8 + n);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bd = d[8]; ct = d[9]; il = d[12]; }
    else if (t === 'IDAT') id.push(d); else if (t === 'IEND') break;
    o += 12 + n;
  }
  if (bd !== 8 || il || (ct !== 6 && ct !== 2)) return null;
  const bpp = ct === 6 ? 4 : 3, st = w * bpp, r = zlib.inflateSync(Buffer.concat(id)), px = Buffer.alloc(w * h * 4);
  let onc = Buffer.alloc(st);
  for (let y = 0; y < h; y++) {
    const f = r[y * (st + 1)], s = r.subarray(y * (st + 1) + 1, (y + 1) * (st + 1)), c = Buffer.alloc(st);
    for (let x = 0; x < st; x++) {
      const a = x >= bpp ? c[x - bpp] : 0, u = onc[x], ul = x >= bpp ? onc[x - bpp] : 0;
      let v = s[x];
      if (f === 1) v += a; else if (f === 2) v += u; else if (f === 3) v += (a + u) >> 1;
      else if (f === 4) { const p = a + u - ul, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - ul); v += pa <= pb && pa <= pc ? a : pb <= pc ? u : ul; }
      c[x] = v & 255;
    }
    for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; px[i] = c[x * bpp]; px[i + 1] = c[x * bpp + 1]; px[i + 2] = c[x * bpp + 2]; px[i + 3] = bpp === 4 ? c[x * bpp + 3] : 255; }
    onc = c;
  }
  return { w, h, px };
}

const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const parca = (t, d) => { const l = Buffer.alloc(4), c = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t, 'latin1'), d]); l.writeUInt32BE(d.length); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
function yaz({ w, h, px }) {
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 6;
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  return Buffer.concat([SIG, parca('IHDR', ih), parca('IDAT', zlib.deflateSync(raw, { level: 9 })), parca('IEND', Buffer.alloc(0))]);
}

const ESIK = 205, TAM = 242; // min kanal >= ESIK: arka plan sayilir; >= TAM: tamamen saydam
function isle(im) {
  const { w, h, px } = im, mn = i => Math.min(px[i], px[i + 1], px[i + 2]);
  if (h < w * 0.85 || w < h * 0.85) return false; // bayrak (milli takim) gibi genis gorseller: beyaz tasarimin parcasi
  const beyaz = i => px[i + 3] > 120 && mn(i) >= ESIK;
  const kose = [w + 1, 2 * w - 2, (h - 2) * w + 1, (h - 1) * w - 2].filter(k => px[k * 4 + 3] > 240 && mn(k * 4) >= 235).length;
  if (kose < 3) return false;
  const gor = new Uint8Array(w * h), q = [];
  const it = k => { if (!gor[k] && beyaz(k * 4)) { gor[k] = 1; q.push(k); } };
  for (let x = 0; x < w; x++) { it(x); it((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { it(y * w); it(y * w + w - 1); }
  let n = 0;
  while (q.length) {
    const k = q.pop(), x = k % w, y = (k / w) | 0; n++;
    if (x > 0) it(k - 1); if (x < w - 1) it(k + 1); if (y > 0) it(k - w); if (y < h - 1) it(k + w);
  }
  if (n < w * h * 0.08) return false; // arka plan degil, ufak beyaz kenar
  // dolgunun bir piksel disindaki kenar pikselleri de yumusatmaya katilir
  const kenar = new Uint8Array(w * h);
  for (let k = 0; k < w * h; k++) if (gor[k]) { const x = k % w, y = (k / w) | 0; for (const j of [x > 0 && k - 1, x < w - 1 && k + 1, y > 0 && k - w, y < h - 1 && k + w]) if (j !== false && !gor[j]) kenar[j] = 1; }
  for (let k = 0; k < w * h; k++) {
    if (!gor[k] && !kenar[k]) continue;
    const i = k * 4, m = mn(i);
    // beyazlik -> saydamlik: TAM ve ustu 0, ESIK'in altinda opak; kenar pikselleri en fazla yari saydam
    let a = m >= TAM ? 0 : m <= ESIK - (gor[k] ? 0 : 40) ? 1 : (TAM - m) / (TAM - ESIK + (gor[k] ? 0 : 40));
    if (!gor[k]) a = Math.max(a, 0.5);
    if (a >= 1) continue;
    if (a <= 0) { px[i] = px[i + 1] = px[i + 2] = px[i + 3] = 0; continue; }
    for (let c = 0; c < 3; c++) px[i + c] = Math.max(0, Math.min(255, Math.round((px[i + c] - 255 * (1 - a)) / a)));
    px[i + 3] = Math.round(px[i + 3] * a);
  }
  return true;
}

const dosyalar = process.argv.slice(2).length ? process.argv.slice(2) : ['img/t'].flatMap(d => { const p = path.join(root, d); return fs.existsSync(p) ? fs.readdirSync(p).filter(f => /^\d+\.png$/.test(f)).map(f => path.join(p, f)) : []; });
const deg = [];
for (const f of dosyalar) {
  try { const im = coz(fs.readFileSync(f)); if (im && isle(im)) { fs.writeFileSync(f, yaz(im)); deg.push(path.relative(root, f)); } } catch (e) { }
}
console.log(`saydamlastirilan ${deg.length}: ${deg.join(' ')}`);
