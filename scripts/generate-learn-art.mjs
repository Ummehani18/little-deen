/**
 * Draws the illustrations for the Learn activities and the tab icons.
 *
 *   node scripts/generate-learn-art.mjs
 *
 * These are simple, soft illustrations of objects, places and body parts being washed. They
 * contain no faces and no depictions of people beyond a faceless head, and no text. Rendered
 * with the Chromium that Playwright already installs, as small WebP files.
 *
 * Output:
 *   src/assets/images/learn/objects/*.webp   the six Match the Object pictures, and Dates
 *   src/assets/images/learn/wudu/step-N.webp the eight Wudu step pictures
 *   src/assets/images/learn/learn-cards.webp the Learn card picture on Home
 *   assets/images/tabIcons/achievements*.png and parent*.png (template icons for the tab bar)
 */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const r = (n) => Math.round(n * 100) / 100;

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

function smoothClosed(pts) {
  const n = pts.length;
  let d = `M${r(pts[0].x)},${r(pts[0].y)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    d += ` C${r(p1.x + (p2.x - p0.x) / 6)},${r(p1.y + (p2.y - p0.y) / 6)} ${r(p2.x - (p3.x - p1.x) / 6)},${r(p2.y - (p3.y - p1.y) / 6)} ${r(p2.x)},${r(p2.y)}`;
  }
  return d + 'Z';
}

function blob(cx, cy, rx, ry, seed = 1, { n = 9, jitter = 0.04, rot = 0 } = {}) {
  const rand = rng(seed);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rot;
    const k = 1 + (rand() - 0.5) * 2 * jitter;
    pts.push({ x: cx + Math.cos(a) * rx * k, y: cy + Math.sin(a) * ry * k });
  }
  return smoothClosed(pts);
}

function grad(id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1) {
  return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`;
}

const shadow = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#2B2A3A" opacity=".13"/>`;

/** A water drop with its point at the top. */
function drop(x, y, s = 4) {
  return (
    `<path d="M${x},${r(y - s * 1.2)} C${r(x + s * 0.2)},${r(y - s * 0.7)} ${r(x + s)},${r(y - s * 0.1)} ${r(x + s)},${r(y + s * 0.5)} C${r(x + s)},${r(y + s * 1.1)} ${r(x + s * 0.5)},${r(y + s * 1.5)} ${x},${r(y + s * 1.5)} C${r(x - s * 0.5)},${r(y + s * 1.5)} ${r(x - s)},${r(y + s * 1.1)} ${r(x - s)},${r(y + s * 0.5)} C${r(x - s)},${r(y - s * 0.1)} ${r(x - s * 0.2)},${r(y - s * 0.7)} ${x},${r(y - s * 1.2)}Z" fill="url(#water)"/>` +
    `<path d="M${r(x - s * 0.45)},${r(y + s * 0.2)} C${r(x - s * 0.5)},${r(y + s * 0.7)} ${r(x - s * 0.2)},${r(y + s * 1)} ${r(x + s * 0.1)},${r(y + s * 1.05)}" fill="none" stroke="#FFFFFF" stroke-opacity=".7" stroke-width="${r(s * 0.2)}" stroke-linecap="round"/>`
  );
}

const WATER = grad('water', [[0, '#8EC9F5'], [1, '#3E8EDE']], 0.2, 0, 0.8, 1);
const SKIN = '#F1C6A0';
const SKIN_SHADE = '#E0AE86';

// --- Objects ---------------------------------------------------------------------------
const objects = {
  quran() {
    return {
      defs: grad('cover', [[0, '#2E8F73'], [1, '#17604D']], 0, 0, 1, 1) + grad('gold', [[0, '#FFE08A'], [1, '#E5A82B']]),
      body:
        shadow(52, 90, 30, 4) +
        `<path d="M30,17 L79,19 L79,87 L30,85Z" fill="#FBF3DE"/>` +
        `<path d="M32,20 L79,22 M32,25 L79,27 M32,30 L79,32 M32,35 L79,37" stroke="#E4D6B2" stroke-width=".7" fill="none"/>` +
        `<path d="M26,12 L70,12 Q74,12 74,16 L74,80 Q74,84 70,84 L26,84Z" fill="url(#cover)"/>` +
        `<path d="M26,12 L34,12 L34,84 L26,84Z" fill="#0F4A3B"/>` +
        `<rect x="38" y="17" width="31" height="62" rx="3" fill="none" stroke="url(#gold)" stroke-width="1.4"/>` +
        `<path d="M43,70 L43,47 C43,38 49,33 53.5,26 C58,33 64,38 64,47 L64,70Z" fill="none" stroke="url(#gold)" stroke-width="1.6" stroke-linejoin="round"/>` +
        `<path d="M48,70 L48,50 C48,44 51,41 53.5,37 C56,41 59,44 59,50 L59,70Z" fill="url(#gold)" opacity=".28"/>` +
        `<circle cx="53.5" cy="55" r="2.1" fill="url(#gold)"/>` +
        `<circle cx="41" cy="20" r="1" fill="url(#gold)"/><circle cx="66" cy="20" r="1" fill="url(#gold)"/><circle cx="41" cy="76" r="1" fill="url(#gold)"/><circle cx="66" cy="76" r="1" fill="url(#gold)"/>`,
    };
  },

  'prayer-mat'() {
    const fringe = [...Array(11)].map((_, i) => `M${r(30 + i * 4)},18 V22 M${r(15 + i * 7)},82 V87`).join(' ');
    return {
      defs: grad('rug', [[0, '#3AA394'], [1, '#1F6F66']]) + grad('rugLight', [[0, '#FFF6E0'], [1, '#EBD9AE']]),
      body:
        shadow(50, 90, 38, 4) +
        `<path d="${fringe}" stroke="#E9D9B0" stroke-width="1.1" stroke-linecap="round" fill="none"/>` +
        `<path d="M30,22 L70,22 L86,82 L14,82Z" fill="url(#rug)"/>` +
        `<path d="M33.5,26 L66.5,26 L80,78 L20,78Z" fill="none" stroke="#E9D9B0" stroke-width="1.4"/>` +
        `<path d="M37,34 L63,34 L72,72 L28,72Z" fill="none" stroke="#7CC9BD" stroke-width=".8"/>` +
        `<path d="M36,70 L38,51 C39,42 45,37 50,32 C55,37 61,42 62,51 L64,70Z" fill="url(#rugLight)" opacity=".92"/>` +
        `<path d="M42,68 L43.5,53 C44.5,47 47.5,43.5 50,40.5 C52.5,43.5 55.5,47 56.5,53 L58,68Z" fill="none" stroke="#1F6F66" stroke-width="1"/>` +
        `<path d="M50,47 l2,3 -2,3 -2,-3z" fill="#1F6F66"/>`,
    };
  },

  tasbeeh() {
    const beads = [];
    const count = 30;
    for (let i = 0; i < count; i++) {
      const a = (-Math.PI / 2 + 0.34) + (i / count) * (Math.PI * 2 - 0.68);
      const x = 50 + Math.cos(a) * 29;
      const y = 40 + Math.sin(a) * 29;
      const gold = i % 10 === 9;
      beads.push(
        `<circle cx="${r(x)}" cy="${r(y)}" r="${gold ? 3.3 : 3.8}" fill="${gold ? 'url(#goldb)' : 'url(#bead)'}"/>` +
          `<circle cx="${r(x - 1)}" cy="${r(y - 1.1)}" r="1" fill="#FFFFFF" opacity=".55"/>`,
      );
    }
    return {
      defs:
        `<radialGradient id="bead" cx=".35" cy=".3"><stop offset="0" stop-color="#4FB89C"/><stop offset="1" stop-color="#17604D"/></radialGradient>` +
        `<radialGradient id="goldb" cx=".35" cy=".3"><stop offset="0" stop-color="#FFE08A"/><stop offset="1" stop-color="#D9971E"/></radialGradient>` +
        grad('tassel', [[0, '#E5A82B'], [1, '#B97A12']]),
      body:
        shadow(50, 92, 20, 3) +
        `<circle cx="50" cy="40" r="29" fill="none" stroke="#7A6A55" stroke-width=".7"/>` +
        beads.join('') +
        `<circle cx="50" cy="72" r="4.8" fill="url(#goldb)"/>` +
        `<path d="M50,76 L45,92 L55,92Z" fill="url(#tassel)"/>` +
        `<path d="M47,80 L45.6,92 M50,80 L50,92 M53,80 L54.4,92" stroke="#FFE08A" stroke-width=".5" opacity=".7" fill="none"/>` +
        `<path d="M45.2,68.8 C46,70.5 46.5,71.2 47.2,72" stroke="#7A6A55" stroke-width=".6" fill="none"/>`,
    };
  },

  kaaba() {
    return {
      defs:
        grad('kl', [[0, '#3B3A4A'], [1, '#22212D']]) +
        grad('kr', [[0, '#2A2935'], [1, '#17161F']]) +
        grad('kt', [[0, '#4A4958'], [1, '#34333F']]) +
        grad('kg', [[0, '#FFE08A'], [1, '#D9971E']], 0, 0, 1, 0),
      body:
        `<ellipse cx="50" cy="86" rx="40" ry="7" fill="#EAD9B4"/>` +
        shadow(52, 88, 32, 3) +
        `<path d="M16,34 L54,42 L54,86 L16,78Z" fill="url(#kl)"/>` +
        `<path d="M54,42 L86,34 L86,78 L54,86Z" fill="url(#kr)"/>` +
        `<path d="M16,34 L49,25 L86,34 L54,42Z" fill="url(#kt)"/>` +
        `<path d="M16,47 L54,55 L54,61 L16,53Z" fill="url(#kg)"/>` +
        `<path d="M54,55 L86,47 L86,53 L54,61Z" fill="url(#kg)" opacity=".92"/>` +
        `<path d="M20,50 L52,57 M58,57 L83,50" stroke="#8A5A0C" stroke-width=".5" opacity=".6" fill="none"/>` +
        `<path d="M62,82 L62,67 C62,63 67,61 70,60.5 L74,60 L74,76 C71,77 66,80 62,82Z" fill="url(#kg)"/>` +
        `<path d="M64.5,78 L64.5,68.5 C64.5,66 68,64.5 71.5,64" stroke="#8A5A0C" stroke-width=".6" fill="none"/>`,
    };
  },

  'masjid-nabawi'() {
    const arches = [32, 42, 58, 68].map((x) => `<path d="M${x - 2.2},82 V74 C${x - 2.2},71 ${x + 2.2},71 ${x + 2.2},74 V82Z" fill="#B9A67A" opacity=".75"/>`).join('');
    const minaret = (x) =>
      `<path d="M${x - 2.6},82 L${x - 2.1},36 L${x + 2.1},36 L${x + 2.6},82Z" fill="url(#wall)"/>` +
      `<path d="M${x - 3.6},44 H${x + 3.6} V46 H${x - 3.6}Z M${x - 3.6},58 H${x + 3.6} V60 H${x - 3.6}Z" fill="#CDB98C"/>` +
      `<path d="M${x - 3},36 L${x},22 L${x + 3},36Z" fill="url(#dome)"/>` +
      `<path d="M${x},22 V17" stroke="url(#gold)" stroke-width="1" stroke-linecap="round"/><circle cx="${x}" cy="16.5" r="1.2" fill="url(#gold)"/>`;
    return {
      defs:
        grad('wall', [[0, '#FBF2DC'], [1, '#E7D6AE']], 0, 0, 1, 0) +
        grad('dome', [[0, '#4DB583'], [1, '#1F7A55']]) +
        grad('gold', [[0, '#FFE08A'], [1, '#D9971E']]),
      body:
        `<ellipse cx="50" cy="86" rx="42" ry="6" fill="#EAD9B4"/>` +
        minaret(16) + minaret(84) +
        `<path d="M24,82 V62 H76 V82Z" fill="url(#wall)"/>` +
        `<path d="M24,62 H76" stroke="#CDB98C" stroke-width="1.2"/>` +
        `<path d="M40,62 C40,44 60,44 60,62Z" fill="url(#dome)"/>` +
        `<path d="M44,54 C45,49 48,47 51,47" stroke="#BFEBD3" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".8"/>` +
        `<path d="M50,47 V40" stroke="url(#gold)" stroke-width="1.2" stroke-linecap="round"/><circle cx="50" cy="39" r="1.6" fill="url(#gold)"/>` +
        `<path d="M27,62 C27,54 35,54 35,62Z M65,62 C65,54 73,54 73,62Z" fill="url(#dome)"/>` +
        arches +
        `<path d="M46,82 V72 C46,68 54,68 54,72 V82Z" fill="#B9A67A"/>`,
    };
  },

  dates() {
    const date = (cx, cy, rot, seed) =>
      `<g transform="rotate(${rot} ${cx} ${cy})">` +
      `<path d="${blob(cx, cy, 8.5, 13, seed, { n: 10, jitter: 0.03 })}" fill="url(#dateG)"/>` +
      `<path d="M${cx - 4.6},${cy - 6} C${cx - 5.4},${cy - 1} ${cx - 4.8},${cy + 4} ${cx - 3},${cy + 7.5}" stroke="#C98A5B" stroke-width="1.4" stroke-linecap="round" fill="none" opacity=".75"/>` +
      `<path d="M${cx - 3.2},${cy - 11.6} C${cx - 1},${cy - 14.6} ${cx + 2},${cy - 14.6} ${cx + 3.4},${cy - 11.4} C${cx + 1},${cy - 11.8} ${cx - 1},${cy - 11.8} ${cx - 3.2},${cy - 11.6}Z" fill="#3E2415"/>` +
      `<path d="M${cx},${cy - 14} L${cx + 1.4},${cy - 18.2}" stroke="#3E2415" stroke-width="1.2" stroke-linecap="round"/>` +
      `</g>`;
    const frond = [...Array(9)]
      .map((_, i) => {
        const t = i / 8;
        const x = 12 + t * 66;
        const y = 66 - Math.sin(t * Math.PI) * 14;
        return `<path d="M${r(x)},${r(y)} q-3,-9 -8,-12 q7,2 8,12 M${r(x)},${r(y)} q-3,8 -9,10 q8,-1 9,-10" fill="#5DB36E"/>`;
      })
      .join('');
    return {
      defs: grad('dateG', [[0, '#9A5F36'], [1, '#4A2A17']], 0.2, 0, 0.8, 1) + grad('frond', [[0, '#6CC17B'], [1, '#2F8F55']]),
      body:
        shadow(50, 90, 36, 4) +
        `<path d="M10,70 C28,50 62,48 90,66" stroke="#3C8F58" stroke-width="2.4" fill="none" stroke-linecap="round"/>` +
        frond +
        date(34, 62, -22, 3) + date(62, 60, 24, 4) + date(48, 74, 3, 5),
    };
  },
};

// --- Wudu steps ------------------------------------------------------------------------
function head(cx = 50, cy = 44) {
  return (
    `<path d="M${cx - 24},100 C${cx - 24},78 ${cx - 12},70 ${cx},70 C${cx + 12},70 ${cx + 24},78 ${cx + 24},100Z" fill="#6AA7E0"/>` +
    `<path d="M${cx - 5},62 V72 C${cx - 5},75 ${cx + 5},75 ${cx + 5},72 V62Z" fill="${SKIN_SHADE}"/>` +
    `<path d="${blob(cx - 21.5, cy + 2, 3.4, 5, 7, { n: 7 })}" fill="${SKIN_SHADE}"/><path d="${blob(cx + 21.5, cy + 2, 3.4, 5, 8, { n: 7 })}" fill="${SKIN_SHADE}"/>` +
    `<path d="${blob(cx, cy, 20, 23, 9, { n: 12, jitter: 0.012 })}" fill="${SKIN}"/>` +
    `<path d="M${cx - 21},${cy - 6} C${cx - 22},${cy - 24} ${cx - 8},${cy - 28} ${cx + 4},${cy - 27} C${cx + 16},${cy - 26} ${cx + 22},${cy - 18} ${cx + 21},${cy - 6} C${cx + 14},${cy - 16} ${cx - 10},${cy - 18} ${cx - 21},${cy - 6}Z" fill="#6B4A31"/>`
  );
}

function hand(x, y, scale = 1, rot = 0) {
  // A cartoon open hand, palm up, wrist at the bottom.
  return (
    `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">` +
    `<path d="M-9,14 C-12,6 -12,-2 -11,-12 C-11,-15 -7,-15 -7,-12 L-7,-4 L-7,-17 C-7,-20 -3,-20 -3,-17 L-3,-5 L-3,-19 C-3,-22 1,-22 1,-19 L1,-5 L1,-16 C1,-19 5,-19 5,-16 L5,-2 C8,-5 11,-7 12,-4 C13,-1 9,5 7,9 C6,12 5,14 4,16 L-9,16Z" fill="${SKIN}" stroke="${SKIN_SHADE}" stroke-width=".8" stroke-linejoin="round"/>` +
    `</g>`
  );
}

const wudu = {
  1() {
    return {
      defs: grad('heart', [[0, '#C7B1EE'], [1, '#8F72D2']]),
      body:
        shadow(50, 88, 22, 3) +
        `<path d="M50,82 C26,64 14,50 14,36 C14,24 23,17 33,17 C40,17 46,21 50,28 C54,21 60,17 67,17 C77,17 86,24 86,36 C86,50 74,64 50,82Z" fill="url(#heart)"/>` +
        `<path d="M24,32 C24,27 28,24 33,24" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".6"/>` +
        `<path d="M50,36 L52,42 L58,44 L52,46 L50,52 L48,46 L42,44 L48,42Z" fill="#FFC83D"/>` +
        `<path d="M78,12 L79.5,16 L83.5,17.5 L79.5,19 L78,23 L76.5,19 L72.5,17.5 L76.5,16Z" fill="#FFC83D"/>`,
    };
  },
  2() {
    return {
      defs: WATER + grad('jug', [[0, '#4FB89C'], [1, '#1F7A62']], 0, 0, 1, 0),
      body:
        shadow(50, 92, 28, 3) +
        `<g transform="rotate(-28 30 30)"><path d="M18,14 C14,24 14,40 22,48 L42,48 C50,40 50,24 46,14Z" fill="url(#jug)"/><path d="M46,18 C54,18 56,28 48,34" stroke="#1F7A62" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M18,14 H46" stroke="#17604D" stroke-width="2.4" stroke-linecap="round"/><path d="M14,16 C10,16 8,20 12,23" stroke="#17604D" stroke-width="2" fill="none" stroke-linecap="round"/></g>` +
        drop(30, 56, 3) + drop(36, 66, 3.4) + drop(31, 74, 2.8) +
        hand(38, 82, 1.35, -10) + hand(62, 82, 1.35, 10) +
        drop(70, 56, 2.6) + drop(76, 66, 2.2),
    };
  },
  3() {
    return {
      defs: WATER + grad('cup', [[0, '#EAF4FF'], [1, '#BFD9F2']], 0, 0, 1, 0),
      body:
        head(42, 40) +
        `<path d="M62,64 L66,92 H84 L88,64Z" fill="url(#cup)" stroke="#9CC3E8" stroke-width="1"/>` +
        `<path d="M64,70 H86 L84.6,90 H65.6Z" fill="url(#water)" opacity=".85"/>` +
        drop(36, 54, 3) + drop(46, 58, 3.4) + drop(41, 64, 2.6) +
        `<path d="M30,52 C28,57 30,62 34,64 M54,52 C56,57 54,62 50,64" stroke="#3E8EDE" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/>`,
    };
  },
  4() {
    return {
      defs: WATER,
      body:
        head(50, 44) +
        drop(46, 50, 3) + drop(54, 52, 3) + drop(50, 58, 2.6) +
        `<path d="M70,44 C78,42 84,46 80,52 C77,56 72,54 74,51 M30,44 C22,42 16,46 20,52 C23,56 28,54 26,51" stroke="#3E8EDE" stroke-width="1.8" fill="none" stroke-linecap="round"/>` +
        `<path d="M64,66 L72,62 L68,70Z M36,66 L28,62 L32,70Z" fill="#3E8EDE"/>`,
    };
  },
  5() {
    return {
      defs: WATER,
      body:
        head(50, 38) +
        drop(40, 36, 3) + drop(50, 30, 3.2) + drop(60, 36, 3) + drop(45, 46, 2.8) + drop(56, 47, 2.8) +
        hand(36, 84, 1.3, -18) + hand(64, 84, 1.3, 18) +
        drop(50, 66, 2.6),
    };
  },
  6() {
    const arm = (y, flip) =>
      `<g transform="${flip ? 'translate(100 0) scale(-1 1)' : ''}">` +
      `<path d="M14,${y} C14,${y - 7} 24,${y - 8} 40,${y - 7} C58,${y - 6} 70,${y - 5} 86,${y - 4} C94,${y - 3} 94,${y + 6} 86,${y + 7} C70,${y + 8} 58,${y + 8} 40,${y + 8} C24,${y + 8} 14,${y + 8} 14,${y}Z" fill="${SKIN}" stroke="${SKIN_SHADE}" stroke-width=".8"/>` +
      `<path d="M14,${y - 7} C8,${y - 6} 6,${y + 6} 14,${y + 8}" fill="${SKIN_SHADE}"/>` +
      `</g>`;
    return {
      defs: WATER,
      body:
        arm(32, false) + arm(66, true) +
        drop(34, 18, 2.6) + drop(52, 16, 2.6) + drop(70, 20, 2.6) +
        drop(30, 52, 2.6) + drop(50, 50, 2.6) + drop(70, 54, 2.6) +
        `<path d="M16,44 V52 M16,48 L10,48" stroke="#3E8EDE" stroke-width="1.8" stroke-linecap="round" fill="none"/>` +
        `<path d="M12,90 L8,86 M12,90 L8,94" stroke="#3E8EDE" stroke-width="0" fill="none"/>`,
    };
  },
  7() {
    return {
      defs: WATER,
      body:
        head(50, 48) +
        hand(50, 14, 1.2, 180) +
        `<path d="M32,24 C40,18 60,18 68,24 M30,31 C40,25 60,25 70,31" stroke="#3E8EDE" stroke-width="1.8" fill="none" stroke-linecap="round"/>` +
        `<path d="M26,48 C22,52 22,60 27,62 M74,48 C78,52 78,60 73,62" stroke="#3E8EDE" stroke-width="2.2" fill="none" stroke-linecap="round"/>` +
        drop(20, 66, 2.4) + drop(80, 66, 2.4),
    };
  },
  8() {
    const foot = (x, flip) =>
      `<g transform="translate(${x} 0)${flip ? ' scale(-1 1)' : ''}">` +
      `<path d="M0,22 C-2,34 -2,50 0,64 C2,76 4,82 2,88 C0,94 10,96 16,94 C24,92 26,82 22,72 C20,66 20,50 22,38 C24,26 22,14 12,14 C4,14 1,16 0,22Z" fill="${SKIN}" stroke="${SKIN_SHADE}" stroke-width=".8"/>` +
      `<path d="M17,96 C17,99 15,100 13,100 C11,100 9,98 10,95 M12,96 C13,99 12,101 10,101" fill="none"/>` +
      `<path d="M3,94 q2.4,5 5.6,3 q-1,-4 -5.6,-3 M9,95.6 q2.4,5 5.4,2.6 q-1,-4 -5.4,-2.6 M15,95 q2.4,4 5.2,1.8 q-1,-3.8 -5.2,-1.8" fill="${SKIN}" stroke="${SKIN_SHADE}" stroke-width=".6"/>` +
      `</g>`;
    return {
      defs: WATER,
      body:
        foot(24, false).replaceAll(' ', ' ') + foot(76, true) +
        drop(18, 10, 2.6) + drop(34, 6, 2.6) + drop(66, 6, 2.6) + drop(82, 10, 2.6) +
        `<path d="M10,30 H40 M60,30 H90" stroke="#3E8EDE" stroke-width="1.4" stroke-dasharray="3 3" fill="none"/>`,
    };
  },
};

const cards = {
  learn() {
    return {
      defs:
        grad('c1', [[0, '#BDA8EE'], [1, '#9378D6']]) +
        grad('c2', [[0, '#8EC9F5'], [1, '#4F9AE0']]) +
        grad('c3', [[0, '#7FD0B3'], [1, '#2E9477']]) +
        grad('gold', [[0, '#FFE08A'], [1, '#E5A82B']]),
      body:
        shadow(50, 90, 34, 4) +
        `<g transform="rotate(-14 34 60)"><rect x="14" y="30" width="40" height="52" rx="7" fill="url(#c1)"/><path d="M34,48 l3,6 6,1 -4.6,4.2 1.4,6.4 -5.8,-3.4 -5.8,3.4 1.4,-6.4 -4.6,-4.2 6,-1z" fill="#FFFFFF" opacity=".85"/></g>` +
        `<g transform="rotate(12 66 58)"><rect x="46" y="28" width="40" height="52" rx="7" fill="url(#c2)"/><path d="M70,44 C62,46 60,60 70,64 C64,62 61,52 66,47 C67,45.5 68.5,44.5 70,44Z" fill="#FFFFFF" opacity=".9"/></g>` +
        `<rect x="30" y="18" width="40" height="56" rx="7" fill="url(#c3)" stroke="#FFFFFF" stroke-width="1.6"/>` +
        `<path d="M50,32 C42,36 40,48 50,56 C60,48 58,36 50,32Z" fill="#FFFFFF" opacity=".9"/><path d="M50,56 V64" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity=".9"/>` +
        `<path d="M80,14 L82,19 L87,21 L82,23 L80,28 L78,23 L73,21 L78,19Z" fill="url(#gold)"/>`,
    };
  },
};

// --- Render ----------------------------------------------------------------------------
function svgFor({ defs, body }, px) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${px}" height="${px}"><defs>${defs ?? ''}${WATER}</defs>${body}</svg>`;
}

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<body></body>');

async function render(svg, px, type = 'image/webp') {
  const dataUrl = await page.evaluate(
    async ({ svg, px, type }) => {
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = px;
      canvas.height = px;
      canvas.getContext('2d').drawImage(img, 0, 0, px, px);
      return canvas.toDataURL(type, 0.9);
    },
    { svg, px, type },
  );
  return Buffer.from(dataUrl.split(',')[1], 'base64');
}

function save(relative, buffer) {
  const target = path.join(ROOT, relative);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, buffer);
  console.log(relative.padEnd(58), String(buffer.length).padStart(6), 'bytes');
}

const PX = 320;
for (const [name, make] of Object.entries(objects)) {
  save(`src/assets/images/learn/objects/${name}.webp`, await render(svgFor(make(), PX), PX));
}
for (const [step, make] of Object.entries(wudu)) {
  save(`src/assets/images/learn/wudu/step-${step}.webp`, await render(svgFor(make(), PX), PX));
}
save('src/assets/images/learn/learn-cards.webp', await render(svgFor(cards.learn(), PX), PX));

// Tab bar icons: black shapes on transparency. The system colours them.
const star = `<path d="M12,2.6 L14.9,8.7 L21.5,9.6 L16.7,14.2 L17.9,20.8 L12,17.6 L6.1,20.8 L7.3,14.2 L2.5,9.6 L9.1,8.7Z" fill="#000" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/>`;
const lock = `<path d="M7,10 V7.5 C7,4.7 9.2,2.8 12,2.8 C14.8,2.8 17,4.7 17,7.5 V10" fill="none" stroke="#000" stroke-width="2.2" stroke-linecap="round"/><rect x="4.5" y="10" width="15" height="11" rx="3" fill="#000"/><circle cx="12" cy="15" r="1.7" fill="#FFF"/><path d="M12,16 V18.2" stroke="#FFF" stroke-width="1.6" stroke-linecap="round"/>`;
for (const [name, glyph] of [['achievements', star], ['parent', lock]]) {
  for (const [suffix, size] of [['', 24], ['@2x', 48], ['@3x', 72]]) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="${size}" height="${size}">${glyph}</svg>`;
    save(`assets/images/tabIcons/${name}${suffix}.png`, await render(svg, size, 'image/png'));
  }
}
await browser.close();
