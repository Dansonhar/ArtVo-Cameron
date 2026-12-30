/*
 * Scene 03 · Little Moments, Magical Memories. Photographs hang from a
 * golden constellation line that draws itself end to end as each row comes
 * into view. On phones the photographs use a native swipe strip.
 * Each photograph swings gently from its star clip while it is on screen,
 * lifts when hovered and opens in a viewer with previous / next, swipe and
 * keyboard support. A handful of photographs hang on one thread; more than
 * that and a second row is strung below.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent as RPointerEvent } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { EASE_OUT } from "./motion";

export type Memory = {
  src: string;
  /** A smaller copy for the polaroid; the viewer shows `src`. */
  thumb?: string;
  title: string;
  kind: string;
  text: string;
  alt: string;
};

const PATHS = [
  "M10 118C190 30 340 236 600 150S1000 52 1190 168",
  "M10 482C240 574 420 384 640 476S1010 566 1190 438",
];
/** The drawing's height with both threads, and with only the first. */
const TWO_ROWS = 760;
const ONE_ROW = 440;
/** How many photographs the first thread holds. */
const ROW = 5;
// [path, position along it] for each photograph on wide screens
const SPOTS: [number, number][] = [
  [0, 0.1],
  [0, 0.3],
  [0, 0.5],
  [0, 0.7],
  [0, 0.9],
  [1, 0.16],
  [1, 0.39],
  [1, 0.62],
  [1, 0.85],
];

export function Memories({
  items,
  sticker,
}: {
  items: Memory[];
  sticker: string;
}) {
  const reduce = useReducedMotion();
  const wrap = useRef<HTMLDivElement>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const viewer = useRef<HTMLDialogElement>(null);
  const [anchors, setAnchors] = useState<{ x: number; y: number }[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const swipe = useRef<number | null>(null);
  // one thread is enough for a few photographs: spread them along it and
  // leave no empty second row
  const count = items.length;
  const oneRow = count <= ROW;
  const viewH = oneRow ? ONE_ROW : TWO_ROWS;

  // Place each photograph on its point of the curve, in container pixels.
  useLayoutEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const spots: [number, number][] = oneRow
      ? Array.from({ length: count }, (_, i) => [0, (i + 0.5) / count])
      : SPOTS;
    const place = () => {
      const { width, height } = el.getBoundingClientRect();
      setAnchors(
        spots.map(([pi, f]) => {
          const path = paths.current[pi];
          if (!path) return { x: 0, y: 0 };
          const pt = path.getPointAtLength(path.getTotalLength() * f);
          return { x: (pt.x / 1200) * width, y: (pt.y / viewH) * height };
        }),
      );
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, [count, oneRow, viewH]);

  // A photograph swings only while it is on screen: the stylesheet holds
  // every other one still (film/pages.css)
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries)
        e.target.classList.toggle("is-seen", e.isIntersecting);
    });
    el.querySelectorAll(".memory").forEach((m) => io.observe(m));
    return () => io.disconnect();
  }, [count]);

  useEffect(() => {
    const d = viewer.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal();
    if (open === null && d.open) d.close();
  }, [open]);

  const step = (by: number) =>
    setOpen((i) => (i === null ? i : (i + by + items.length) % items.length));
  const shown = open === null ? null : items[open];

  const onDown = (e: RPointerEvent) => {
    swipe.current = e.clientX;
  };
  const onUp = (e: RPointerEvent) => {
    if (swipe.current === null) return;
    const dx = e.clientX - swipe.current;
    swipe.current = null;
    if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
  };

  return (
    <>
      <div className={`memories ${oneRow ? "pgf-one-row" : ""}`} ref={wrap}>
        <svg
          className="memory-line"
          viewBox={`0 0 1200 ${viewH}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {(oneRow ? PATHS.slice(0, 1) : PATHS).map((d, i) => (
            <g key={i}>
              <path className="line-ghost" d={d} />
              <motion.path
                ref={(n) => {
                  paths.current[i] = n;
                }}
                className="line-gold"
                d={d}
                // each row's thread draws itself end to end once that row is
                // in view, so it is never left half-finished mid-scroll
                initial={reduce ? false : { pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 1.6, ease: EASE_OUT, delay: 0.15 }}
              />
            </g>
          ))}
        </svg>
        <ul className="memory-list">
          {items.map((m, i) => {
            const a = anchors[i];
            const tilt = [-6, 4, -3, 7, -5, 5, -7, 3, -4][i % 9];
            return (
              <motion.li
                key={m.src}
                className={`memory m-${i}`}
                style={
                  {
                    "--ax": a ? `${a.x}px` : undefined,
                    "--ay": a ? `${a.y}px` : undefined,
                    "--tilt": `${tilt}deg`,
                    "--swing-delay": `${-(i * 0.7) % 5}s`,
                  } as React.CSSProperties
                }
                initial={
                  reduce ? false : { opacity: 0, y: -60, rotate: tilt * 3 }
                }
                whileInView={{ opacity: 1, y: 0, rotate: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{
                  type: "spring",
                  stiffness: 90,
                  damping: 9,
                  delay: (i % 5) * 0.12,
                  opacity: {
                    duration: 0.4,
                    ease: EASE_OUT,
                    delay: (i % 5) * 0.12,
                  },
                }}
              >
                <button
                  type="button"
                  className="polaroid"
                  onClick={() => setOpen(i)}
                  aria-label={`${m.title} — ${m.kind}. Open in viewer`}
                >
                  <span className="clip" aria-hidden="true">
                    {i % 2 ? (
                      <svg viewBox="0 0 24 24">
                        <path d="M15.5 3.5a9 9 0 1 0 5 13.5A7.5 7.5 0 0 1 15.5 3.5Z" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24">
                        <path d="M12 1.8l2.9 6.4 6.9.7-5.2 4.6 1.5 6.8L12 16.9l-6.1 3.4 1.5-6.8-5.2-4.6 6.9-.7Z" />
                      </svg>
                    )}
                  </span>
                  <span className="photo">
                    <img src={m.thumb ?? m.src} alt="" loading="lazy" />
                  </span>
                  <span className="hand">{m.title}</span>
                  <span className="memory-kind">{m.kind}</span>
                  {i === 2 && (
                    <img
                      className="sticker"
                      src={sticker}
                      alt=""
                      loading="lazy"
                    />
                  )}
                  <i className="spark sp-a" aria-hidden="true" />
                  <i className="spark sp-b" aria-hidden="true" />
                </button>
              </motion.li>
            );
          })}
        </ul>
      </div>

      <dialog
        ref={viewer}
        className="memory-viewer"
        aria-labelledby="memory-title"
        onClose={() => setOpen(null)}
        onClick={(e) => {
          if (e.target === viewer.current) setOpen(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
      >
        {shown && (
          <div className="viewer-body">
            <button
              type="button"
              className="viewer-close icon-button"
              aria-label="Close photo viewer"
              onClick={() => setOpen(null)}
            >
              <X size={22} />
            </button>
            <figure
              className="viewer-photo"
              onPointerDown={onDown}
              onPointerUp={onUp}
              onPointerCancel={() => {
                swipe.current = null;
              }}
            >
              <motion.img
                key={shown.src}
                src={shown.src}
                alt={shown.alt}
                draggable={false}
                initial={
                  reduce ? false : { opacity: 0, scale: 0.96, rotate: -1.5 }
                }
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ duration: 0.45, ease: EASE_OUT }}
              />
            </figure>
            <div className="viewer-copy">
              <span className="eyebrow">{shown.kind}</span>
              <h3 id="memory-title">{shown.title}</h3>
              <p>{shown.text}</p>
              <div className="viewer-nav">
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Previous photograph"
                  onClick={() => step(-1)}
                >
                  <ChevronLeft size={22} />
                </button>
                <span aria-live="polite">
                  {open! + 1} / {items.length}
                </span>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Next photograph"
                  onClick={() => step(1)}
                >
                  <ChevronRight size={22} />
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
