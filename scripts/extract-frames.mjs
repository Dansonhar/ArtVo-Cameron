/**
 * Turn the two scroll films into WebP frame sequences.
 *
 *   npm run frames
 *   npm run frames -- --valley path/to/valley.mp4 --moon path/to/moon.mp4
 *
 * valley  The painted highland valley going from day to night. The camera is
 *         locked off, so the sky is cut away with the painting's own outline
 *         (the site draws its sky, sun, moon and stars behind the ridges).
 *         Frames are the valley only: the painting's 1493x640 box.
 * moon    The push-in on the Golden Moon lighting concept. Full frames for
 *         wide screens, a centred 3:4 crop for tall ones.
 *
 * Needs ffmpeg on the PATH. This ffmpeg build has no WebP encoder, so frames
 * go ffmpeg -> PNG -> sharp. Output: public/media/seq/** and the manifest the
 * player reads, src/film/sequences.json.
 */
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import sharp from "sharp";

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : fallback;
};
const SRC = {
  valley: resolve(
    arg("valley", "design-assets/kling/out-valley/valley-day-night.mp4"),
  ),
  moon: resolve(
    arg("moon", "design-assets/kling/out-moon/golden-moon-push-in.mp4"),
  ),
};
for (const file of Object.values(SRC))
  if (!existsSync(file)) throw new Error("Missing source film: " + file);

const OUT = "public/media/seq";
const PAINTING = "public/images/moonlight/hero-mountains-day.webp";
const pad = (n) => String(n).padStart(3, "0");

function toPngs(film) {
  const dir = mkdtempSync(join(tmpdir(), "moonlight-frames-"));
  const run = spawnSync(
    "ffmpeg",
    [
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      film,
      "-start_number",
      "0",
      join(dir, "%03d.png"),
      "-y",
    ],
    { stdio: "inherit" },
  );
  if (run.error) throw run.error;
  if (run.status !== 0) throw new Error("FFmpeg failed on " + film);
  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".png"))
    .sort()
    .map((f) => join(dir, f));
  return { dir, files };
}

/** Every `step`th frame, always ending on the film's last frame. */
function pick(files, step) {
  const picked = files.filter((_, i) => i % step === 0);
  if (picked[picked.length - 1] !== files[files.length - 1])
    picked.push(files[files.length - 1]);
  return picked;
}

function fresh(dir) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
}

function weigh(dir) {
  const bytes = readdirSync(dir).reduce(
    (sum, f) => sum + statSync(join(dir, f)).size,
    0,
  );
  return `${(bytes / 1048576).toFixed(2)} MB`;
}

/* ------------------------------------------------------------------ valley */

/**
 * The painting's alpha at film size, pulled in by `shrink` px and feathered:
 * the film's ridge line sits a pixel or two inside the painting's, and what
 * is left outside is the film's own baked sky, which must not show.
 */
async function ridgeMatte(width, height, shrink = 4, feather = 1.2) {
  const alpha = await sharp(PAINTING)
    .resize(width, height, { kernel: "lanczos3" })
    .ensureAlpha()
    .extractChannel(3)
    .raw()
    .toBuffer();
  const pass = Buffer.alloc(alpha.length);
  const out = Buffer.alloc(alpha.length);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      let min = 255;
      for (let k = -shrink; k <= shrink; k++) {
        const v = alpha[y * width + Math.min(width - 1, Math.max(0, x + k))];
        if (v < min) min = v;
      }
      pass[y * width + x] = min;
    }
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      let min = 255;
      for (let k = -shrink; k <= shrink; k++) {
        const v = pass[Math.min(height - 1, Math.max(0, y + k)) * width + x];
        if (v < min) min = v;
      }
      out[y * width + x] = min;
    }
  const soft = await sharp(out, { raw: { width, height, channels: 1 } })
    .blur(feather)
    .toColourspace("b-w")
    .extractChannel(0)
    .raw()
    .toBuffer();
  if (soft.length !== width * height) throw new Error("Bad matte size");
  return soft;
}

async function valley() {
  const { dir, files } = toPngs(SRC.valley);
  const meta = await sharp(files[0]).metadata();
  const W = meta.width;
  const H = meta.height;
  // the painting sits at the bottom of the film frame, full width
  const paint = await sharp(PAINTING).metadata();
  const PH = Math.round((paint.height / paint.width) * W);
  const top = H - PH;
  const matte = await ridgeMatte(W, PH);

  const keyed = async (file) => {
    const rgb = await sharp(file)
      .extract({ left: 0, top, width: W, height: PH })
      .removeAlpha()
      .raw()
      .toBuffer();
    return sharp(rgb, { raw: { width: W, height: PH, channels: 3 } })
      .joinChannel(matte, { raw: { width: W, height: PH, channels: 1 } })
      .png()
      .toBuffer();
  };

  // wide screens: the whole valley
  const wide = { step: 2, width: 1600, quality: 55 };
  // phones show the middle of the valley, drawn larger: crop to it
  const tall = { step: 3, crop: 1000 / 1920, width: 760, quality: 55 };

  const sets = {};
  for (const [key, set] of [
    ["d", wide],
    ["m", tall],
  ]) {
    const out = join(OUT, "valley", key);
    fresh(out);
    const frames = pick(files, set.step);
    let size;
    for (const [i, file] of frames.entries()) {
      let img = sharp(await keyed(file));
      if (set.crop) {
        const cw = Math.round(W * set.crop);
        img = sharp(
          await img
            .extract({
              left: Math.round((W - cw) / 2),
              top: 0,
              width: cw,
              height: PH,
            })
            .png()
            .toBuffer(),
        );
      }
      const info = await img
        .resize({ width: set.width, kernel: "lanczos3" })
        .webp({ quality: set.quality, alphaQuality: 80, effort: 6 })
        .toFile(join(out, `${pad(i + 1)}.webp`));
      size = { w: info.width, h: info.height };
    }
    sets[key] = {
      dir: `media/seq/valley/${key}`,
      count: frames.length,
      ...size,
      // which part of the painting's box these frames cover (0..1 of width)
      cropX: set.crop ? (1 - set.crop) / 2 : 0,
      cropW: set.crop ?? 1,
    };
    console.log(`valley/${key}: ${frames.length} frames, ${weigh(out)}`);
  }
  rmSync(dir, { recursive: true, force: true });
  return sets;
}

/* -------------------------------------------------------------------- moon */

async function moon() {
  const { dir, files } = toPngs(SRC.moon);
  const meta = await sharp(files[0]).metadata();
  const W = meta.width;
  const H = meta.height;
  const wide = { step: 2, width: 1280, quality: 44 };
  // a centred 3:4 window keeps the moon and the two visitors in frame
  const tall = { step: 3, crop: (H * 3) / 4 / W, width: 720, quality: 46 };

  const sets = {};
  for (const [key, set] of [
    ["d", wide],
    ["m", tall],
  ]) {
    const out = join(OUT, "moon", key);
    fresh(out);
    const frames = pick(files, set.step);
    const cut = (file) => {
      const img = sharp(file).removeAlpha();
      if (!set.crop) return img;
      const cw = Math.round(W * set.crop);
      return img.extract({
        left: Math.round((W - cw) / 2),
        top: 0,
        width: cw,
        height: H,
      });
    };
    let size;
    for (const [i, file] of frames.entries()) {
      const info = await cut(file)
        .resize({ width: set.width, kernel: "lanczos3" })
        .webp({ quality: set.quality, effort: 6 })
        .toFile(join(out, `${pad(i + 1)}.webp`));
      size = { w: info.width, h: info.height };
    }
    // crisp stills for the first and last frame: placeholder, hold frame,
    // and what reduced-motion and data-saving visitors see instead
    for (const [name, file] of [
      ["first", frames[0]],
      ["last", frames[frames.length - 1]],
    ])
      await cut(file)
        .resize({ width: set.width, kernel: "lanczos3" })
        .webp({ quality: 80, effort: 6 })
        .toFile(join(OUT, "moon", `${name}-${key}.webp`));
    sets[key] = {
      dir: `media/seq/moon/${key}`,
      count: frames.length,
      ...size,
      first: `media/seq/moon/first-${key}.webp`,
      last: `media/seq/moon/last-${key}.webp`,
    };
    console.log(`moon/${key}: ${frames.length} frames, ${weigh(out)}`);
  }
  rmSync(dir, { recursive: true, force: true });
  return sets;
}

mkdirSync(OUT, { recursive: true });
const manifest = { valley: await valley(), moon: await moon() };
mkdirSync("src/film", { recursive: true });
writeFileSync(
  "src/film/sequences.json",
  JSON.stringify(manifest, null, 2) + "\n",
);
console.log("Wrote src/film/sequences.json");
