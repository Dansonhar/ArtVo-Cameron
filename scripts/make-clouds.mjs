// Renders soft, lit cumulus clouds as transparent WebP images, so the cloud
// passage only ever moves pre-made pictures (no live blur filters).
//   node scripts/make-clouds.mjs
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const OUT = "public/images/moonlight/clouds";
mkdirSync(OUT, { recursive: true });

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeNoise(seed) {
  const r = rng(seed);
  const P = new Uint8Array(512);
  const p = [...Array(256).keys()].sort(() => r() - 0.5);
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  const V = Float32Array.from({ length: 256 }, () => r());
  const fade = (t) => t * t * (3 - 2 * t);
  const n = (x, y) => {
    const xi = Math.floor(x),
      yi = Math.floor(y);
    const xf = x - xi,
      yf = y - yi;
    const a = V[P[(P[xi & 255] + yi) & 255]];
    const b = V[P[(P[(xi + 1) & 255] + yi) & 255]];
    const c = V[P[(P[xi & 255] + yi + 1) & 255]];
    const d = V[P[(P[(xi + 1) & 255] + yi + 1) & 255]];
    const u = fade(xf),
      v = fade(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  return (x, y, oct = 5) => {
    let sum = 0,
      amp = 0.5,
      f = 1,
      norm = 0;
    for (let o = 0; o < oct; o++) {
      sum += amp * n(x * f, y * f);
      norm += amp;
      amp *= 0.5;
      f *= 2.03;
    }
    return sum / norm; // 0..1
  };
}

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function cloud({ name, W, H, seed, billows, rows }) {
  const r = rng(seed);
  const fbm = makeNoise(seed * 7 + 1);
  const base = H * 0.8;
  const spheres = [];
  // big billows along the base, then smaller towers, then cauliflower bumps
  for (let row = 0; row < rows; row++) {
    const count = Math.round(billows * (1.4 - row * 0.35));
    const spread = 0.84 - row * 0.2;
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const x = W * (0.5 + (t - 0.5) * spread + (r() - 0.5) * 0.05);
      const centre = 1 - Math.abs(t - 0.5) * 2;
      const rad = H * (0.13 + 0.12 * centre + r() * 0.06) * (1 - row * 0.15);
      const y = base - rad * (0.5 + row * 0.8) - centre * H * 0.07 * row;
      spheres.push({ x, y, r: rad });
    }
  }
  const big = spheres.length;
  for (let i = 0; i < big * 3; i++) {
    const s = spheres[Math.floor(r() * big)];
    const ang = -Math.PI * (0.1 + 0.8 * r());
    const rad = s.r * (0.28 + r() * 0.22);
    spheres.push({
      x: s.x + Math.cos(ang) * s.r * 0.78,
      y: s.y + Math.sin(ang) * s.r * 0.78,
      r: rad,
    });
  }
  // 1 · height field: smooth union of the billows, so they melt together
  const K = H * 0.035;
  const hf = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const wx = x + (fbm(x / 140, y / 140) - 0.5) * 90;
      const wy = y + (fbm(x / 140 + 13, y / 140 + 7) - 0.5) * 60;
      let sum = 0,
        mx = -1e9;
      for (const s of spheres) {
        const dx = wx - s.x,
          dy = wy - s.y;
        const d2 = s.r * s.r - dx * dx - dy * dy;
        const hh = d2 > 0 ? Math.sqrt(d2) : -Math.sqrt(-d2);
        if (hh > mx) mx = hh;
        if (hh > -K * 8) sum += Math.exp(hh / K);
      }
      let h = sum > 0 ? K * Math.log(sum) : mx;
      h += (fbm(x / 38, y / 38, 4) - 0.5) * H * 0.04;
      h += (fbm(x / 14, y / 14, 3) - 0.5) * H * 0.006;
      hf[y * W + x] = h;
    }
  }
  // 2 · light it from the surface it forms
  const Lv = [-0.42, -0.78, 0.48];
  const Lm = Math.hypot(...Lv);
  const L = Lv.map((c) => c / Lm);
  const px = Buffer.alloc(W * H * 4);
  const at = (x, y) =>
    hf[Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))];
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const h = hf[y * W + x];
      const detail = fbm(x / 30 + 5, y / 30, 3);
      let a = smooth(-12, H * 0.1, h);
      a *= smooth(base + 30, base - 40, y + (detail - 0.5) * 50);
      const wisp = smooth(-H * 0.08, 0, h) * 0.18 * fbm(x / 50 + 3, y / 50, 4);
      a = Math.max(a, wisp * smooth(base + 40, base - 80, y));
      if (a <= 0.004) continue;
      const gx = (at(x + 5, y) - at(x - 5, y)) / 10;
      const gy = (at(x, y + 5) - at(x, y - 5)) / 10;
      const nx = -gx,
        ny = -gy,
        nz = 1.3;
      const m = Math.hypot(nx, ny, nz);
      const ndl = Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2]) / m);
      const edge = 1 - smooth(0, H * 0.12, h); // thin edges glow a little
      let light = 0.5 + 0.55 * (ndl * 0.75 + 0.25) + 0.12 * edge;
      light *= 1 - 0.26 * smooth(base - H * 0.36, base, y); // shaded belly
      light = Math.min(1.05, Math.max(0.3, light));
      const shadow = [140, 152, 186],
        bright = [255, 255, 255];
      const k = smooth(0.3, 1, light);
      const i = (y * W + x) * 4;
      px[i] = Math.min(255, shadow[0] + (bright[0] - shadow[0]) * k);
      px[i + 1] = Math.min(255, shadow[1] + (bright[1] - shadow[1]) * k);
      px[i + 2] = Math.min(255, shadow[2] + (bright[2] - shadow[2]) * k + 5);
      px[i + 3] = Math.round(Math.min(1, a) * 255);
    }
  }
  return sharp(px, { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality: 78, alphaQuality: 80, effort: 5 })
    .toFile(`${OUT}/${name}.webp`)
    .then((info) => console.log(name, info.width, info.height, info.size));
}

await Promise.all([
  cloud({ name: "cloud-a", W: 1600, H: 640, seed: 11, billows: 7, rows: 3 }),
  cloud({ name: "cloud-b", W: 1400, H: 560, seed: 29, billows: 6, rows: 3 }),
  cloud({ name: "cloud-c", W: 1200, H: 520, seed: 47, billows: 5, rows: 2 }),
  cloud({ name: "cloud-d", W: 1000, H: 420, seed: 83, billows: 4, rows: 2 }),
]);
