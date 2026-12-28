/*
 * Scene 05 · Say hello to the extraordinary. Five signature landmarks, each
 * with its own reveal shape and living detail:
 *   Golden Moon        circular reveal, turning light rays, orbiting stars
 *   Lumina Maze        stepped reveal, routes light up, a travelling spark
 *   Skywhale Lagoon    wave reveal, ripples, rising bubbles, gentle float
 *   Starlight Rainbow  arches light in sequence, colour runs along them
 *   Teddy Swing        a pendulum swing with a ground shadow; tap to push
 * Wide screens with motion: a horizontal journey driven by vertical scroll
 * (sticky, reversible). Otherwise: a native swipeable row.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent as RPointerEvent } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import type { Attraction } from "./data";
import { DiscoverLink, SaveStar } from "./Buttons";
import { EASE_OUT } from "./motion";

type Props = {
  items: Attraction[];
  art: (a: Attraction) => string;
  paused: boolean;
  saved: string[];
  onSave: (id: string) => void;
  onOpen: (a: Attraction) => void;
};

function useWide() {
  const q = "(min-width: 1024px)";
  const [wide, setWide] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const fn = () => setWide(mq.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);
  return wide;
}

function Signature({ id }: { id: string }) {
  if (id === "moon")
    return (
      <span className="sig sig-moon" aria-hidden="true">
        <span className="rays" />
        <span className="orbit o1">
          <i />
        </span>
        <span className="orbit o2">
          <i />
        </span>
        <span className="orbit o3">
          <i />
        </span>
        <span className="reflection" />
      </span>
    );
  if (id === "maze") {
    const d = "M8 92V60h24V36H8V8h36v24h24V8h24v36H68v24h24v24H56V68H32v24Z";
    return (
      <svg
        className="sig sig-maze"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path className="maze-base" d={d} pathLength={1} />
        <path className="maze-lit" d={d} pathLength={1} />
        <path className="maze-spark" d={d} pathLength={1} />
      </svg>
    );
  }
  if (id === "whale")
    return (
      <span className="sig sig-whale" aria-hidden="true">
        <i className="ripple r1" />
        <i className="ripple r2" />
        <i className="ripple r3" />
        {Array.from({ length: 8 }, (_, i) => (
          <i
            key={i}
            className="bubble"
            style={{
              left: `${10 + i * 11}%`,
              animationDelay: `${(i * 0.7) % 4}s`,
              scale: String(0.6 + (i % 3) * 0.3),
            }}
          />
        ))}
      </span>
    );
  if (id === "rainbow")
    return (
      <svg className="sig sig-rainbow" viewBox="0 0 200 110" aria-hidden="true">
        {[
          "#ff5f8f",
          "#ff9f43",
          "#ffd84d",
          "#6fdc8c",
          "#5ec8ff",
          "#8a7dff",
          "#c77dff",
        ].map((c, i) => (
          <path
            key={c}
            d={`M${16 + i * 9} 104a${84 - i * 9} ${84 - i * 9} 0 0 1 ${168 - i * 18} 0`}
            pathLength={1}
            stroke={c}
            style={{ animationDelay: `${i * 0.16}s` }}
          />
        ))}
        {[
          [30, 30],
          [168, 24],
          [100, 8],
          [60, 12],
        ].map(([x, y], i) => (
          <path
            key={i}
            className="rb-spark"
            d={`M${x} ${y - 5}l1.6 3.4 3.4 1.6-3.4 1.6-1.6 3.4-1.6-3.4-3.4-1.6 3.4-1.6Z`}
            style={{ animationDelay: `${i * 0.5}s` }}
          />
        ))}
      </svg>
    );
  return (
    <span className="sig sig-bear" aria-hidden="true">
      <i className="swing-shadow" />
    </span>
  );
}

export function Landmarks({
  items,
  art,
  paused,
  saved,
  onSave,
  onOpen,
}: Props) {
  const reduce = useReducedMotion();
  const wide = useWide();
  const horizontal = wide && !reduce && !paused;
  const outer = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [dist, setDist] = useState(0);
  const [push, setPush] = useState(0);

  useLayoutEffect(() => {
    const t = track.current;
    if (!t || !horizontal) return;
    const measure = () =>
      setDist(Math.max(0, t.scrollWidth - window.innerWidth));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(t);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [horizontal]);

  const { scrollYProgress } = useScroll({
    target: outer,
    offset: ["start start", "end end"],
  });
  const x = useTransform(scrollYProgress, (v) => -v * dist);
  const bar = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);

  // Keyboard focus inside the moving track scrolls the page to that panel.
  const onFocus = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!horizontal || !outer.current || !dist) return;
    // Only bring keyboard focus into view: moving the page under a pointer
    // press would carry the button away before the click lands.
    if (!(e.target as HTMLElement).matches(":focus-visible")) return;
    const panel = (e.target as HTMLElement).closest<HTMLElement>(".lm-panel");
    if (!panel) return;
    const r = panel.getBoundingClientRect();
    if (r.left >= 0 && r.right <= window.innerWidth) return;
    const target = Math.min(1, Math.max(0, (panel.offsetLeft - 80) / dist));
    const top = outer.current.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + target * dist, behavior: "auto" });
  };

  const tilt = (e: RPointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty(
      "--lx",
      `${((e.clientX - r.left) / r.width) * 100}%`,
    );
    e.currentTarget.style.setProperty(
      "--ly",
      `${((e.clientY - r.top) / r.height) * 100}%`,
    );
  };

  return (
    <div
      ref={outer}
      className={`lm-outer ${horizontal ? "is-horizontal" : "is-rail"}`}
      style={horizontal ? { height: `calc(${dist}px + 100svh)` } : undefined}
    >
      <div className="lm-sticky">
        <motion.div
          ref={track}
          className="lm-track"
          style={horizontal ? { x } : undefined}
          onFocus={onFocus}
        >
          {items.map((a, i) => (
            <article
              key={a.id}
              className={`lm-panel lm-${a.id}`}
              aria-labelledby={`lm-${a.id}-title`}
            >
              <motion.div
                className="lm-stage"
                onPointerMove={tilt}
                initial={reduce ? false : "hidden"}
                whileInView="show"
                viewport={{ once: true, amount: 0.3 }}
              >
                <motion.button
                  type="button"
                  className="lm-art"
                  aria-label={
                    a.id === "bear"
                      ? `Give the ${a.name} a push`
                      : `Discover ${a.name}`
                  }
                  onClick={() =>
                    a.id === "bear" ? setPush((n) => n + 1) : onOpen(a)
                  }
                  variants={{
                    hidden: {
                      clipPath: REVEAL[a.id]?.[0] ?? "inset(50% 50% 50% 50%)",
                    },
                    show: {
                      clipPath:
                        a.id === "maze"
                          ? [REVEAL.maze[0], MAZE_STEP, REVEAL.maze[1]]
                          : (REVEAL[a.id]?.[1] ?? "inset(0% 0% 0% 0%)"),
                      transition: { duration: 1.1, ease: EASE_OUT },
                    },
                  }}
                >
                  <span
                    key={a.id === "bear" ? push : 0}
                    className={`lm-img ${push && a.id === "bear" ? "pushed" : ""}`}
                  >
                    <img src={art(a)} alt="" loading="lazy" />
                  </span>
                  <Signature id={a.id} />
                </motion.button>
              </motion.div>
              <motion.div
                className="lm-copy"
                initial={reduce ? false : { opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.15 }}
              >
                <span className="lm-no" aria-hidden="true">
                  {String(a.number).padStart(2, "0")}
                </span>
                <span className="eyebrow">{a.kicker.toLowerCase()}</span>
                <h3 id={`lm-${a.id}-title`}>{a.name}</h3>
                <p>{a.description}</p>
                <div className="lm-actions">
                  <DiscoverLink
                    onClick={() => onOpen(a)}
                    srExtra={`of ${a.name}`}
                  >
                    Discover the story
                  </DiscoverLink>
                  <SaveStar
                    saved={saved.includes(a.id)}
                    onToggle={() => onSave(a.id)}
                    label={`${saved.includes(a.id) ? "Remove" : "Save"} ${a.name} ${saved.includes(a.id) ? "from" : "to"} your journey`}
                  />
                </div>
                {a.id === "bear" && (
                  <span className="lm-hint">
                    Tap the teddy to give it a push.
                  </span>
                )}
              </motion.div>
              <span className="lm-count" aria-hidden="true">
                {i + 1} / {items.length}
              </span>
            </article>
          ))}
        </motion.div>
        {horizontal && (
          <div className="lm-progress" aria-hidden="true">
            <motion.span style={{ width: bar }} />
          </div>
        )}
      </div>
    </div>
  );
}

const MAZE_STEP =
  "polygon(0 0, 70% 0, 70% 25%, 38% 25%, 38% 50%, 86% 50%, 86% 75%, 54% 75%, 54% 100%, 0 100%)";
const REVEAL: Record<string, [string, string]> = {
  moon: ["circle(0% at 50% 50%)", "circle(75% at 50% 50%)"],
  maze: [
    "polygon(0 0, 0 0, 0 25%, 0 25%, 0 50%, 0 50%, 0 75%, 0 75%, 0 100%, 0 100%)",
    "polygon(0 0, 100% 0, 100% 25%, 100% 25%, 100% 50%, 100% 50%, 100% 75%, 100% 75%, 100% 100%, 0 100%)",
  ],
  whale: [
    "polygon(0 100%, 12% 100%, 25% 100%, 37% 100%, 50% 100%, 62% 100%, 75% 100%, 87% 100%, 100% 100%, 100% 100%, 0 100%)",
    "polygon(0 0, 12% -4%, 25% 0, 37% -4%, 50% 0, 62% -4%, 75% 0, 87% -4%, 100% 0, 100% 100%, 0 100%)",
  ],
  rainbow: [
    "inset(100% 0% 0% 0% round 200px 200px 0 0)",
    "inset(0% 0% 0% 0% round 200px 200px 24px 24px)",
  ],
  bear: ["inset(0% 0% 100% 0%)", "inset(0% 0% 0% 0%)"],
};
