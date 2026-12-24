/**
 * The living sky: a sun and a full moon that travel believable arcs,
 * with sky colour, clouds, stars and landscape light that follow them.
 *
 * Everything is driven by one MotionValue `t`, the time of day:
 *   0     sunrise (sun on the eastern horizon, left)
 *   0.42  late morning, sun high
 *   0.72  sunset (sun on the western horizon, right)
 *   0.68+ the full moon rises in the east as the sun sets, as a full moon does
 *   1     night, moon high
 *
 * Positions are written to CSS custom properties and read with container
 * units, so movement is a transform and never triggers layout.
 */
import { useId } from "react";
import { motion, useTransform } from "motion/react";
import type { MotionStyle, MotionValue } from "motion/react";
import { Cloud } from "./Decor";

/* ---------- Arcs ---------- */

/**
 * A point on the sky arc. `a` runs 0 (east horizon) → 1 (west horizon);
 * values outside that range sit below the horizon. The curve is a softened
 * superellipse: near the equator (Cameron Highlands is 4.5°N) the sun climbs
 * steeply after rising and crosses high overhead, so the path rises fast at
 * the edges and flattens across the top.
 */
export function arc(a: number, horizon = 70, rise = 56, spread = 46) {
  const th = a * Math.PI;
  const soft = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72;
  return {
    x: 50 - spread * soft(Math.cos(th)),
    y: horizon - rise * soft(Math.sin(th)),
  };
}
export const sunA = (t: number) => t / 0.72;
export const moonA = (t: number) => (t - 0.68) / 0.6;
/** How high a body is: 0 on the horizon, 1 overhead. */
const altitude = (a: number) => Math.max(0, Math.sin(a * Math.PI));

/* ---------- Palette through the day ---------- */

const TS = [0, 0.12, 0.42, 0.6, 0.68, 0.74, 0.8, 0.88, 1];
// prettier-ignore
const PALETTE: Record<string, string[]> = {
  //          sunrise    morning    noon       afternoon  golden     sunset     dusk       night      deep night
  "--sky-top": ["#8fb2e3", "#6fc0ff", "#55b4f7", "#62b0ee", "#7d97d8", "#4e4a9e", "#2a2170", "#151146", "#0c0a2b"],
  "--sky-mid": ["#f6c9b4", "#acdcff", "#9fd6ff", "#b3daf5", "#f4b8a0", "#d87a92", "#53338a", "#22195e", "#1a1450"],
  "--sky-low": ["#ffd49a", "#fff1da", "#e9f7ff", "#fff0cf", "#ffc77a", "#ff9c62", "#9a4d8a", "#33216f", "#2d1d6e"],
  "--cloud":   ["#ffe3d4", "#ffffff", "#ffffff", "#fffaf0", "#ffdcbf", "#f2a3a3", "#6d4c9c", "#3a2c86", "#33287a"],
  "--mist":    ["#fff1e6", "#ffffff", "#f4fbff", "#fff8ea", "#ffd9b8", "#f0a8a8", "#7a5cb0", "#3d2f8a", "#33287a"],
  // landscape: lit side / shaded side, so light comes from the sun's side
  "--far-l":   ["#e7d7b0", "#c9ecbd", "#b5e3b6", "#a6d6ae", "#9db6a8", "#7a6a9e", "#4a3f8a", "#332c7c", "#3a3484"],
  "--far-r":   ["#9cbfb4", "#a4d6ad", "#b5e3b6", "#c8e8b6", "#e3cf9e", "#c78f8e", "#5b4386", "#2c2675", "#2c2675"],
  "--mid-l":   ["#9fbf6e", "#7fcb7f", "#6fbf7c", "#5daa6e", "#4f8a62", "#45406e", "#2e2a6a", "#211d5e", "#28226a"],
  "--mid-r":   ["#4f9a63", "#5eae6f", "#6fbf7c", "#82c87a", "#a9b862", "#8a6a72", "#3a2e6e", "#1e1a5a", "#1e1a5a"],
  "--near-l":  ["#4c7d3c", "#3a8a4c", "#2f7d4a", "#286f42", "#21583a", "#2a2652", "#18153f", "#120f36", "#16133e"],
  "--near-r":  ["#22603a", "#2a7043", "#2f7d4a", "#3c8a4a", "#5d7a3a", "#4a3550", "#1c1745", "#120f36", "#120f36"],
};
// prettier-ignore
const LEVELS: Record<string, [number[], number[]]> = {
  "--stars":   [[0.74, 0.84, 1], [0, 0.65, 1]],
  "--lamps":   [[0.7, 0.8], [0, 1]],
  "--mist-o":  [[0, 0.12, 0.4, 0.6, 0.7, 0.8, 1], [0.85, 0.55, 0.18, 0.22, 0.5, 0.4, 0.28]],
  "--cloud-o": [[0, 0.7, 0.8, 1], [0.92, 0.95, 0.7, 0.5]],
  "--golden":  [[0.58, 0.69, 0.76, 0.82], [0, 0.55, 0.45, 0]],
  "--day-o":   [[0.73, 0.8], [1, 0]],
};

/** Every colour and level of the scene, as CSS variables for one element. */
export function useSkyVars(t: MotionValue<number>) {
  const style: Record<string, MotionValue<string> | MotionValue<number>> = {};
  for (const [k, colors] of Object.entries(PALETTE))
    style[k] = useTransform(t, TS, colors); // fixed key order: hooks are stable
  for (const [k, [i, o]] of Object.entries(LEVELS))
    style[k] = useTransform(t, i, o);

  const pos = (fn: (t: number) => number, axis: "x" | "y") =>
    useTransform(t, (v) => arc(fn(v))[axis].toFixed(2));
  style["--sun-x"] = pos(sunA, "x");
  style["--sun-y"] = pos(sunA, "y");
  style["--moon-x"] = pos(moonA, "x");
  style["--moon-y"] = pos(moonA, "y");
  // low sun: larger, warmer, with a wider glow (light through more air)
  style["--sun-low"] = useTransform(t, (v) =>
    (1 - altitude(sunA(v))).toFixed(3),
  );
  style["--sun-core"] = useTransform(
    t,
    [0, 0.12, 0.42, 0.6, 0.68, 0.74],
    ["#ffae63", "#ffe08a", "#fff6c8", "#ffe7a0", "#ffbe6a", "#ff8a4c"],
  );
  // horizon glow when the sun is near either horizon
  style["--hglow"] = useTransform(
    t,
    [-0.04, 0.02, 0.16, 0.58, 0.7, 0.77, 0.84],
    [0.55, 0.9, 0, 0, 0.85, 0.7, 0],
  );
  // bodies slip out of sight just below the horizon (behind the ridges)
  const below = (a: number) =>
    Math.min(1, Math.max(0, (Math.sin(a * Math.PI) + 0.06) / 0.06));
  style["--sun-o"] = useTransform(t, (v) => below(sunA(v)));
  style["--moon-o"] = useTransform(t, (v) =>
    v < 0.6 ? 0 : Math.min(below(moonA(v)), (v - 0.66) / 0.1),
  );
  return style as unknown as MotionStyle;
}

/* ---------- Sky pieces ---------- */

export function CelestialSky() {
  return (
    <div className="celestial" aria-hidden="true">
      <span className="cel-gradient" />
      <span className="cel-stars" />
      <span className="cel-stars cel-stars-2" />
      <span className="cel-hglow" />
      <span className="cel-body cel-moon">
        <span className="cel-halo" />
        <span className="cel-disc" />
      </span>
      <span className="cel-body cel-sun">
        <span className="cel-halo" />
        <span className="cel-disc" />
      </span>
    </div>
  );
}

/** Three cloud banks at different depths: far ones drift slowest. */
export function CloudBanks({ p }: { p: MotionValue<number> }) {
  const far = useTransform(p, [0, 1], ["0vw", "-5vw"]);
  const mid = useTransform(p, [0, 1], ["0vw", "-12vw"]);
  const near = useTransform(p, [0, 1], ["0vw", "-22vw"]);
  return (
    <div className="cel-clouds" aria-hidden="true">
      <motion.div className="cloud-bank cb-far" style={{ x: far }}>
        <Cloud className="drift" />
      </motion.div>
      <motion.div className="cloud-bank cb-mid" style={{ x: mid }}>
        <Cloud className="drift" />
      </motion.div>
      <motion.div className="cloud-bank cb-near" style={{ x: near }}>
        <Cloud className="drift" />
      </motion.div>
    </div>
  );
}

/* ---------- Highland landscape ---------- */

type Pt = [number, number];
/** A smooth curve through points (Catmull-Rom as cubic Béziers). */
function smooth(pts: Pt[]) {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [
      pts[i - 1] ?? pts[i],
      pts[i],
      pts[i + 1],
      pts[i + 2] ?? pts[i + 1],
    ];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1].toFixed(1)}`;
  }
  return d;
}
const sample = (f: (x: number) => number, step = 40): Pt[] =>
  Array.from({ length: 1440 / step + 1 }, (_, i) => [i * step, f(i * step)]);

// Misty highland ridges
const ridgeF = (x: number) =>
  150 +
  42 * Math.sin(x / 170) +
  24 * Math.sin(x / 67 + 1) +
  12 * Math.sin(x / 29 + 2);
const RIDGE = smooth(sample(ridgeF, 30)) + "V400H0Z";
// Rolling tea-estate hills, with planting rows that follow the contour
const teaF = (x: number) =>
  205 + 34 * Math.sin(x / 260 + 0.5) + 14 * Math.sin(x / 110);
const TEA = smooth(sample(teaF)) + "V400H0Z";
const TEA_ROWS = Array.from({ length: 7 }, (_, k) =>
  smooth(sample((x) => teaF(x) + 20 + k * 24 + 3 * Math.sin(x / 90 + k))),
);
// Garden edge: ground, cypress, ferns and lamp posts
const groundF = (x: number) =>
  318 + 12 * Math.sin(x / 150) + 6 * Math.sin(x / 47);
const GROUND = smooth(sample(groundF)) + "V400H0Z";
const TREES = [
  [60, 1.15],
  [120, 0.8],
  [1270, 1],
  [1340, 1.3],
  [1400, 0.85],
] as const;
const LAMPS = [250, 470, 720, 960, 1180];
const fern = (x: number, s: number, flip = 1) =>
  Array.from({ length: 7 }, (_, i) => {
    const ang = (-75 + i * 25) * (Math.PI / 180);
    const len = (70 - Math.abs(i - 3) * 9) * s;
    const ex = x + Math.sin(ang) * len * flip;
    const ey = groundF(x) - Math.cos(ang) * len;
    const cx = x + Math.sin(ang) * len * 0.3 * flip;
    const cy = ey - 14 * s;
    return `M${x} ${groundF(x) + 4}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  }).join("");

function Lit({ id, side }: { id: string; side: "far" | "mid" | "near" }) {
  return (
    <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" style={{ stopColor: `var(--${side}-l)` }} />
      <stop offset="1" style={{ stopColor: `var(--${side}-r)` }} />
    </linearGradient>
  );
}

/**
 * Three landscape planes. `p` pans them at different speeds (parallax):
 * distant ridges barely move, the garden edge moves most.
 */
export function HighlandLandscape({
  p,
  parallax,
}: {
  p: MotionValue<number>;
  parallax: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const farX = useTransform(p, [0, 1], ["0%", "-1.5%"]);
  const midX = useTransform(p, [0, 1], ["0%", "-3.5%"]);
  const nearX = useTransform(p, [0, 1], ["0%", "-7%"]);
  const nearY = useTransform(p, [0, 1], ["2%", "-2%"]);
  const svg = {
    viewBox: "0 0 1440 400",
    preserveAspectRatio: "none",
    focusable: false,
  } as const;
  return (
    <div className="highland" aria-hidden="true">
      <motion.div
        className="hl-layer hl-far"
        style={parallax ? { x: farX } : {}}
      >
        <svg {...svg}>
          <defs>
            <Lit id={`${uid}f`} side="far" />
          </defs>
          <path d={RIDGE} fill={`url(#${uid}f)`} />
        </svg>
      </motion.div>
      <span className="hl-mist" />
      <motion.div
        className="hl-layer hl-mid"
        style={parallax ? { x: midX } : {}}
      >
        <svg {...svg}>
          <defs>
            <Lit id={`${uid}m`} side="mid" />
          </defs>
          <path d={TEA} fill={`url(#${uid}m)`} />
          {TEA_ROWS.map((d, i) => (
            <path key={i} className="tea-row" d={d} />
          ))}
        </svg>
      </motion.div>
      <motion.div
        className="hl-layer hl-near"
        style={parallax ? { x: nearX, y: nearY } : {}}
      >
        <svg {...svg}>
          <defs>
            <Lit id={`${uid}n`} side="near" />
            <radialGradient id={`${uid}g`}>
              <stop offset="0" stopColor="#ffe7a6" stopOpacity="0.95" />
              <stop offset="0.35" stopColor="#ffc35a" stopOpacity="0.4" />
              <stop offset="1" stopColor="#ffb040" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g fill={`url(#${uid}n)`}>
            <path d={GROUND} />
            {TREES.map(([x, s]) => (
              <path
                key={x}
                d={`M${x} ${groundF(x) - 150 * s}C${x + 22 * s} ${groundF(x) - 90 * s} ${x + 30 * s} ${groundF(x) - 30 * s} ${x + 4 * s} ${groundF(x) + 6}H${x - 4 * s}C${x - 30 * s} ${groundF(x) - 30 * s} ${x - 22 * s} ${groundF(x) - 90 * s} ${x} ${groundF(x) - 150 * s}Z`}
              />
            ))}
          </g>
          <g className="ferns" stroke={`url(#${uid}n)`}>
            <path d={fern(200, 1)} />
            <path d={fern(1180, 0.9, -1)} />
            <path d={fern(640, 0.7)} />
          </g>
          {LAMPS.map((x) => {
            const y = groundF(x);
            return (
              <g key={x} className="lamp-post">
                <path d={`M${x} ${y}V${y - 46}`} />
                <circle
                  className="lamp-glow"
                  cx={x}
                  cy={y - 50}
                  r="34"
                  fill={`url(#${uid}g)`}
                />
                <circle className="lamp-bulb" cx={x} cy={y - 50} r="5" />
              </g>
            );
          })}
        </svg>
      </motion.div>
    </div>
  );
}
