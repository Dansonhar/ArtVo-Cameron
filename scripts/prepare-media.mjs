import { spawnSync } from "node:child_process";
import { mkdirSync, existsSync } from "node:fs";
import { resolve, join } from "node:path";
const source = process.argv[2];
if (!source) throw new Error("Usage: npm run media -- /path/to/source-videos");
const lighting = join(
  resolve(source),
  "Moonlight Garden Lighting Design Concept Proposal-20260620.mp4",
);
const construction = join(
  resolve(source),
  "ARMANI CAMERON - VIDEO 4 (Artvo Agropark)- 26.09.02.mp4",
);
const christmas = join(resolve(source), "Christmas finallllll.mp4");
for (const file of [lighting, construction, christmas])
  if (!existsSync(file)) throw new Error("Missing source: " + file);
mkdirSync("public/images/moonlight", { recursive: true });
mkdirSync("public/media", { recursive: true });
function ff(args) {
  const result = spawnSync(
    "ffmpeg",
    ["-hide_banner", "-loglevel", "error", ...args, "-y"],
    { stdio: "inherit" },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error("FFmpeg failed");
}
for (const [time, name] of [
  [12.52, "museum"],
  [25, "whale"],
  [37.52, "rainbow"],
  [62.52, "storybook"],
  [87.52, "pavilion"],
])
  ff([
    "-ss",
    String(time),
    "-i",
    lighting,
    "-frames:v",
    "1",
    "-q:v",
    "2",
    `public/images/moonlight/${name}.jpg`,
  ]);
ff([
  "-ss",
  "25",
  "-i",
  construction,
  "-frames:v",
  "1",
  "-vf",
  "scale=1280:-2",
  "-q:v",
  "3",
  "public/images/moonlight/making.jpg",
]);
ff([
  "-i",
  christmas,
  "-frames:v",
  "1",
  "-vf",
  "scale=540:-2",
  "-q:v",
  "3",
  "public/images/moonlight/christmas.jpg",
]);
for (const [input, start, duration, width, crf, name] of [
  [lighting, 25, 25, 1280, 27, "after-dark"],
  [construction, 25, 14, 960, 28, "the-making"],
  [christmas, 0, null, 540, 27, "christmas"],
])
  ff([
    "-ss",
    String(start),
    "-i",
    input,
    ...(duration ? ["-t", String(duration)] : []),
    "-vf",
    `scale=${width}:-2`,
    "-an",
    "-c:v",
    "libx264",
    "-crf",
    String(crf),
    "-preset",
    "fast",
    "-movflags",
    "+faststart",
    `public/media/${name}.mp4`,
  ]);
