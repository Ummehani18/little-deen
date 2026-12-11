/**
 * Draws the illustrated Little Deen tree and renders it to small WebP files.
 *
 *   node scripts/generate-brand-art.mjs
 *
 * Every sprite is drawn here from organic, hand-tuned curves (tapered paths, veined leaves,
 * leaf clusters), not from circles or rectangles. Placement and timing come from
 * `src/components/brand/tree-spec.ts`, which the app also reads. Uses the Chromium that
 * Playwright already installs; nothing is added to the app's dependencies.
 *
 * Also renders the Google "G" (src/assets/images/brand/google-g.webp).
 *
 * Output: src/assets/images/brand/tree/*.webp, plus `tree-final.webp` (finished tree) and
 * `tree-mark.webp` (finished tree without sun, flowers and sparkles, for small logos).
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { PARTS, SPRITES } from '../src/components/brand/tree-spec.ts';

const OUT = fileURLToPath(new URL('../src/assets/images/brand/tree/', import.meta.url));
const SCALE = 8; // pixels per box unit
const QUALITY = 0.88;

// --- Palette: soft, fresh greens with the brand emerald as the deepest shade. ----------
const G = {
  shade: ['#2F8F6B', '#3FA177'],
  deep: ['#4DA566', '#63B873'],
  mid: ['#76BE70', '#92D082'],
  light: ['#9ED684', '#BCE79A'],
  pale: ['#C4EAA0', '#DDF4B8'],
};
const BROWN = { dark: '#6C4A31', base: '#92663F', light: '#B98A5C', line: '#5A3B26' };
const SOIL = { dark: '#6A4E37', base: '#8C6A49', light: '#B08B62', rim: '#C29C70' };

// --- Helpers ---------------------------------------------------------------------------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r2 = (n) => Math.round(n * 100) / 100;

/** Smooth closed curve through points (Catmull-Rom converted to cubic Beziers). */
function smoothClosed(pts) {
  const n = pts.length;
  let d = `M${r2(pts[0].x)},${r2(pts[0].y)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    d += ` C${r2(p1.x + (p2.x - p0.x) / 6)},${r2(p1.y + (p2.y - p0.y) / 6)} ${r2(p2.x - (p3.x - p1.x) / 6)},${r2(p2.y - (p3.y - p1.y) / 6)} ${r2(p2.x)},${r2(p2.y)}`;
  }
  return d + 'Z';
}

/** Smooth open curve through points. */
function smoothOpen(pts) {
  const n = pts.length;
  let d = `M${r2(pts[0].x)},${r2(pts[0].y)}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(n - 1, i + 2)];
    d += ` C${r2(p1.x + (p2.x - p0.x) / 6)},${r2(p1.y + (p2.y - p0.y) / 6)} ${r2(p2.x - (p3.x - p1.x) / 6)},${r2(p2.y - (p3.y - p1.y) / 6)} ${r2(p2.x)},${r2(p2.y)}`;
  }
  return d;
}

/** A small irregular rounded patch: used for texture dabs, pebbles and seeds. */
function patch(cx, cy, rx, ry, rand, { n = 7, jitter = 0.28, rot = 0 } = {}) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rot;
    const k = 1 + (rand() - 0.5) * 2 * jitter;
    pts.push({ x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k });
  }
  return smoothClosed(pts);
}

function bez(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return {
    x: u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    y: u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  };
}

/** Samples a curve and returns left/right edges for a tapering ribbon of width widthAt(t). */
function ribbon(p0, p1, p2, p3, widthAt, samples = 36) {
  const left = [];
  const right = [];
  const centre = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const c = bez(p0, p1, p2, p3, t);
    const a = bez(p0, p1, p2, p3, Math.max(0, t - 0.01));
    const b = bez(p0, p1, p2, p3, Math.min(1, t + 0.01));
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const w = widthAt(t) / 2;
    left.push({ x: c.x + nx * w, y: c.y + ny * w });
    right.push({ x: c.x - nx * w, y: c.y - ny * w });
    centre.push({ ...c, nx, ny, w });
  }
  return { left, right, centre, outline: smoothClosed([...left, ...right.reverse()]) };
}

function linGrad(id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) {
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops
    .map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`)
    .join('')}</linearGradient>`;
}

// --- Leaf drawing ----------------------------------------------------------------------
/** A leaf along +x from its base (0,0). `bend` curls the tip a little for variety. */
function leafPaths(len, wid, bend = 0) {
  const tip = bend * len * 0.12;
  const up = `C${r2(len * 0.2)},${r2(-wid * 1.05)} ${r2(len * 0.66)},${r2(-wid * 0.92 + tip)} ${r2(len)},${r2(tip)}`;
  const down = `C${r2(len * 0.7)},${r2(wid * 0.62 + tip)} ${r2(len * 0.26)},${r2(wid * 0.92)} 0,0`;
  return {
    body: `M0,0 ${up} ${down}Z`,
    half: `M0,0 ${up} Q${r2(len * 0.5)},${r2(-wid * 0.1 + tip * 0.5)} 0,0Z`,
    vein: `M0,0 Q${r2(len * 0.5)},${r2(-wid * 0.08 + tip * 0.5)} ${r2(len * 0.9)},${r2(tip * 0.9)}`,
    veinSide: `M${r2(len * 0.38)},${r2(-wid * 0.05)} q${r2(len * 0.16)},${r2(-wid * 0.38)} ${r2(len * 0.3)},${r2(-wid * 0.5)} M${r2(len * 0.5)},${r2(-wid * 0.06 + tip * 0.2)} q${r2(len * 0.14)},${r2(wid * 0.3)} ${r2(len * 0.26)},${r2(wid * 0.4)}`,
  };
}

function leaf({ x, y, angle, len, wid, bend = 0, colors, vein = true, side = false, opacity = 1 }) {
  const p = leafPaths(len, wid, bend);
  return (
    `<g transform="translate(${r2(x)} ${r2(y)}) rotate(${r2(angle)})" opacity="${opacity}">` +
    `<path d="${p.body}" fill="${colors[0]}"/>` +
    `<path d="${p.half}" fill="${colors[1]}"/>` +
    (vein
      ? `<path d="${p.vein}" fill="none" stroke="#FFFFFF" stroke-opacity=".42" stroke-width="${r2(Math.max(0.18, wid * 0.07))}" stroke-linecap="round"/>`
      : '') +
    (side
      ? `<path d="${p.veinSide}" fill="none" stroke="#FFFFFF" stroke-opacity=".25" stroke-width="${r2(Math.max(0.12, wid * 0.04))}" stroke-linecap="round"/>`
      : '') +
    `</g>`
  );
}

/**
 * A leafy mass built from several cores. Each core fans leaves outward, so the outline is
 * a rounded, bumpy crown made of leaf tips (not one spiky rosette). Three passes (deep,
 * mid, light) give depth and a sunlit upper left.
 *
 * cores: [x, y, rx, ry, count] per core, in sprite units.
 */
function leafMass(cores, { seed, palette = ['deep', 'mid', 'light'], lightCount = 0.6, fill = 0.72 }) {
  const rand = rng(seed);
  let out = '';
  for (const [cx, cy, rx, ry] of cores) {
    out += `<path d="${patch(cx, cy, rx * fill, ry * fill * 0.97, rand, { n: 8, jitter: 0.16 })}" fill="${G[palette[0]][0]}"/>`;
  }
  const pass = (colorKey, lenK, offset, share, accept, opts) => {
    for (const [cx, cy, rx, ry, count] of cores) {
      const n = Math.max(3, Math.round(count * share));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + offset + (rand() - 0.5) * 0.35;
        const ex = Math.cos(a);
        const ey = Math.sin(a);
        if (ey > 0.6 || !accept(ex, ey)) continue;
        const bound = 1 / Math.sqrt((ex / rx) ** 2 + (ey / ry) ** 2);
        const len = bound * lenK * (0.86 + rand() * 0.26);
        out += leaf({
          x: cx,
          y: cy,
          angle: (a * 180) / Math.PI,
          len,
          wid: len * (0.3 + rand() * 0.1),
          bend: (rand() - 0.5) * 1.6,
          colors: G[colorKey],
          vein: opts.vein,
          side: opts.side,
        });
      }
    }
  };
  pass(palette[0], 1.0, 0, 1, () => true, { vein: false });
  pass(palette[1], 0.84, 0.23, 0.85, () => true, { vein: true });
  pass(palette[2], 0.58, 0.1, lightCount, (ex, ey) => ex < 0.5 && ey < 0.15, { vein: true, side: true });
  for (let i = 0; i < 4; i++) {
    const [cx, cy, rx, ry] = cores[Math.floor(rand() * cores.length)];
    out += `<path d="${patch(cx - rx * 0.3 + rand() * 1.5, cy - ry * 0.35, 0.8, 0.55, rand)}" fill="#EAF8C9" opacity=".55"/>`;
  }
  return out;
}
// --- Sprites ---------------------------------------------------------------------------
const draw = {
  soil() {
    const w = 84;
    const rand = rng(11);
    const top = (x) => 24 - 19.4 * Math.pow(Math.sin((Math.PI * x) / w), 0.55);
    const pts = [];
    for (let x = 0; x <= w; x += 6) pts.push({ x, y: Math.min(23.4, top(x) + (rand() - 0.5) * 0.7) });
    for (let x = w - 6; x >= 6; x -= 12) pts.push({ x, y: 23.3 + (rand() - 0.5) * 0.4 });
    const body = smoothClosed(pts);
    const rim = smoothOpen(
      pts
        .filter((p, i) => i > 1 && i < 12)
        .map((p) => ({ x: p.x, y: p.y + 1.1 })),
    );
    let speck = '';
    for (let i = 0; i < 26; i++) {
      const x = 5 + rand() * (w - 10);
      const y = top(x) + 2.5 + rand() * (23 - top(x) - 3);
      if (y > 22) continue;
      const dark = rand() > 0.45;
      speck += `<path d="${patch(x, y, 0.5 + rand() * 0.7, 0.4 + rand() * 0.5, rand)}" fill="${dark ? SOIL.dark : SOIL.rim}" opacity="${dark ? 0.5 : 0.55}"/>`;
    }
    let pebbles = '';
    [[20, 17.2, 1.7], [63, 15.6, 1.4], [43, 21, 1.2]].forEach(([x, y, r]) => {
      pebbles += `<path d="${patch(x, y, r * 1.3, r, rand, { n: 6, jitter: 0.14 })}" fill="#B3A38D"/>` +
        `<path d="${patch(x - r * 0.25, y - r * 0.3, r * 0.6, r * 0.38, rand, { n: 5, jitter: 0.1 })}" fill="#DCCFBB" opacity=".8"/>`;
    });
    // Small grass blades at the sides of the mound.
    const blade = (x, y, lean, h, c) =>
      `<path d="M${x},${y} C${r2(x - 0.4 + lean * 0.3)},${r2(y - h * 0.4)} ${r2(x + lean * 0.7)},${r2(y - h * 0.8)} ${r2(x + lean)},${r2(y - h)} C${r2(x + lean * 0.3 + 0.7)},${r2(y - h * 0.7)} ${r2(x + 0.9)},${r2(y - h * 0.3)} ${r2(x + 1.2)},${y}Z" fill="${c}"/>`;
    let grass = '';
    [[14, 1], [70, -1]].forEach(([x, dir]) => {
      const y = top(x) + 0.8;
      grass += blade(x - 1.4, y, -1.4 * dir, 5, G.deep[0]) + blade(x, y, 0.6 * dir, 6.4, G.mid[0]) + blade(x + 1.5, y, 2 * dir, 4.6, G.light[0]);
    });
    return {
      defs: linGrad('soil-g', [[0, SOIL.light], [0.35, SOIL.base], [1, SOIL.dark]]),
      body:
        `<path d="${body}" fill="url(#soil-g)"/>` +
        `<path d="${rim}" fill="none" stroke="${SOIL.rim}" stroke-width="1.1" stroke-linecap="round" opacity=".7"/>` +
        speck + pebbles + grass,
    };
  },

  lip() {
    const w = 46;
    const rand = rng(23);
    const top = (x) => 9 - 7.4 * Math.pow(Math.sin((Math.PI * x) / w), 0.6);
    const pts = [];
    for (let x = 0; x <= w; x += 5.75) pts.push({ x, y: Math.min(8.8, top(x) + (rand() - 0.5) * 0.5) });
    pts.push({ x: w * 0.7, y: 8.9 }, { x: w * 0.3, y: 8.9 });
    let speck = '';
    for (let i = 0; i < 9; i++) {
      const x = 5 + rand() * (w - 10);
      speck += `<path d="${patch(x, top(x) + 2 + rand() * 2.5, 0.45 + rand() * 0.5, 0.35, rand)}" fill="${SOIL.dark}" opacity=".4"/>`;
    }
    return {
      defs: linGrad('lip-g', [[0, SOIL.light], [0.5, SOIL.base], [1, SOIL.base, 0]]),
      body:
        `<path d="${smoothClosed(pts)}" fill="url(#lip-g)"/>` +
        `<path d="${smoothOpen(pts.slice(0, 9).filter((_, i) => i > 0 && i < 8).map((p) => ({ x: p.x, y: p.y + 0.8 })))}" fill="none" stroke="${SOIL.rim}" stroke-width=".9" stroke-linecap="round" opacity=".65"/>` +
        speck,
    };
  },

  seed() {
    const rand = rng(5);
    return {
      defs: linGrad('seed-g', [[0, '#B98A5C'], [1, '#7A5233']], 0.2, 0, 0.8, 1),
      body:
        `<path d="M.9,3.9 C1,1.7 3.5,.35 5.9,.85 C7.9,1.3 8.9,2.8 8.6,4.1 C8.2,5.7 5.7,6.4 3.4,6.1 C1.8,5.9 .8,5.1 .9,3.9Z" fill="url(#seed-g)"/>` +
        `<path d="M2.6,1.9 C3.6,1 5.2,.9 6.2,1.3" fill="none" stroke="#FFFFFF" stroke-opacity=".5" stroke-width=".5" stroke-linecap="round"/>` +
        `<path d="M1.6,4.2 C3.2,3.5 5.8,3.6 7.8,4.2" fill="none" stroke="#5E3F26" stroke-opacity=".45" stroke-width=".35" stroke-linecap="round"/>` +
        `<path d="${patch(6.6, 2.7, 0.45, 0.3, rand)}" fill="#5E3F26" opacity=".35"/>`,
    };
  },

  crumb() {
    const rand = rng(8);
    return {
      defs: '',
      body: `<path d="${patch(2.5, 2.1, 2, 1.5, rand, { n: 7, jitter: 0.2 })}" fill="${SOIL.base}"/><path d="${patch(1.9, 1.5, 0.8, 0.5, rand)}" fill="${SOIL.rim}" opacity=".7"/>`,
    };
  },

  stem() {
    const r = ribbon([3.8, 34], [2.4, 25], [5.2, 16], [3.7, 1.4], (t) => 2.9 - 1.3 * t);
    // A little unopened bud at the tip.
    const bud = `M2.9,1.8 C2.7,.9 3.3,.2 3.7,0 C4.2,.3 4.8,1 4.6,1.9 C4.2,2.4 3.3,2.4 2.9,1.8Z`;
    const hi = smoothOpen(r.centre.filter((_, i) => i % 4 === 0 && i > 2 && i < 34).map((c) => ({ x: c.x + c.nx * c.w * 0.45, y: c.y + c.ny * c.w * 0.45 })));
    return {
      defs: linGrad('stem-g', [[0, '#A8D878'], [1, '#5FAE6A']], 0, 0, 1, 0),
      body:
        `<path d="${r.outline}" fill="url(#stem-g)"/>` +
        `<path d="${bud}" fill="#B9E48A"/>` +
        `<path d="${hi}" fill="none" stroke="#FFFFFF" stroke-opacity=".38" stroke-width=".35" stroke-linecap="round"/>`,
    };
  },

  trunk() {
    const rand = rng(31);
    const width = (t) => 9.2 - 6.4 * t + 7.5 * Math.exp(-t * 15);
    const r = ribbon([11, 52], [9.4, 36], [13, 19], [11.3, 0.6], width, 56);
    // Root tendrils that curve out into the soil.
    const rootL = ribbon([7.6, 49.6], [5.2, 50.6], [3.2, 50.4], [0.9, 52], (t) => 3.1 - 2.4 * t, 14);
    const rootR = ribbon([14.4, 49.6], [16.8, 50.6], [19, 50.4], [21.2, 52], (t) => 3.1 - 2.4 * t, 14);
    let bark = '';
    [[0.08, 0.5, -0.18], [0.3, 0.72, 0.2], [0.18, 0.4, 0.34], [0.52, 0.85, -0.3], [0.6, 0.92, 0.1], [0.04, 0.3, 0.05]].forEach(([a, b, off], i) => {
      const seg = r.centre.filter((_, k) => k / 56 >= a && k / 56 <= b);
      if (seg.length < 3) return;
      const pts = seg.map((c) => ({ x: c.x + c.nx * c.w * off * 1.6 + (rand() - 0.5) * 0.2, y: c.y + c.ny * c.w * off * 1.6 }));
      bark += `<path d="${smoothOpen(pts.filter((_, k) => k % 3 === 0 || k === pts.length - 1))}" fill="none" stroke="${BROWN.line}" stroke-opacity="${i % 2 ? 0.28 : 0.38}" stroke-width=".42" stroke-linecap="round"/>`;
    });
    const hi = smoothOpen(r.centre.filter((_, k) => k % 3 === 0 && k > 4 && k < 52).map((c) => ({ x: c.x + c.nx * c.w * 0.5, y: c.y + c.ny * c.w * 0.5 })));
    const knot = patch(10.2, 30, 0.9, 1.3, rand, { n: 7, jitter: 0.16 });
    return {
      defs: linGrad('trunk-g', [[0, BROWN.light], [0.45, BROWN.base], [1, BROWN.dark]], 0, 0, 1, 0),
      body:
        `<path d="${rootL.outline}" fill="${BROWN.dark}"/><path d="${rootR.outline}" fill="${BROWN.dark}"/>` +
        `<path d="${r.outline}" fill="url(#trunk-g)"/>` +
        bark +
        `<path d="${hi}" fill="none" stroke="#E2B98A" stroke-opacity=".5" stroke-width=".7" stroke-linecap="round"/>` +
        `<path d="${knot}" fill="${BROWN.line}" opacity=".45"/>`,
    };
  },

  branch() {
    const main = ribbon([22.5, 19.6], [17, 14.2], [10.5, 12.6], [2.8, 2.6], (t) => 4.3 - 3.0 * t, 30);
    const tw = bez([22.5, 19.6], [17, 14.2], [10.5, 12.6], [2.8, 2.6], 0.46);
    const twig = ribbon([tw.x, tw.y], [tw.x + 2, tw.y - 3], [tw.x + 3.6, tw.y - 7], [tw.x + 5.4, tw.y - 11], (t) => 1.9 - 1.3 * t, 14);
    const hi = smoothOpen(main.centre.filter((_, k) => k % 3 === 0 && k > 1 && k < 28).map((c) => ({ x: c.x + c.nx * c.w * 0.4, y: c.y + c.ny * c.w * 0.4 })));
    return {
      defs: linGrad('branch-g', [[0, BROWN.light], [0.5, BROWN.base], [1, BROWN.dark]], 0, 0, 1, 1),
      body:
        `<path d="${twig.outline}" fill="${BROWN.base}"/>` +
        `<path d="${main.outline}" fill="url(#branch-g)"/>` +
        `<path d="${hi}" fill="none" stroke="#E2B98A" stroke-opacity=".5" stroke-width=".4" stroke-linecap="round"/>`,
    };
  },

  'leaf-sprout'() {
    // Plump, rounded first leaf with a petiole.
    return {
      defs: '',
      body:
        `<path d="M.5,7.6 C2.2,6.9 3.1,6 3.9,5.3" fill="none" stroke="#7DBE6A" stroke-width=".55" stroke-linecap="round"/>` +
        leaf({ x: 3.3, y: 5.9, angle: -30, len: 8.6, wid: 3.6, bend: 0.4, colors: ['#9ED684', '#C4EAA0'], vein: true }),
    };
  },

  'leaf-a'() {
    return leafSprite(G.light, 0.2, 41);
  },
  'leaf-b'() {
    return leafSprite(G.mid, -0.4, 42);
  },
  'leaf-c'() {
    return leafSprite(G.deep, 0.5, 43);
  },

  'foliage-1'() {
    const cores = [[8.4, 11.6, 7.4, 6.6, 9], [17.6, 11.4, 7.4, 6.6, 9], [13, 7.6, 7.2, 6.6, 9]];
    return { defs: '', body: leafMass(cores, { seed: 101 }) };
  },
  'foliage-2'() {
    const cores = [[7.6, 11, 7, 6.4, 9], [15.4, 12, 7.4, 6.4, 9], [19.6, 8.4, 6.4, 6, 8], [11.4, 7, 7, 6.4, 9]];
    return { defs: '', body: leafMass(cores, { seed: 202 }) };
  },
  'foliage-3'() {
    const cores = [[8, 10.4, 7.4, 6.4, 9], [17.4, 10.6, 7.2, 6.4, 9], [12.6, 6.8, 6.8, 6.2, 8]];
    return { defs: '', body: leafMass(cores, { seed: 303 }) };
  },

  canopy() {
    // A big, lush backdrop of deeper leaves; the clusters grow in front of it.
    // Pulled in toward the middle so no leaf is cut off by the edge of the sprite.
    const k = 0.84;
    const pull = ([x, y, rx, ry, n]) => [33 + (x - 33) * k, 26 + (y - 26) * k, rx * k, ry * k, n];
    const cores = [
      [11, 36, 10, 8.6, 10], [24, 41, 10, 8.4, 10], [38, 42, 10, 8.4, 10], [52, 40, 10.5, 8.6, 10],
      [7, 26, 9.5, 8.6, 10], [58, 28, 9.5, 8.6, 10], [18, 17, 10, 8.8, 10], [49, 18, 10, 8.8, 10],
      [30, 12.5, 10.5, 9, 10], [38, 22, 11, 9.4, 10], [24, 29, 10.5, 9, 10], [47, 31, 10, 9, 10],
      [33, 31, 10, 8.6, 10],
    ].map(pull);
    return { defs: '', body: leafMass(cores, { seed: 909, palette: ['shade', 'deep', 'mid'], lightCount: 0.45, fill: 1.05 }) };
  },

  sparkle() {
    return {
      defs: `<radialGradient id="sp-g"><stop offset="0" stop-color="#FFF4C2"/><stop offset="1" stop-color="#FFC83D"/></radialGradient>`,
      body:
        `<path d="M3,.1 C3.35,2.1 3.9,2.65 5.9,3 C3.9,3.35 3.35,3.9 3,5.9 C2.65,3.9 2.1,3.35 .1,3 C2.1,2.65 2.65,2.1 3,.1Z" fill="url(#sp-g)"/>`,
    };
  },

  glow() {
    const rand = rng(77);
    const disc = patch(23, 23, 6.4, 6.4, rand, { n: 10, jitter: 0.05 });
    return {
      defs:
        `<radialGradient id="gl-g"><stop offset="0" stop-color="#FFD66B" stop-opacity=".55"/><stop offset=".45" stop-color="#FFE29A" stop-opacity=".26"/><stop offset="1" stop-color="#FFE9B0" stop-opacity="0"/></radialGradient>` +
        `<radialGradient id="gl-d"><stop offset="0" stop-color="#FFF0B8"/><stop offset="1" stop-color="#FFD66B"/></radialGradient>`,
      body: `<rect x="0" y="0" width="46" height="46" fill="url(#gl-g)"/><path d="${disc}" fill="url(#gl-d)" opacity=".85"/>`,
    };
  },

  'flower-pink'() {
    return flower({ w: 7, h: 12, cx: 3.5, cy: 3.4, petals: 5, petal: ['#FFB3C6', '#FFD3DE'], centre: '#FFC83D', seed: 61 });
  },
  'flower-cream'() {
    return flower({ w: 6, h: 11, cx: 3, cy: 3.2, petals: 6, petal: ['#FFE8B8', '#FFF6DC'], centre: '#F2A93B', seed: 62 });
  },
};

function leafSprite(colors, bend, seed) {
  const rand = rng(seed);
  return {
    defs: '',
    body:
      `<path d="M.5,8.4 C1.1,8.3 1.6,8.1 2.2,7.6" fill="none" stroke="${G.deep[0]}" stroke-width=".5" stroke-linecap="round"/>` +
      leaf({ x: 1.6, y: 8.1, angle: -28 + (rand() - 0.5) * 4, len: 14.2, wid: 3.7, bend, colors, vein: true, side: true }),
  };
}

function flower({ w, h, cx, cy, petals, petal, centre, seed }) {
  const rand = rng(seed);
  let out = `<path d="M${cx},${h} C${cx - 0.9},${h * 0.7} ${cx + 0.8},${h * 0.45} ${cx},${cy + 1}" fill="none" stroke="#6DB76A" stroke-width=".55" stroke-linecap="round"/>`;
  out += `<path d="M${cx},${h * 0.68} q-2.1,-.1 -2.7,-1.8 q2,-.1 2.7,1.8Z" fill="#8CCB7A"/>`;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * 360 - 90 + (rand() - 0.5) * 10;
    out += leaf({ x: cx, y: cy, angle: a, len: 2.7 + rand() * 0.3, wid: 1.25, colors: petal, vein: false });
  }
  out += `<path d="${patch(cx, cy, 0.78, 0.74, rand, { n: 6, jitter: 0.12 })}" fill="${centre}"/>`;
  return { defs: '', body: out };
}

// --- The Google mark -------------------------------------------------------------------
// The profile avatars are not drawn here. They are cut from the supplied illustration by
// scripts/prepare-avatars.mjs.

/** The standard four-colour Google "G", on an 18 x 18 grid. */
function googleMark() {
  return {
    w: 18,
    h: 18,
    svg:
      `<path d="M17.64 9.2045c0-.6381-.0573-1.2518-.1636-1.8409H9v3.4814h4.8436c-.2086 1.125-.8427 2.0782-1.7959 2.7164v2.2581h2.9087c1.7018-1.5668 2.6836-3.874 2.6836-6.615z" fill="#4285F4"/>` +
      `<path d="M9 18c2.43 0 4.4673-.806 5.9564-2.1805l-2.9087-2.2581c-.8059.54-1.8368.859-3.0477.859-2.3441 0-4.3282-1.5831-5.036-3.7104H.9574v2.3318C2.4382 15.9832 5.4818 18 9 18z" fill="#34A853"/>` +
      `<path d="M3.964 10.71c-.18-.54-.2822-1.1168-.2822-1.71s.1023-1.17.2823-1.71V4.9582H.9573A8.9965 8.9965 0 0 0 0 9c0 1.4523.3477 2.8268.9573 4.0418L3.964 10.71z" fill="#FBBC05"/>` +
      `<path d="M9 3.5795c1.3214 0 2.5077.4541 3.4405 1.346l2.5813-2.5814C13.4632.8918 11.4259 0 9 0 5.4818 0 2.4382 2.0168.9573 4.9582L3.964 7.29C4.6718 5.1627 6.6559 3.5795 9 3.5795z" fill="#EA4335"/>`,
  };
}

const EXTRA_ASSETS = [
  { dir: '../', name: 'google-g', px: 72, art: googleMark() },
];
// --- Rendering -------------------------------------------------------------------------
function spriteSvg(id) {
  const { w, h } = SPRITES[id];
  const art = draw[id]();
  return {
    inner: `<defs>${art.defs.replaceAll('id="', `id="${id}-`).replaceAll('url(#', `url(#${id}-`)}</defs>${art.body.replaceAll('url(#', `url(#${id}-`)}`,
    full: (scale) =>
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * scale}" height="${h * scale}">` +
      `<defs>${art.defs.replaceAll('id="', `id="${id}-`)}</defs>${art.body.replaceAll('url(#', `url(#${id}-`)}</svg>`,
  };
}

function finalComposite({ detail }) {
  let out = '';
  for (const part of PARTS) {
    if (part.exit) continue;
    if (part.detail && !detail) continue;
    const { inner } = spriteSvg(part.sprite);
    const ox = part.x + part.origin[0] * part.w;
    const oy = part.y + part.origin[1] * part.h;
    const sx = part.scaleX ? part.scaleX.at(-1)[3] : 1;
    const sy = part.scaleY ? part.scaleY.at(-1)[3] : 1;
    const flip = part.mirror ? -1 : 1;
    const t = `translate(${ox} ${oy}) rotate(${part.rotate ?? 0}) scale(${flip * sx} ${sy}) translate(${-ox} ${-oy})`;
    const { w, h } = SPRITES[part.sprite];
    out += `<g transform="${t}"><svg x="${part.x}" y="${part.y}" width="${part.w}" height="${part.h}" viewBox="0 0 ${w} ${h}">${inner}</svg></g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${100 * SCALE}" height="${100 * SCALE}">${out}</svg>`;
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<body></body>');

async function toWebp(svg, width, height) {
  return page.evaluate(
    async ({ svg, width, height, quality }) => {
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      canvas.getContext('2d').drawImage(img, 0, 0, width, height);
      return canvas.toDataURL('image/webp', quality).split(',')[1];
    },
    { svg, width, height, quality: QUALITY },
  );
}

const report = [];
for (const id of Object.keys(SPRITES)) {
  const { w, h } = SPRITES[id];
  const scale = id === 'glow' ? 3 : SCALE; // the glow is a soft gradient, so it needs few pixels
  const b64 = await toWebp(spriteSvg(id).full(scale), Math.round(w * scale), Math.round(h * scale));
  const buf = Buffer.from(b64, 'base64');
  writeFileSync(`${OUT}${id}.webp`, buf);
  report.push([id, buf.length]);
}
for (const [name, detail] of [['tree-final', true], ['tree-mark', false]]) {
  const size = 100 * SCALE;
  const b64 = await toWebp(finalComposite({ detail }), size, size);
  const buf = Buffer.from(b64, 'base64');
  writeFileSync(`${OUT}${name}.webp`, buf);
  report.push([name, buf.length]);
}
for (const { dir, name, px, art } of EXTRA_ASSETS) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${art.w} ${art.h}" width="${px}" height="${px}">${art.svg}</svg>`;
  const buf = Buffer.from(await toWebp(svg, px, px), 'base64');
  const folder = path.join(OUT, dir);
  mkdirSync(folder, { recursive: true });
  writeFileSync(path.join(folder, `${name}.webp`), buf);
  report.push([name, buf.length]);
}await browser.close();

let total = 0;
for (const [id, bytes] of report) {
  total += bytes;
  console.log(id.padEnd(14), String(bytes).padStart(7), 'bytes');
}
console.log('total'.padEnd(14), String(total).padStart(7), 'bytes');
