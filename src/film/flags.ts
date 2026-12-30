/**
 * Kill switches for the scroll film.
 *
 * The site is complete with every flag off: a flag only removes one set
 * piece and leaves its still fallback in place. To try a page without some
 * of them, add ?film=-valleyFrames,-moonFilm to the address (a comma list;
 * "-" turns a flag off, "-all" turns every flag off).
 */
const defaults = {
  /** The valley's day-to-night frame sequence (else: two paintings cross-fade). */
  valleyFrames: true,
  /** The Golden Moon push-in frame sequence (else: a still). */
  moonFilm: true,
  /** Highlight pictures turning from illustration to night lights on scroll. */
  lightsOn: true,
  /** The cloud wipe when a page arrives. */
  routeWipe: true,
  /** Pointer-driven depth and glows (fine pointers only). */
  pointerDepth: true,
  /** Scroll-linked intros on the inner pages. */
  pageIntros: true,
  /** The map page's opening unfold (wide screens only). */
  mapUnfold: true,
};

export type FilmFlag = keyof typeof defaults;

function read(): Record<FilmFlag, boolean> {
  const flags = { ...defaults };
  if (typeof window === "undefined") return flags;
  const asked = new URLSearchParams(window.location.search).get("film");
  if (!asked) return flags;
  for (const raw of asked.split(",")) {
    const off = raw.startsWith("-");
    const name = raw.replace(/^[-+]/, "");
    if (name === "all") {
      for (const key of Object.keys(flags) as FilmFlag[]) flags[key] = !off;
    } else if (name in flags) flags[name as FilmFlag] = !off;
  }
  return flags;
}

export const FLAGS: Readonly<Record<FilmFlag, boolean>> = read();
