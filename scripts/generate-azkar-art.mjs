/**
 * Draws the four Daily Azkar category illustrations.
 *
 *   node scripts/generate-azkar-art.mjs [--sheet]
 *
 * Same flat storybook style as `generate-home-art.mjs`: a 100 × 100 grid, the same soft ground
 * shadow, the same warm outline and the Little Deen palette. No text of any kind (no Arabic, no
 * Quran script), no people and no faces.
 *
 * The Evening card is two layers, like the splash tree: the still sunset, and a small bird on
 * its own transparent layer that the app moves gently. Both use the same 100 × 100 grid so they
 * line up exactly.
 *
 * These are card illustrations only. The Morning bird-and-tree and Evening bicycle recitation
 * animations are separate (`src/components/azkar/scene-art.ts`).
 *
 * Output: src/assets/images/azkar/{morning,evening,evening-bird,after-salah,before-sleeping}.webp
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const r = (n) => Math.round(n * 100) / 100;

const C = {
  emerald: '#2E8F73',
  emeraldDeep: '#17604D',
  emeraldLight: '#4FB89C',
  sage: '#8DBF9E',
  sageDeep: '#6FA584',
  mint: '#CFEBDD',
  cream: '#FBF3DE',
  creamShade: '#E9DDBE',
  gold: '#E2B55A',
  goldLight: '#F6DE9A',
  goldDeep: '#B9862F',
  sunYellow: '#FFD36B',
  sunOrange: '#F5A257',
  peach: '#F7C9A8',
  peachLight: '#FBE3CF',
  lavender: '#B8A6E6',
  lavenderLight: '#DCD2F5',
  lavenderDeep: '#8E78D2',
  mutedBlue: '#8FAED6',
  mutedBlueDeep: '#6F90BE',
  outline: '#5E4A36',
};

function grad(id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) {
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`;
}

const ground = `<ellipse cx="50" cy="90" rx="32" ry="3.6" fill="#2B2A3A" opacity=".12"/>`;
const OUT = `stroke="${C.outline}" stroke-width="1.1" stroke-linejoin="round"`;

/** Rounded sun rays around the upper half of a circle. */
function rays(cx, cy, inner, outer, count, from = Math.PI, to = 2 * Math.PI, color = C.sunYellow) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = from + ((i + 0.5) / count) * (to - from);
    out.push(
      `<path d="M${r(cx + Math.cos(a) * inner)},${r(cy + Math.sin(a) * inner)} L${r(cx + Math.cos(a) * outer)},${r(cy + Math.sin(a) * outer)}" stroke="${color}" stroke-width="3.4" stroke-linecap="round"/>`,
    );
  }
  return out.join('');
}

/** A soft hill band across the picture, clipped later by the ground line. */
function hill(d, fill) {
  return `<path d="${d}" fill="${fill}" ${OUT}/>`;
}

const art = {
  morning() {
    return {
      defs:
        `<radialGradient id="sun" cx=".45" cy=".4"><stop offset="0" stop-color="#FFF1BF"/><stop offset=".55" stop-color="${C.sunYellow}"/><stop offset="1" stop-color="${C.sunOrange}"/></radialGradient>` +
        grad('hillA', [[0, C.sage], [1, C.sageDeep]]) +
        grad('hillB', [[0, C.mint], [1, C.sage]]) +
        `<clipPath id="aboveHill"><rect x="0" y="0" width="100" height="66"/></clipPath>`,
      body:
        ground +
        // The sun rising behind the hills, with soft rays.
        `<circle cx="50" cy="62" r="34" fill="${C.goldLight}" opacity=".35"/>` +
        `<g clip-path="url(#aboveHill)">${rays(50, 62, 29, 37, 9, Math.PI * 1.06, Math.PI * 1.94)}<circle cx="50" cy="62" r="24" fill="url(#sun)" ${OUT}/></g>` +
        // A small cream cloud.
        `<path d="M14,36 C14,31 20,29 23,32 C25,27 33,27 34,33 C38,33 39,38 35,39 H16 C13,39 12,37 14,36Z" fill="${C.cream}" ${OUT}/>` +
        // Two layers of hills in front of the sun.
        hill('M8,72 C20,60 34,60 48,68 C60,62 78,58 92,70 L92,84 Q92,88 88,88 H12 Q8,88 8,84Z', 'url(#hillB)') +
        hill('M8,78 C22,70 38,70 52,77 C64,72 80,71 92,78 L92,84 Q92,88 88,88 H12 Q8,88 8,84Z', 'url(#hillA)') +
        `<path d="M70,74 q2,-5 4,0 M76,73 q1.6,-4 3.2,0" stroke="${C.emeraldDeep}" stroke-width="1" fill="none" stroke-linecap="round"/>`,
    };
  },

  evening() {
    return {
      defs:
        `<radialGradient id="dusk" cx=".5" cy=".55"><stop offset="0" stop-color="${C.peachLight}"/><stop offset="1" stop-color="${C.peach}"/></radialGradient>` +
        `<radialGradient id="setSun" cx=".45" cy=".35"><stop offset="0" stop-color="${C.sunYellow}"/><stop offset=".6" stop-color="${C.sunOrange}"/><stop offset="1" stop-color="#E88A4A"/></radialGradient>` +
        grad('eHillA', [[0, C.sageDeep], [1, '#5E9274']]) +
        grad('eHillB', [[0, C.sage], [1, C.sageDeep]]) +
        `<clipPath id="eAbove"><rect x="0" y="0" width="100" height="70"/></clipPath>`,
      body:
        ground +
        // A round dusk sky with the sun setting into it.
        `<circle cx="50" cy="56" r="34" fill="url(#dusk)" ${OUT}/>` +
        `<path d="M24,44 H44 M56,38 H74" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>` +
        `<g clip-path="url(#eAbove)"><circle cx="50" cy="68" r="17" fill="url(#setSun)" ${OUT}/></g>` +
        hill('M10,74 C22,66 36,66 48,72 C60,66 76,64 90,72 L90,84 Q90,88 86,88 H14 Q10,88 10,84Z', 'url(#eHillB)') +
        hill('M10,80 C24,74 40,74 54,79 C66,75 80,75 90,80 L90,84 Q90,88 86,88 H14 Q10,88 10,84Z', 'url(#eHillA)'),
    };
  },

  'evening-bird'() {
    // A small bird in flight, on its own layer, in the same 100 × 100 grid as the sunset.
    return {
      defs: grad('birdBody', [[0, '#7A6450'], [1, C.outline]]),
      body:
        `<path d="M60,30 C63,25.5 67,24.5 70,27.5 C72.5,24 77,23.5 80,26.5 C76.5,26.8 74,28.6 72.6,31.4 C71.4,30 69.6,29.4 68.2,30 C66.2,28.4 63.2,28.6 60,30Z" fill="url(#birdBody)"/>` +
        `<circle cx="71" cy="30.6" r="1.7" fill="${C.outline}"/>`,
    };
  },

  'after-salah'() {
    const fringe = [...Array(9)].map((_, i) => `M${r(27 + i * 5.75)},15 V10.5 M${r(27 + i * 5.75)},85 V89.5`).join(' ');
    return {
      defs:
        grad('mat', [[0, C.emeraldLight], [0.5, C.emerald], [1, C.emeraldDeep]], 0, 0, 1, 1) +
        grad('matGold', [[0, C.goldLight], [1, C.gold]]),
      body:
        ground +
        `<path d="${fringe}" stroke="${C.creamShade}" stroke-width="1.4" stroke-linecap="round"/>` +
        // The mat, its cream border and an inner sage border.
        `<rect x="23" y="14" width="54" height="72" rx="6" fill="url(#mat)" ${OUT}/>` +
        `<rect x="27.5" y="18.5" width="45" height="63" rx="4" fill="none" stroke="${C.cream}" stroke-width="2"/>` +
        `<rect x="31" y="22" width="38" height="56" rx="3" fill="none" stroke="${C.sage}" stroke-width=".9"/>` +
        // A plain mihrab arch, with a small gold diamond: geometric only, no lettering.
        `<path d="M37,72 V45 C37,36 43,31 50,26 C57,31 63,36 63,45 V72Z" fill="${C.cream}" opacity=".95"/>` +
        `<path d="M41.5,72 V47 C41.5,41 45,37.5 50,33.5 C55,37.5 58.5,41 58.5,47 V72" fill="none" stroke="${C.emerald}" stroke-width="1.2"/>` +
        `<path d="M50,50 l3.2,4.2 -3.2,4.2 -3.2,-4.2z" fill="url(#matGold)" stroke="${C.goldDeep}" stroke-width=".5"/>` +
        `<circle cx="31" cy="22" r="1.1" fill="${C.gold}"/><circle cx="69" cy="22" r="1.1" fill="${C.gold}"/>` +
        `<circle cx="31" cy="78" r="1.1" fill="${C.gold}"/><circle cx="69" cy="78" r="1.1" fill="${C.gold}"/>`,
    };
  },

  'before-sleeping'() {
    const star = (cx, cy, s) =>
      `<path d="M${cx},${cy - s} L${r(cx + s * 0.3)},${r(cy - s * 0.3)} L${cx + s},${cy} L${r(cx + s * 0.3)},${r(cy + s * 0.3)} L${cx},${cy + s} L${r(cx - s * 0.3)},${r(cy + s * 0.3)} L${cx - s},${cy} L${r(cx - s * 0.3)},${r(cy - s * 0.3)}Z" fill="${C.sunYellow}"/>`;
    return {
      defs:
        grad('head', [[0, C.lavenderLight], [1, C.lavender]]) +
        grad('blanket', [[0, '#A9C2E2'], [1, C.mutedBlue]]) +
        grad('wood', [[0, '#C99B69'], [1, '#A9784B']]),
      body:
        ground +
        // A crescent moon and two stars.
        `<path d="M76,14 C69,15 65,21 66.5,27.5 C68,33.5 74.5,36.8 80.5,35 C75,33.5 71.6,28.2 72.6,22.6 C73.3,18.8 75.4,16 76,14Z" fill="${C.sunYellow}" ${OUT}/>` +
        star(58, 18, 3.2) + star(86, 42, 2.4) +
        // Headboard, mattress, pillow and a soft blanket.
        `<path d="M14,40 C14,33 18,30 24,30 C30,30 34,33 34,40 V82 H14Z" fill="url(#head)" ${OUT}/>` +
        `<rect x="16" y="66" width="72" height="12" rx="4" fill="${C.cream}" ${OUT}/>` +
        `<path d="M22,58 C22,53 25,51 29,51 H40 C44,51 46,53 46,57 C46,61 44,63 40,63 H29 C25,63 22,62 22,58Z" fill="#FFFFFF" ${OUT}/>` +
        `<path d="M42,60 C48,55 60,55 72,57 C80,58 86,60 88,64 V72 H42Z" fill="url(#blanket)" ${OUT}/>` +
        `<path d="M44,66 H86" stroke="${C.lavenderLight}" stroke-width="2.2" stroke-linecap="round"/>` +
        `<path d="M50,61 q4,-2 8,0 M64,60.5 q4,-2 8,0" stroke="#FFFFFF" stroke-width="1" fill="none" opacity=".7" stroke-linecap="round"/>` +
        // Legs of the bed.
        `<rect x="17" y="78" width="5" height="9" rx="1.5" fill="url(#wood)" ${OUT}/>` +
        `<rect x="82" y="76" width="5" height="11" rx="1.5" fill="url(#wood)" ${OUT}/>` +
        `<rect x="84" y="56" width="5" height="22" rx="2" fill="url(#wood)" ${OUT}/>`,
    };
  },
};

function svgFor({ defs, body }, px) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${px}" height="${px}"><defs>${defs}</defs>${body}</svg>`;
}

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<body></body>');

async function render(svg, px) {
  const dataUrl = await page.evaluate(
    async ({ svg, px }) => {
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = px;
      canvas.height = px;
      canvas.getContext('2d').drawImage(img, 0, 0, px, px);
      return canvas.toDataURL('image/webp', 0.9);
    },
    { svg, px },
  );
  return Buffer.from(dataUrl.split(',')[1], 'base64');
}

const PX = 320;
for (const [name, make] of Object.entries(art)) {
  const relative = `src/assets/images/azkar/${name}.webp`;
  const target = path.join(ROOT, relative);
  mkdirSync(path.dirname(target), { recursive: true });
  const buffer = await render(svgFor(make(), PX), PX);
  writeFileSync(target, buffer);
  console.log(relative.padEnd(46), String(buffer.length).padStart(6), 'bytes');
}

if (process.argv.includes('--sheet')) {
  const sheet = await browser.newPage({ viewport: { width: 540, height: 160 } });
  const layered = (names, tint) =>
    `<div style="position:relative;width:110px;height:110px;border-radius:26px;background:${tint}">${names
      .map((name) => `<div style="position:absolute;left:8px;top:8px">${svgFor(art[name](), 94)}</div>`)
      .join('')}</div>`;
  await sheet.setContent(
    `<body style="margin:0;padding:20px;display:flex;gap:20px;background:#DDF3EA">${layered(['morning'], '#F6EFE0')}${layered(['evening', 'evening-bird'], '#EEE8FB')}${layered(['after-salah'], '#DDF3EA')}${layered(['before-sleeping'], '#DCEEFF')}</body>`,
  );
  await sheet.screenshot({ path: path.join(process.env.TEMP ?? '.', 'azkar-art-sheet.png') });
  console.log('sheet written');
}
await browser.close();
