/**
 * The scroll clock: one passive scroll listener and one animation frame for
 * every scroll scene on the site.
 *
 * A scene is a section plus two callbacks:
 *   measure  the only place layout may be read. Runs rarely: when the scene
 *            is added, on resize, when fonts arrive, when the page changes
 *            height.
 *   render   runs on every frame the page moved while the scene is near the
 *            viewport. It may only write transform, opacity and canvas
 *            pixels, and must never read layout.
 *
 * The clock never smooths, eases or delays: frame.y is the scroll position
 * the browser is about to paint. Pinning is CSS (position: sticky, see
 * film.css); a scene only scrubs what is inside its pinned stage.
 *
 * The clock costs nothing while no scene is mounted: its listeners exist
 * only between the first addScene() and the last remover.
 */
import { useLayoutEffect } from "react";
import type { DependencyList } from "react";
import type Lenis from "lenis";

/** Where a scene sits in the document, in px. Measured, then cached. */
export type Box = { top: number; height: number };

/**
 * What a scene is told on every frame. It is the same object each time:
 * read it, never keep it.
 */
export type Frame = {
  /** window.scrollY, exactly: never smoothed, never a frame behind. */
  y: number;
  /**
   * Height of a pinned stage (.film-stage, 100lvh): the viewport with a
   * phone's browser bars retracted. It stays put while those bars slide in
   * and out, so progress never jumps. On desktop it is the window height.
   */
  vh: number;
  /** Viewport width, without the scrollbar. */
  vw: number;
  /** Which way the page moved since the last frame: 1 down, -1 up, 0 not. */
  dir: -1 | 0 | 1;
};

export type Scene = {
  /**
   * The element that owns the scene: a section in normal flow. Not a sticky
   * element and not a transformed one, or its measured top would be wrong.
   */
  el: HTMLElement;
  /**
   * The only place layout may be read (and the place for the fit guard).
   * Runs when the scene is added, on resize, when fonts are ready, when the
   * page changes height and after refresh(). A render follows in the same
   * frame if the scene is in range or its box changed. For a position in
   * the document, add frame.y to a rect's top.
   */
  measure?: (box: Box, frame: Frame) => void;
  /**
   * Writes transform, opacity and canvas pixels; reads nothing from the
   * page. While the scene is in range it runs on every frame the page moved
   * and after every measure; it runs one last time as the scene leaves the
   * range, so it can park at its end state, and once more whenever its box
   * changes while it is away. A render is therefore no proof that the scene
   * is on screen.
   */
  render: (frame: Frame, box: Box) => void;
  /**
   * Extra px above and below the viewport in which render still runs.
   * Default: half a viewport.
   */
  margin?: number;
  /** The scene came into range (before its first render there). */
  onEnter?: () => void;
  /**
   * The scene went out of range (after its last render), or was removed
   * while in range: every onEnter is paired with one onLeave.
   */
  onLeave?: () => void;
};

type Entry = {
  scene: Scene;
  box: Box;
  /** Measured at least once. */
  known: boolean;
  /** Inside the render range on the last pass. */
  near: boolean;
  /** Geometry changed since its last render. */
  moved: boolean;
  /** display: none (or detached): never in range. */
  hidden: boolean;
  /** Removed; dropped once no pass is walking the list. */
  gone: boolean;
};

const entries: Entry[] = [];
const frame: Frame = { y: 0, vh: 0, vw: 0, dir: 0 };

let running = false;
let raf = 0;
/** A scroll event arrived that no pass has looked at yet. */
let scrolled = false;
/** Geometry must be read again. */
let stale = false;
/** Render even though the page did not move. */
let forced = false;
/** frame.y holds a real reading. */
let placed = false;
/** A measure or render pass is walking the list. */
let passing = false;
let dropped = false;
let probe: HTMLElement | null = null;
let sizes: ResizeObserver | null = null;
/** The page's size at the last measure. */
let pageWidth = 0;
let pageHeight = 0;
let driver: Lenis | null = null;
let offDriver: (() => void) | null = null;

const round = (v: number) => Math.round(v * 100) / 100;

function schedule() {
  if (running && !raf) raf = requestAnimationFrame(tick);
}

function onScroll() {
  scrolled = true;
  schedule();
}

function onResize() {
  stale = true;
  schedule();
}

function onPageSize() {
  // (layout is fresh inside a ResizeObserver callback: these reads are free)
  const body = document.body;
  if (body.offsetHeight !== pageHeight || body.offsetWidth !== pageWidth)
    onResize();
}

function tick() {
  raf = 0;
  if (scrolled || stale || forced) step();
}

/** One pass: measure if sizes may have changed, render if anything moved. */
function step() {
  if (!entries.length) return;
  if (passing) {
    // asked for from inside a pass: look again on the next frame
    scrolled = true;
    schedule();
    return;
  }
  // The one read of the frame, taken before anything is written
  const y = window.scrollY;
  const moved = placed && y !== frame.y;
  frame.dir = !moved ? 0 : y > frame.y ? 1 : -1;
  frame.y = y;
  placed = true;
  scrolled = false;
  passing = true;
  try {
    let measured = false;
    // A measure callback may change layout (the fit guard un-pins a scene)
    // and ask for another look: settle here, within the same frame
    for (let i = 0; stale && i < 3; i++) {
      stale = false;
      measureAll();
      measured = true;
    }
    if (measured || moved || forced) {
      forced = false;
      renderAll();
    }
  } finally {
    passing = false;
    if (dropped) sweep();
    if (stale || forced) schedule();
  }
}

function measureAll() {
  const vw = document.documentElement.clientWidth;
  const vh = stageHeight();
  const resized = vw !== frame.vw || vh !== frame.vh;
  frame.vw = vw;
  frame.vh = vh;
  // Layout is fresh now. A scene that just un-pinned itself can make the
  // browser move the page to keep its place (scroll anchoring): the boxes
  // below must be read against the position they are laid out for
  frame.y = window.scrollY;
  pageWidth = document.body.offsetWidth;
  pageHeight = document.body.offsetHeight;
  // Read every box first, so one layout serves all the scenes
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (e.gone) continue;
    const rect = e.scene.el.getBoundingClientRect();
    const top = round(rect.top + frame.y);
    const height = e.scene.el.offsetHeight;
    if (resized || !e.known || top !== e.box.top || height !== e.box.height)
      e.moved = true;
    e.box.top = top;
    e.box.height = height;
    e.hidden = rect.width === 0 && rect.height === 0;
    e.known = true;
  }
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    if (!e.gone && e.known) e.scene.measure?.(e.box, frame);
  }
}

function renderAll() {
  const top = frame.y;
  const bottom = top + frame.vh;
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    // (a scene added during this pass waits for its first measure)
    if (e.gone || !e.known) continue;
    const { scene, box } = e;
    const margin = scene.margin ?? frame.vh * 0.5;
    const near =
      !e.hidden &&
      box.top - margin < bottom &&
      box.top + box.height + margin > top;
    if (near) {
      if (!e.near) {
        e.near = true;
        scene.onEnter?.();
      }
      scene.render(frame, box);
    } else if (e.near) {
      // one last render, so the scene parks at its end state
      scene.render(frame, box);
      e.near = false;
      scene.onLeave?.();
    } else if (e.moved) {
      // its geometry changed while it was away: park it again
      scene.render(frame, box);
    }
    e.moved = false;
  }
}

/**
 * The height of a pinned stage right now (frame.vh, read afresh). Reads
 * layout: measure time only. The fit guard keys on it.
 */
export function stageHeight(): number {
  return probe?.offsetHeight || window.innerHeight;
}

function sweep() {
  dropped = false;
  for (let i = entries.length - 1; i >= 0; i--)
    if (entries[i].gone) entries.splice(i, 1);
  if (!entries.length) stop();
}

function start() {
  running = true;
  // A hidden box as tall as a pinned stage: the only way to learn 100lvh
  probe = document.createElement("div");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText =
    "position:fixed;top:0;left:0;width:0;height:100vh;height:100lvh;visibility:hidden;pointer-events:none";
  document.body.appendChild(probe);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize);
  if (document.readyState !== "complete")
    window.addEventListener("load", onResize, { once: true });
  document.fonts?.ready.then(onResize);
  // The page grows and shrinks as images load and panels open
  sizes = new ResizeObserver(onPageSize);
  sizes.observe(document.body);
}

function stop() {
  running = false;
  cancelAnimationFrame(raf);
  raf = 0;
  scrolled = stale = forced = placed = false;
  window.removeEventListener("scroll", onScroll);
  window.removeEventListener("resize", onResize);
  window.removeEventListener("load", onResize);
  sizes?.disconnect();
  sizes = null;
  probe?.remove();
  probe = null;
}

/**
 * Put a scene on the clock. It is measured and rendered on the next frame.
 * Returns the remover. Safe inside a React effect (StrictMode included) and
 * from inside another scene's measure or render.
 */
export function addScene(scene: Scene): () => void {
  const entry: Entry = {
    scene,
    box: { top: 0, height: 0 },
    known: false,
    near: false,
    moved: true,
    hidden: false,
    gone: false,
  };
  entries.push(entry);
  if (!running) start();
  stale = true;
  schedule();
  return () => {
    if (entry.gone) return;
    entry.gone = true;
    if (entry.near) {
      entry.near = false;
      scene.onLeave?.();
    }
    dropped = true;
    if (!passing) sweep();
  };
}

/** Render on the next frame even though the page did not move. */
export function requestFrame(): void {
  forced = true;
  schedule();
}

/**
 * Measure every scene again, then render. Call it after changing layout in
 * a way the clock cannot see (it already watches resize, fonts and the
 * page's height). Inside a measure callback, call it only when something
 * really changed.
 */
export function refresh(): void {
  stale = true;
  if (!passing) schedule();
}

/**
 * While Lenis drives the page (fine pointers), render inside its scroll
 * event: the same frame the page moves, not the one after. The native
 * scroll listener stays as a safety net and never renders a position twice.
 */
export function attachLenis(lenis: Lenis): void {
  detachLenis();
  driver = lenis;
  offDriver = lenis.on("scroll", step);
}

/** Let go of Lenis (of this one, when given: a stale cleanup is ignored). */
export function detachLenis(lenis?: Lenis): void {
  if (lenis && lenis !== driver) return;
  offDriver?.();
  offDriver = null;
  driver = null;
}

/**
 * React wrapper for addScene. `make` runs in a layout effect (refs are set)
 * and returns the scene, or null for none; the scene is removed on cleanup.
 */
export function useScene(make: () => Scene | null, deps: DependencyList): void {
  useLayoutEffect(() => {
    const scene = make();
    return scene ? addScene(scene) : undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/* --------------------------------------------------------- reduced motion */

const calmQuery =
  typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;
let calm = calmQuery?.matches ?? false;
const calmWatchers = new Set<() => void>();
calmQuery?.addEventListener("change", () => {
  calm = calmQuery.matches;
  // scenes read reducedMotion() in measure and render: run both again
  refresh();
  for (const fn of calmWatchers) fn();
});

/**
 * The visitor asked for reduced motion. Live, and free to call anywhere,
 * render included. The clock keeps running either way and re-measures when
 * the answer changes; each scene decides what to hold still.
 */
export function reducedMotion(): boolean {
  return calm;
}

/** Be told when reducedMotion() changes. Returns the remover. */
export function watchReducedMotion(fn: () => void): () => void {
  calmWatchers.add(fn);
  return () => {
    calmWatchers.delete(fn);
  };
}

/* ------------------------------------------------------------------ maths */

export const clamp = (v: number, min: number, max: number) =>
  v < min ? min : v > max ? max : v;

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where v sits between a and b: 0 at a, 1 at b. Not clamped. */
export const invLerp = (a: number, b: number, v: number) =>
  a === b ? 0 : (v - a) / (b - a);

/** v from the range inA..inB to the range outA..outB, clamped to it. */
export const remap = (
  v: number,
  inA: number,
  inB: number,
  outA: number,
  outB: number,
) => lerp(outA, outB, clamp01(invLerp(inA, inB, v)));

/** Smoothstep: 0..1 in, 0..1 out, gentle at both ends. Clamped. */
export const smooth = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};

/**
 * A table of [in, out] points, ins ascending, read with straight lines
 * between them and held flat beyond the ends. Build it once, outside render:
 *   const fade = piecewise([[0, 0], [0.2, 1], [0.8, 1], [1, 0]]);
 *   el.style.opacity = String(fade(p));
 */
export function piecewise(
  points: ReadonlyArray<readonly [number, number]>,
): (v: number) => number {
  const n = points.length;
  const ins = points.map((p) => p[0]);
  const outs = points.map((p) => p[1]);
  return (v) => {
    if (n === 0) return 0;
    if (v <= ins[0]) return outs[0];
    if (v >= ins[n - 1]) return outs[n - 1];
    let i = 1;
    while (v > ins[i]) i++;
    const span = ins[i] - ins[i - 1];
    return span > 0
      ? outs[i - 1] + ((outs[i] - outs[i - 1]) * (v - ins[i - 1])) / span
      : outs[i];
  };
}

/**
 * The pinned travel of a sticky stage, 0..1: 0 when the scene's top meets
 * the top of the viewport, 1 when its bottom meets the bottom.
 */
export function sceneProgress(box: Box, frame: Frame): number {
  const travel = box.height - frame.vh;
  if (travel <= 0) return frame.y >= box.top ? 1 : 0;
  return clamp01((frame.y - box.top) / travel);
}

/**
 * The scene's arrival, 0..1: 0 when its top is at the bottom of the
 * viewport, 1 when its top reaches the top.
 */
export function enterProgress(box: Box, frame: Frame): number {
  return frame.vh > 0 ? clamp01((frame.y + frame.vh - box.top) / frame.vh) : 0;
}
