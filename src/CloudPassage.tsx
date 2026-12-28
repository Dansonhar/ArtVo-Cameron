/*
 * Scene 02 · Entering the garden. A short sticky passage through rendered
 * cumulus: clouds roll in from both edges (near ones faster), close over
 * the screen while the sky changes colour behind them, then part to reveal
 * the welcome. Fully scroll-driven, so it reverses; with reduced or paused
 * motion it is a calm, static scene with the content already visible.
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

type Cloud = {
  img: string;
  side: -1 | 1;
  top: string;
  width: string;
  depth: number; // 0 far … 1 near
  className?: string;
};

const CLOUDS: Cloud[] = [
  { img: "cloud-c", side: -1, top: "6%", width: "58vw", depth: 0.15 },
  { img: "cloud-d", side: 1, top: "2%", width: "52vw", depth: 0.2 },
  { img: "cloud-b", side: -1, top: "30%", width: "74vw", depth: 0.45 },
  {
    img: "cloud-a",
    side: 1,
    top: "24%",
    width: "80vw",
    depth: 0.5,
    className: "pc-mid",
  },
  {
    img: "cloud-c",
    side: 1,
    top: "52%",
    width: "86vw",
    depth: 0.75,
    className: "pc-mid",
  },
  { img: "cloud-a", side: -1, top: "58%", width: "104vw", depth: 0.95 },
  { img: "cloud-b", side: 1, top: "70%", width: "96vw", depth: 1 },
];

/* soft clouds that keep sailing slowly behind the welcome copy */
const DRIFT = [
  { img: "cloud-c", className: "pd-1" },
  { img: "cloud-d", className: "pd-2" },
  { img: "cloud-b", className: "pd-3" },
];

function DriftClouds({ asset }: { asset: (file: string) => string }) {
  return (
    <>
      {DRIFT.map((d) => (
        <span key={d.className} className={`drift-cloud ${d.className}`}>
          <img src={asset(`clouds/${d.img}.webp`)} alt="" />
        </span>
      ))}
    </>
  );
}

function PassageCloud({
  c,
  p,
  src,
}: {
  c: Cloud;
  p: MotionValue<number>;
  src: string;
}) {
  // enter → cover → part; near clouds travel further and faster
  const reach = 70 + c.depth * 60;
  const x = useTransform(
    p,
    [0, 0.34, 0.48, 0.7],
    [
      `${c.side * reach}vw`,
      `${c.side * (22 - c.depth * 12)}vw`,
      `${c.side * (16 - c.depth * 10)}vw`,
      `${c.side * (110 + c.depth * 60)}vw`,
    ],
  );
  const y = useTransform(
    p,
    [0, 0.48, 0.7],
    [`${10 + c.depth * 18}vh`, "0vh", `${(c.depth - 0.5) * 70}vh`],
  );
  const scale = useTransform(
    p,
    [0, 0.48, 0.7],
    [0.85, 1 + c.depth * 0.25, 1.2 + c.depth * 0.5],
  );
  // fade as they part, so oversized (mobile) clouds never linger over the copy
  const opacity = useTransform(p, [0.54, 0.68], [1, 0]);
  return (
    <motion.img
      className={`passage-cloud ${c.className ?? ""}`}
      src={src}
      alt=""
      style={{
        top: c.top,
        width: `calc(${c.width} * var(--cloud-k, 1))`,
        x,
        y,
        scale,
        opacity,
        zIndex: Math.round(c.depth * 10) + 2,
      }}
    />
  );
}

export function CloudPassage({
  asset,
  paused,
  children,
  guide,
}: {
  asset: (file: string) => string;
  paused: boolean;
  children: ReactNode;
  guide: ReactNode;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress: p } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  const veil = useTransform(p, [0.28, 0.44, 0.54], [0, 1, 0]);
  const tint = useTransform(p, [0.2, 0.5], [0, 1]);
  const contentO = useTransform(p, [0.46, 0.6], [0, 1]);
  const contentY = useTransform(p, [0.46, 0.7], ["6vh", "0vh"]);
  const contentS = useTransform(p, [0.46, 0.75], [0.94, 1]);
  const guideY = useTransform(p, [0.52, 0.75], ["40%", "0%"]);
  const guideR = useTransform(p, [0.52, 0.75], [14, -6]);

  if (reduce || paused) {
    return (
      <div className="passage is-still" ref={ref}>
        <span
          className="passage-anchor"
          id="welcome"
          data-focus="welcome-title"
          aria-hidden="true"
        />
        <div className="passage-stage">
          <div className="passage-sky" aria-hidden="true">
            <span className="passage-tint" style={{ opacity: 1 }} />
          </div>
          <div className="passage-drift" aria-hidden="true">
            <DriftClouds asset={asset} />
          </div>
          <img
            className="passage-cloud still-l"
            src={asset("clouds/cloud-a.webp")}
            alt=""
          />
          <img
            className="passage-cloud still-r"
            src={asset("clouds/cloud-b.webp")}
            alt=""
          />
          <div className="passage-content">{children}</div>
          <div className="passage-guide">{guide}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="passage" ref={ref}>
      {/* the destination for "Continue exploring": where the clouds part */}
      <span
        className="passage-anchor"
        id="welcome"
        data-focus="welcome-title"
        aria-hidden="true"
      />
      <div className="passage-stage">
        <div className="passage-sky" aria-hidden="true">
          <motion.span className="passage-tint" style={{ opacity: tint }} />
        </div>
        <motion.div
          className="passage-drift"
          aria-hidden="true"
          style={{ opacity: contentO }}
        >
          <DriftClouds asset={asset} />
        </motion.div>
        <motion.div
          className="passage-content"
          style={{ opacity: contentO, y: contentY, scale: contentS }}
        >
          {children}
        </motion.div>
        <motion.div
          className="passage-guide"
          style={{ y: guideY, rotate: guideR, opacity: contentO }}
        >
          {guide}
        </motion.div>
        <div className="passage-clouds" aria-hidden="true">
          {CLOUDS.map((c, i) => (
            <PassageCloud
              key={i}
              c={c}
              p={p}
              src={asset(`clouds/${c.img}.webp`)}
            />
          ))}
          <motion.span className="passage-veil" style={{ opacity: veil }} />
        </div>
      </div>
    </div>
  );
}
