/**
 * "One Garden. Two Kinds of Magic." — a day in the garden, told by scroll.
 *
 * A pinned stage (sky, sun, moon, clouds, highland layers and the Hobbit
 * House photo) sits behind four chapters of copy. Scrolling down moves time
 * forward from sunrise to moonrise; scrolling up runs it back. Each chapter
 * names the time it belongs to (data-time) and the scene reaches that time
 * when the chapter is centred, so copy and sky always agree.
 */
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { MotionValue } from "motion/react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { Moon, Sun } from "lucide-react";
import { CelestialSky, useSkyVars } from "./Sky";
import { Divider } from "./Decor";

const NIGHT_FROM = 0.76;

type Props = {
  title: ReactNode;
  asset: (p: string) => string;
  /** The site's Pause motion control: hold each chapter's time, no parallax. */
  paused?: boolean;
};

const PHOTO = {
  day: "hobbit-day.webp",
  night: "hobbit-night.webp",
  dayAlt:
    "Site photo of the Hobbit House, mushroom and flower beds on a bright day",
  nightAlt:
    "The Hobbit House glowing with warm light — proposed lighting concept",
};
const LAMPS = [
  [22, 38],
  [48, 30],
  [63, 58],
  [80, 44],
  [35, 70],
];

/**
 * The painted highland valley: the day and night paintings share one frame,
 * so the night copy simply fades in over the day one as the scene's own
 * --day-o falls (the Hobbit House photo uses the same value, so both turn
 * together). Their skies are transparent: the scrubbed sky, sun, moon and
 * stars show through and set behind the ridges. A twilight wash and a band
 * of valley mist follow the scene's palette.
 */
function PaintedValley({
  p,
  asset,
  parallax,
}: {
  p: MotionValue<number>;
  asset: (p: string) => string;
  parallax: boolean;
}) {
  // rises a little as the page scrolls past; the frame overscans below
  const y = useTransform(p, [0, 1], ["3%", "-4%"]);
  return (
    <div
      className="dn-valley"
      aria-hidden="true"
      style={
        {
          "--valley-mask": `url(${asset("hero-mountains-day-820.webp")})`,
        } as React.CSSProperties
      }
    >
      <motion.div
        className="dn-valley-move"
        style={parallax ? { y } : undefined}
      >
        {(["day", "night"] as const).map((k) => (
          <img
            key={k}
            className={`dn-valley-img dn-valley-${k}`}
            src={asset(`hero-mountains-${k}.webp`)}
            srcSet={`${asset(`hero-mountains-${k}-820.webp`)} 820w, ${asset(`hero-mountains-${k}.webp`)} 1493w`}
            sizes="(max-width: 980px) 240vw, 100vw"
            alt=""
            decoding="async"
          />
        ))}
        <span className="dn-valley-twilight" />
        <span className="dn-valley-mist" />
      </motion.div>
    </div>
  );
}

export function DayNightJourney({ title, asset, paused = false }: Props) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion() || paused;
  // touch screens keep the valley still: the scrubbed sky is effect enough
  const [fine] = useState(
    () => window.matchMedia("(hover: hover) and (pointer: fine)").matches,
  );
  const [wide, setWide] = useState(
    () => window.matchMedia("(min-width: 981px)").matches,
  );
  // p: 0 when the section's top meets the bottom of the screen, 1 at its end
  const { scrollYProgress: p } = useScroll({
    target: ref,
    offset: ["start end", "end end"],
  });
  /** [progress, time] pairs, measured from where each chapter sits. */
  const stops = useRef<[number[], number[]]>([
    [0, 1],
    [-0.03, 1],
  ]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 981px)");
    const fn = () => setWide(mq.matches);
    mq.addEventListener("change", fn);
    const measure = () => {
      const sec = ref.current;
      if (!sec) return;
      const vh = window.innerHeight;
      const top = sec.getBoundingClientRect().top;
      const h = sec.offsetHeight;
      const ins = [0];
      const outs = [-0.03];
      sec.querySelectorAll<HTMLElement>("[data-time]").forEach((c) => {
        const r = c.getBoundingClientRect();
        const centre = r.top - top + r.height / 2;
        const at = (centre + vh / 2) / h;
        if (at > ins[ins.length - 1] && at < 1) {
          ins.push(at);
          outs.push(Number(c.dataset.time));
        }
      });
      ins.push(1);
      outs.push(1);
      stops.current = [ins, outs];
      p.set(p.get() + 1e-6); // recompute with the new stops
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (ref.current) ro.observe(ref.current);
    window.addEventListener("resize", measure);
    return () => {
      mq.removeEventListener("change", fn);
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [p]);

  const t = useTransform(p, (v) => {
    const [ins, outs] = stops.current;
    let i = 1;
    while (i < ins.length - 1 && v > ins[i]) i++;
    const f = Math.min(
      1,
      Math.max(0, (v - ins[i - 1]) / (ins[i] - ins[i - 1])),
    );
    // Reduced motion: hold each chapter's time instead of sweeping between
    if (reduce) return f < 0.5 ? outs[i - 1] : outs[i];
    return outs[i - 1] + (outs[i] - outs[i - 1]) * f;
  });
  const vars = useSkyVars(t);
  const [isNight, setIsNight] = useState(false);
  useMotionValueEvent(t, "change", (v) => setIsNight(v >= NIGHT_FROM));

  const photo = (night: boolean, className = "") => (
    <div className={`dn-photo ${className}`}>
      <img
        src={asset(night ? PHOTO.night : PHOTO.day)}
        alt={night ? PHOTO.nightAlt : PHOTO.dayAlt}
        loading="lazy"
      />
      <span className="chip">
        {night ? "Lighting concept" : "Site photo"} · Hobbit House
      </span>
    </div>
  );

  return (
    <motion.section
      ref={ref}
      className={`day-night ${isNight ? "is-night" : ""}`}
      id="day-night"
      style={vars}
    >
      <Divider kind="clouds" />
      <div className="dn-pin">
        <CelestialSky />
        <PaintedValley p={p} asset={asset} parallax={!reduce && fine} />
        {/* Desktop: one photo that lives through the day with the sky */}
        <div className="container dn-pin-inner">
          <div className="dn-stage">
            <div className="dn-image">
              <img
                className="dn-night"
                src={asset(PHOTO.night)}
                alt={isNight ? PHOTO.nightAlt : ""}
                aria-hidden={!isNight}
                loading="lazy"
              />
              <img
                className="dn-day"
                src={asset(PHOTO.day)}
                alt={isNight ? "" : PHOTO.dayAlt}
                aria-hidden={isNight}
                loading="lazy"
              />
              <span className="dn-golden" aria-hidden="true" />
              {LAMPS.map(([x, y]) => (
                <span
                  key={`${x}${y}`}
                  className="lamp"
                  style={{ left: `${x}%`, top: `${y}%` }}
                  aria-hidden="true"
                />
              ))}
            </div>
            <span className="chip">
              {isNight ? "Lighting concept" : "Site photo"} · Hobbit House
            </span>
          </div>
        </div>
      </div>

      <div className="container dn-chapters">
        <div className="dn-chapter ch-intro" data-time="0.1">
          {title}
          <p className="dn-hint" aria-hidden="true">
            Keep scrolling to watch the day go by
          </p>
        </div>

        <div className="dn-chapter ch-day" id="daylight" data-time="0.42">
          <span className="dn-time">
            <Sun size={18} /> Morning to midday
          </span>
          <h3 tabIndex={-1} data-focus-target>
            Explore by daylight
          </h3>
          <p>
            Find the Hobbit House, colourful paths and giant garden sculptures.
          </p>
          {!wide && photo(false, "dn-photo-inline")}
        </div>

        <div className="dn-chapter ch-dusk" data-time="0.71">
          <span className="dn-time">
            <Sun size={18} /> Golden hour
          </span>
          <h3>Golden hour in the Highlands</h3>
        </div>

        <div className="dn-chapter ch-night" id="moonrise" data-time="0.94">
          <span className="dn-time">
            <Moon size={18} /> Moonrise
          </span>
          <h3 tabIndex={-1} data-focus-target>
            Explore by moonlight
          </h3>
          <p>See the garden’s illuminated arches, paths and landmarks.</p>
          {!wide && photo(true, "dn-photo-inline")}
        </div>
      </div>
    </motion.section>
  );
}
