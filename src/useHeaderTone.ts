/*
 * The header logo floats on the page with no plate behind it, so it has to
 * read on whatever passes beneath: cream sky, dark green panels, photos,
 * the night garden. This looks at what is under the logo and tells the
 * header whether it is sitting on something light or dark.
 *
 * It samples a few points across the logo. At each point it finds the
 * first thing actually painted there (a picture's own pixels, a linear
 * gradient's colour at that very spot, or a solid background) and
 * averages their brightness.
 */
import { useEffect } from "react";
import { onToneRelease } from "./film/tone";

type Rgba = [number, number, number, number];

const parse = (c: string): Rgba | null => {
  const n = c.match(/-?[\d.]+/g)?.map(Number);
  if (!n || n.length < 3) return null;
  const k = c.startsWith("color(") ? 255 : 1;
  return [n[0] * k, n[1] * k, n[2] * k, n[3] ?? 1];
};

const luminance = ([r, g, b]: number[]) =>
  (0.299 * r + 0.587 * g + 0.114 * b) / 255;

/** Split on commas that are not inside brackets. */
function splitTop(s: string) {
  const out: string[] = [];
  let depth = 0;
  let from = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "(") depth++;
    else if (s[i] === ")") depth--;
    else if (s[i] === "," && depth === 0) {
      out.push(s.slice(from, i).trim());
      from = i + 1;
    }
  }
  out.push(s.slice(from).trim());
  return out;
}

const DIRS: Record<string, number> = {
  "to top": 0,
  "to right": 90,
  "to bottom": 180,
  "to left": 270,
};

/** The colour a linear-gradient paints at screen point (x, y) of el. */
function linearAt(layer: string, r: DOMRect, x: number, y: number) {
  const body = layer.slice(layer.indexOf("(") + 1, layer.lastIndexOf(")"));
  const args = splitTop(body);
  let angle = 180;
  const first = args[0];
  if (/deg$/.test(first)) {
    angle = parseFloat(first);
    args.shift();
  } else if (first.startsWith("to ")) {
    angle = DIRS[first] ?? 180;
    args.shift();
  }
  const rad = (angle * Math.PI) / 180;
  const len =
    Math.abs(r.width * Math.sin(rad)) + Math.abs(r.height * Math.cos(rad));
  if (!len) return null;
  const t =
    ((x - (r.left + r.width / 2)) * Math.sin(rad) -
      (y - (r.top + r.height / 2)) * Math.cos(rad)) /
      len +
    0.5;
  // stops: colour plus an optional position (% or px)
  const stops: { c: Rgba; p: number | null }[] = [];
  for (const a of args) {
    const m = a.match(/^((?:rgba?|color)\([^)]*\))\s*(.*)$/);
    const c = m && parse(m[1]);
    if (!c) continue;
    const pos = m![2].split(/\s+/).filter(Boolean);
    const toT = (v: string) =>
      v.endsWith("%")
        ? parseFloat(v) / 100
        : v.endsWith("px")
          ? parseFloat(v) / len
          : null;
    if (pos.length === 2) {
      stops.push({ c, p: toT(pos[0]) }, { c, p: toT(pos[1]) });
    } else stops.push({ c, p: pos[0] ? toT(pos[0]) : null });
  }
  if (!stops.length) return null;
  if (stops[0].p === null) stops[0].p = 0;
  if (stops[stops.length - 1].p === null) stops[stops.length - 1].p = 1;
  for (let i = 1; i < stops.length - 1; i++) {
    if (stops[i].p !== null) continue;
    let j = i;
    while (stops[j].p === null) j++;
    const a = stops[i - 1].p!;
    const b = stops[j].p!;
    for (let k = i; k < j; k++)
      stops[k].p = a + ((b - a) * (k - i + 1)) / (j - i + 1);
  }
  if (t <= stops[0].p!) return stops[0].c;
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1];
    const b = stops[i];
    if (t <= b.p!) {
      const f = b.p! === a.p! ? 1 : (t - a.p!) / (b.p! - a.p!);
      return a.c.map((v, k) => v + (b.c[k] - v) * f) as Rgba;
    }
  }
  return stops[stops.length - 1].c;
}

let probe: CanvasRenderingContext2D | null = null;

/**
 * How bright a picture is around a screen point. The garden's images are
 * served from the site itself, so a small canvas may read their pixels.
 * Honours cover / contain / stretched sizing with centred positioning.
 * Returns "clear" where the picture is see-through.
 */
function pictureAt(
  src: CanvasImageSource,
  nw: number,
  nh: number,
  r: DOMRect,
  fit: string,
  x0: number,
  y0: number,
): number | "clear" | null {
  if (!nw || !nh || !r.width || !r.height) return null;
  let sx = nw / r.width;
  let sy = nh / r.height;
  let ox = 0;
  let oy = 0;
  if (fit === "cover" || fit === "contain") {
    const s =
      fit === "cover"
        ? Math.min(nw / r.width, nh / r.height)
        : Math.max(nw / r.width, nh / r.height);
    sx = sy = s;
    ox = (nw - r.width * s) / 2;
    oy = (nh - r.height * s) / 2;
  }
  const half = 14; // look at a small patch, not a single pixel
  const x = Math.max(0, (x0 - half - r.left) * sx + ox);
  const y = Math.max(0, (y0 - half - r.top) * sy + oy);
  const w = Math.min(nw - x, half * 2 * sx);
  const h = Math.min(nh - y, half * 2 * sy);
  if (w <= 0 || h <= 0) return "clear";
  try {
    if (!probe) {
      const c = document.createElement("canvas");
      c.width = c.height = 6;
      probe = c.getContext("2d", { willReadFrequently: true });
    }
    if (!probe) return null;
    probe.clearRect(0, 0, 6, 6);
    probe.drawImage(src, x, y, w, h, 0, 0, 6, 6);
    const d = probe.getImageData(0, 0, 6, 6).data;
    let sum = 0;
    let seen = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 100) continue;
      sum += luminance([d[i], d[i + 1], d[i + 2]]);
      seen++;
    }
    return seen < 12 ? "clear" : sum / seen;
  } catch {
    return null;
  }
}

/** Background pictures, loaded once into memory for sampling. */
const backgrounds = new Map<string, HTMLImageElement>();
function backgroundPicture(url: string) {
  let img = backgrounds.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    backgrounds.set(url, img);
  }
  return img.complete && img.naturalWidth ? img : null;
}

const PHOTO = 0.3; // unreadable picture: treat as dark, the cream logo reads best

/** Brightness one element paints at (x, y), or null if it is see-through. */
function paintAt(el: Element, x: number, y: number): number | null {
  const cs = getComputedStyle(el);
  // a layer waiting to cross-fade in (the other theme's art) is not seen
  if (Number(cs.opacity) < 0.15 || cs.visibility === "hidden") return null;
  const r = el.getBoundingClientRect();
  if (el instanceof HTMLImageElement || el instanceof HTMLVideoElement) {
    const [nw, nh] =
      el instanceof HTMLImageElement
        ? [el.naturalWidth, el.naturalHeight]
        : [el.videoWidth, el.videoHeight];
    const v = pictureAt(el, nw, nh, r, cs.objectFit, x, y);
    return v === "clear" ? null : (v ?? PHOTO);
  }
  if (cs.backgroundImage !== "none") {
    for (const layer of splitTop(cs.backgroundImage)) {
      const url = layer.match(/^url\(["']?([^"')]+)["']?\)/)?.[1];
      if (url) {
        const img = backgroundPicture(url);
        const v = img
          ? pictureAt(
              img,
              img.naturalWidth,
              img.naturalHeight,
              r,
              cs.backgroundSize,
              x,
              y,
            )
          : null;
        if (v === "clear") continue;
        return v ?? PHOTO;
      }
      // radial and conic layers here are dots, glows and sparkles:
      // decoration, not the ground the logo sits on
      if (layer.startsWith("linear-gradient(")) {
        const c = linearAt(layer, r, x, y);
        if (c && c[3] > 0.5) return luminance(c);
      }
    }
  }
  const bg = parse(cs.backgroundColor);
  if (bg && bg[3] > 0.5) return luminance(bg);
  return null;
}

export function useHeaderTone(deps: unknown[]) {
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".float-header");
    const brand = header?.querySelector<HTMLElement>(".brand");
    if (!header || !brand) return;
    let raf = 0;
    const sample = () => {
      // a scroll scene has declared the tone (film/tone.ts): leave it be
      if (header.hasAttribute("data-tone-lock")) return;
      const r = brand.getBoundingClientRect();
      const y = r.top + r.height / 2;
      const values: number[] = [];
      for (const f of [0.15, 0.32, 0.5, 0.68, 0.85]) {
        const x = r.left + r.width * f;
        for (const el of document.elementsFromPoint(x, y)) {
          if (header.contains(el)) continue;
          const v = paintAt(el, x, y);
          if (v === null) continue;
          values.push(v);
          break;
        }
      }
      if (!values.length) {
        delete header.dataset.tone;
        return;
      }
      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      header.dataset.tone = avg > 0.55 ? "light" : "dark";
    };
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(sample);
    };
    // Sampling forces layout and hit-testing, so while scrolling look at most
    // every 180ms, and once more when the page comes to rest
    let last = 0;
    let rest = 0;
    const onScroll = () => {
      const now = performance.now();
      if (now - last > 180) {
        last = now;
        schedule();
      }
      clearTimeout(rest);
      rest = window.setTimeout(schedule, 140);
    };
    schedule();
    // colours ease across a theme change; look again once they have settled
    const late = [600, 1600, 3200].map((t) => window.setTimeout(schedule, t));
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", schedule);
    // look again as soon as the last scene lets go of the tone
    const unlock = onToneRelease(schedule);
    return () => {
      unlock();
      cancelAnimationFrame(raf);
      clearTimeout(rest);
      late.forEach(clearTimeout);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", schedule);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
