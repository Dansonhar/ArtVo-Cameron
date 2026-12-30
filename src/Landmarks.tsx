/*
 * Garden Highlights: the landmark cards, as a sticky stack.
 *
 * Pinning is CSS (highlights.css): every card is position: sticky below the
 * header, each a step lower than the one before, so the next card rises
 * over the previous one at the page's own scroll speed and the earlier
 * cards peek above it. The scroll clock only scrubs what is inside a card,
 * with transform and opacity:
 *   arrive     the picture settles into its frame while the card rises
 *   lights on  the painted illustration turns into the night render
 *   covered    the card steps back and dims under the next one
 * Only the top card runs its signature loop. When a card cannot fit the
 * screen, or the visitor asked for reduced motion, the stack is a plain
 * list and every card shows one still, chosen by the site theme.
 */
import { useEffect, useRef } from "react";
import type {
  CSSProperties,
  FocusEvent,
  PointerEvent as RPointerEvent,
} from "react";
import type { Attraction } from "./data";
import { DiscoverLink, SaveStar } from "./Buttons";
import {
  FLAGS,
  clamp01,
  fitGuard,
  remap,
  requestFrame,
  setToneLock,
  smooth,
  toneUnderHeader,
  useScene,
} from "./film";
import { finePointer } from "./motion";
import { asset } from "./ui";
import { scrollParkToY } from "./useParkMotion";

type Props = {
  items: Attraction[];
  /** The site theme: it picks the still when the lights do not follow scroll. */
  night: boolean;
  saved: string[];
  onSave: (id: string) => void;
  onOpen: (a: Attraction) => void;
};

/** One card, as the scroll clock sees it. */
type Card = {
  el: HTMLElement;
  body: HTMLElement;
  frame: HTMLElement;
  open: HTMLElement;
  pic: HTMLElement;
  night: HTMLElement;
  dim: HTMLElement;
  glow: HTMLElement;
  chips: HTMLElement[];
  /** Where the card's top edge is in the document before it pins. */
  natural: number;
  /** Where it pins, from the top of the screen. */
  sticky: number;
  /** The scroll position at which it lands. */
  land: number;
  height: number;
  /** The picture frame: from the screen's left edge, and within the card. */
  frameLeft: number;
  frameTop: number;
  /** The last values written, so a frame only writes what changed. */
  wrote: [pic: string, night: string, body: string, dim: string];
  lit: boolean | null;
  live: boolean;
};

type Stack = {
  /** The plain list: nothing pins and nothing is scrubbed. */
  still: boolean;
  /** The scroll position of the last frame. */
  y: number;
  /** The bottom of the stack in the document: where the last card lets go. */
  end: number;
  cards: Card[];
};

/** How far (px) the section title takes to fade as it reaches the header */
const TITLE_FADE = 72;
/** How far (px) the title's box may rise into the header band once it has
    faded: its letters start a little below the box's top, so they are gone
    before they reach the menu button and the logo */
const TITLE_CLEAR = 12;

const TONE = "highlights";
/* Phones are sent the 640px copies whatever their pixel density: a card
   picture is about 330 CSS px wide there. */
const SIZES = "(max-width: 767px) 33vw, 50vw";

const picture = (file: string) => ({
  src: asset(file),
  srcSet: `${asset(file.replace(/\.webp$/, "-640.webp"))} 640w, ${asset(file)} 1000w`,
  sizes: SIZES,
});

/* The route through the maze, on a 100 x 100 grid. The spark's keyframes in
   highlights.css visit the same corners. */
const ROUTE = "M8 92V60h24V36H8V8h36v24h24V8h24v36H68v24h24v24H56V68H32v24Z";
/* Where bubbles rise from the lagoon's water, in % across the night render */
const BUBBLES = [27, 33, 38, 56, 64, 72];

/** A card's living detail. Every moving part is a transform or an opacity. */
function Signature({ id }: { id: string }) {
  if (id === "moon")
    return (
      <span className="gh-sig gh-sig-moon" aria-hidden="true">
        <span className="gh-halo">
          <span className="gh-rays">
            {Array.from({ length: 16 }, (_, k) => (
              <i key={k} style={{ rotate: `${k * 22.5}deg` }} />
            ))}
          </span>
          <span className="gh-orbit gh-orbit-a">
            <i />
          </span>
          <span className="gh-orbit gh-orbit-b">
            <i />
          </span>
          <span className="gh-orbit gh-orbit-c">
            <i />
          </span>
        </span>
      </span>
    );
  if (id === "maze")
    return (
      <span className="gh-sig gh-sig-maze" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path className="gh-route" d={ROUTE} />
        </svg>
        <svg
          className="gh-route-lit"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <path d={ROUTE} />
          <path d={ROUTE} />
        </svg>
        <span className="gh-spark">
          <i />
        </span>
        <span className="gh-spark gh-spark-b">
          <i />
        </span>
      </span>
    );
  if (id === "whale")
    return (
      <span className="gh-sig gh-sig-whale" aria-hidden="true">
        <i className="gh-ripple" />
        <i className="gh-ripple gh-ripple-b" />
        <i className="gh-ripple gh-ripple-c" />
        {BUBBLES.map((left, k) => (
          <i
            key={left}
            className="gh-bubble"
            style={{
              left: `${left}%`,
              animationDelay: `${(k * 1.3) % 5}s`,
              scale: String(0.7 + (k % 3) * 0.3),
            }}
          />
        ))}
      </span>
    );
  return null;
}

function setLit(card: Card, lit: boolean) {
  if (card.lit === lit) return;
  card.lit = lit;
  card.el.classList.toggle("is-lit", lit);
  // the chip that names the picture now showing is the one read out
  card.chips[0].setAttribute("aria-hidden", String(lit));
  card.chips[1].setAttribute("aria-hidden", String(!lit));
}

function setLive(card: Card, live: boolean) {
  if (card.live === live) return;
  card.live = live;
  card.el.classList.toggle("is-live", live);
}

/** Write a card's four scrubbed styles, skipping the ones that are the same. */
function put(
  card: Card,
  pic: string,
  night: string,
  body: string,
  dim: string,
) {
  const w = card.wrote;
  if (w[0] !== pic) card.pic.style.transform = w[0] = pic;
  if (w[1] !== night) card.night.style.opacity = w[1] = night;
  if (w[2] !== body) card.body.style.transform = w[2] = body;
  if (w[3] !== dim) card.dim.style.opacity = w[3] = dim;
}

export function Landmarks({ items, night, saved, onSave, onOpen }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const stack = useRef<Stack | null>(null);
  const theme = useRef(night);
  /** The last thing the visitor did was press a pointer, not a key. */
  const pressed = useRef(false);

  useEffect(() => {
    theme.current = night;
    // a card that shows one still follows the theme: have the clock look
    requestFrame();
  }, [night]);

  useEffect(() => {
    const key = () => {
      pressed.current = false;
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, []);

  useScene(() => {
    const el = root.current;
    const section = el?.closest<HTMLElement>("section");
    if (!el || !section) return null;
    const room = el.querySelector<HTMLElement>(".gh-room")!;
    // the section title (Highlights.tsx), when there is one
    const title = section.querySelector<HTMLElement>(".gh-title");
    let titleTop = 0;
    let titleWrote = "";
    const one = (card: HTMLElement, name: string) =>
      card.querySelector<HTMLElement>(name)!;
    const cards = [...el.querySelectorAll<HTMLElement>(".gh-card")].map(
      (card): Card => ({
        el: card,
        body: one(card, ".gh-body"),
        frame: one(card, ".gh-frame"),
        open: one(card, ".gh-open"),
        pic: one(card, ".gh-pic"),
        night: one(card, ".gh-night"),
        dim: one(card, ".gh-dim"),
        glow: one(card, ".gh-glow"),
        chips: [...card.querySelectorAll<HTMLElement>(".gh-chip")],
        natural: 0,
        sticky: 0,
        land: 0,
        height: 0,
        frameLeft: 0,
        frameTop: 0,
        wrote: ["", "", "", ""],
        lit: null,
        live: false,
      }),
    );
    const s: Stack = { still: true, y: 0, end: 0, cards };
    stack.current = s;
    return {
      el: section,
      measure(_box, frame) {
        // What a pinned card may take: the screen less the header, the dock
        // and the steps the stack peeks by (.gh-room). A card is as tall in
        // the list as it is in the stack, so this holds in both layouts.
        const available = room.offsetHeight;
        s.still = fitGuard(section, () =>
          cards.every((c) => c.el.offsetHeight <= available),
        );
        const rect = el.getBoundingClientRect();
        // A pinned card reports where it is stuck, not where it belongs:
        // add up the heights and margins instead
        let top = rect.top + frame.y;
        cards.forEach((c, i) => {
          const style = getComputedStyle(c.el);
          if (i > 0) top += parseFloat(style.marginTop) || 0;
          c.height = c.el.offsetHeight;
          c.natural = top;
          c.sticky = parseFloat(style.top) || 0;
          c.land = top - c.sticky;
          // (the card itself is never transformed, only what is inside it)
          c.frameLeft = c.el.getBoundingClientRect().left + c.frame.offsetLeft;
          c.frameTop = c.frame.offsetTop;
          top += c.height;
        });
        s.end = rect.top + frame.y + el.offsetHeight;
        if (title) titleTop = title.getBoundingClientRect().top + frame.y;
      },
      render(frame, box) {
        s.y = frame.y;
        const scrub = !s.still;
        // the lights follow the scroll, and the scene stays a night scene
        const lights = scrub && FLAGS.lightsOn;
        toneUnderHeader(TONE, lights ? "dark" : null, box, frame);
        if (title) {
          // the title bows out as it reaches the header, instead of running
          // behind the menu button and the logo
          const safe = cards.length ? cards[0].sticky : 0;
          const fade = scrub
            ? clamp01((titleTop - frame.y - safe + TITLE_CLEAR) / TITLE_FADE)
            : 1;
          const next = fade >= 1 ? "" : fade.toFixed(3);
          if (next !== titleWrote) title.style.opacity = titleWrote = next;
        }
        let top = -1;
        for (let i = 0; i < cards.length; i++) {
          const c = cards[i];
          if (!scrub) {
            put(c, "", "", "", "");
            setLit(c, theme.current);
            continue;
          }
          // 0 as the card's top edge comes up from the bottom of the
          // screen, 1 as it lands
          const rise = frame.vh - c.sticky;
          const arrive =
            rise > 0 ? clamp01((frame.y + frame.vh - c.natural) / rise) : 1;
          // 0 until the next card starts up over this one, 1 once it landed
          const next = cards[i + 1];
          const covered =
            next && next.land > c.land
              ? clamp01((frame.y - c.land) / (next.land - c.land))
              : 0;
          // fully lit a little before it lands, so the card rests lit
          const glow = lights ? smooth(remap(arrive, 0.4, 0.92, 0, 1)) : -1;
          const settle = 1 - (1 - arrive) * (1 - arrive);
          put(
            c,
            `scale(${(1.12 - 0.12 * settle).toFixed(4)})`,
            glow < 0 ? "" : glow.toFixed(3),
            `scale(${(1 - 0.06 * covered).toFixed(4)})`,
            (0.45 * covered).toFixed(3),
          );
          // the chip changes at the midpoint of the cross-fade
          setLit(c, glow < 0 ? theme.current : glow >= 0.5);
          if (arrive > 0.72) top = i;
        }
        for (let i = 0; i < cards.length; i++) setLive(cards[i], i === top);
      },
      onLeave() {
        setToneLock(TONE, null);
        for (const c of cards) setLive(c, false);
      },
    };
  }, [items.length]);

  /* Keyboard focus on a control that the next card has covered brings its
     own card back to where it landed. */
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    // Only for the keyboard: moving the page under a pointer press would
    // carry the control away before the click lands.
    if (pressed.current || !target.matches(":focus-visible")) return;
    const el = target.closest<HTMLElement>(".gh-card");
    // two frames on: the browser has brought the control into view and the
    // clock has seen where the page now is
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const s = stack.current;
        if (!s || s.still || document.activeElement !== target) return;
        const i = s.cards.findIndex((c) => c.el === el);
        if (i < 0) return;
        const c = s.cards[i];
        const next = s.cards[i + 1];
        // whole from its landing until the next card reaches its bottom
        // edge, or for the last card until the stack lets go of it
        const whole = (next ? next.natural : s.end) - c.sticky - c.height;
        if (s.y <= whole + 1) return;
        if (!scrollParkToY(c.land, true))
          window.scrollTo({ top: c.land, behavior: "smooth" });
      }),
    );
  };

  /* Fine pointers: a glow follows the pointer over the top card's picture.
     One element, moved with transform; where the card sits on screen comes
     from what the clock measured, so nothing is read here. */
  const glows = FLAGS.pointerDepth && finePointer();
  const onGlow = (e: RPointerEvent<HTMLButtonElement>) => {
    const s = stack.current;
    const c = s?.cards.find((card) => card.open === e.currentTarget);
    if (!s || !c || s.still || !c.live) return;
    // pinned, still on its way up, or leaving with the end of the stack
    const top = Math.min(
      Math.max(c.natural - s.y, c.sticky),
      s.end - c.height - s.y,
    );
    const x = e.clientX - c.frameLeft;
    const y = e.clientY - top - c.frameTop;
    c.glow.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
  };

  return (
    <div
      ref={root}
      className="gh-stack"
      onFocus={onFocus}
      onPointerDownCapture={() => {
        pressed.current = true;
      }}
    >
      {items.map((a, i) => {
        const isSaved = saved.includes(a.id);
        const day = `${a.image}-illustration.webp`;
        return (
          <article
            key={a.id}
            className={`lm-panel lm-${a.id} gh-card`}
            aria-labelledby={`lm-${a.id}-title`}
            style={{ "--gh-i": i } as CSSProperties}
          >
            <div className="gh-body">
              <div className="gh-frame">
                <button
                  type="button"
                  className="gh-open"
                  aria-label={`Discover ${a.name}`}
                  onClick={() => onOpen(a)}
                  onPointerMove={glows ? onGlow : undefined}
                >
                  <span className="gh-pic">
                    <img
                      className="gh-art gh-day"
                      {...picture(day)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                    <img
                      className="gh-art gh-night"
                      {...picture(a.night || day)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                    />
                    <Signature id={a.id} />
                  </span>
                  <span className="gh-glow" aria-hidden="true" />
                </button>
                <span className="gh-chip gh-chip-day">Concept artwork</span>
                <span className="gh-chip gh-chip-night">Lighting concept</span>
              </div>
              <div className="gh-copy">
                <span className="gh-no" aria-hidden="true">
                  {String(a.number).padStart(2, "0")}
                </span>
                <span className="eyebrow">{a.kicker.toLowerCase()}</span>
                <h3 id={`lm-${a.id}-title`}>{a.name}</h3>
                <p>{a.description}</p>
                <div className="gh-actions">
                  <DiscoverLink
                    onClick={() => onOpen(a)}
                    srExtra={`of ${a.name}`}
                  >
                    Discover the story
                  </DiscoverLink>
                  <SaveStar
                    saved={isSaved}
                    onToggle={() => onSave(a.id)}
                    label={`${isSaved ? "Remove" : "Save"} ${a.name} ${isSaved ? "from" : "to"} your journey`}
                  />
                </div>
              </div>
              <span className="gh-count" aria-hidden="true">
                {i + 1} / {items.length}
              </span>
              <span className="gh-dim" aria-hidden="true" />
            </div>
          </article>
        );
      })}
      {/* the last card holds for a moment before the stack moves on */}
      <div className="gh-hold" aria-hidden="true" />
      <span className="gh-room" aria-hidden="true" />
    </div>
  );
}
