// Kucuk logo kopyalari (1 Ara 2026 hiz): node tools/logo-kucult.mjs [--hepsi]
// media.api-sports.io logolari buyuk PNG'lerdir (takim ~40-70 KB, lig 150-230 KB) ama ekranda en fazla ~60 px gosterilir.
// Bu arac eksik logolari bir kez indirir, 96 px kutuya sigdirip img/t/<id>.png (takim) ve img/l/<id>.png (lig) olarak yazar
// (tanesi ~2-8 KB) ve js/logo-yerel.js listesini gunceller. Istemci (js/logos.js kmTakimLogo/kmLigLogoUrl) listede olani
// siteden, olmayani (yeni takim) eskisi gibi media.api-sports.io'dan alir.
// Kimlik kaynaklari: data/teams/ids.json, data/fixtures/latest.json (hi/ai, lg.id), js/logos.js LGID; --genis ile data/api/*/2026/fixtures.json (tn).
// Yalniz Windows'ta calisir (yeniden boyutlandirma PowerShell System.Drawing ile; ek paket yok). --hepsi: var olanlari da yeniden uret.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const root = path.resolve(import.meta.dirname, '..');
const BOY = 96;
const HEPSI = process.argv.includes('--hepsi');
const oku = p => { try { return JSON.parse(fs.readFileSync(path.join(root, p), 'utf8')); } catch (e) { return null; } };

const T = new Set(), L = new Set();
const ids = oku('data/teams/ids.json');
Object.values((ids && ids.t) || {}).forEach(i => +i > 0 && T.add(+i));
const lt = oku('data/fixtures/latest.json');
((lt && lt.m) || []).forEach(m => { if (+m.hi > 0) T.add(+m.hi); if (+m.ai > 0) T.add(+m.ai); });
Object.values((lt && lt.lg) || {}).forEach(v => +v.id > 0 && L.add(+v.id));
// --genis: kupa rakipleri dahil tum sezon takimlari (~2300; repoya ~20 MB ekler, varsayilan kapali)
if (process.argv.includes('--genis')) for (const lg of fs.readdirSync(path.join(root, 'data', 'api'))) {
  const j = oku(`data/api/${lg}/2026/fixtures.json`);
  Object.keys((j && j.tn) || {}).forEach(i => +i > 0 && T.add(+i));
}
{
  const s = fs.readFileSync(path.join(root, 'js', 'logos.js'), 'utf8'), m = /const LGID = \{([^}]*)\}/.exec(s);
  if (m) for (const x of m[1].matchAll(/:\s*(\d+)/g)) L.add(+x[1]);
}

const dT = path.join(root, 'img', 't'), dL = path.join(root, 'img', 'l');
fs.mkdirSync(dT, { recursive: true }); fs.mkdirSync(dL, { recursive: true });
const is = [];
// elle verilen dekupe armalar (15 Ara 2026): tools/logo-ozel/<id>.png varsa API logosu yerine o kucultulur (or. Eyupspor 3588: API'deki beyaz daireli eski arma yerine kalkan)
const dO = path.join(root, 'tools', 'logo-ozel'), OZ = new Set(fs.existsSync(dO) ? fs.readdirSync(dO).filter(f => /^\d+\.png$/.test(f)).map(f => +f.slice(0, -4)) : []);
OZ.forEach(id => T.add(id)); // ozel arma takim listede olmasa da (yalniz kupa/gecmis) islenir
const ozelEski = id => { const o = path.join(dT, id + '.png'); return !fs.existsSync(o) || fs.statSync(o).mtimeMs < fs.statSync(path.join(dO, id + '.png')).mtimeMs; };
for (const id of T) if (HEPSI || !fs.existsSync(path.join(dT, id + '.png')) || (OZ.has(id) && ozelEski(id))) is.push({ u: OZ.has(id) ? 'file:' + id : `https://media.api-sports.io/football/teams/${id}.png`, o: path.join(dT, id + '.png') });
for (const id of L) if (HEPSI || !fs.existsSync(path.join(dL, id + '.png'))) is.push({ u: `https://media.api-sports.io/football/leagues/${id}.png`, o: path.join(dL, id + '.png') });
console.log(`takim ${T.size}, lig ${L.size}; uretilecek ${is.length}`);

if (is.length) {
  if (process.platform !== 'win32') { console.log('Windows degil: yeniden boyutlandirma atlandi (eksikler siteden degil API sunucusundan gelir)'); }
  else {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'km-logo-'));
    let i = 0, ok = 0;
    const isci = async () => {
      while (i < is.length) {
        const x = is[i++];
        try {
          let b;
          if (x.u.startsWith('file:')) b = fs.readFileSync(path.join(dO, x.u.slice(5) + '.png'));
          else { const r = await fetch(x.u); if (!r.ok) continue; b = Buffer.from(await r.arrayBuffer()); }
          if (b.length < 100) continue;
          x.g = path.join(tmp, ok++ + '.png'); fs.writeFileSync(x.g, b);
        } catch (e) { }
      }
    };
    await Promise.all(Array.from({ length: 8 }, isci));
    const liste = is.filter(x => x.g).map(x => x.g + '|' + x.o).join('\n');
    fs.writeFileSync(path.join(tmp, 'liste.txt'), liste);
    const ps = `
Add-Type -AssemblyName System.Drawing
$n=0
foreach($s in Get-Content -LiteralPath '${path.join(tmp, 'liste.txt')}' -Encoding UTF8){
  $p=$s.Split('|'); try {
    $src=[System.Drawing.Image]::FromFile($p[0])
    $r=[Math]::Min(1.0,[Math]::Min(1.0*${BOY}/$src.Width,${BOY}/$src.Height)); $w=[Math]::Max(1,[int][Math]::Round($src.Width*$r)); $h=[Math]::Max(1,[int][Math]::Round($src.Height*$r))
    $b=New-Object System.Drawing.Bitmap $w,$h,([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g=[System.Drawing.Graphics]::FromImage($b); $g.InterpolationMode='HighQualityBicubic'; $g.PixelOffsetMode='HighQuality'; $g.SmoothingMode='HighQuality'; $g.CompositingQuality='HighQuality'
    $g.DrawImage($src,0,0,$w,$h); $g.Dispose(); $src.Dispose()
    $b.Save($p[1],[System.Drawing.Imaging.ImageFormat]::Png); $b.Dispose(); $n++
  } catch { }
}
"yazildi $n"`;
    fs.writeFileSync(path.join(tmp, 'k.ps1'), '﻿' + ps);
    console.log(execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(tmp, 'k.ps1')], { encoding: 'utf8', maxBuffer: 1 << 24 }).trim());
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

// beyaz kare arka planli takim logolari saydamlastirilir (tools/logo-arkaplan.mjs; islenmis olani atlar)
try { console.log(execFileSync(process.execPath, [path.join(root, 'tools', 'logo-arkaplan.mjs')], { encoding: 'utf8' }).trim()); } catch (e) { }

// kucultulemeyen (gecersiz/buyuk) dosyalar silinir; listede olmayan eski logolar KALIR (15 Ara 2026: gecmis/kupa/kariyer sayfalarinda hala gorunuyorlar)
const boyut = f => { const b = fs.readFileSync(f); return b.length > 24 && b.toString('latin1', 12, 16) === 'IHDR' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : [0, 0]; };
for (const [d, S] of [[dT, T], [dL, L]]) for (const f of fs.readdirSync(d)) { const id = +f.replace('.png', ''), p = path.join(d, f), [w, h] = boyut(p); if (!w || w > BOY || h > BOY) fs.rmSync(p); }
// istemci listesi: yalniz gercekten var olan dosyalar (kucuk ve gecerli)
const var_ = d => fs.readdirSync(d).filter(f => /^\d+\.png$/.test(f) && fs.statSync(path.join(d, f)).size > 60).map(f => +f.slice(0, -4)).sort((a, b) => a - b);
const vt = var_(dT), vl = var_(dL);
fs.writeFileSync(path.join(root, 'js', 'logo-yerel.js'),
  `// tools/logo-kucult.mjs uretir; elle duzenleme. Sitede kucuk kopyasi olan takim (t) ve lig (l) logolari.\nwindow.KMLY={t:'${vt.join(',')}',l:'${vl.join(',')}',o:${JSON.stringify(Object.fromEntries([...OZ].map(id => [id, Math.round(fs.statSync(path.join(dO, id + '.png')).mtimeMs / 1000).toString(36)])))}};\n`);
const kb = d => Math.round(fs.readdirSync(d).reduce((a, f) => a + fs.statSync(path.join(d, f)).size, 0) / 1024);
console.log(`liste: takim ${vt.length} (${kb(dT)} KB), lig ${vl.length} (${kb(dL)} KB)`);
