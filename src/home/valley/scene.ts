/*
 * The valley film's scroll scene: one clock for the opening and the day-to-
 * night journey.
 *
 * Everything on the stage follows one number, the time of day `t` (see
 * Sky.tsx). It is a straight-line function of the scroll position through
 * a handful of stops, cached in measure:
 *
 *   top of the page                      just before sunrise
 *   where anchor navigation lands for    that chapter's data-time
 *     each chapter (valley.css sets these with scroll margins)
 *   where the stage lets go              deep night
 *
 * Nothing is smoothed or delayed: the same scroll position always shows the
 * same picture, and scrolling up runs the day backwards. The header's
 * day/night switch never moves this clock; it only changes which sky and
 * painting the opening rests on (`theme`).
 *
 * measure() is the only place layout is read. render() writes transforms and
 * opacities (each only when its value changed), paints one frame of the
 * valley, and reads nothing from the page.
 */
import type { RefObject } from "react";
import { NIGHT_FROM } from "../../DayNight";
import {
  LEVEL,
  SKY_TIMES,
  arc,
  moonA,
  moonLevel,
  sunA,
  sunLow,
} from "../../Sky";
import {
  clamp01,
  fitGuard,
  lerp,
  piecewise,
  setToneLock,
  smooth,
  toneUnderHeader,
} from "../../film";
import type {
  Box,
  FilmHandle,
  Frame,
  Scene,
  Tone,
  ValleySet,
} from "../../film";
import type { WindowHandle } from "./Stage";

/** The time of day at the top of the page and where the stage lets go. */
const T_START = -0.03;
const T_END = 0.97;

/**
 * Where the filmed valley is at each time of day, 0 first frame .. 1 last.
 * The footage barely changes through the morning and turns quickly at dusk,
 * so the day takes few frames and the sunset many. (It never stands still:
 * even under the opening the cloud shadows drift a little.)
 */
// prettier-ignore
const FRAME_AT = piecewise([
  [T_START, 0], [0.1, 0.025], [0.42, 0.09], [0.6, 0.19], [0.71, 0.32],
  [0.76, 0.46], [0.8, 0.57], [0.88, 0.74], [T_END, 1],
]);

/** From the top of the screen to the middle of the header's logo, px. */
const HEADER_LINE = 44;
/** Painting proportions. */
const ASPECT = 640 / 1493;
/** How beats hand over: see --vf-beat in valley.css. */
const FADE = 0;
const PUSH = 1;
const SWAP = 2;
/** Phones: the least a chapter's photo and its gap take under the card, px. */
const SNAP_MIN = 106;

/** A layer the scene writes to, with what it last wrote there. */
type Layer = { el: HTMLElement; o: string; t: string };

const layer = (el: HTMLElement | null): Layer | null =>
  el ? { el, o: "", t: "" } : null;

function fade(l: Layer | null, v: number) {
  if (!l) return;
  const s = v <= 0.002 ? "0" : v >= 0.998 ? "1" : v.toFixed(3);
  if (s !== l.o) {
    l.el.style.opacity = s;
    l.o = s;
  }
}

function move(l: Layer | null, s: string) {
  if (l && s !== l.t) {
    l.el.style.transform = s;
    l.t = s;
  }
}

/** Hand a layer back to the stylesheet. */
function release(l: Layer | null) {
  if (!l) return;
  if (l.o) l.el.style.opacity = "";
  if (l.t) l.el.style.transform = "";
  l.o = l.t = "";
}

const px = (v: number) => `${v.toFixed(1)}px`;
const slide = (x: number, y: number) => `translate3d(${px(x)}, ${px(y)}, 0)`;
/** 0 until v reaches a, 1 from b on. */
const ramp = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));

export type ValleyOptions = {
  section: HTMLElement;
  film: FilmHandle<ValleySet>;
  /**
   * The site theme as a number, 0 day .. 1 night. ValleyFilm eases it over
   * the 2.8 s of the sky's own sunrise or sunset and asks for a frame.
   */
  theme: { mix: number };
  /** Set here: the opening's own sky has faded out of the stage. */
  sky: { away: boolean };
  hobbit: RefObject<WindowHandle | null>;
};

export function valleyScene({
  section,
  film,
  theme,
  sky,
  hobbit,
}: ValleyOptions): { scene: Scene; dispose: () => void } | null {
  const $ = (q: string) => section.querySelector<HTMLElement>(q);
  const opening = $(".opening");
  const inner = $(".opening-inner");
  const headEl = $(".hero-head");
  const lower = $(".vf-lower");
  const ground = $(".vf-ground");
  const dn = $(".day-night");
  const stage = $(".vf-stage");
  const valleyEl = $(".vf-valley");
  const probe = $(".vf-room");
  if (!opening || !inner || !headEl || !lower || !ground || !dn || !stage)
    return null;
  if (!valleyEl) return null;

  const chapters = Array.from(dn.querySelectorAll<HTMLElement>("[data-time]"));
  const count = chapters.length;
  const beatEls = chapters.map((c) => c.querySelector<HTMLElement>(".beat"));
  // (a beat is faded and moved through its card: film.css keeps a .beat
  // that holds the focus fully opaque, and these hold headings, not links)
  const cards = chapters.map((c) => layer(c.querySelector(".vf-card")));
  const snaps = chapters.map((c) => layer(c.querySelector(".vf-snap")));

  const plates = Array.from(
    stage.querySelectorAll<HTMLElement>(".vf-plate"),
  ).map(layer);
  const stars = layer($(".vf-stars"));
  const glow = layer($(".vf-glow"));
  const sun = layer($(".vf-sun"));
  const sunWarm = layer($(".vf-disc-low"));
  const moon = layer($(".vf-moon"));
  const themeSky = layer($(".vf-theme"));
  const valley = layer(valleyEl);
  const valDay = layer($(".vf-val-day"));
  const valFilm = layer($(".vf-val-film"));
  const valNight = layer($(".vf-val-night"));
  const wash = layer($(".vf-wash"));
  const mist = layer($(".vf-mist"));
  const win = layer($(".vf-window"));
  const winNight = layer($(".vf-win-night"));
  const winLamps = layer($(".vf-win-lamps"));
  const winGolden = layer($(".vf-win-golden"));
  const head = layer(headEl);
  const portals = layer($(".portals"));

  /* ---- cached in measure ---- */
  let still = false;
  let mode = FADE;
  let vw = 0;
  let vh = 0;
  /** The arc the sun and moon travel, in percent of the stage. */
  let horizon = 70;
  let rise = 56;
  let moonRise = 56;
  /** The moon keeps to the sky between the copy and the photo. */
  let moonSpread = 46;
  let spread = 46;
  /** How far the valley is pushed in by nightfall. */
  let zoom = 0;
  /** The opening scrubs its headline and portals (fine pointers). */
  let heroMoves = false;
  let openTop = 0;
  let openH = 1;
  /** Scroll over which the valley settles from the opening's pose. */
  let poseEnd = 1;
  /**
   * Scroll over which the opening's sky gives way to the film's dawn: by
   * day as the headline leaves, at night only once the dark band under the
   * portals is all that is left of the opening, so no bright sky ever shows
   * above it.
   */
  let handA = 0;
  let handB = 1;
  let handNightA = 0;
  let handNightB = 1;
  /** The mist band under the portals is solid from here (from its top). */
  let groundSolid = 0;
  /** Where the portals begin: from here down the opening wears the theme. */
  let portalsTop = 0;
  /** The lower edge of the headline block, from the top of the opening. */
  let headBottom = 0;
  let valH = 0;
  let heroScale = 1;
  let heroY = 0;
  let framesFit = false;
  let glowEast = "";
  let glowWest = "";
  /** Scroll position → time of day. */
  let timeAt: (y: number) => number = () => T_START;
  /** Each beat arrives between in0 and in1 (and the one before it leaves). */
  const in0: number[] = [];
  const in1: number[] = [];
  /** Phones: a chapter's photo slides in under its card between these. */
  const snap0: number[] = [];
  const snap1: number[] = [];
  /** How far a beat travels to leave the screen (SWAP). */
  let swapOut = 0;
  /** The hobbit window drifts in as the first chapter arrives. */
  let winA = 0;
  let winB = 1;
  /** Static layout: [top, bottom, time] of each chapter. */
  const blocks: [number, number, number][] = [];
  /** Where the journey begins, in the document. */
  let journeyTop = 0;

  /* ---- what render last did ---- */
  let plateAt = -1;
  let dusk: boolean | null = null;
  let starry: boolean | null = null;
  let gone: boolean | null = null;
  let hinting: boolean | null = null;
  let contract = "";
  /** The filmed valley may load: the visitor scrolled, or the entrance is over. */
  let wanted = false;
  let near = false;

  const arm = () => {
    if (wanted) return;
    wanted = true;
    if (near) film.start();
  };
  // (the opening's entrance runs for about 1.7 s: frames wait their turn)
  const timer = window.setTimeout(arm, 2400);

  function measure(box: Box, frame: Frame) {
    const css = getComputedStyle(section);
    const num = (name: string, fallback: number) => {
      const v = parseFloat(css.getPropertyValue(name));
      return Number.isFinite(v) ? v : fallback;
    };
    const lengthOf = (
      el: Element,
      prop: "top" | "paddingTop" | "scrollMarginTop",
    ) => parseFloat(getComputedStyle(el)[prop]) || 0;

    mode = num("--vf-beat", FADE);

    // The fit guard: every beat must fit between the header and the dock.
    // (Cards are as tall in the static layout as in the pinned one; a photo
    // under a card may be squeezed to SNAP_MIN but no further.)
    const probeCss = probe && getComputedStyle(probe);
    const room = probeCss ? parseFloat(probeCss.height) || 0 : frame.vh;
    // (… and the probe's padding is the length of a hand-over, --vf-push)
    const push = Math.max(
      1,
      probeCss ? parseFloat(probeCss.paddingTop) || 0 : frame.vh * 0.1,
    );
    let tallest = 0;
    for (let k = 0; k < count; k++) {
      const card = cards[k]?.el.offsetHeight ?? 0;
      tallest = Math.max(
        tallest,
        card + (mode === PUSH && snaps[k] ? SNAP_MIN : 0),
      );
    }
    const was = still;
    still = fitGuard(section, () => tallest <= room);
    if (still !== was) {
      // the other layout: forget what was written for this one
      for (const l of [...cards, ...snaps, head, portals, win]) release(l);
      plateAt = -1;
    }

    horizon = num("--vf-horizon", 70);
    rise = num("--vf-rise", 56);
    moonRise = num("--vf-moon-rise", rise);
    spread = num("--vf-spread", 46);
    moonSpread = num("--vf-moon-spread", spread);
    zoom = num("--vf-zoom", 0);
    heroMoves = num("--vf-hero-moves", 0) === 1;
    vw = frame.vw;
    vh = frame.vh;

    /* -- the opening (layout offsets: transforms do not disturb them) -- */
    openTop = box.top;
    openH = Math.max(1, opening!.offsetHeight);
    const headEnd = inner!.offsetTop + headEl!.offsetTop + headEl!.offsetHeight;
    headBottom = headEnd;
    const lowerTop = inner!.offsetTop + lower!.offsetTop;
    const groundTop = lowerTop + ground!.offsetTop;
    portalsTop = lowerTop + (portals ? portals.el.offsetTop : 0);
    poseEnd = Math.max(openH - vh, vh * 0.25);
    handA = headEnd * 0.5;
    handB = Math.max(headEnd * 1.2, handA + 1);

    /* -- the valley: where it rests behind the opening -- */
    const valW = valleyEl!.offsetWidth;
    valH = valleyEl!.offsetHeight;
    // (as wide as the stylesheet's 104vw, which counts a scrollbar in)
    const heroW = Math.max(window.innerWidth * 1.04, 820);
    const heroH = heroW * ASPECT;
    heroScale = valW > 0 ? heroW / valW : 1;
    // the mist band begins 70% of the way down the painting, as it always has
    heroY = groundTop - heroH * 0.7 - valleyEl!.offsetTop;
    groundSolid = groundTop + heroH * 0.3;
    handNightA = Math.max(groundSolid, openH - vh * 0.8);
    handNightB = Math.max(openH - 80, handNightA + 1);
    const set = film.set;
    const left = (vw - valW) / 2;
    framesFit =
      !!set &&
      left + set.cropX * valW <= 0.5 &&
      left + (set.cropX + set.cropW) * valW >= vw - 0.5;

    const glowY = (vh * (horizon - 30)) / 100;
    glowEast = slide(
      (vw * (arc(0, horizon, rise, spread).x - 55)) / 100,
      glowY,
    );
    glowWest = slide(
      (vw * (arc(1, horizon, rise, spread).x - 55)) / 100,
      glowY,
    );

    /* -- the journey: where navigation lands for each chapter -- */
    const dnTop = dn!.getBoundingClientRect().top + frame.y;
    journeyTop = dnTop;
    const nav = num("--vf-nav", 90);
    const stops: [number, number][] = [[box.top, T_START]];
    blocks.length = 0;
    for (let k = 0; k < count; k++) {
      const ch = chapters[k];
      const top = ch.getBoundingClientRect().top + frame.y;
      const time = Number(ch.dataset.time);
      // (the first chapter is reached through #day-night itself)
      const anchor = k === 0 ? dn! : ch;
      const anchorTop = k === 0 ? dnTop : top;
      const land = anchorTop - nav - lengthOf(anchor, "scrollMarginTop");
      // (a chapter may also name the time its beat must show on arrival:
      // golden hour's words arrive with the golden sky, not before it)
      const early = Number(ch.dataset.arrive);
      // its beat arrives over the hand-over that starts where it sticks;
      // navigation lands at that moment or later in the beat's hold
      const beat = beatEls[k];
      const stick =
        top + lengthOf(ch, "paddingTop") - (beat ? lengthOf(beat, "top") : 0);
      in0[k] = stick;
      in1[k] = stick + push;
      snap0[k] = in1[k] + push * 0.5;
      snap1[k] = snap0[k] + push * 0.8;
      if (
        Number.isFinite(early) &&
        in1[k] > stops[stops.length - 1][0] &&
        in1[k] < land
      )
        stops.push([in1[k], early]);
      if (land > stops[stops.length - 1][0]) stops.push([land, time]);
      blocks.push([top, top + ch.offsetHeight, time]);
    }
    const letGo = box.top + box.height - vh;
    if (letGo > stops[stops.length - 1][0]) stops.push([letGo, T_END]);
    timeAt = piecewise(stops);
    winA = dnTop - vh * 0.5;
    winB = dnTop - vh * 0.12;
    const first = beatEls[0]?.getBoundingClientRect();
    swapOut = first ? first.right + 32 : vw;
  }

  /** The sky, its lights and the valley for a time of day. */
  function paint(t: number, y: number, live: boolean) {
    // 1 · sky: the plate of this stretch of the day, the next one over it
    const last = SKY_TIMES.length - 1;
    let i = 0;
    while (i < last - 1 && t > SKY_TIMES[i + 1]) i++;
    if (i !== plateAt) {
      for (let k = 0; k <= last; k++) {
        if (k !== i + 1) fade(plates[k], k === i ? 1 : 0);
        // (only the plate that is fading in is a layer of its own)
        plates[k]?.el.classList.toggle("is-live", k === i + 1);
      }
      plateAt = i;
    }
    fade(plates[i + 1], ramp(t, SKY_TIMES[i], SKY_TIMES[i + 1]));

    // 2 · stars and the glow on the horizon
    const starlight = LEVEL.stars(t);
    fade(stars, starlight);
    if (starlight > 0 !== starry) {
      starry = starlight > 0;
      stars?.el.classList.toggle("is-on", starry);
    }
    move(glow, t < 0.4 ? glowEast : glowWest);
    fade(glow, LEVEL.glow(t));

    // 3 · sun and moon
    if (t < 0.75) {
      const at = arc(sunA(t), horizon, rise, spread);
      const low = sunLow(t);
      move(
        sun,
        `${slide((vw * at.x) / 100, (vh * at.y) / 100)} scale(${(1 + low * 0.22).toFixed(3)})`,
      );
      fade(sunWarm, low * low);
      fade(sun, 1);
    } else fade(sun, 0);
    const moonlight = moonLevel(t);
    if (moonlight > 0) {
      const at = arc(moonA(t), horizon, moonRise, moonSpread);
      move(moon, slide((vw * at.x) / 100, (vh * at.y) / 100));
    }
    fade(moon, moonlight);

    // 6 · warmth and mist
    const golden = LEVEL.golden(t);
    fade(wash, golden * (live ? 0.45 : 0.75));

    // 7 · the Hobbit House window (phones show the photo in the chapters
    // instead and hide the window: nothing to write there)
    if (mode === PUSH) return;
    fade(winNight, 1 - LEVEL.day(t));
    fade(winLamps, LEVEL.lamps(t));
    fade(winGolden, golden * 0.6);
    const arrive = smooth(ramp(y, winA, winB));
    fade(win, arrive);
    move(win, slide(0, (1 - arrive) * 48));
  }

  /** The values the tests (and nothing else) read from #day-night. */
  function declare(t: number) {
    // (the sun waits just under the western horizon at night, the moon
    // under the eastern one by day)
    const s = arc(sunA(Math.min(t, 0.76)), horizon, rise, spread);
    const m = arc(moonA(Math.max(t, 0.62)), horizon, moonRise, moonSpread);
    const text =
      `--sun-x:${s.x.toFixed(2)};--sun-y:${s.y.toFixed(2)};` +
      `--moon-x:${m.x.toFixed(2)};--moon-o:${moonLevel(t).toFixed(3)};` +
      `--stars:${LEVEL.stars(t).toFixed(3)}`;
    if (text !== contract) {
      dn!.style.cssText = text;
      contract = text;
    }
    const night = t >= NIGHT_FROM;
    if (night !== dusk) {
      dusk = night;
      dn!.classList.toggle("is-night", night);
      stage!.classList.toggle("is-night", night);
      hobbit.current?.setDusk(night);
    }
  }

  /** The valley behind the opening, as the site's theme has it. */
  function rest() {
    move(valley, `${slide(0, heroY)} scale(${heroScale.toFixed(4)})`);
    fade(themeSky, 1);
    fade(valDay, 1);
    fade(valFilm, 0);
    fade(valNight, theme.mix);
    fade(mist, 0);
    fade(wash, 0);
    fade(sun, 0);
    fade(moon, 0);
    fade(stars, 0);
    fade(glow, 0);
  }

  function render(frame: Frame, box: Box) {
    const y = frame.y;
    const yo = y - openTop;

    if (still) {
      // Nothing is pinned: the stage is a still picture behind the opening
      // and each chapter is a block of its own. Time moves in steps.
      let t = T_START;
      let tone: Tone = theme.mix > 0.5 ? "dark" : "light";
      const line = y + HEADER_LINE;
      for (const [top, bottom, time] of blocks) {
        if (y + vh * 0.5 >= top) t = time;
        if (line >= top && line < bottom) tone = time >= 0.7 ? "dark" : "light";
      }
      toneUnderHeader("valley", tone, box, frame);
      rest();
      declare(t);
      return;
    }

    if (!wanted && y > 2) arm();
    const t = timeAt(y);
    const player = film.current;
    const live = framesFit && !!player?.ready;

    // 4 · the opening's sky gives way to the film's dawn
    const hand = smooth(
      ramp(
        yo,
        lerp(handA, handNightA, theme.mix),
        lerp(handB, handNightB, theme.mix),
      ),
    );
    fade(themeSky, 1 - hand);
    if (hand >= 1 !== sky.away) {
      sky.away = hand >= 1;
      themeSky?.el.classList.toggle("is-away", sky.away);
    }

    paint(t, y, live);
    fade(mist, LEVEL.mist(t) * 0.6 * hand);

    // 5 · the valley settles from the opening's pose, then is pushed in
    // slowly for the rest of the day (anchored at its lower edge)
    const pose = smooth(ramp(yo, 0, poseEnd));
    const pushed = 1 + zoom * clamp01(t / T_END);
    move(
      valley,
      `${slide(0, lerp(heroY, -(pushed - 1) * valH, pose))} scale(${lerp(heroScale, pushed, pose).toFixed(4)})`,
    );
    const themed = theme.mix * (1 - hand);
    if (live) {
      // the filmed day; the night painting only while the theme rests on it
      player!.draw(FRAME_AT(t) * (player!.set.count - 1));
      fade(valFilm, 1);
      fade(valNight, themed);
      // (the frames' edge is a hair tighter than the painting's: take the
      // painting away under them before it could show as a pale rim at dusk)
      fade(valDay, 1 - ramp(t, 0.1, 0.3));
    } else {
      // no frames: the two paintings cross-fade as the sun goes down
      fade(valFilm, 0);
      fade(valDay, 1);
      fade(valNight, Math.max(themed, 1 - LEVEL.day(t)));
    }

    // the beats of copy hand over to one another (the first one is there
    // from the start, except that on wide screens its pale haze waits for
    // the dawn to come up behind it over the night sky; cards do not)
    const first =
      mode === FADE
        ? lerp(1, 0.5 + 0.5 * ramp(hand, 0.25, 0.75), theme.mix)
        : 1;
    for (let k = 0; k < count; k++) {
      const arrived = k === 0 ? first : ramp(y, in0[k], in1[k]);
      const left = k + 1 < count ? ramp(y, in0[k + 1], in1[k + 1]) : 0;
      if (mode === FADE) {
        // in place: the old beat out, then the new one in
        fade(cards[k], Math.min(ramp(arrived, 0.5, 1), 1 - ramp(left, 0, 0.5)));
      } else if (mode === PUSH) {
        // phones: the next card pushes this one off the side
        const out = -smooth(left) * vw;
        move(cards[k], slide((1 - smooth(arrived)) * vw + out, 0));
        if (snaps[k])
          move(
            snaps[k],
            slide((1 - smooth(ramp(y, snap0[k], snap1[k]))) * vw + out, 0),
          );
      } else if (mode === SWAP) {
        // wide touch screens: out by the near edge, the next one in by it
        const away =
          1 - smooth(ramp(arrived, 0.5, 1)) + smooth(ramp(left, 0, 0.5));
        move(cards[k], slide(-away * swapOut, 0));
      }
    }

    // the line under "keep scrolling" beckons only while its beat is in view
    const hint = y > journeyTop - vh && (count < 2 || y < in1[1]);
    if (hint !== hinting) {
      hinting = hint;
      chapters[0]?.classList.toggle("is-hinting", hint);
    }

    // the opening lets go of the page: headline first, portals settle back
    if (heroMoves) {
      const k = clamp01(yo / openH);
      move(head, slide(0, -110 * k));
      // all the way out once it has left the screen: half-faded copy left
      // behind over the film would fail a contrast check for nothing
      fade(head, yo > headBottom ? 0 : 1 - 0.6 * k);
      move(portals, `${slide(0, -60 * k)} scale(${(1 - 0.07 * k).toFixed(4)})`);
    }
    if (yo > openH + 40 !== gone) {
      gone = yo > openH + 40;
      opening!.classList.toggle("vf-away", gone);
    }

    // the header's logo: ink over a light sky, cream over a dark one. In
    // the opening only open sky above the portals takes the film's dawn;
    // the portals and the band under them wear the theme.
    let tone: Tone;
    if (yo + HEADER_LINE < openH) {
      const themeTone: Tone = theme.mix > 0.5 ? "dark" : "light";
      tone = hand < 0.5 || yo + HEADER_LINE >= portalsTop ? themeTone : "light";
    } else tone = t >= 0.69 ? "dark" : "light";
    toneUnderHeader("valley", tone, box, frame);

    declare(t);
  }

  return {
    scene: {
      el: section,
      measure,
      render,
      onEnter() {
        near = true;
        if (wanted) film.start();
      },
      onLeave() {
        near = false;
        film.rest();
        setToneLock("valley", null);
      },
    },
    dispose() {
      window.clearTimeout(timer);
      setToneLock("valley", null);
    },
  };
}
