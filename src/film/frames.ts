/**
 * Frame sequences on a <canvas>: a short film that scroll scrubs.
 *
 * The frames are WebP files listed in sequences.json (written by
 * scripts/extract-frames.mjs). A player fetches them all and keeps them
 * compressed in memory, but holds only a few decoded: every eighth frame
 * (the keyframes) plus a small window around the current position. A slow
 * scrub therefore shows every frame, cross-faded into the next; a fast
 * fling fades between keyframes and sharpens as scrolling slows.
 *
 * Frames never enter the document as <img> elements: they are fetched,
 * decoded off screen and painted with one or two drawImage calls.
 */
import { useLayoutEffect, useState, useSyncExternalStore } from "react";
import type { RefObject } from "react";
import sequences from "./sequences.json";
import { FLAGS } from "./flags";
import type { FilmFlag } from "./flags";
import { reducedMotion, requestFrame, watchReducedMotion } from "./clock";

/* --------------------------------------------------------------- manifest */

/** One set of frames: <dir>/001.webp ... <dir>/<count>.webp, each w x h px. */
export type FrameSet = { dir: string; count: number; w: number; h: number };

/**
 * Valley frames: the sky is see-through (the page draws its own behind the
 * ridges). They cover cropX .. cropX + cropW of the painting's width, as
 * fractions: the whole painting on wide screens, its middle on phones.
 */
export type ValleySet = FrameSet & { cropX: number; cropW: number };

/** Moon frames are opaque; first and last are crisp stills of both ends. */
export type MoonSet = FrameSet & { first: string; last: string };

/** A sequence comes in two sizes: d for wide screens, m for phones. */
export type Sequence<S extends FrameSet = FrameSet> = { d: S; m: S };

export const SEQUENCES: {
  valley: Sequence<ValleySet>;
  moon: Sequence<MoonSet>;
} = sequences;

export type SequenceName = keyof typeof SEQUENCES;
type SetOf<N extends SequenceName> = (typeof SEQUENCES)[N]["d"];

/** Which kill switch (flags.ts) turns each sequence off. */
const FLAG: Record<SequenceName, FilmFlag> = {
  valley: "valleyFrames",
  moon: "moonFilm",
};

/** The address of a file named in the manifest: a still, or a frame folder. */
export const mediaUrl = (path: string) =>
  new URL(import.meta.env.BASE_URL + path, document.baseURI).href;

type Hints = Navigator & {
  connection?: { saveData?: boolean; effectiveType?: string };
  deviceMemory?: number;
};

/**
 * False when frames must not be downloaded: the visitor asked for reduced
 * motion or for data saving, or the connection is slow. Scenes then keep
 * their still picture.
 */
export function canLoadFrames(): boolean {
  if (reducedMotion()) return false;
  const net = (navigator as Hints).connection;
  if (net?.saveData) return false;
  return !/^(slow-2g|2g|3g)$/.test(net?.effectiveType ?? "");
}

/**
 * The set for this device: m when the canvas is narrower than 600 CSS px or
 * the device is short of memory, otherwise d. Pick once: a device downloads
 * one set of a sequence, never both.
 */
export function pickSet<S extends FrameSet>(
  seq: Sequence<S>,
  cssWidth: number,
): S {
  const memory = (navigator as Hints).deviceMemory;
  return cssWidth < 600 || (memory !== undefined && memory <= 2)
    ? seq.m
    : seq.d;
}

/* ----------------------------------------------------------------- player */

export type FramePlayerOptions = {
  /** Cross-fade each frame into the next (default true). */
  blend?: boolean;
  /**
   * Decoded frames kept on each side of the current one. Default 6, and 3
   * on touch screens or devices with 4 GB of memory or less.
   */
  window?: number;
  /** Every keyEvery-th frame stays decoded for fast scrubbing (default 8). */
  keyEvery?: number;
  /**
   * The frames have no see-through parts: the canvas need not be blended
   * with the page and the cross-fade takes a cheaper path (default false;
   * useFramePlayer sets it for the moon).
   */
  opaque?: boolean;
};

export type FramePlayer = {
  /** The frames this player shows. */
  readonly set: FrameSet;
  /**
   * The keyframes are decoded: draw() now has a picture for every position.
   * Until then draw() paints nothing, so keep the still picture showing.
   */
  readonly ready: boolean;
  /**
   * Downloading stopped after repeated errors. A player that was ready goes
   * on playing the frames it holds; the missing ones are stood in for.
   */
  readonly failed: boolean;
  /** Frames held compressed in memory. */
  readonly loaded: number;
  /** Frames held decoded right now. */
  readonly decoded: number;
  /**
   * Start loading (or wake after rest()). Resolves true once the keyframes
   * are decoded and scrubbing can start, false when the frames could not
   * be loaded. The clock is asked for a frame at that moment, so a scene
   * that checks `ready` in render needs nothing else.
   */
  load(): Promise<boolean>;
  /**
   * Paint a position: fractional, 0 .. count - 1. Never waits and never
   * throws: a frame that is not decoded yet is stood in for by the nearest
   * decoded ones. Costs one or two drawImage calls, or nothing when the
   * picture would not change.
   */
  draw(position: number): void;
  /**
   * Close the decoded frames while the scene is away; the compressed ones
   * stay and the canvas keeps its picture. load() wakes the player again.
   */
  rest(): void;
  /** Abort downloads and free everything. The player is dead afterwards. */
  destroy(): void;
};

type Picture = ImageBitmap | HTMLImageElement;

/** Blend levels between two frames: finer than the eye can tell apart. */
const STEPS = 32;
const MAX_FLIGHTS = 4;
const MAX_ERRORS = 3;
const IDLE = 0;
const FLYING = 1;
const LOST = 2;

const fileName = (i: number) => `${String(i + 1).padStart(3, "0")}.webp`;

const close = (pic: Picture) => {
  if ("close" in pic) pic.close();
};

async function decode(blob: Blob): Promise<Picture> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(blob);
    } catch {
      // some browsers refuse some files here: try an in-memory image
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    // never attached to the document
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function defaultWindow() {
  const memory = (navigator as Hints).deviceMemory;
  const touch = window.matchMedia("(pointer: coarse)").matches;
  return touch || (memory !== undefined && memory <= 4) ? 3 : 6;
}

/**
 * A player for one set of frames on one canvas. The canvas's backing store
 * becomes set.w x set.h (never multiplied by the device pixel ratio): size
 * the element with CSS, object-fit included.
 */
export function createFramePlayer(
  canvas: HTMLCanvasElement,
  set: FrameSet,
  options: FramePlayerOptions = {},
): FramePlayer {
  const count = set.count;
  const last = count - 1;
  const blend = options.blend ?? true;
  const opaque = options.opaque ?? false;
  const keyEvery = Math.max(1, Math.round(options.keyEvery ?? 8));
  const reach = Math.max(1, Math.round(options.window ?? defaultWindow()));
  const root = mediaUrl(`${set.dir}/`);

  canvas.width = set.w;
  canvas.height = set.h;
  const ctx = canvas.getContext("2d", { alpha: !opaque });

  const blobs: (Blob | undefined)[] = new Array(count);
  const pics: (Picture | undefined)[] = new Array(count);
  const state = new Uint8Array(count);
  const abort = new AbortController();

  /** The frame the scroll is at: the middle of the decoded window. */
  let at = 0;
  let flights = 0;
  let errors = 0;
  let loaded = 0;
  let decoded = 0;
  /** Frames whose bytes could not be fetched. */
  let lost = 0;
  let keysMissing = 0;
  let started = false;
  let asleep = false;
  let ready = false;
  let failed = !ctx;
  let dead = false;
  /** The last draw had to stand in for a frame that was not decoded. */
  let needy = false;
  let shownLo = -1;
  let shownHi = -1;
  let shownQ = -1;
  let promise: Promise<boolean> | null = null;
  let settle: (ok: boolean) => void = () => {};

  const isKey = (i: number) => i % keyEvery === 0 || i === last;
  const wanted = (i: number) =>
    !asleep && (isKey(i) || Math.abs(i - at) <= reach);
  for (let i = 0; i < count; i++) if (isKey(i)) keysMissing++;

  // A browser may take a canvas's pixels away (a lost graphics context, a
  // phone short of memory). When it hands the canvas back it is empty:
  // forget what was shown, so the next draw paints even the same position
  const repaint = () => {
    shownLo = shownHi = shownQ = -1;
    requestFrame();
  };
  canvas.addEventListener("contextrestored", repaint);

  /** Frame i can still become a picture: its bytes are here, or may come. */
  const within = (i: number) => !failed || !!blobs[i];
  const needsKey = (i: number) => isKey(i) && !pics[i] && within(i);
  const needsPicture = (i: number) => !pics[i] && within(i);
  const needsBytes = (i: number) => !blobs[i];

  /** The idle frame nearest the current one, within span, that passes. */
  function seek(span: number, test: (i: number) => boolean) {
    for (let d = 0; d <= span; d++) {
      const up = at + d;
      if (up <= last && state[up] === IDLE && test(up)) return up;
      const down = at - d;
      if (d > 0 && down >= 0 && state[down] === IDLE && test(down)) return down;
    }
    return -1;
  }

  /** Keyframes first, then the window, then everyone else's bytes. */
  function next() {
    let i = -1;
    if (!asleep && keysMissing > 0) i = seek(last, needsKey);
    if (i < 0 && !asleep) i = seek(reach, needsPicture);
    // (after repeated errors nothing more is downloaded)
    if (i < 0 && !failed && loaded + lost < count) i = seek(last, needsBytes);
    return i;
  }

  function pump() {
    // A player that failed before it was ready stays down. One that was
    // already playing carries on with the frames it holds in memory:
    // otherwise its canvas would freeze the first time the scene rested
    while (started && !dead && (!failed || ready) && flights < MAX_FLIGHTS) {
      const i = next();
      if (i < 0) return;
      void run(i);
    }
  }

  async function run(i: number) {
    state[i] = FLYING;
    flights++;
    let ok = true;
    try {
      let blob = blobs[i];
      if (!blob) {
        // (low: frames must never hold up the page's own pictures and fonts)
        const res = await fetch(root + fileName(i), {
          signal: abort.signal,
          priority: "low",
        });
        if (!res.ok) throw new Error(String(res.status));
        blob = await res.blob();
        blobs[i] = blob;
        loaded++;
      }
      if (!dead && wanted(i) && !pics[i]) {
        const pic = await decode(blob);
        // the scroll may have moved on while this one was decoding
        if (dead || !wanted(i) || pics[i]) close(pic);
        else {
          pics[i] = pic;
          decoded++;
          if (isKey(i)) keysMissing--;
        }
      }
    } catch {
      ok = false;
    }
    if (dead) return;
    flights--;
    if (ok) {
      state[i] = IDLE;
      // a frame the last draw went without: paint again, sharper
      if (ready && needy && Math.abs(i - at) <= keyEvery) requestFrame();
    } else {
      state[i] = LOST;
      if (!blobs[i]) lost++;
      if (isKey(i) && !pics[i]) keysMissing--;
      if (++errors >= MAX_ERRORS) {
        failed = true;
        abort.abort();
      }
    }
    if (!ready && (failed || (keysMissing === 0 && !asleep))) {
      // scrubbing can start (or never will)
      ready = !failed && decoded > 0;
      settle(ready);
      if (ready) requestFrame();
    }
    pump();
  }

  function drop(i: number) {
    close(pics[i]!);
    pics[i] = undefined;
    decoded--;
  }

  /** The scroll moved to another frame: the decoded window follows. */
  function follow(f: number) {
    const from = at;
    at = f;
    const end = Math.min(last, from + reach);
    for (let i = Math.max(0, from - reach); i <= end; i++)
      if (pics[i] && !isKey(i) && Math.abs(i - at) > reach) drop(i);
    pump();
  }

  function load() {
    if (!promise) {
      promise = new Promise<boolean>((resolve) => {
        settle = resolve;
      });
      if (failed || dead) settle(false);
    }
    started = true;
    asleep = false;
    pump();
    return promise;
  }

  function draw(position: number) {
    if (dead || !ctx) return;
    const p = position > 0 ? (position < last ? position : last) : 0;
    const f = Math.floor(p);
    if (f !== at) follow(f);
    if (!ready) return;
    // The decoded frames either side of the position: f and f + 1 in a slow
    // scrub, further apart in a fast one
    let lo = f;
    while (lo > 0 && !pics[lo]) lo--;
    let hi = p > f ? f + 1 : f;
    while (hi < last && !pics[hi]) hi++;
    if (!pics[lo]) lo = hi;
    if (!pics[hi]) hi = lo;
    needy = lo !== f || hi > f + 1;
    // (nothing decoded, as just after rest(): the canvas keeps its picture)
    if (!pics[lo]) return;
    let q = 0;
    if (hi > lo) {
      const t = (p - lo) / (hi - lo);
      q = blend ? Math.round(t * STEPS) : lo === f || t < 0.5 ? 0 : STEPS;
    }
    if (q === STEPS) {
      lo = hi;
      q = 0;
    } else if (q === 0) hi = lo;
    if (lo === shownLo && hi === shownHi && q === shownQ) return;
    shownLo = lo;
    shownHi = hi;
    shownQ = q;
    const mix = q / STEPS;
    if (opaque) {
      // each frame covers the whole canvas: two plain draws make the fade
      ctx.globalAlpha = 1;
      ctx.drawImage(pics[lo]!, 0, 0, set.w, set.h);
      if (q > 0) {
        ctx.globalAlpha = mix;
        ctx.drawImage(pics[hi]!, 0, 0, set.w, set.h);
      }
      return;
    }
    // See-through frames: start from nothing, then add the two frames in
    // their shares. Drawing the second one "over" the first instead would
    // thicken every soft edge mid-fade and pop back on each new frame.
    ctx.clearRect(0, 0, set.w, set.h);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1 - mix;
    ctx.drawImage(pics[lo]!, 0, 0, set.w, set.h);
    if (q > 0) {
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = mix;
      ctx.drawImage(pics[hi]!, 0, 0, set.w, set.h);
    }
  }

  function rest() {
    if (asleep || dead) return;
    asleep = true;
    keysMissing = 0;
    for (let i = 0; i < count; i++) {
      if (pics[i]) drop(i);
      if (isKey(i) && state[i] !== LOST) keysMissing++;
    }
    needy = true;
  }

  function destroy() {
    if (dead) return;
    dead = true;
    abort.abort();
    canvas.removeEventListener("contextrestored", repaint);
    for (let i = 0; i < count; i++) {
      if (pics[i]) close(pics[i]!);
      pics[i] = undefined;
      blobs[i] = undefined;
    }
    loaded = decoded = 0;
    ready = false;
    settle(false);
  }

  return {
    set,
    get ready() {
      return ready;
    },
    get failed() {
      return failed;
    },
    get loaded() {
      return loaded;
    },
    get decoded() {
      return decoded;
    },
    load,
    draw,
    rest,
    destroy,
  };
}

/* ------------------------------------------------------------------- hook */

export type FilmHandle<S extends FrameSet = FrameSet> = {
  /**
   * The player. Null until the canvas is mounted, and whenever frames are
   * off: disabled, a kill switch, reduced motion, a slow or metered
   * connection. Read it inside a clock render, never keep it:
   *   if (film.current?.ready) film.current.draw(p * (film.set!.count - 1));
   */
  readonly current: FramePlayer | null;
  /** The set this device uses (count, cropX, first ...). Null until mounted. */
  readonly set: S | null;
  /**
   * Begin loading, or wake the player after rest(). Call it when the scene
   * comes within about a viewport (onEnter); harmless to repeat.
   */
  start(): void;
  /** Close the decoded frames while the scene is away (onLeave). */
  rest(): void;
};

type Handle<S extends FrameSet> = {
  current: FramePlayer | null;
  set: S | null;
  awake: boolean;
  start(): void;
  rest(): void;
};

/**
 * A frame player for a canvas, as a stable handle: the same object for the
 * life of the component, so a clock render can use it without React state.
 *
 * The set is picked once the canvas is mounted, from its CSS width or the
 * window's if that is narrower, unless `pick` names it (the component
 * renders once more then, so JSX may read film.set). The player
 * exists only while `enabled` is true, the sequence's kill switch is on
 * and canLoadFrames() agrees; it is destroyed on unmount. The other options
 * are read when the player is created.
 */
export function useFramePlayer<N extends SequenceName>(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  name: N,
  options: FramePlayerOptions & {
    enabled?: boolean;
    /**
     * Name the set instead of picking it by width, for a scene that knows
     * better (the portrait moon frames on any upright screen, say). Read
     * when the player is created, like the other options.
     */
    pick?: "d" | "m";
  } = {},
): FilmHandle<SetOf<N>> {
  const { enabled = true, pick } = options;
  const [handle] = useState(() => {
    const h: Handle<SetOf<N>> = {
      current: null,
      set: null,
      awake: false,
      start() {
        h.awake = true;
        void h.current?.load();
      },
      rest() {
        h.awake = false;
        h.current?.rest();
      },
    };
    return h;
  });
  const [, setPicked] = useState<FrameSet | null>(null);
  const calm = useSyncExternalStore(watchReducedMotion, reducedMotion);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    // no more of the canvas can show than the window is wide
    const width = Math.min(
      canvas?.clientWidth || window.innerWidth,
      window.innerWidth,
    );
    const seq = SEQUENCES[name] as Sequence<SetOf<N>>;
    const set = pick ? seq[pick] : pickSet(seq, width);
    handle.set = set;
    setPicked(set);
    if (!canvas || !enabled || calm || !FLAGS[FLAG[name]] || !canLoadFrames())
      return;
    const player = createFramePlayer(canvas, set, {
      opaque: name === "moon",
      ...options,
    });
    handle.current = player;
    if (handle.awake) void player.load();
    return () => {
      player.destroy();
      handle.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canvasRef, name, enabled, calm]);

  return handle;
}
