/**
 * Draws the three activity illustrations on the Home screen.
 *
 *   node scripts/generate-home-art.mjs
 *
 * One flat, storybook-like style for all three: the same 100 × 100 grid, the same soft ground
 * shadow, the same warm outline and a shared palette of emerald, sage, mint, warm cream, muted
 * gold and a little lavender. No text of any kind (no Arabic, no Quran script), no faces.
 *
 * These are separate from the Learn activity art on purpose: the Match the Object pictures
 * (Tasbeeh, Quran) stay as they are.
 *
 * Output: src/assets/images/home/{learn,azkar,surah}.webp (320 × 320)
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
  mint: '#CFEBDD',
  cream: '#FBF3DE',
  creamShade: '#E9DDBE',
  gold: '#E2B55A',
  goldLight: '#F6DE9A',
  goldDeep: '#B9862F',
  lavender: '#B8A6E6',
  lavenderDeep: '#8E78D2',
  wood: '#B98A5A',
  woodDeep: '#7E5434',
  outline: '#5E4A36',
};

function grad(id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) {
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`;
}

/** The same ground shadow under every illustration, so they sit at the same height. */
const ground = `<ellipse cx="50" cy="90" rx="32" ry="3.6" fill="#2B2A3A" opacity=".12"/>`;
const OUT = `stroke="${C.outline}" stroke-width="1.1" stroke-linejoin="round"`;

/** A five-point star, used as a geometric shape on the learning blocks. */
function star(cx, cy, outer, inner) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? outer : inner;
    pts.push(`${r(cx + Math.cos(a) * rad)},${r(cy + Math.sin(a) * rad)}`);
  }
  return `M${pts.join(' L')}Z`;
}

/** A learning block: a rounded front face with a darker lip below it for depth. */
function block(x, y, size, faceId, lip, glyph) {
  return (
    `<rect x="${x}" y="${y + 3}" width="${size}" height="${size}" rx="7" fill="${lip}"/>` +
    `<rect x="${x}" y="${y}" width="${size}" height="${size}" rx="7" fill="url(#${faceId})" ${OUT}/>` +
    `<path d="M${x + 6},${y + 5} H${x + size - 9}" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity=".45"/>` +
    glyph
  );
}

const art = {
  learn() {
    return {
      defs:
        grad('bEm', [[0, C.emeraldLight], [1, C.emerald]]) +
        grad('bLv', [[0, '#CDBFF0'], [1, C.lavender]]) +
        grad('bGd', [[0, C.goldLight], [1, C.gold]]),
      body:
        ground +
        block(15, 50, 34, 'bEm', C.emeraldDeep, `<circle cx="32" cy="67" r="8" fill="${C.cream}"/>`) +
        block(51, 50, 34, 'bLv', C.lavenderDeep, `<path d="M68,58 L77,75 H59Z" fill="${C.cream}" stroke-linejoin="round"/>`) +
        block(33, 15, 34, 'bGd', C.goldDeep, `<path d="${star(50, 33, 10, 4.4)}" fill="${C.cream}"/>`) +
        `<path d="M83,16 L84.8,20.6 L89.4,22.4 L84.8,24.2 L83,28.8 L81.2,24.2 L76.6,22.4 L81.2,20.6Z" fill="${C.gold}"/>` +
        `<circle cx="16" cy="30" r="2.2" fill="${C.sage}"/>`,
    };
  },

  azkar() {
    // 33 beads on a gently pointed loop that gathers into the larger head bead at the bottom.
    const beads = [];
    const count = 33;
    const gap = 0.55; // radians left open at the bottom for the head bead
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const a = Math.PI / 2 + gap / 2 + t * (Math.PI * 2 - gap);
      const x = 50 + Math.cos(a) * 30;
      // A slightly taller loop that narrows towards the bottom.
      const y = 39 + Math.sin(a) * 29 + Math.max(0, Math.sin(a)) * 2;
      const separator = i === 10 || i === 21;
      beads.push(
        `<circle cx="${r(x)}" cy="${r(y)}" r="${separator ? 4.2 : 4.4}" fill="url(#${separator ? 'beadGold' : 'bead'})" stroke="${C.emeraldDeep}" stroke-width="${separator ? 0 : 0.5}"/>` +
          `<circle cx="${r(x - 1.1)}" cy="${r(y - 1.2)}" r="1.05" fill="#FFFFFF" opacity=".6"/>`,
      );
    }
    const fringe = [44.5, 47, 49.5, 52, 54.5]
      .map((x, i) => `<path d="M${50 + (x - 50) * 0.4},80 L${x},${92 - (i % 2)}" stroke="${C.goldDeep}" stroke-width="1.3" stroke-linecap="round"/>`)
      .join('');
    return {
      defs:
        `<radialGradient id="bead" cx=".35" cy=".3"><stop offset="0" stop-color="${C.emeraldLight}"/><stop offset="1" stop-color="${C.emeraldDeep}"/></radialGradient>` +
        `<radialGradient id="beadGold" cx=".35" cy=".3"><stop offset="0" stop-color="${C.goldLight}"/><stop offset="1" stop-color="${C.goldDeep}"/></radialGradient>` +
        grad('tassel', [[0, C.goldLight], [1, C.gold]]),
      body:
        ground +
        `<ellipse cx="50" cy="40" rx="30" ry="30" fill="none" stroke="${C.woodDeep}" stroke-width=".7" opacity=".7"/>` +
        beads.join('') +
        `<path d="M46.6,69.5 C48,71 52,71 53.4,69.5" stroke="${C.woodDeep}" stroke-width=".8" fill="none"/>` +
        `<path d="M50,70 C44.5,70 44,77 50,79 C56,77 55.5,70 50,70Z" fill="url(#beadGold)" ${OUT}/>` +
        `<rect x="47.4" y="78.4" width="5.2" height="3" rx="1.2" fill="${C.goldDeep}"/>` +
        fringe +
        `<path d="M47,82 Q50,93 53,82Z" fill="url(#tassel)" opacity=".9"/>`,
    };
  },

  surah() {
    // A closed Quran resting on a wooden rehal (folding book stand). The cover carries only a
    // geometric eight-point star and a frame: no lettering of any kind.
    const plank = (x1, y1, x2, y2, w) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      const nx = (-dy / len) * (w / 2);
      const ny = (dx / len) * (w / 2);
      return `M${r(x1 + nx)},${r(y1 + ny)} L${r(x2 + nx)},${r(y2 + ny)} L${r(x2 - nx)},${r(y2 - ny)} L${r(x1 - nx)},${r(y1 - ny)}Z`;
    };
    const square = (cx, cy, s, rot) =>
      `<rect x="${cx - s / 2}" y="${cy - s / 2}" width="${s}" height="${s}" transform="rotate(${rot} ${cx} ${cy})"/>`;
    return {
      defs:
        grad('cover', [[0, C.emeraldLight], [0.45, C.emerald], [1, C.emeraldDeep]], 0, 0, 1, 1) +
        grad('wood', [[0, '#C99B69'], [1, C.wood]], 0, 0, 1, 1) +
        grad('woodBack', [[0, C.wood], [1, C.woodDeep]], 0, 0, 1, 1) +
        grad('goldG', [[0, C.goldLight], [1, C.gold]]),
      body:
        ground +
        // Back legs of the stand, behind the book.
        `<path d="${plank(30, 88, 66, 44, 7)}" fill="url(#woodBack)" ${OUT}/>` +
        // The closed book: page edges, then the cover.
        `<path d="M31,15 H71 Q74,15 74,18 V60 H31Z" fill="${C.cream}" ${OUT}/>` +
        `<path d="M34,58 H73 M34,55 H73 M34,52 H73" stroke="${C.creamShade}" stroke-width=".7"/>` +
        `<rect x="26" y="12" width="44" height="49" rx="4" fill="url(#cover)" ${OUT}/>` +
        `<rect x="26" y="12" width="6" height="49" rx="2" fill="${C.emeraldDeep}"/>` +
        `<rect x="36" y="17" width="29" height="39" rx="3" fill="none" stroke="url(#goldG)" stroke-width="1.3"/>` +
        `<g fill="url(#goldG)" stroke="${C.goldDeep}" stroke-width=".5">${square(50.5, 36.5, 13, 0)}${square(50.5, 36.5, 13, 45)}</g>` +
        `<circle cx="50.5" cy="36.5" r="3.4" fill="${C.emerald}"/>` +
        `<circle cx="39.5" cy="20.5" r="1" fill="${C.gold}"/><circle cx="61.5" cy="20.5" r="1" fill="${C.gold}"/>` +
        `<circle cx="39.5" cy="52.5" r="1" fill="${C.gold}"/><circle cx="61.5" cy="52.5" r="1" fill="${C.gold}"/>` +
        // Front legs of the stand, cradling the bottom of the book.
        `<path d="${plank(70, 88, 33, 46, 7.5)}" fill="url(#wood)" ${OUT}/>` +
        `<path d="M24,58 Q50,70 77,58 L77,63 Q50,75 24,63Z" fill="url(#wood)" ${OUT}/>` +
        `<circle cx="50.5" cy="70.5" r="2.4" fill="${C.goldLight}" stroke="${C.woodDeep}" stroke-width=".7"/>`,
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
  const relative = `src/assets/images/home/${name}.webp`;
  const target = path.join(ROOT, relative);
  mkdirSync(path.dirname(target), { recursive: true });
  const buffer = await render(svgFor(make(), PX), PX);
  writeFileSync(target, buffer);
  console.log(relative.padEnd(40), String(buffer.length).padStart(6), 'bytes');
}

// A contact sheet for review only: the three on their card tints, side by side.
if (process.argv.includes('--sheet')) {
  const sheet = await browser.newPage({ viewport: { width: 420, height: 160 } });
  const tile = (name, tint) =>
    `<div style="width:120px;height:120px;border-radius:30px;background:${tint};display:flex;align-items:center;justify-content:center">${svgFor(art[name](), 108)}</div>`;
  await sheet.setContent(
    `<body style="margin:0;padding:20px;display:flex;gap:20px;background:#DDF3EA">${tile('learn', '#EEE8FB')}${tile('azkar', '#DDF3EA')}${tile('surah', '#F6EFE0')}</body>`,
  );
  await sheet.screenshot({ path: path.join(process.env.TEMP ?? '.', 'home-art-sheet.png') });
  console.log('sheet written');
}
await browser.close();
