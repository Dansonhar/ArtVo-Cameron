/**
 * The scroll film runtime: everything a scroll scene needs.
 *
 *   clock.ts   one scroll clock: addScene / useScene, measure and render
 *   frames.ts  frame sequences scrubbed on a <canvas>
 *   tone.ts    a scene declares the header tone
 *   fit.ts     the fit guard: static layout when content cannot be pinned
 *   flags.ts   kill switches
 *   film.css   tokens and the .film / .film-stage / .beat primitives
 *              (imported once, in main.tsx)
 */
export {
  addScene,
  attachLenis,
  clamp,
  clamp01,
  detachLenis,
  enterProgress,
  invLerp,
  lerp,
  piecewise,
  reducedMotion,
  refresh,
  remap,
  requestFrame,
  sceneProgress,
  smooth,
  useScene,
  watchReducedMotion,
} from "./clock";
export type { Box, Frame, Scene } from "./clock";
export {
  SEQUENCES,
  canLoadFrames,
  createFramePlayer,
  mediaUrl,
  pickSet,
  useFramePlayer,
} from "./frames";
export type {
  FilmHandle,
  FramePlayer,
  FramePlayerOptions,
  FrameSet,
  MoonSet,
  Sequence,
  SequenceName,
  ValleySet,
} from "./frames";
export { onToneRelease, setToneLock, toneUnderHeader } from "./tone";
export type { Tone } from "./tone";
export { fitGuard } from "./fit";
export type { Room } from "./fit";
export { FLAGS } from "./flags";
export type { FilmFlag } from "./flags";
