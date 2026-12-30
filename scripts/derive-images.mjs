/**
 * Smaller copies of the site's own pictures, for phones and small frames.
 *
 *   npm run derive
 *
 * Nothing new is drawn or generated: each output is the same picture at a
 * smaller width, written next to its source as <name>-<width>.webp. Pages
 * list them in srcSet beside the original, so every screen downloads the
 * smallest file that still looks sharp.
 */
import { statSync } from "node:fs";
import { join, parse } from "node:path";
import sharp from "sharp";

const DIR = "public/images/moonlight";
/** [source file, widths] */
const JOBS = [
  // the three opening portals
  ["museum.jpg", [640, 960]],
  ["garden-day.webp", [640, 960]],
  ["rainbow-night.webp", [640]],
  // Hobbit House through the day
  ["hobbit-day.webp", [640, 1000]],
  ["hobbit-night.webp", [640]],
  // Garden Highlights, painted and lit
  ["moon-illustration.webp", [640]],
  ["moon-night.webp", [640]],
  ["maze-illustration.webp", [640]],
  ["maze-night.webp", [640]],
  ["whale-illustration.webp", [640]],
  ["whale-night.webp", [640]],
  // Plan Your Visit
  ["galaxy-night.webp", [640]],
];

const kb = (file) => (statSync(file).size / 1024).toFixed(0) + " KB";
for (const [file, widths] of JOBS) {
  const src = join(DIR, file);
  const { name } = parse(file);
  const meta = await sharp(src).metadata();
  for (const w of widths) {
    if (w >= meta.width) continue;
    const out = join(DIR, `${name}-${w}.webp`);
    await sharp(src)
      .resize({ width: w })
      .webp({ quality: 74, alphaQuality: 88, effort: 6 })
      .toFile(out);
    console.log(`${file} (${meta.width}w, ${kb(src)}) -> ${name}-${w}.webp ${kb(out)}`);
  }
}
