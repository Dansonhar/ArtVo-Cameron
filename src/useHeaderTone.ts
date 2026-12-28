/*
 * The header logo floats on the page with no plate behind it, so it has to
 * read on whatever passes beneath: cream sky, dark green panels, photos,
 * the night garden. This looks at what is under the logo and tells the
 * header whether it is sitting on something light or dark.
 */
import { useEffect } from "react";

type Tone = "light" | "dark";

const parse = (c: string): [number, number, number, number] | null => {
  const n = c.match(/-?[\d.]+/g)?.map(Number);
  if (!n || n.length < 3) return null;
  const srgb = c.startsWith("color(");
  const k = srgb ? 255 : 1;
  return [n[0] * k, n[1] * k, n[2] * k, n[3] ?? 1];
};

const luminance = ([r, g, b]: number[]) =>
  (0.299 * r + 0.587 * g + 0.114 * b) / 255;

let probe: CanvasRenderingContext2D | null = null;

/**
 * How bright a picture is under a given screen box. The garden's images are
 * served from the site itself, so a small canvas may read their pixels.
 * Honours cover / contain / stretched sizing with centred positioning.
 */
function pictureTone(
  src: CanvasImageSource,
  nw: number,
  nh: number,
  r: DOMRect,
  fit: string,
  box: DOMRect,
): Tone | "clear" | null {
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
  const x = Math.max(0, (box.left - r.left) * sx + ox);
  const y = Math.max(0, (box.top - r.top) * sy + oy);
  const w = Math.min(nw - x, box.width * sx);
  const h = Math.min(nh - y, box.height * sy);
  if (w <= 0 || h <= 0) return "clear";
  try {
    if (!probe) {
      const c = document.createElement("canvas");
      c.width = 12;
      c.height = 6;
      probe = c.getContext("2d", { willReadFrequently: true });
    }
    if (!probe) return null;
    probe.clearRect(0, 0, 12, 6);
    probe.drawImage(src, x, y, w, h, 0, 0, 12, 6);
    const d = probe.getImageData(0, 0, 12, 6).data;
    let sum = 0;
    let seen = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 100) continue; // transparent parts show what is behind
      sum += luminance([d[i], d[i + 1], d[i + 2]]);
      seen++;
    }
    if (seen < 24) return "clear";
    return sum / seen > 0.55 ? "light" : "dark";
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

/** Light or dark for one element's own paint, or null if it is see-through. */
function paintOf(el: Element, box: DOMRect): Tone | "photo" | null {
  const cs = getComputedStyle(el);
  // a layer waiting to cross-fade in (the other theme's art) is not seen
  if (Number(cs.opacity) < 0.15 || cs.visibility === "hidden") return null;
  if (el instanceof HTMLImageElement || el instanceof HTMLVideoElement) {
    const t =
      el instanceof HTMLImageElement
        ? pictureTone(
            el,
            el.naturalWidth,
            el.naturalHeight,
            el.getBoundingClientRect(),
            cs.objectFit,
            box,
          )
        : pictureTone(
            el,
            el.videoWidth,
            el.videoHeight,
            el.getBoundingClientRect(),
            cs.objectFit,
            box,
          );
    // a see-through part of a cut-out shows whatever lies behind it
    if (t === "clear") return null;
    return t ?? "photo";
  }
  const url = cs.backgroundImage.match(/url\(["']?([^"')]+)["']?\)/)?.[1];
  if (url) {
    const img = backgroundPicture(url);
    const t = img
      ? pictureTone(
          img,
          img.naturalWidth,
          img.naturalHeight,
          el.getBoundingClientRect(),
          cs.backgroundSize,
          box,
        )
      : null;
    if (t === "clear") return null;
    return t ?? "photo";
  }
  if (cs.backgroundImage.includes("gradient")) {
    const stops = (cs.backgroundImage.match(/(rgba?|color)\([^)]*\)/g) ?? [])
      .map(parse)
      .filter((s): s is [number, number, number, number] => !!s && s[3] > 0.3);
    if (stops.length) {
      const avg = [0, 1, 2].map(
        (i) => stops.reduce((t, s) => t + s[i], 0) / stops.length,
      );
      return luminance(avg) > 0.55 ? "light" : "dark";
    }
  }
  const bg = parse(cs.backgroundColor);
  if (bg && bg[3] > 0.4) return luminance(bg) > 0.55 ? "light" : "dark";
  return null;
}

export function useHeaderTone(deps: unknown[]) {
  useEffect(() => {
    const header = document.querySelector<HTMLElement>(".float-header");
    const brand = header?.querySelector<HTMLElement>(".brand");
    if (!header || !brand) return;
    let raf = 0;
    const sample = () => {
      const r = brand.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      let tone: Tone | null = null;
      for (const el of document.elementsFromPoint(x, y)) {
        if (header.contains(el)) continue;
        const paint = paintOf(el, r);
        if (!paint) continue;
        // photos are busy: the cream logo with its dark halo reads best
        tone = paint === "photo" ? "dark" : paint;
        break;
      }
      if (tone) header.dataset.tone = tone;
      else delete header.dataset.tone;
    };
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(sample);
    };
    schedule();
    // colours ease across a theme change; look again once they have settled
    const late = [600, 1600, 3200].map((t) => window.setTimeout(schedule, t));
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      late.forEach(clearTimeout);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
