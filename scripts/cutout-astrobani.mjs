// Lifts the supplied Astrobani artwork off its white background (flood fill
// from the edges, so white details inside the outline stay), keeping every
// original pixel of the character.   node scripts/cutout-astrobani.mjs
import sharp from "sharp";

const DIR = "public/images/moonlight";

async function cut(name) {
  const { data, info } = await sharp(`${DIR}/${name}.webp`)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const white = (i) => {
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2];
    return (
      Math.min(r, g, b) > 232 && Math.max(r, g, b) - Math.min(r, g, b) < 18
    );
  };
  const bg = new Uint8Array(W * H);
  const queue = [];
  for (let x = 0; x < W; x++) queue.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) queue.push(y * W, y * W + W - 1);
  while (queue.length) {
    const p = queue.pop();
    if (bg[p] || !white(p * 4)) continue;
    bg[p] = 1;
    const x = p % W,
      y = (p / W) | 0;
    if (x > 0) queue.push(p - 1);
    if (x < W - 1) queue.push(p + 1);
    if (y > 0) queue.push(p - W);
    if (y < H - 1) queue.push(p + W);
  }
  for (let p = 0; p < W * H; p++) {
    const i = p * 4;
    if (bg[p]) {
      data[i + 3] = 0;
      continue;
    }
    // soften the first ring of pixels next to the removed background
    const x = p % W,
      y = (p / W) | 0;
    const edge =
      (x > 0 && bg[p - 1]) ||
      (x < W - 1 && bg[p + 1]) ||
      (y > 0 && bg[p - W]) ||
      (y < H - 1 && bg[p + W]);
    if (edge) {
      const m = Math.min(data[i], data[i + 1], data[i + 2]);
      const a = Math.max(0.35, Math.min(1, (255 - m) / 70));
      data[i + 3] = Math.round(a * 255);
      for (let c = 0; c < 3; c++)
        data[i + c] = Math.max(
          0,
          Math.min(255, (data[i + c] - 255 * (1 - a)) / a),
        );
    }
  }
  const out = await sharp(data, { raw: { width: W, height: H, channels: 4 } })
    .trim({ threshold: 1 })
    .webp({ quality: 88, alphaQuality: 90 })
    .toFile(`${DIR}/${name}-cut.webp`);
  console.log(name, out.width, out.height, out.size);
}

await Promise.all(
  ["astrobani-hello", "astrobani-love", "astrobani-wonder"].map(cut),
);
