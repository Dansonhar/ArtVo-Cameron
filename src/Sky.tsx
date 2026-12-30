/**
 * The sky model of the valley film: where the sun and the full moon are, and
 * how sky colour, stars and landscape light follow them.
 *
 * Everything is a pure function of one number `t`, the time of day:
 *   0     sunrise (sun on the eastern horizon, left)
 *   0.42  late morning, sun high
 *   0.72  sunset (sun on the western horizon, right)
 *   0.68+ the full moon rises in the east as the sun sets, as a full moon does
 *   1     night, moon high
 *
 * Nothing here touches the page: the scroll scene (home/valley/scene.ts)
 * reads these tables and writes transforms and opacities.
 */
import { clamp01, piecewise } from "./film";

/* ---------- Arcs ---------- */

/**
 * A point on the sky arc, in percent of the stage. `a` runs 0 (east
 * horizon) → 1 (west horizon); values outside that range sit below the
 * horizon. The curve is a softened superellipse: near the equator (Cameron
 * Highlands is 4.5°N) the sun climbs steeply after rising and crosses high
 * overhead, so the path rises fast at the edges and flattens across the top.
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
/** 1 while the sun is on the horizon (large and warm), 0 overhead. */
export const sunLow = (t: number) => 1 - altitude(sunA(t));

/* ---------- Sky colour through the day ---------- */

/** The times the sky is painted for; one static plate each. */
export const SKY_TIMES = [0, 0.12, 0.42, 0.6, 0.68, 0.74, 0.8, 0.88, 1];
// prettier-ignore
const PALETTE = {
  //    sunrise    morning    noon       afternoon  golden     sunset     dusk       night      deep night
  top: ["#8fb2e3", "#6fc0ff", "#55b4f7", "#62b0ee", "#7d97d8", "#4e4a9e", "#2a2170", "#151146", "#0c0a2b"],
  mid: ["#f6c9b4", "#acdcff", "#9fd6ff", "#b3daf5", "#f4b8a0", "#d87a92", "#53338a", "#22195e", "#1a1450"],
  low: ["#ffd49a", "#fff1da", "#e9f7ff", "#fff0cf", "#ffc77a", "#ff9c62", "#9a4d8a", "#33216f", "#2d1d6e"],
};
/** The sky at SKY_TIMES[i], top to horizon, as a CSS gradient. */
export const skyPlate = (i: number) =>
  `linear-gradient(180deg, ${PALETTE.top[i]} 0%, ${PALETTE.mid[i]} 56%, ${PALETTE.low[i]} 76%)`;

/* ---------- Levels through the day (all 0..1) ---------- */

// prettier-ignore
export const LEVEL = {
  /** Starlight. */
  stars: piecewise([[0.74, 0], [0.84, 0.65], [1, 1]]),
  /** Lamps coming on in the Hobbit House photo. */
  lamps: piecewise([[0.7, 0], [0.8, 1]]),
  /** Mist lying in the valley: thick at dawn, thin at noon. */
  mist: piecewise([[0, 0.85], [0.12, 0.55], [0.4, 0.18], [0.6, 0.22], [0.7, 0.5], [0.8, 0.4], [1, 0.28]]),
  /** Golden hour warmth. */
  golden: piecewise([[0.58, 0], [0.69, 0.55], [0.76, 0.45], [0.82, 0]]),
  /** The day picture over the night one (photo and paintings). */
  day: piecewise([[0.73, 1], [0.8, 0]]),
  /** Glow on the horizon while the sun is near it. */
  glow: piecewise([[-0.04, 0.55], [0.02, 0.9], [0.16, 0], [0.58, 0], [0.7, 0.85], [0.77, 0.7], [0.84, 0]]),
};

/** A body slips out of sight just below the horizon (behind the ridges). */
const below = (a: number) => clamp01((Math.sin(a * Math.PI) + 0.06) / 0.06);
/** The moon fades up as it clears the eastern ridge at dusk. */
export const moonLevel = (t: number) =>
  t < 0.6 ? 0 : clamp01(Math.min(below(moonA(t)), (t - 0.66) / 0.1));
