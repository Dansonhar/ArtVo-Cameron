/*
 * The Golden Moon film: the picture the last highlight card ends on opens
 * out into a film. A rounded window grows to fill the screen, the camera
 * pushes in on the moon (a frame sequence on a canvas) and the scene holds
 * on a crisp last still while the closing line and the link to Discover
 * arrive. The window arrives at about the size of the Golden Moon card's
 * picture, so the hand-over reads as that picture growing.
 *
 * The words live in the column, in normal flow; the stage holds pictures
 * only. Per frame the clock writes at most four styles (the window's
 * transform, the chip's place on it, the last still's opacity, the
 * title's opacity) and one canvas draw. Without frames (kill switch, data
 * saver, slow connection) the first still pushes in and dissolves into the
 * last (a fifth style, no canvas draw). When the words cannot fit a pinned stage, or the visitor asked for
 * reduced motion, the scene is an ordinary block: the last still, then the
 * words.
 */
import { useRef, useState } from "react";
import { DiscoverLink } from "../Buttons";
import {
  SEQUENCES,
  clamp,
  clamp01,
  fitGuard,
  mediaUrl,
  reducedMotion,
  remap,
  sceneProgress,
  setToneLock,
  smooth,
  toneUnderHeader,
  useFramePlayer,
  useScene,
} from "../film";
import type { HomeProps } from "./types";

type Props = Pick<HomeProps, "discoverLink">;

const TONE = "moon";
const ALT = "The Golden Moon at night, proposed lighting concept";
/* The same test as the upright layout in highlights.css */
const UPRIGHT = "(max-aspect-ratio: 4/5)";

/* The script, in scene progress (0 as the stage pins, 1 as it lets go) */
/** The window starts to open this far (in screens) before the stage pins,
 *  as it comes up into view… */
const OPEN_LEAD = 0.85;
/** …and fills the screen by here. */
const OPEN_END = 0.1;
/** The camera pushes in between these two; then the scene holds. */
const PUSH_FROM = 0.1;
const PUSH_TO = 0.76;
/** Without frames the first still dissolves into the last one by here… */
const FADE_TO = 0.66;
/** …while it pushes in this much, towards the last still's framing. */
const STILL_PUSH = 0.42;
/** The window grown a little past the screen's edges, so its rounded
 *  corners are out of sight. (As it arrives it is about as wide as the
 *  Golden Moon card's picture: measured.) */
const FULL = 1.06;
/** How far (px) the upright title takes to fade as it reaches the header */
const TITLE_FADE = 72;

/** Frame position: straight for most of the way, easing into the hold. */
const run = (t: number) => {
  if (t <= 0.7) return t * 1.1765;
  const u = (t - 0.7) / 0.3;
  return 0.8235 + 0.1765 * (2 * u - u * u);
};

export function MoonFilm({ discoverLink }: Props) {
  const section = useRef<HTMLElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const firstStill = useRef<HTMLImageElement>(null);
  const lastStill = useRef<HTMLImageElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const closing = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLSpanElement>(null);
  const chip = useRef<HTMLSpanElement>(null);
  // Portrait frames on any upright screen, landscape ones otherwise. Picked
  // once: a device downloads one set, never both.
  const [pick] = useState<"d" | "m">(() =>
    window.innerWidth < window.innerHeight * 0.8 ? "m" : "d",
  );
  // The ordinary block shows the last still alone, so that still carries
  // the description there.
  const [flat, setFlat] = useState(reducedMotion);
  const film = useFramePlayer(canvas, "moon", { pick });
  const set = SEQUENCES.moon[pick];

  useScene(() => {
    const el = section.current;
    const win = windowRef.current;
    const screen = canvas.current;
    const first = firstStill.current;
    const last = lastStill.current;
    const words = title.current;
    const end = closing.current;
    const space = room.current;
    const label = chip.current;
    const lead = words?.parentElement;
    if (
      !el ||
      !win ||
      !screen ||
      !first ||
      !last ||
      !words ||
      !end ||
      !space ||
      !label ||
      !lead
    )
      return null;
    /** The ordinary block (null until first measured). */
    let still: boolean | null = null;
    let upright = false;
    /** The window's scale as it arrives (measured from the card picture). */
    let small = 0.8;
    /** Upright screens: the scroll position at which the sticky title
     *  starts to leave. */
    let titleGo = 0;
    /** The stage chip's place at full size, from the window's centre. */
    let chipX = 0;
    let chipY = 0;
    /** The frames have taken over from the first still. */
    let live = false;
    const wrote = ["", "", "", "", ""];
    const put = (
      frame: string,
      hold: string,
      fade: string,
      push: string,
      keep: string,
    ) => {
      if (wrote[0] !== frame) win.style.transform = wrote[0] = frame;
      if (wrote[1] !== hold) last.style.opacity = wrote[1] = hold;
      if (wrote[2] !== fade) words.style.opacity = wrote[2] = fade;
      if (wrote[3] !== push) first.style.transform = wrote[3] = push;
      if (wrote[4] !== keep) label.style.transform = wrote[4] = keep;
    };
    return {
      el,
      // the frames start loading about a screen before the scene arrives
      margin: window.innerHeight,
      measure(_box, frame) {
        // Each beat may take half of the safe part of the screen (.mf-room:
        // the short viewport less the header and the dock)
        const now = fitGuard(el, () => {
          const half = space.offsetHeight / 2;
          return words.offsetHeight <= half && end.offsetHeight <= half;
        });
        upright = window.matchMedia(UPRIGHT).matches;
        // the Golden Moon card's picture (the last card of the highlights)
        const card = document.querySelector<HTMLElement>(".lm-moon .gh-frame");
        small = card ? clamp(card.offsetWidth / frame.vw, 0.4, 0.9) : 0.8;
        // (.mf-safe sits at the stage's top left, as the window does)
        chipX = label.offsetLeft - frame.vw / 2;
        chipY = label.offsetTop - frame.vh / 2;
        if (upright) {
          const style = getComputedStyle(words);
          titleGo =
            lead.getBoundingClientRect().bottom +
            frame.y -
            (parseFloat(style.marginBottom) || 0) -
            words.offsetHeight -
            (parseFloat(style.top) || 0);
        }
        if (now !== still) {
          still = now;
          setFlat(now);
        }
      },
      render(frame, box) {
        // a dark scene: the header shows its cream logo over it. As a block
        // it is an ordinary picture the header can read for itself.
        toneUnderHeader(TONE, still ? null : "dark", box, frame);
        if (still !== false) {
          put("", "", "", "", "");
          if (live) {
            live = false;
            screen.style.opacity = "";
          }
          return;
        }
        const travel = Math.max(1, box.height - frame.vh);
        const p = sceneProgress(box, frame);
        // The window opens as it arrives: from a little before the stage
        // pins until just after
        const ahead = OPEN_LEAD * frame.vh;
        const open = smooth(
          (frame.y - (box.top - ahead)) / (ahead + OPEN_END * travel),
        );
        let scale = small + (FULL - small) * open;
        let hold: number;
        let push = "";
        const player = film.current;
        const playing = !!player?.ready;
        if (player && playing) {
          player.draw(
            run(remap(p, PUSH_FROM, PUSH_TO, 0, 1)) * (player.set.count - 1),
          );
          // the crisp last still takes over as the frames end, then drifts
          hold = remap(p, PUSH_TO - 0.03, PUSH_TO + 0.03, 0, 1);
          scale *= 1 + 0.03 * remap(p, PUSH_TO, 1, 0, 1);
        } else {
          // No frames: the camera pushes in on the first still (about its
          // moon, see .mf-first) while it dissolves into the last one, whose
          // framing it has nearly reached by then; then the same drift.
          const zoom = 1 + STILL_PUSH * remap(p, PUSH_FROM, FADE_TO, 0, 1);
          push = `scale(${zoom.toFixed(4)})`;
          hold = smooth(remap(p, 0.34, FADE_TO, 0, 1));
          scale *= 1 + 0.03 * remap(p, FADE_TO, 1, 0, 1);
        }
        const chipAt = (k: number) =>
          `translate3d(${((k - 1) * chipX).toFixed(1)}px,${((k - 1) * chipY).toFixed(1)}px,0)`;
        let fade: number;
        if (upright) {
          // the title bows out as its track ends and carries it up to the
          // header, instead of running behind the menu button and the logo
          fade = 1 - clamp01((frame.y - titleGo) / TITLE_FADE);
        } else {
          // wide screens: it bows out before the closing line comes
          fade = 1 - smooth(remap(p, 0.32, 0.48, 0, 1));
        }
        put(
          `scale(${scale.toFixed(4)})`,
          hold.toFixed(3),
          fade >= 1 ? "" : fade.toFixed(3),
          push,
          // the chip rides on the window's corner at its own size
          chipAt(scale / FULL),
        );
        // styles that change with the player, not with the scroll
        if (live !== playing) {
          live = playing;
          screen.style.opacity = live ? "1" : "";
        }
      },
      onEnter() {
        film.start();
      },
      onLeave() {
        film.rest();
        setToneLock(TONE, null);
      },
    };
  }, []);

  return (
    <section
      ref={section}
      className="film film-section moon-film"
      id="after-dark"
      aria-labelledby="after-dark-title"
    >
      <div className="film-col">
        <div className="mf-lead">
          <div ref={title} className="beat mf-title">
            <h2 id="after-dark-title">After dark, imagined</h2>
          </div>
          {/* Upright screens: the chip waits above the dock, then the closing
              beat picks it up and carries it, so no words ever cross it.
              (Wide screens and the ordinary block show the stage's chip.) */}
          <div className="mf-rail">
            <span className="mf-chip mf-chip-flow">Lighting concept</span>
          </div>
        </div>
        <div className="mf-end">
          <div ref={closing} className="mf-close">
            <p className="mf-accent">Follow the moon. Find your magic.</p>
            <DiscoverLink as="a" {...discoverLink}>
              Explore All 21 Discoveries
            </DiscoverLink>
          </div>
        </div>
      </div>
      <div className="film-stage">
        <div ref={windowRef} className="mf-window">
          <img
            ref={firstStill}
            className="mf-pic mf-first"
            src={mediaUrl(set.first)}
            alt={flat ? "" : ALT}
            width={set.w}
            height={set.h}
            loading="lazy"
            decoding="async"
          />
          <canvas
            ref={canvas}
            className="mf-pic mf-canvas"
            aria-hidden="true"
          />
          <img
            ref={lastStill}
            className="mf-pic mf-last"
            src={mediaUrl(set.last)}
            alt={flat ? ALT : ""}
            width={set.w}
            height={set.h}
            loading="lazy"
            decoding="async"
          />
          <div className="mf-shade" aria-hidden="true" />
        </div>
        {/* the window's chip: the clock carries it on the window's corner */}
        <div className="film-safe mf-safe">
          <span ref={chip} className="mf-chip mf-chip-stage">
            Lighting concept
          </span>
        </div>
        <span ref={room} className="mf-room" aria-hidden="true" />
      </div>
    </section>
  );
}
