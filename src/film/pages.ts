/**
 * The page film: one scroll-linked opening touch on each inner page.
 *
 * App calls usePageFilm(page) once. For the page on screen it finds its
 * elements by selector and puts a few small scenes on the scroll clock.
 * Nothing is pinned and nothing waits for the scroll: a scene only nudges
 * pictures that are already laid out, with transform and opacity, and
 * reads every position in measure. The page is keyed by route and mounts
 * afresh, so all that is set up here is undone when the route changes.
 *
 * With FLAGS.pageIntros off, or under reduced motion, the pages are plain
 * and complete. The map's opening unfold has its own flag, mapUnfold.
 */
import { useLayoutEffect } from "react";
import { finePointer } from "../motion";
import {
  FLAGS,
  addScene,
  clamp,
  clamp01,
  lerp,
  reducedMotion,
  refresh,
  requestFrame,
  setToneLock,
  smooth,
  toneUnderHeader,
  watchReducedMotion,
} from "./index";
import type { Frame, Tone } from "./index";

/** What a set-up works with: the routed page and what to undo when it goes. */
type Stage = { root: HTMLElement; undo: (() => void)[] };

/* ------------------------------------------------------------- utilities */

type Styled = Element & ElementCSSInlineStyle;

/** One element's transform and opacity, written only when they change. */
type Pen = { el: Styled; transform: string; opacity: string };

const pen = (el: Styled): Pen => ({ el, transform: "", opacity: "" });

function move(p: Pen, transform: string) {
  if (p.transform !== transform) p.el.style.transform = p.transform = transform;
}

function fade(p: Pen, opacity: number) {
  const value = String(Math.round(opacity * 100) / 100);
  if (p.opacity !== value) p.el.style.opacity = p.opacity = value;
}

/** Back to what the stylesheet says. */
function rest(p: Pen) {
  if (p.transform) p.el.style.transform = p.transform = "";
  if (p.opacity) p.el.style.opacity = p.opacity = "";
}

const round1 = (v: number) => Math.round(v * 10) / 10;
const round2 = (v: number) => Math.round(v * 100) / 100;
const round4 = (v: number) => Math.round(v * 10000) / 10000;

/**
 * Where an element is laid out in the page, from offsets alone, so a
 * transform in flight (a picture settling in, a scrub) does not move the
 * answer. Reads layout: measure only.
 */
function place(el: HTMLElement) {
  let top = 0;
  let left = 0;
  for (
    let n: Element | null = el;
    n instanceof HTMLElement;
    n = n.offsetParent
  ) {
    top += n.offsetTop;
    left += n.offsetLeft;
    if (n !== el) {
      top += n.clientTop;
      left += n.clientLeft;
    }
  }
  return { top, left };
}

/**
 * A box's trip across the screen: 0 as its top edge meets the bottom of
 * the screen, 1 as its bottom edge leaves the top.
 */
const crossing = (top: number, height: number, frame: Frame) =>
  clamp01((frame.y + frame.vh - top) / (frame.vh + height));

/** Phones get shorter travel. */
const phone = (frame: Frame) => frame.vw <= 700;

/* -------------------------------------------------------- frame in frame */

/** How far a picture slides inside its window, as a share of its height. */
const SLIDE = 0.04;

/**
 * Frame in frame: a picture a little larger than its rounded window
 * settles from a zoom and slides inside it while the window crosses the
 * screen. `scene` is a plain box in normal flow around the window.
 */
function frameInFrame(
  stage: Stage,
  scene: HTMLElement | null,
  windowEl: HTMLElement | null,
) {
  const picture = windowEl?.querySelector<HTMLElement>(".dn-image");
  if (!scene || !windowEl || !picture) return;
  const ink = pen(picture);
  let top = 0;
  let height = 0;
  stage.undo.push(
    addScene({
      el: scene,
      measure(box) {
        top = box.top + place(windowEl).top - place(scene).top;
        height = windowEl.offsetHeight;
      },
      render(frame) {
        if (reducedMotion()) return rest(ink);
        const p = crossing(top, height, frame);
        // never smaller than the slide needs, so no edge of it ever shows
        const zoom = (1 + 2 * SLIDE) * lerp(1.12, 1, p);
        const y = lerp(-SLIDE, SLIDE, p) * 100;
        move(ink, `translate3d(0,${round2(y)}%,0) scale(${round4(zoom)})`);
      },
    }),
    () => rest(ink),
  );
}

/* ------------------------------------------------------------ header tone */

type Span = { from: number; to: number };

/** After the page's layout last changed, wait this long before reading it. */
const SETTLE = 450;
/** A theme change eases its colours: the sampler decides until it is over. */
const THEME_SETTLE = 3400;

/** What one element paints under the logo: nothing, a flat tone, or a mix. */
function painted(el: Element, cs: CSSStyleDeclaration): Tone | "none" | "busy" {
  if (
    el instanceof HTMLImageElement ||
    el instanceof HTMLVideoElement ||
    el instanceof HTMLCanvasElement
  )
    return "busy";
  const image = cs.backgroundImage;
  if (image.includes("url(") || image.includes("linear-gradient("))
    return "busy";
  return flat(cs.backgroundColor);
}

/** The tone of a background colour (the header sampler's own measure). */
function flat(colour: string): Tone | "none" | "busy" {
  const n = colour.match(/[\d.]+/g)?.map(Number);
  if (!n || n.length < 3) return "none";
  const alpha = n[3] ?? 1;
  // the sampler looks through anything half clear, and so do we
  if (alpha <= 0.5) return "none";
  if (alpha < 0.98) return "busy";
  const k = colour.startsWith("color(") ? 255 : 1;
  const light = ((0.299 * n[0] + 0.587 * n[1] + 0.114 * n[2]) * k) / 255;
  // too close to call: leave it to the sampler
  if (Math.abs(light - 0.55) < 0.1) return "busy";
  return light > 0.55 ? "light" : "dark";
}

/**
 * Declare the header tone wherever the logo sits on plain ground.
 *
 * The header's sampler reads pixels under the logo several times a second
 * while the page scrolls. On these pages the ground is a flat section
 * colour most of the way down, so this works out once, in measure, the
 * stretches of scroll where nothing but that colour is under the logo and
 * holds the tone there: the sampler rests. Wherever a picture, a card or a
 * panel passes under the logo it lets go and the sampler decides, exactly
 * as before. It follows the sampler's own rules (what a pointer passes
 * through is not seen, half-clear colours do not count), so the logo reads
 * as it did.
 */
function headerTone(stage: Stage, section: HTMLElement) {
  const brand = document.querySelector<HTMLElement>(".float-header .brand");
  const site = section.closest<HTMLElement>(".moonlight-site");
  if (!brand || !site) return;
  const owner = `page-${section.id}`;
  /** Scroll positions where the answer changes, and the answer after each. */
  let cuts: number[] = [];
  let tones: (Tone | null)[] = [];
  /** The table matches the page as it is laid out now. */
  let known = false;
  /** The next measure is ours: read the page. */
  let due = false;
  let timer = 0;
  /** Until then the colours are still easing: do not read them. */
  let quiet = 0;

  const forget = (wait: number) => {
    known = false;
    setToneLock(owner, null);
    window.clearTimeout(timer);
    timer = window.setTimeout(
      () => {
        due = true;
        refresh();
      },
      Math.max(wait, quiet - performance.now()),
    );
  };

  const read = (frame: Frame) => {
    cuts = [];
    tones = [];
    const logo = brand.getBoundingClientRect();
    const ground = flat(getComputedStyle(section).backgroundColor);
    if (!logo.width || ground === "none" || ground === "busy") return;
    // the band of the screen the logo takes, with a little air
    const lo = logo.top - 6;
    const hi = logo.bottom + 6;
    const left = logo.left - 10;
    const right = logo.right + 10;
    // pictures drift and settle: allow for where they may yet be
    const slack = Math.max(72, frame.vh * 0.12);
    const y = frame.y;
    const grounds: (Span & { tone: Tone })[] = [];
    const busy: Span[] = [];
    /** Somewhere in this stretch the logo may be over the box. */
    const cover = (top: number, bottom: number) =>
      busy.push({ from: top + y - hi - slack, to: bottom + y - lo + slack });
    /** A flat ground: known while the logo is wholly inside it. */
    const lay = (top: number, bottom: number, tone: Tone) => {
      // (nothing lies above the top of the page: no edge to be astride)
      const first = top + y <= 0;
      grounds.push({
        from: first ? -1e6 : top + y - lo + 8,
        to: bottom + y - hi - 8,
        tone,
      });
      // astride an edge, the logo is over two things at once
      if (!first) busy.push({ from: top + y - hi - 8, to: top + y - lo + 8 });
      busy.push({ from: bottom + y - hi - 8, to: bottom + y - lo + 8 });
    };
    const visit = (el: Element) => {
      // (drawings are thin lines and icons: the sampler never counted them)
      if (!(el instanceof HTMLElement)) return;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") return;
      const r = el.getBoundingClientRect();
      const across = r.right > left && r.left < right && r.height > 0;
      if (cs.position === "sticky") {
        const parent = el.parentElement?.getBoundingClientRect();
        // stuck clear of the logo, it only passes under it once its
        // container carries it off the screen
        if (across && parent)
          cover(
            parseFloat(cs.top) >= hi ? parent.bottom - r.height : parent.top,
            parent.bottom,
          );
        return;
      }
      if (across && cs.pointerEvents !== "none") {
        const paint = painted(el, cs);
        if (paint === "busy") cover(r.top, r.bottom);
        else if (paint !== "none") {
          const wide = r.left <= left && r.right >= right;
          if (wide && r.height > (hi - lo) * 3) lay(r.top, r.bottom, paint);
          else cover(r.top, r.bottom);
        }
      }
      for (const child of el.children) visit(child);
    };
    const box = section.getBoundingClientRect();
    lay(box.top, box.bottom, ground);
    for (const child of section.children) visit(child);

    busy.sort((a, b) => a.from - b.from);
    const mixed: Span[] = [];
    for (const s of busy) {
      const last = mixed[mixed.length - 1];
      if (last && s.from <= last.to) last.to = Math.max(last.to, s.to);
      else mixed.push({ from: s.from, to: s.to });
    }
    const edges = new Set<number>();
    for (const s of [...grounds, ...mixed]) edges.add(s.from).add(s.to);
    cuts = [...edges].sort((a, b) => a - b);
    tones = cuts.map((from, i) => {
      const mid = i + 1 < cuts.length ? (from + cuts[i + 1]) / 2 : from + 1;
      if (mixed.some((s) => mid >= s.from && mid < s.to)) return null;
      // the ground met last lies on top
      let tone: Tone | null = null;
      for (const g of grounds) if (mid >= g.from && mid < g.to) tone = g.tone;
      return tone;
    });
  };

  const at = (y: number): Tone | null => {
    let a = 0;
    let b = cuts.length - 1;
    let found = -1;
    while (a <= b) {
      const mid = (a + b) >> 1;
      if (cuts[mid] <= y) {
        found = mid;
        a = mid + 1;
      } else b = mid - 1;
    }
    return found < 0 ? null : tones[found];
  };

  // cards filter in and out and panels open without the page changing size
  const changes = new MutationObserver(() => forget(SETTLE));
  changes.observe(section, { childList: true, subtree: true });
  const theme = new MutationObserver(() => {
    quiet = performance.now() + THEME_SETTLE;
    forget(THEME_SETTLE);
  });
  theme.observe(site, { attributes: true, attributeFilter: ["data-theme"] });

  stage.undo.push(
    addScene({
      el: section,
      measure(_box, frame) {
        if (!due) return forget(SETTLE);
        due = false;
        read(frame);
        known = true;
      },
      render(frame, box) {
        toneUnderHeader(owner, known ? at(frame.y) : null, box, frame);
      },
      onLeave() {
        setToneLock(owner, null);
      },
    }),
    () => {
      window.clearTimeout(timer);
      changes.disconnect();
      theme.disconnect();
      setToneLock(owner, null);
    },
  );
}

/* ---------------------------------------------------------------- Discover */

/** The soft light on Discover follows a mouse: one disc, moved by transform. */
function glow(stage: Stage, section: HTMLElement) {
  const disc = section.querySelector<HTMLElement>(".pgf-glow");
  if (!disc || !FLAGS.pointerDepth || !finePointer()) return;
  // where the disc rests, in the page (the stylesheet's 80% and 310px)
  let restX = 0;
  let restY = 0;
  let x = 0;
  let y = 0;
  let raf = 0;
  const paint = () => {
    raf = 0;
    disc.style.transform = `translate3d(${round1(x - restX)}px,${round1(y - restY)}px,0)`;
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || reducedMotion()) return;
    x = e.pageX;
    y = e.pageY;
    disc.classList.add("is-following");
    if (!raf) raf = requestAnimationFrame(paint);
  };
  const onLeave = () => {
    cancelAnimationFrame(raf);
    raf = 0;
    disc.classList.remove("is-following");
    disc.style.transform = "";
  };
  section.addEventListener("pointermove", onMove, { passive: true });
  section.addEventListener("pointerleave", onLeave);
  stage.undo.push(
    addScene({
      el: section,
      measure(box) {
        restX = place(section).left + section.offsetWidth * 0.8;
        restY = box.top + 310;
      },
      render() {},
    }),
    () => {
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
      onLeave();
    },
  );
}

function discover(stage: Stage) {
  const section = stage.root.querySelector<HTMLElement>(".discover-landscape");
  if (!section) return;
  glow(stage, section);
  if (!FLAGS.pageIntros) return;

  // The ridges settle into place over the first 45% of a screen of scroll,
  // and ease back so the gallery and the cards read over them
  const ridges = section.querySelector<HTMLElement>(".pgf-settle");
  if (ridges) {
    const ink = pen(ridges);
    stage.undo.push(
      addScene({
        el: section,
        render(frame) {
          if (reducedMotion()) return rest(ink);
          const p = clamp01(frame.y / (frame.vh * 0.45));
          const e = 1 - (1 - p) * (1 - p);
          move(
            ink,
            `translate3d(0,${round2(lerp(5, 0, e))}%,0) scale(${round4(lerp(1.14, 1, e))})`,
          );
          fade(ink, lerp(1, 0.68, e));
        },
      }),
      () => rest(ink),
    );
  }
  frameInFrame(
    stage,
    section.querySelector<HTMLElement>(".gallery-feature"),
    section.querySelector<HTMLElement>(".gallery-hero"),
  );
  headerTone(stage, section);
}

/* --------------------------------------------------------------- Astrobani */

/** How many points of the path to keep: she moves in straight steps between. */
const SAMPLES = 160;
/** Where on the screen the story is being read: she walks at this height. */
const STORY_LINE = 0.58;

/**
 * The story path: its golden trail fades in stretch by stretch as the
 * story reaches it, and on wide screens a small Astrobani walks the line.
 */
function ride(stage: Stage, section: HTMLElement) {
  const map = section.querySelector<HTMLElement>(".journey-map");
  const track = map?.querySelector<HTMLElement>(".story-path");
  // (she walks the wide route: it is the only one she is ever shown on)
  const ghost = track?.querySelector<SVGPathElement>(
    ".pgf-route-wide .path-ghost",
  );
  if (!map || !track || !ghost) return;
  const all = [...track.querySelectorAll<SVGSVGElement>(".pgf-trail")].map(
    (el) => ({
      el,
      ink: pen(el),
      from: Number(el.dataset.from),
      to: Number(el.dataset.to),
    }),
  );
  /** The stretches of the route this screen shows. */
  let trails = all;
  const riderEl = track.querySelector<HTMLElement>(".pgf-rider");
  const rider = riderEl && pen(riderEl);
  const copies = [...map.querySelectorAll<HTMLElement>(".stop-copy")];

  // The line, as shares of its box. It only ever runs down the page, so a
  // height on it names one point.
  const xs: number[] = [];
  const ys: number[] = [];
  /** How much of her shows at each point: she steps aside for the words. */
  const show: number[] = [];
  let top = 0;
  let width = 0;
  let height = 0;
  let riderW = 0;
  let riderH = 0;

  stage.undo.push(
    addScene({
      el: map,
      measure(box) {
        const origin = place(track);
        top = box.top + origin.top - place(map).top;
        width = track.offsetWidth;
        height = track.offsetHeight;
        riderW = riderEl?.offsetWidth ?? 0;
        riderH = riderEl?.offsetHeight ?? 0;
        trails = all.filter((t) => getComputedStyle(t.el).display !== "none");
        for (const t of all) if (!trails.includes(t)) rest(t.ink);
        if (!xs.length) {
          const view = ghost.ownerSVGElement!.viewBox.baseVal;
          const length = ghost.getTotalLength();
          for (let i = 0; i <= SAMPLES; i++) {
            const pt = ghost.getPointAtLength((length * i) / SAMPLES);
            xs.push(pt.x / view.width);
            ys.push(pt.y / view.height);
          }
        }
        if (!riderH) return;
        // The line keeps clear of the words. Should a layout ever put her
        // over a stop's copy all the same, she fades out there and back in
        // once she is past: words have no ground of their own to read on.
        const words = copies.map((copy) => {
          const at = place(copy);
          const l = at.left - origin.left;
          const t = at.top - origin.top;
          return { l, t, r: l + copy.offsetWidth, b: t + copy.offsetHeight };
        });
        // (the picture of her has clear margins: test the part that shows)
        const half = riderW / 2 - 8;
        const hidden = xs.map((x, i) => {
          const px = x * width;
          const py = ys[i] * height;
          return words.some(
            (w) =>
              px + half > w.l &&
              px - half < w.r &&
              py > w.t &&
              py - riderH + 6 < w.b,
          );
        });
        for (let i = 0; i <= SAMPLES; i++) {
          let near = Infinity;
          for (let j = 0; j <= SAMPLES; j++)
            if (hidden[j])
              near = Math.min(near, Math.abs(ys[i] - ys[j]) * height);
          show[i] = clamp01(near / 56);
        }
      },
      render(frame) {
        if (reducedMotion()) {
          for (const trail of trails) rest(trail.ink);
          if (rider) rest(rider);
          return;
        }
        // how far down the line the story has been read
        const f =
          height > 0
            ? clamp01((frame.y + frame.vh * STORY_LINE - top) / height)
            : 0;
        // each stretch is alight by the time she is most of the way along
        for (const trail of trails)
          fade(
            trail.ink,
            clamp01((f - trail.from) / ((trail.to - trail.from) * 0.7)),
          );
        if (!rider || !riderH) return;
        let i = 0;
        let j = SAMPLES;
        while (j - i > 1) {
          const mid = (i + j) >> 1;
          if (ys[mid] <= f) i = mid;
          else j = mid;
        }
        const run = ys[j] - ys[i];
        const t = run > 0 ? clamp01((f - ys[i]) / run) : 0;
        const x = lerp(xs[i], xs[j], t) * width;
        // she leans the way the line is taking her
        const slope = run > 0 ? ((xs[j] - xs[i]) * width) / (run * height) : 0;
        move(
          rider,
          `translate3d(${round1(x - riderW / 2)}px,${round1(f * height - riderH)}px,0) rotate(${round1(clamp(slope * 4, -9, 9))}deg)`,
        );
        fade(rider, lerp(show[i], show[j], t));
      },
    }),
    () => {
      for (const trail of all) rest(trail.ink);
      if (rider) rest(rider);
    },
  );
}

function astrobani(stage: Stage) {
  const section = stage.root.querySelector<HTMLElement>(".astrobani");
  if (!section || !FLAGS.pageIntros) return;

  // The hello picture drifts up and tips over the first half screen: with
  // the tilt it settled in at, from -4 to +2 degrees
  const hello = section.querySelector<HTMLElement>(".pgf-drift");
  if (hello) {
    const ink = pen(hello);
    stage.undo.push(
      addScene({
        el: section,
        render(frame) {
          if (reducedMotion()) return rest(ink);
          const p = clamp01(frame.y / (frame.vh * 0.5));
          move(
            ink,
            `translate3d(0,${round2(-6 * p)}%,0) rotate(${round2(6 * p)}deg)`,
          );
        },
      }),
      () => rest(ink),
    );
  }
  ride(stage, section);
  headerTone(stage, section);
}

/* --------------------------------------------------------------------- Map */

/** Wide enough for the map to sit beside its list and stick. */
const UNFOLD_QUERY =
  "(min-width: 1000px) and (prefers-reduced-motion: no-preference)";

/**
 * The map's opening unfold, once per visit to the page, wide screens only.
 *
 * The real map is never tilted and never wrapped: it sticks, and its pins
 * must be usable from the first moment. Instead a picture-only copy of it
 * (no pins, no buttons, hidden from assistive technology, deaf to the
 * pointer) is laid over it in the slot beside it, opens flat in about a
 * second on its own clock, and fades off the real map as the pins drop in.
 * The stylesheet does all the moving; this only says which act is on, by
 * data-unfold on the section: wait, open, land, done.
 */
function unfold(stage: Stage, section: HTMLElement) {
  const layout = section.querySelector<HTMLElement>(".map-layout");
  const art = layout?.querySelector<HTMLElement>(".map-art");
  const slot = layout?.querySelector<HTMLElement>(".pgf-unfold");
  const picture = art?.querySelector<HTMLImageElement>(".map-canvas > img");
  if (!layout || !art || !slot || !picture) return;
  if (!FLAGS.mapUnfold || !window.matchMedia(UNFOLD_QUERY).matches) return;

  let act: "wait" | "open" | "land" | "done" = "wait";
  let asked = false;
  const timers: number[] = [];
  const later = (fn: () => void, ms: number) =>
    timers.push(window.setTimeout(fn, ms));
  const say = (next: typeof act) => {
    act = next;
    section.dataset.unfold = next;
  };
  /**
   * Straight to the plain map, with nothing left moving. A pin never moves
   * or restarts its entrance here: someone may be half way through
   * pressing it.
   */
  const finish = () => {
    if (act === "done") return;
    timers.forEach((t) => window.clearTimeout(t));
    slot.replaceChildren();
    say("done");
  };
  /**
   * Never mind: the page opens the way it always has. Only for the very
   * first moment, before the old entrance could have been seen to start.
   */
  const skip = () => {
    if (act !== "wait") return;
    timers.forEach((t) => window.clearTimeout(t));
    act = "done";
    delete section.dataset.unfold;
  };
  const land = () => {
    if (act !== "open") return;
    say("land");
    // the copy has faded: take it away; then let the pins finish dropping
    later(() => slot.replaceChildren(), 380);
    later(finish, 1250);
  };
  const open = (src: string) => {
    if (act !== "wait") return;
    const sheet = document.createElement("div");
    sheet.className = "pgf-sheet";
    for (let k = 0; k < 3; k++) {
      const fold = document.createElement("div");
      fold.className = `pgf-fold pgf-fold-${k}`;
      const face = document.createElement("div");
      face.className = "pgf-face";
      const img = new Image();
      img.alt = "";
      img.draggable = false;
      img.src = src;
      face.append(img);
      fold.append(face);
      sheet.append(fold);
    }
    sheet.addEventListener("animationend", (e) => {
      if (e.target === sheet) land();
    });
    slot.replaceChildren(sheet);
    say("open");
    // (should the animation never report back)
    later(land, 1500);
  };

  say("wait");
  // someone is already using the map, or the picture under the copy is
  // about to change: end the show at once
  const hands: [EventTarget, string][] = [
    [layout, "pointerdown"],
    [layout, "keydown"],
    [layout, "focusin"],
    [window, "resize"],
  ];
  for (const [target, type] of hands)
    target.addEventListener(type, finish, { capture: true, passive: true });
  const theme = new MutationObserver(finish);
  const site = section.closest(".moonlight-site");
  if (site)
    theme.observe(site, { attributes: true, attributeFilter: ["data-theme"] });

  stage.undo.push(
    addScene({
      el: section,
      // the first measure decides: is enough of the map on screen to be
      // worth unfolding, and is its picture ready?
      measure(_box, frame) {
        if (asked) return;
        asked = true;
        const r = art.getBoundingClientRect();
        const seen = Math.min(r.bottom, frame.vh) - Math.max(r.top, 0);
        const src = picture.currentSrc || picture.src;
        if (act !== "wait" || !r.height || seen < r.height * 0.25 || !src)
          return skip();
        slot.style.setProperty("--pgf-w", `${round2(r.width)}px`);
        const copy = new Image();
        copy.src = src;
        copy.decode().then(() => open(src), finish);
        // a slow picture is not worth holding the map back for
        later(() => act === "wait" && finish(), 900);
      },
      render() {},
    }),
    () => {
      for (const [target, type] of hands)
        target.removeEventListener(type, finish, { capture: true });
      theme.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
      slot.replaceChildren();
      act = "done";
      delete section.dataset.unfold;
    },
  );
}

function map(stage: Stage) {
  const section = stage.root.querySelector<HTMLElement>(".map-section");
  if (!section) return;
  unfold(stage, section);
  if (FLAGS.pageIntros) headerTone(stage, section);
}

/* ------------------------------------------------------------------- Visit */

function visit(stage: Stage) {
  const section = stage.root.querySelector<HTMLElement>(".visit-section");
  if (!section || !FLAGS.pageIntros) return;
  frameInFrame(
    stage,
    section.querySelector<HTMLElement>(".visit-main"),
    section.querySelector<HTMLElement>(".pgf-window"),
  );
  headerTone(stage, section);
}

/* ---------------------------------------------------------------- Business */

function business(stage: Stage) {
  const section = stage.root.querySelector<HTMLElement>(".business");
  if (!section || !FLAGS.pageIntros) return;
  const hero = section.querySelector<HTMLElement>(".business-hero");
  const art = hero?.querySelector<HTMLElement>(".business-art");
  const sticker = art?.querySelector<HTMLElement>(".pgf-sticker");
  if (hero && art && sticker) {
    // A two-speed pair over the first 60% of a screen: the photo rises
    // 3% of the screen, the candy 10% and tips from -8 to -2 degrees
    // (it rides inside the photo's box, so it adds the difference)
    const photoInk = pen(art);
    const candyInk = pen(sticker);
    let centreX = 0;
    let centreY = 0;
    let reach = 1;
    const off = addScene({
      el: hero,
      measure() {
        const at = place(art);
        centreX = at.left + art.offsetWidth / 2;
        centreY = at.top + art.offsetHeight / 2;
        reach = Math.max(art.offsetWidth, art.offsetHeight);
      },
      render(frame) {
        if (reducedMotion()) {
          rest(photoInk);
          rest(candyInk);
          return;
        }
        const p = clamp01(frame.y / (frame.vh * 0.6));
        const unit = (frame.vh / 100) * (phone(frame) ? 0.5 : 1);
        move(photoInk, `translate3d(0,${round1(-3 * unit * p)}px,0)`);
        move(
          candyInk,
          `translate3d(0,${round1(-7 * unit * p)}px,0) rotate(${round2(6 * p)}deg)`,
        );
      },
    });
    stage.undo.push(off, () => {
      rest(photoInk);
      rest(candyInk);
    });

    // Both lean up to 4px toward a mouse. The lean is the translate
    // property, eased by the stylesheet, so it never fights the scroll
    if (FLAGS.pointerDepth && finePointer()) {
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse" || reducedMotion()) return;
        const x = clamp((e.pageX - centreX) / reach, -1, 1) * 4;
        const y = clamp((e.pageY - centreY) / reach, -1, 1) * 4;
        art.style.translate = `${round1(x)}px ${round1(y)}px`;
      };
      const onLeave = () => {
        art.style.translate = "";
      };
      section.addEventListener("pointermove", onMove, { passive: true });
      section.addEventListener("pointerleave", onLeave);
      stage.undo.push(() => {
        section.removeEventListener("pointermove", onMove);
        section.removeEventListener("pointerleave", onLeave);
        onLeave();
      });
    }
  }
  headerTone(stage, section);
}

/* -------------------------------------------------------- Behind the Magic */

/**
 * How far each frame of the contact sheet drifts as it crosses the screen,
 * in hundredths of the screen's height: from, as it comes in at the
 * bottom, to, as it leaves at the top. In the order of the page.
 */
const DRIFT: [number, number][] = [
  [3, -2],
  [4.5, -3],
  [6, -4],
  [-3, 2.5],
  [-4, 5],
];
/** House lights take this long to come down or up, in ms. */
const LIGHTS = 450;

function making(stage: Stage) {
  const section = stage.root.querySelector<HTMLElement>(".making");
  if (!section || !FLAGS.pageIntros) return;
  const sheet = section.querySelector<HTMLElement>(".photo-story");
  if (sheet) {
    const cells = [...sheet.querySelectorAll<HTMLElement>(".pgf-cell")].map(
      (el, i) => ({
        el,
        ink: pen(el),
        drift: DRIFT[i % DRIFT.length],
        tilt: Number(el.dataset.tilt) || 0,
        film: el.querySelector("video"),
        top: 0,
        height: 0,
        /** House lights for this frame: 0 down, 1 fully up. */
        lit: 0,
        goal: 0,
      }),
    );

    stage.undo.push(
      addScene({
        el: sheet,
        measure(box) {
          const origin = place(sheet).top;
          for (const cell of cells) {
            cell.top = box.top + place(cell.el).top - origin;
            cell.height = cell.el.offsetHeight;
          }
        },
        render(frame) {
          const still = reducedMotion();
          const small = phone(frame);
          const unit = (frame.vh / 100) * (small ? 0.5 : 1);
          for (const cell of cells) {
            if (still) {
              rest(cell.ink);
              continue;
            }
            const p = crossing(cell.top, cell.height, frame);
            const y = lerp(cell.drift[0], cell.drift[1], p) * unit;
            // passing the middle of the screen a frame relaxes to 40% of
            // its tilt; while its film plays it stands straight
            const relax = small ? 0 : 0.6 * smooth(1 - Math.abs(2 * p - 1));
            const up = smooth(cell.lit);
            const keep = (1 - relax) * (1 - up);
            const turn = round2(cell.tilt * (keep - 1));
            const grow = up > 0 ? ` scale(${round4(1 + 0.03 * up)})` : "";
            move(
              cell.ink,
              `translate3d(0,${round1(y)}px,0) rotate(${turn}deg)${grow}`,
            );
          }
        },
      }),
      () => cells.forEach((cell) => rest(cell.ink)),
    );

    // House lights: while one film plays its frame straightens and grows a
    // little and the other pictures dim; starting another pauses the first
    let raf = 0;
    let last = 0;
    const step = (now: number) => {
      const dt = Math.min(64, now - last) / LIGHTS;
      last = now;
      let moving = false;
      for (const cell of cells) {
        if (cell.lit === cell.goal) continue;
        cell.lit =
          cell.lit < cell.goal
            ? Math.min(cell.goal, cell.lit + dt)
            : Math.max(cell.goal, cell.lit - dt);
        if (cell.lit !== cell.goal) moving = true;
      }
      // the clock draws the frames: ask it for this one
      requestFrame();
      raf = moving ? requestAnimationFrame(step) : 0;
    };
    const lights = (playing: HTMLVideoElement | null) => {
      sheet.classList.toggle("pgf-lights", !!playing);
      for (const cell of cells) {
        const on = !!playing && cell.film === playing;
        cell.el.classList.toggle("pgf-lit", on);
        cell.goal = on ? 1 : 0;
        if (playing && cell.film && !on && !cell.film.paused) cell.film.pause();
      }
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(step);
      }
    };
    let showing: HTMLVideoElement | null = null;
    const onPlay = (e: Event) => {
      showing = e.target as HTMLVideoElement;
      lights(showing);
    };
    const onStop = (e: Event) => {
      // (a film paused because another one started is not the one showing)
      if (e.target !== showing) return;
      showing = null;
      lights(null);
    };
    for (const cell of cells) {
      cell.film?.addEventListener("play", onPlay);
      cell.film?.addEventListener("pause", onStop);
      cell.film?.addEventListener("ended", onStop);
    }
    stage.undo.push(() => {
      cancelAnimationFrame(raf);
      for (const cell of cells) {
        cell.film?.removeEventListener("play", onPlay);
        cell.film?.removeEventListener("pause", onStop);
        cell.film?.removeEventListener("ended", onStop);
        cell.el.classList.remove("pgf-lit");
      }
      sheet.classList.remove("pgf-lights");
    });
  }
  headerTone(stage, section);
}

/* -------------------------------------------------------------------- hook */

const PAGES: Record<string, (stage: Stage) => void> = {
  discover,
  astrobani,
  map,
  visit,
  business,
  "behind-the-magic": making,
};

/** Set up the page film for the routed page. Call once, in App. */
export function usePageFilm(page: string): void {
  useLayoutEffect(() => {
    const root = document.querySelector<HTMLElement>(`main .page-${page}`);
    const setUp = PAGES[page];
    if (!root || !setUp) return;
    const stage: Stage = { root, undo: [] };
    // .pgf-on gives the moving pictures their own layers: only while the
    // film is live
    const live = () =>
      root.classList.toggle("pgf-on", FLAGS.pageIntros && !reducedMotion());
    live();
    stage.undo.push(watchReducedMotion(live), () =>
      root.classList.remove("pgf-on"),
    );
    setUp(stage);
    return () => {
      for (let i = stage.undo.length - 1; i >= 0; i--) stage.undo[i]();
    };
  }, [page]);
}
