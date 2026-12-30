/*
 * The three opening gateways. Each has its own silhouette and motion:
 *   gallery  a gilded picture frame; the painted border draws itself and
 *            the artwork reaches past the frame
 *   day      an organic, leaf-cut window; foliage sways, butterflies flit,
 *            a band of sunlight travels across
 *   night    a moon arch; a rainbow rim glows, stars twinkle, motes rise
 * Clicking expands the picture towards the viewport before arriving.
 */
import { useRef, useState } from "react";
import type { ReactNode, PointerEvent as RPointerEvent } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { EASE_OUT, finePointer } from "./motion";

type Kind = "gallery" | "day" | "night";

/** Grow a copy of the portal picture to fill the screen, arrive, then fade. */
function expandFrom(from: HTMLElement, src: string, arrive: () => void) {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !from.animate) return arrive();
  const r = from.getBoundingClientRect();
  const veil = document.createElement("div");
  veil.className = "portal-veil";
  veil.style.backgroundImage = `url("${src}")`;
  document.body.appendChild(veil);
  const w = innerWidth,
    h = innerHeight;
  const start = `inset(${r.top}px ${w - r.right}px ${h - r.bottom}px ${r.left}px round 32px)`;
  const grow = veil.animate(
    [
      { clipPath: start, transform: "scale(1.04)" },
      { clipPath: "inset(0px 0px 0px 0px round 0px)", transform: "scale(1)" },
    ],
    {
      duration: 650,
      easing: "cubic-bezier(0.65, 0, 0.35, 1)",
      fill: "forwards",
    },
  );
  grow.onfinish = () => {
    arrive();
    // let the destination paint underneath before lifting the veil
    setTimeout(() => {
      const fade = veil.animate(
        [{ opacity: 1 }, { opacity: 0, transform: "scale(1.06)" }],
        { duration: 600, easing: "ease-out", fill: "forwards" },
      );
      fade.onfinish = () => veil.remove();
    }, 160);
  };
}

const NIGHT_STARS = [
  [18, 14],
  [72, 10],
  [84, 30],
  [30, 26],
  [56, 18],
  [12, 40],
  [90, 52],
];

function Butterfly({ className }: { className: string }) {
  return (
    <svg
      className={`butterfly ${className}`}
      viewBox="0 0 40 30"
      aria-hidden="true"
    >
      <g className="wing wing-l">
        <path d="M19 15C12 2 1 3 3 11c1 5 8 6 16 4Z" />
        <path d="M19 16c-7 1-12 6-9 10 3 3 8-2 9-10Z" />
      </g>
      <g className="wing wing-r">
        <path d="M21 15C28 2 39 3 37 11c-1 5-8 6-16 4Z" />
        <path d="M21 16c7 1 12 6 9 10-3 3-8-2-9-10Z" />
      </g>
      <path className="body" d="M20 9v15" />
    </svg>
  );
}

function Leaf({ className }: { className: string }) {
  return (
    // wrapped in a span: Chrome only hands HTML elements to the compositor
    <span className={`leaf ${className}`} aria-hidden="true">
      <svg viewBox="0 0 60 90">
        <path
          className="leaf-blade"
          d="M30 88C8 70 2 40 14 18 20 8 27 3 30 1c3 2 10 7 16 17 12 22 6 52-16 70Z"
        />
        <path
          className="leaf-vein"
          d="M30 86V8M30 30 18 20M30 44 14 34M30 58 17 50M30 30l12-10M30 44l16-10M30 58l13-8"
        />
      </svg>
    </span>
  );
}

function Bloom({ className }: { className: string }) {
  return (
    <span className={`bloom ${className}`} aria-hidden="true">
      <svg viewBox="0 0 48 48">
        {[0, 72, 144, 216, 288].map((r) => (
          <ellipse
            key={r}
            cx="24"
            cy="12"
            rx="8.5"
            ry="11.5"
            transform={`rotate(${r} 24 24)`}
          />
        ))}
        <circle className="bloom-heart" cx="24" cy="24" r="6.5" />
      </svg>
    </span>
  );
}

export function Portal({
  kind,
  image,
  srcSet,
  sizes,
  label,
  title,
  tagline,
  icon,
  index,
  href,
  onActivate,
}: {
  kind: Kind;
  /** The full-size picture; smaller copies go in srcSet. */
  image: string;
  srcSet?: string;
  sizes?: string;
  label: string;
  title: ReactNode;
  tagline: string;
  icon: ReactNode;
  index: number;
  href?: string;
  onActivate: () => void;
}) {
  const reduce = useReducedMotion();
  const pic = useRef<HTMLImageElement>(null);
  // The gallery's artwork spills past its frame on hover: a second copy of
  // the picture, asked for only once the pointer (or focus) arrives, and
  // then the very file the frame already shows
  const [spill, setSpill] = useState<string>();
  const wake = () => {
    if (kind === "gallery" && !spill)
      setSpill(pic.current?.currentSrc || image);
  };
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const rotateX = useSpring(rx, { stiffness: 180, damping: 18 });
  const rotateY = useSpring(ry, { stiffness: 180, damping: 18 });
  const tilt = (e: RPointerEvent<HTMLElement>) => {
    if (reduce || !finePointer()) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    ry.set(px * (kind === "gallery" ? 12 : 8));
    rx.set(-py * 7);
    // (set on the picture itself: on the portal it would restyle every
    // leaf, star and mote inside on each pointer move)
    pic.current?.style.setProperty("--px", px.toFixed(3));
    pic.current?.style.setProperty("--py", py.toFixed(3));
  };
  const reset = () => {
    rx.set(0);
    ry.set(0);
    pic.current?.style.setProperty("--px", "0");
    pic.current?.style.setProperty("--py", "0");
  };
  const restRotate = kind === "gallery" ? -2.5 : kind === "night" ? 2.5 : 0;
  const go = (el: HTMLElement) => {
    const from = el.querySelector<HTMLElement>(".portal-image") ?? el;
    // the copy already on screen: the veil never waits for a download
    expandFrom(from, pic.current?.currentSrc || image, onActivate);
  };

  const content = (
    <>
      <span className="portal-shape">
        {kind === "night" && (
          // the rainbow rim turns as one spinning disc, clipped to the arch
          <span className="rim-clip" aria-hidden="true">
            <span className="rim-disc" />
          </span>
        )}
        <span className="portal-image">
          <img
            ref={pic}
            src={image}
            srcSet={srcSet}
            sizes={sizes}
            alt=""
            decoding="async"
          />
        </span>
        {kind === "gallery" && (
          <>
            <span
              className="frame-spill"
              aria-hidden="true"
              style={spill ? { backgroundImage: `url("${spill}")` } : undefined}
            />
            <svg
              className="frame-paint"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="94" height="94" rx="3" pathLength={1} />
            </svg>
          </>
        )}
        {kind === "day" && <span className="sun-sweep" aria-hidden="true" />}
        {kind === "night" && (
          <span className="night-sky" aria-hidden="true">
            {/* two groups, two twinkles: seven stars each on a loop of
                their own were seven layers for the compositor */}
            {[0, 1].map((g) => (
              <span key={g} className={`vf-nstars vf-ns-${g}`}>
                {NIGHT_STARS.filter((_, i) => i % 2 === g).map(([x, y]) => (
                  <i key={x} style={{ left: `${x}%`, top: `${y}%` }} />
                ))}
              </span>
            ))}
          </span>
        )}
        <span className="portal-chip">{label}</span>
        <span className="portal-decor" aria-hidden="true">
          {kind === "gallery" && (
            <>
              <span className="brush brush-a" />
              <span className="brush brush-b" />
            </>
          )}
          {kind === "day" && (
            <>
              <Leaf className="lf-1" />
              <Leaf className="lf-2" />
              <Leaf className="lf-3" />
              <Bloom className="bl-1" />
              <Bloom className="bl-2" />
              <Butterfly className="bf-1" />
              <Butterfly className="bf-2" />
            </>
          )}
          {kind === "night" && (
            <>
              <span className="moon-crest" />
              {Array.from({ length: 9 }, (_, i) => (
                <i
                  key={i}
                  className="mote"
                  style={{
                    left: `${8 + i * 10.5}%`,
                    animationDelay: `${(i * 0.53) % 3}s`,
                  }}
                />
              ))}
            </>
          )}
        </span>
      </span>

      <span className="portal-caption">
        <span>
          <strong>{title}</strong>
          <span>{tagline}</span>
        </span>
        <span className="portal-arrow" aria-hidden="true">
          {icon}
        </span>
      </span>
    </>
  );
  const shared = {
    className: `portal portal-${kind}`,
    initial: reduce
      ? false
      : { opacity: 0, y: 120, rotate: restRotate * 4, scale: 0.9 },
    animate: { opacity: 1, y: 0, rotate: restRotate, scale: 1 },
    transition: {
      type: "spring" as const,
      stiffness: 120,
      damping: 16,
      mass: 0.9,
      delay: 0.86 + index * 0.15,
      // every portal is solid by 1.5 s, whatever the spring is still doing
      opacity: { duration: 0.34, ease: EASE_OUT, delay: 0.86 + index * 0.15 },
    },
    whileHover: {
      y: -14,
      rotate: 0,
      scale: 1.035,
      transition: { duration: 0.35, ease: EASE_OUT },
    },
    whileFocus: {
      y: -14,
      rotate: 0,
      scale: 1.035,
      transition: { duration: 0.35, ease: EASE_OUT },
    },
    whileTap: { scale: 0.98 },
    style: { rotateX, rotateY, transformPerspective: 1000 },
    onPointerMove: tilt,
    onPointerLeave: reset,
    onPointerEnter: wake,
    onFocus: wake,
  };
  return href ? (
    <motion.a
      {...shared}
      href={href}
      onClick={(e) => {
        e.preventDefault();
        go(e.currentTarget);
      }}
    >
      {content}
    </motion.a>
  ) : (
    <motion.button {...shared} onClick={(e) => go(e.currentTarget)}>
      {content}
    </motion.button>
  );
}
