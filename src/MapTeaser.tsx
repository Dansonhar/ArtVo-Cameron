/*
 * Scene 06 · the map reveal on the home page. The illustrated map starts
 * close on the Golden Moon and pulls back as you scroll, letting a few
 * landmarks light up one after another. With reduced or paused motion the
 * whole map simply sits there with every landmark shown.
 */
import { useRef } from "react";
import type { ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import type { MotionValue } from "motion/react";

export type TeaserPin = { n: number; name: string; x: number; y: number };

function Hotspot({
  pin,
  i,
  count,
  progress,
  still,
}: {
  pin: TeaserPin;
  i: number;
  count: number;
  progress: MotionValue<number>;
  still: boolean;
}) {
  const start = 0.16 + (i / count) * 0.22;
  const show = useTransform(progress, [start, start + 0.06], [0, 1]);
  const scale = useTransform(progress, [start, start + 0.06], [0.4, 1]);
  return (
    <motion.li
      className="teaser-pin"
      style={{
        left: `${pin.x}%`,
        top: `${pin.y}%`,
        opacity: still ? 1 : show,
        scale: still ? 1 : scale,
      }}
    >
      <span className="tp-dot" aria-hidden="true">
        {pin.n}
      </span>
      <span className="tp-name">{pin.name}</span>
    </motion.li>
  );
}

export function MapTeaser({
  img,
  focus,
  pins,
  paused,
  children,
}: {
  img: string;
  focus: { x: number; y: number };
  pins: TeaserPin[];
  paused: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const still = !!reduce || paused;
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const scale = useTransform(scrollYProgress, [0.04, 0.4], [2.3, 1]);
  const tilt = useTransform(scrollYProgress, [0.04, 0.4], [8, 0]);
  const glow = useTransform(scrollYProgress, [0.06, 0.3], [1, 0]);

  return (
    <div className="teaser-stage" ref={ref}>
      <div className="teaser-frame">
        <motion.div
          className="teaser-map"
          style={
            still
              ? undefined
              : {
                  scale,
                  rotateX: tilt,
                  transformOrigin: `${focus.x}% ${focus.y}%`,
                }
          }
        >
          <img src={img} alt="" width="1448" height="1086" loading="lazy" />
          <motion.span
            className="teaser-focus"
            aria-hidden="true"
            style={{
              left: `${focus.x}%`,
              top: `${focus.y}%`,
              opacity: still ? 0 : glow,
            }}
          />
          <ol className="teaser-pins" aria-label="A few of the landmarks">
            {pins.map((p, i) => (
              <Hotspot
                key={p.n}
                pin={p}
                i={i}
                count={pins.length}
                progress={scrollYProgress}
                still={still}
              />
            ))}
          </ol>
        </motion.div>
      </div>
      <div className="teaser-cta">{children}</div>
    </div>
  );
}
