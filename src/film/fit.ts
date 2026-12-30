/**
 * The fit guard: a pinned scene only works while its content fits the
 * room it is given. On a short window, at a large text size or in a long
 * translation it would be cut off, so the scene falls back to its static
 * layout instead (.is-static, see film.css): nothing pinned, everything
 * stacked and readable.
 *
 * Call it from a scene's `measure`, never from `render`.
 */
import { reducedMotion, refresh, stageHeight } from "./clock";

/** A content element and the height it may take, in px. */
export type Room = readonly [content: HTMLElement | null, available: number];

/** The viewport each scene gave up at: it stays static until that changes. */
const gaveUpAt = new WeakMap<HTMLElement, string>();

/**
 * Toggle `is-static` on a scene and say whether it is static now.
 *
 *   const still = fitGuard(section, [[copy, frame.vh - 96]]);
 *   const still = fitGuard(section, () => copyHeight <= room);
 *
 * Give it [content element, available height] pairs, or a function that
 * returns true while everything fits. The scene is static when any content
 * is taller than its room, and always under reduced motion. Measure content
 * whose height is the same in both layouts where you can. A scene that has
 * gone static stays so until the window changes size (a phone's browser
 * bars sliding in and out do not count), so the two layouts can never flip
 * back and forth.
 */
export function fitGuard(
  scene: HTMLElement,
  room: ReadonlyArray<Room> | (() => boolean),
): boolean {
  // the window's width and a stage's height: neither moves with the bars
  const view = `${window.innerWidth}x${stageHeight()}`;
  let still = reducedMotion();
  if (!still) {
    still = gaveUpAt.get(scene) === view || !fits(room);
    if (still) gaveUpAt.set(scene, view);
    else gaveUpAt.delete(scene);
  }
  if (scene.classList.contains("is-static") !== still) {
    scene.classList.toggle("is-static", still);
    // the layout just changed under the clock: have it measure again
    refresh();
  }
  return still;
}

function fits(room: ReadonlyArray<Room> | (() => boolean)) {
  if (typeof room === "function") return room();
  for (const [content, available] of room)
    if (
      content &&
      Math.max(content.scrollHeight, content.offsetHeight) > available
    )
      return false;
  return true;
}
