// Builds App Store screenshots from raw iPhone screenshots: large Dynamic Island (1320 x 2868) in
// store-assets/out/ and medium Dynamic Island (1206 x 2622, the slot Apple requires) in store-assets/out/medium/.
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
const medium = join(out, 'medium');
mkdirSync(medium, { recursive: true });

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
  const photo = dataUrl(join(root, 'store-assets/photos', shot.photo), imageType(shot.photo));
  const icon = dataUrl(join(root, 'website/images/app-icon.png'), 'image/png');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Fraunces;src:url(${font('Fraunces_600SemiBold.woff2')});font-weight:600}
@font-face{font-family:Fraunces;src:url(${font('Fraunces_600SemiBold_Italic.woff2')});font-weight:600;font-style:italic}
@font-face{font-family:Manrope;src:url(${font('Manrope_500Medium.woff2')});font-weight:500}
@font-face{font-family:Manrope;src:url(${font('Manrope_700Bold.woff2')});font-weight:700}
*{box-sizing:border-box;margin:0}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{background:#F6F1EA;position:relative;font-family:Manrope}
.photo{position:absolute;left:0;right:0;bottom:0;height:1500px;border-radius:96px 96px 0 0;box-shadow:0 -30px 80px rgba(44,24,16,.12);background:url(${photo}) ${shot.focus ?? 'center'} / cover no-repeat}
.chips{position:absolute;top:960px;left:60px;right:60px;display:flex;flex-wrap:wrap;justify-content:center;gap:22px}
.chips span{padding:22px 38px;border-radius:999px;background:#FFFCF8;border:2px solid #E8DFD4;color:#5C3A4E;font:700 42px Manrope}
.brand{position:absolute;top:150px;left:0;right:0;display:flex;align-items:center;justify-content:center;gap:26px}
.brand img{width:120px;height:120px;border-radius:28px;box-shadow:0 14px 34px rgba(92,58,78,.25)}
.brand span{font-family:Fraunces;font-weight:600;font-size:84px;color:#5C3A4E;letter-spacing:-1px}
.text{position:absolute;left:80px;right:80px;top:340px;text-align:center}
h1{text-wrap:balance;font-family:Fraunces;font-weight:600;font-size:150px;line-height:1.02;letter-spacing:-2.5px;color:#2C1810}
h1 em{font-style:italic;color:#E07A5F}
p{text-wrap:balance;margin-top:40px;font-size:56px;line-height:1.3;font-weight:500;color:#7A6A60}
</style></head><body>
<div class="photo"></div>
<div class="brand"><img src="${icon}"><span>Evoluma</span></div>
<div class="text"><h1>${caption(shot.caption)}</h1><p>${esc(shot.sub)}</p></div>
<div class="chips">${(shot.chips ?? []).map((c) => `<span>${esc(c)}</span>`).join('')}</div>
</body></html>`;
}

/** Cover in the style of the big fitness apps: headline, a cut-out photo over a brand swoosh, a closing line. */
function cutoutCover(shot) {
  const person = dataUrl(join(root, 'store-assets/photos', shot.cutout), 'image/png');
  const icon = dataUrl(join(root, 'website/images/app-icon.png'), 'image/png');
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Fraunces;src:url(${font('Fraunces_600SemiBold.woff2')});font-weight:600}
@font-face{font-family:Fraunces;src:url(${font('Fraunces_600SemiBold_Italic.woff2')});font-weight:600;font-style:italic}
@font-face{font-family:Manrope;src:url(${font('Manrope_500Medium.woff2')});font-weight:500}
@font-face{font-family:Manrope;src:url(${font('Manrope_700Bold.woff2')});font-weight:700}
*{box-sizing:border-box;margin:0}
html,body{width:${W}px;height:${H}px;overflow:hidden}
body{background:#F6F1EA;position:relative;font-family:Manrope}
svg.swoosh{position:absolute;left:0;top:0;width:${W}px;height:${H}px}
.brand{position:absolute;top:150px;left:0;right:0;display:flex;align-items:center;justify-content:center;gap:24px}
.brand img{width:104px;height:104px;border-radius:24px;box-shadow:0 12px 30px rgba(92,58,78,.25)}
.brand span{font-family:Fraunces;font-weight:600;font-size:72px;color:#5C3A4E;letter-spacing:-1px}
h1{position:absolute;left:70px;right:70px;top:320px;text-align:center;text-wrap:balance;font-family:Fraunces;font-weight:600;font-size:156px;line-height:1.0;letter-spacing:-3px;color:#2C1810}
h1 em{font-style:italic;color:#E07A5F}
.person{position:absolute;left:50%;bottom:0;transform:translateX(-46%);height:${shot.cutout_height ?? 1980}px}
.fade{position:absolute;left:0;right:0;bottom:0;height:820px;background:linear-gradient(rgba(246,241,234,0),rgba(246,241,234,.97) 50%,#F6F1EA 66%)}
.closing{position:absolute;left:80px;right:80px;bottom:190px;text-align:center;text-wrap:balance;font-family:Manrope;font-weight:700;font-size:66px;line-height:1.22;color:#2C1810}
.closing em{font-style:normal;color:#5C3A4E}
</style></head><body>
<svg class="swoosh" viewBox="0 0 ${W} ${H}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#E3C3D4"/><stop offset=".5" stop-color="#E58E77"/><stop offset="1" stop-color="#D9B3C7"/>
  </linearGradient></defs>
  <path d="M -160 1040 C 260 1120, 520 1620, 780 1880 S 1260 2230, 1520 2080" fill="none" stroke="url(#g)" stroke-width="330" stroke-linecap="round" opacity=".9"/>
</svg>
<div class="brand"><img src="${icon}"><span>Evoluma</span></div>
<h1>${caption(shot.caption)}</h1>
<img class="person" src="${person}">
<div class="fade"></div>
<div class="closing">${caption(shot.closing ?? '').replace(/<em>/g, '<em>')}</div>
</body></html>`;
}

function html(shot) {
  if (shot.type === 'cover' && shot.cutout) return cutoutCover(shot);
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
  // Apple's required slot is "iPhone with Dynamic Island (medium display)": 1206 x 2622.
  // Same page scaled down (0.9142), trimmed to the exact width.
  const scale = 2622 / H;
  await page.setViewportSize({ width: Math.ceil(W * scale), height: 2622 });
  await page.evaluate((s) => { document.documentElement.style.zoom = String(s); }, scale);
  await page.screenshot({
    path: join(medium, `${String(i + 1).padStart(2, '0')}.png`),
    clip: { x: Math.floor((Math.ceil(W * scale) - 1206) / 2), y: 0, width: 1206, height: 2622 },
  });
  await page.evaluate(() => { document.documentElement.style.zoom = '1'; });
  await page.setViewportSize({ width: W, height: H });
  const missing = shot.raw && !existsSync(join(root, 'store-assets/raw', shot.raw));
  console.log(`${file}${missing ? `  (placeholder: add store-assets/raw/${shot.raw})` : ''}`);
}
await browser.close();
