// Builds App Store screenshots (6.9-inch iPhone, 1320 x 2868) from raw iPhone screenshots.
//   node scripts/build-screenshots.mjs           all shots
//   node scripts/build-screenshots.mjs 1 2       only shots 1 and 2
// Input: store-assets/screenshots.json and store-assets/raw/. Output: store-assets/out/.
// Uses Playwright (a dev tool on the build machine, not an app dependency) to render each shot.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(readFileSync(join(root, 'store-assets/screenshots.json'), 'utf8'));
const out = join(root, 'store-assets/out');
mkdirSync(out, { recursive: true });

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  try {
    ({ chromium } = createRequire(import.meta.url)('playwright'));
  } catch {
    chromium = null;
  }
}
if (!chromium) {
  console.error('Playwright is not installed here. Run: npx playwright install chromium (or ask Claude to build them).');
  process.exit(1);
}

const W = 1320;
const H = 2868;
// Fonts and screenshots are inlined: a page built in memory can't load local files.
const dataUrl = (file, type) => `data:${type};base64,${readFileSync(file).toString('base64')}`;
const font = (f) => dataUrl(join(root, 'website/fonts', f), 'font/woff2');
const imageType = (f) => (/\.jpe?g$/i.test(f) ? 'image/jpeg' : 'image/png');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const caption = (s) => esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');

function cover(shot) {
  const photos = (shot.photos ?? []).map((f) => dataUrl(join(root, 'store-assets/photos', f), imageType(f)));
  const icon = dataUrl(join(root, 'website/images/app-icon.png'), 'image/png');
  const tiles = photos
    .map((src, i) => `<div class="tile t${i}"><img src="${src}"></div>`)
    .join('');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Fraunces;src:url(${font('Fraunces_600SemiBold.woff2')});font-weight:600}
@font-face{font-family:Fraunces;src:url(${font('Fraunces_600SemiBold_Italic.woff2')});font-weight:600;font-style:italic}
@font-face{font-family:Manrope;src:url(${font('Manrope_500Medium.woff2')});font-weight:500}
@font-face{font-family:Manrope;src:url(${font('Manrope_700Bold.woff2')});font-weight:700}
*{box-sizing:border-box;margin:0}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{background:#F6F1EA;position:relative;font-family:Manrope}
.glow{position:absolute;width:1700px;height:1700px;border-radius:50%;left:-190px;top:1000px;
  background:radial-gradient(circle,rgba(232,213,223,.95) 0%,rgba(0,0,0,0) 62%)}
.brand{position:absolute;top:150px;left:0;right:0;display:flex;align-items:center;justify-content:center;gap:26px}
.brand img{width:120px;height:120px;border-radius:28px;box-shadow:0 14px 34px rgba(92,58,78,.25)}
.brand span{font-family:Fraunces;font-weight:600;font-size:84px;color:#5C3A4E;letter-spacing:-1px}
.text{position:absolute;left:80px;right:80px;top:340px;text-align:center}
h1{text-wrap:balance;font-family:Fraunces;font-weight:600;font-size:150px;line-height:1.02;letter-spacing:-2.5px;color:#2C1810}
h1 em{font-style:italic;color:#E07A5F}
p{text-wrap:balance;margin-top:40px;font-size:56px;line-height:1.3;font-weight:500;color:#7A6A60}
.grid{position:absolute;left:70px;right:70px;top:1010px;bottom:130px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:44px}
.tile{border-radius:64px;overflow:hidden;box-shadow:0 40px 90px rgba(44,24,16,.18);background:#E8DFD4}
.tile img{width:100%;height:100%;object-fit:cover}
.t0 img{object-position:55% 40%}.t1 img{object-position:50% 35%}.t2 img{object-position:45% 40%}.t3 img{object-position:60% 45%}
.t0{transform:translateY(16px)}.t3{transform:translateY(-16px)}
</style></head><body>
<div class="glow"></div>
<div class="brand"><img src="${icon}"><span>Evoluma</span></div>
<div class="text"><h1>${caption(shot.caption)}</h1><p>${esc(shot.sub)}</p></div>
<div class="grid">${tiles}</div>
</body></html>`;
}

function html(shot) {
  if (shot.type === 'cover') return cover(shot);
  const brand = shot.theme === 'brand';
  const raw = join(root, 'store-assets/raw', shot.raw);
  const screen = existsSync(raw)
    ? `<img class="shot" src="${dataUrl(raw, imageType(raw))}">`
    : `<div class="shot placeholder"><span>${esc(shot.raw)}</span></div>`;
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Fraunces;src:url(${font('Fraunces_600SemiBold.woff2')});font-weight:600}
@font-face{font-family:Fraunces;src:url(${font('Fraunces_600SemiBold_Italic.woff2')});font-weight:600;font-style:italic}
@font-face{font-family:Manrope;src:url(${font('Manrope_500Medium.woff2')});font-weight:500}
@font-face{font-family:Manrope;src:url(${font('Manrope_700Bold.woff2')});font-weight:700}
*{box-sizing:border-box;margin:0}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{background:${brand ? '#5C3A4E' : '#F6F1EA'};position:relative;font-family:Manrope}
.glow{position:absolute;width:1500px;height:1500px;border-radius:50%;left:-90px;top:1150px;
  background:radial-gradient(circle,${brand ? 'rgba(224,122,95,.35)' : 'rgba(232,213,223,.95)'} 0%,rgba(0,0,0,0) 62%)}
.text{position:absolute;left:80px;right:80px;top:130px;text-align:center}
h1{text-wrap:balance;font-family:Fraunces;font-weight:600;font-size:132px;line-height:1.04;letter-spacing:-2px;color:${brand ? '#FFFCF8' : '#2C1810'}}
h1 em{font-style:italic;color:${brand ? '#F3B29E' : '#E07A5F'}}
p{text-wrap:balance;margin-top:36px;font-size:52px;line-height:1.3;font-weight:500;color:${brand ? 'rgba(255,252,248,.82)' : '#7A6A60'}}
.phone{position:absolute;left:50%;top:660px;transform:translateX(-50%);width:1060px;height:2300px;
  border-radius:140px;background:#1C1416;padding:28px;box-shadow:0 60px 140px rgba(44,24,16,${brand ? '.45' : '.22'})}
.shot{display:block;width:100%;height:100%;object-fit:cover;object-position:top;border-radius:114px;background:#fff}
.screen{position:relative;width:100%;height:100%}
.island{position:absolute;left:50%;top:30px;transform:translateX(-50%);width:300px;height:88px;border-radius:44px;background:#000}
.placeholder{display:flex;align-items:center;justify-content:center;background:#E8DFD4;color:#7A6A60;font:700 44px Manrope}
</style></head><body>
<div class="glow"></div>
<div class="text"><h1>${caption(shot.caption)}</h1><p>${esc(shot.sub)}</p></div>
<div class="phone"><div class="screen">${screen}<div class="island"></div></div></div>
</body></html>`;
}

const only = process.argv.slice(2).map(Number).filter(Boolean);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
for (const [i, shot] of cfg.shots.entries()) {
  if (only.length && !only.includes(i + 1)) continue;
  await page.setContent(html(shot), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const file = join(out, `${String(i + 1).padStart(2, '0')}.png`);
  await page.screenshot({ path: file, clip: { x: 0, y: 0, width: W, height: H } });
  const missing = shot.raw && !existsSync(join(root, 'store-assets/raw', shot.raw));
  console.log(`${file}${missing ? `  (placeholder: add store-assets/raw/${shot.raw})` : ''}`);
}
await browser.close();
