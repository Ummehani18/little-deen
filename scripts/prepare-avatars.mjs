/**
 * Cuts the two profile avatars out of the supplied illustration.
 *
 *   node scripts/prepare-avatars.mjs "<path to Faceless Muslim Children with Books.png>"
 *
 * The picture holds two round portraits side by side on a near-white background. The script
 * finds each circle, crops it tightly, scales it to 360 px and writes it as a WebP with a
 * transparent area outside the circle. Colours, proportions and details are not changed.
 *
 * Output: src/assets/images/brand/avatars/boy.webp and girl.webp
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const source = process.argv[2];
if (!source) {
  console.error('Usage: node scripts/prepare-avatars.mjs <path to the avatar illustration>');
  process.exit(1);
}

const OUT = fileURLToPath(new URL('../src/assets/images/brand/avatars/', import.meta.url));
const SIZE = 360;
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<body></body>');

const results = await page.evaluate(
  async ({ dataUrl, size }) => {
    const img = new Image();
    img.src = dataUrl;
    await img.decode();
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const { data } = ctx.getImageData(0, 0, w, h);

    // The page background is almost white. Anything clearly different belongs to a circle.
    const bg = [data[0], data[1], data[2]];
    const differs = (i) =>
      Math.abs(data[i] - bg[0]) > 14 || Math.abs(data[i + 1] - bg[1]) > 14 || Math.abs(data[i + 2] - bg[2]) > 14;

    const bounds = (x0, x1) => {
      let minX = w, maxX = 0, minY = h, maxY = 0;
      for (let y = 0; y < h; y++) {
        for (let x = x0; x < x1; x++) {
          if (differs((y * w + x) * 4)) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      return { minX, maxX, minY, maxY };
    };

    // Find the empty column between the two circles to split them.
    let gapStart = Math.floor(w / 2);
    let best = Infinity;
    for (let x = Math.floor(w * 0.4); x < Math.floor(w * 0.6); x++) {
      let count = 0;
      for (let y = 0; y < h; y += 2) if (differs((y * w + x) * 4)) count++;
      if (count < best) {
        best = count;
        gapStart = x;
      }
    }

    const crop = (box) => {
      const bw = box.maxX - box.minX + 1;
      const bh = box.maxY - box.minY + 1;
      const side = Math.max(bw, bh);
      const cx = box.minX + bw / 2;
      const cy = box.minY + bh / 2;
      const out = document.createElement('canvas');
      out.width = size;
      out.height = size;
      const octx = out.getContext('2d');
      octx.imageSmoothingQuality = 'high';
      octx.save();
      octx.beginPath();
      octx.arc(size / 2, size / 2, size / 2 - 0.5, 0, Math.PI * 2);
      octx.clip();
      octx.drawImage(img, cx - side / 2, cy - side / 2, side, side, 0, 0, size, size);
      octx.restore();
      return { dataUrl: out.toDataURL('image/webp', 0.92), box: { ...box, side } };
    };

    return { w, h, gapStart, boy: crop(bounds(0, gapStart)), girl: crop(bounds(gapStart, w)) };
  },
  { dataUrl: 'data:image/png;base64,' + readFileSync(source).toString('base64'), size: SIZE },
);

for (const name of ['boy', 'girl']) {
  const buffer = Buffer.from(results[name].dataUrl.split(',')[1], 'base64');
  writeFileSync(path.join(OUT, `${name}.webp`), buffer);
  console.log(name.padEnd(5), `${buffer.length} bytes`, JSON.stringify(results[name].box));
}
console.log(`source ${results.w}x${results.h}, split at x=${results.gapStart}`);
await browser.close();
