/**
 * Draws the small bird for the Daily Azkar garden scene: a two-frame sprite sheet (wings up,
 * wings down) for `src/components/azkar/scene-art.ts`.
 *
 *   node scripts/generate-garden-bird.mjs [--preview]
 *
 * Same flat storybook style and outline as `generate-azkar-art.mjs` (whose card art is not
 * touched). The bird is a simple side view facing right, towards the tree: a round body, a wing,
 * a small beak and one dot for the eye. No face details, no text.
 *
 * Output: src/assets/images/azkar/scenes/garden-bird.webp (2 frames of 256 × 256, side by side)
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const C = {
  outline: '#5E4A36',
  body: '#C98B52',
  bodyDeep: '#A86E3C',
  belly: '#FBE3CF',
  wing: '#8C5E36',
  wingLight: '#B57C48',
  beak: '#E2B55A',
};
const OUT = `stroke="${C.outline}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"`;

/** One frame on a 100 × 100 grid. `up` lifts the wing. */
function bird(up) {
  const wing = up
    ? `<path d="M42,46 C38,30 46,18 60,16 C58,28 56,38 54,47 Z" fill="url(#wing)" ${OUT}/>`
    : `<path d="M40,50 C36,62 44,72 58,72 C56,62 55,55 54,50 Z" fill="url(#wing)" ${OUT}/>`;
  return `
    <defs>
      <linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.body}"/><stop offset="1" stop-color="${C.bodyDeep}"/></linearGradient>
      <linearGradient id="wing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.wingLight}"/><stop offset="1" stop-color="${C.wing}"/></linearGradient>
    </defs>
    <path d="M24,50 L10,42 L13,52 L8,60 L26,56 Z" fill="${C.wing}" ${OUT}/>
    <ellipse cx="48" cy="52" rx="26" ry="19" fill="url(#body)" ${OUT}/>
    <path d="M36,60 C42,68 58,69 66,60 C60,64 46,65 36,60 Z" fill="${C.belly}" opacity=".9"/>
    <circle cx="70" cy="42" r="12" fill="url(#body)" ${OUT}/>
    <path d="M80,40 L91,44 L80,47 Z" fill="${C.beak}" ${OUT}/>
    <circle cx="73" cy="40" r="2.3" fill="${C.outline}"/>
    ${wing}`;
}

const FRAME = 256;
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" width="${FRAME * 2}" height="${FRAME}">
  <g>${bird(true)}</g>
  <g transform="translate(100 0)">${bird(false).replaceAll('id="body"', 'id="body2"').replaceAll('url(#body)', 'url(#body2)').replaceAll('id="wing"', 'id="wing2"').replaceAll('url(#wing)', 'url(#wing2)')}</g>
</svg>`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<body></body>');
const dataUrl = await page.evaluate(
  async ({ svg, w, h }) => {
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
    return canvas.toDataURL('image/webp', 0.92);
  },
  { svg: sheet, w: FRAME * 2, h: FRAME },
);
const relative = 'src/assets/images/azkar/scenes/garden-bird.webp';
const target = path.join(ROOT, relative);
mkdirSync(path.dirname(target), { recursive: true });
const buffer = Buffer.from(dataUrl.split(',')[1], 'base64');
writeFileSync(target, buffer);
console.log(relative, buffer.length, 'bytes');

if (process.argv.includes('--preview')) {
  const preview = await browser.newPage({ viewport: { width: 560, height: 300 } });
  await preview.setContent(`<body style="margin:0;padding:20px;background:#DDF3EA">${sheet}</body>`);
  await preview.screenshot({ path: path.join(ROOT, 'garden-bird-preview.png') });
}
await browser.close();
