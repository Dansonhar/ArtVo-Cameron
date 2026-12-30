/**
 * A declared header tone.
 *
 * The floating header picks ink or cream for its logo and wordmark by
 * sampling what is painted beneath it (useHeaderTone.ts). That sampler
 * cannot see a canvas, a radial gradient or a pointer-events: none layer,
 * which is what scroll scenes are made of, so a scene says what it is
 * showing instead:
 *
 *   "dark"   the scene under the header is dark: the header turns to its
 *            cream logo and light text
 *   "light"  the scene under the header is light: ink logo, dark text
 *
 * These are the same two values the sampler writes to header.dataset.tone.
 * While any scene holds a lock the header carries data-tone-lock and the
 * sampler stands down; when the last lock goes it samples once and carries
 * on as before.
 */
import type { Box, Frame } from "./clock";

export type Tone = "light" | "dark";

/** From the top of the screen to about the middle of the header's logo, px. */
const HEADER_LINE = 44;

/** Who holds a lock, oldest declaration first. */
const locks = new Map<string, Tone>();
const releases = new Set<() => void>();
let header: HTMLElement | null = null;

/**
 * Declare (or with null, give up) the header tone on behalf of `owner`,
 * any name unique to the scene. Several scenes may hold a lock: the one
 * declared most recently wins, and when it lets go the one before it shows
 * again. Saying the same thing again is free, so a scene may call this on
 * every frame. A lock outlives its scene unless released: give it up in
 * onLeave or in the effect cleanup. In a render, toneUnderHeader() below is
 * the safer way in.
 */
export function setToneLock(owner: string, tone: Tone | null): void {
  if ((locks.get(owner) ?? null) === tone) return;
  // a changed declaration counts as the most recent one
  locks.delete(owner);
  if (tone) locks.set(owner, tone);
  apply();
}

function apply() {
  if (!header?.isConnected)
    header = document.querySelector<HTMLElement>(".float-header");
  if (!header) return;
  let tone: Tone | null = null;
  for (const held of locks.values()) tone = held;
  if (tone) {
    if (!header.hasAttribute("data-tone-lock"))
      header.setAttribute("data-tone-lock", "");
    if (header.dataset.tone !== tone) header.dataset.tone = tone;
  } else if (header.hasAttribute("data-tone-lock")) {
    header.removeAttribute("data-tone-lock");
    for (const fn of releases) fn();
  }
}

/**
 * For a scene's render: hold `tone` while the header's logo is over the
 * scene's box, and let go of it everywhere else. A render also runs while
 * its scene is away from the screen (to park it), so a tone declared there
 * without this test would stick. Pass null for no opinion, as a scene in
 * its static layout has: its pictures are ordinary ones the sampler reads.
 *
 *   toneUnderHeader("moon", "dark", box, frame);
 *   toneUnderHeader("valley", p > 0.55 ? "dark" : "light", box, frame);
 *
 * Give the lock up in onLeave as well, which also covers unmounting.
 */
export function toneUnderHeader(
  owner: string,
  tone: Tone | null,
  box: Box,
  frame: Frame,
): void {
  const line = frame.y + HEADER_LINE;
  const under = line >= box.top && line < box.top + box.height;
  setToneLock(owner, under ? tone : null);
}

/**
 * Be told when the last lock is released. This is how the sampler in
 * useHeaderTone.ts knows to look again; scenes do not need it.
 */
export function onToneRelease(fn: () => void): () => void {
  releases.add(fn);
  return () => {
    releases.delete(fn);
  };
}
