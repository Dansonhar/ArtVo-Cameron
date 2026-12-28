/*
 * Full-screen illustrated navigation. Opens from the menu button with a
 * circular wipe, brings links in through masks, previews each destination
 * in a hand-cut frame and lets Astrobani hop in from the side.
 * Keyboard: focus moves to the first link, Tab stays inside (the menu
 * button included), Escape closes and returns focus to the menu button.
 */
import { useEffect, useRef, useState } from "react";
import type { MouseEvent as RMouseEvent, ReactNode, RefObject } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EASE_OUT } from "./motion";

export type MenuLink = {
  key: string;
  label: string;
  href: string;
  current?: boolean;
  image: string;
  tint: string;
  note: string;
  onClick: (e: RMouseEvent) => void;
};

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function SiteMenu({
  open,
  onClose,
  links,
  toggleRef,
  asset,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  links: MenuLink[];
  toggleRef: RefObject<HTMLElement | null>;
  asset: (file: string) => string;
  footer: ReactNode;
}) {
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState(0);
  const active = links[hover] ?? links[0];

  useEffect(() => {
    if (!open) return;
    const current = links.findIndex((l) => l.current);
    setHover(current < 0 ? 0 : current);
    const first = requestAnimationFrame(() =>
      panel.current?.querySelector<HTMLElement>(".menu-links a")?.focus(),
    );
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        toggleRef.current?.focus();
        return;
      }
      if (e.key !== "Tab" || !panel.current) return;
      const items = [
        toggleRef.current,
        ...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE),
      ].filter((el): el is HTMLElement => !!el && el.offsetParent !== null);
      const i = items.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey
        ? i <= 0
          ? items.length - 1
          : i - 1
        : i === items.length - 1
          ? 0
          : i + 1;
      e.preventDefault();
      items[next]?.focus();
    };
    document.addEventListener("keydown", key);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(first);
      document.removeEventListener("keydown", key);
      document.body.style.overflow = overflow;
    };
    // links change identity each render; only opening matters here
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panel}
          className="site-menu"
          id="site-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          style={{ "--menu-tint": active.tint } as React.CSSProperties}
          initial={
            reduce
              ? { opacity: 0 }
              : { clipPath: "circle(0px at 52px 44px)", opacity: 1 }
          }
          animate={
            reduce
              ? { opacity: 1 }
              : { clipPath: "circle(150% at 52px 44px)", opacity: 1 }
          }
          exit={
            reduce
              ? { opacity: 0 }
              : {
                  clipPath: "circle(0px at 52px 44px)",
                  transition: { duration: 0.5, ease: [0.65, 0, 0.35, 1] },
                }
          }
          transition={{ duration: 0.75, ease: [0.65, 0, 0.35, 1] }}
        >
          <div className="menu-sky" aria-hidden="true">
            <svg
              className="menu-path"
              viewBox="0 0 1200 800"
              preserveAspectRatio="none"
            >
              <motion.path
                d="M-20 660C180 520 300 760 520 600S760 240 980 300 1180 120 1240 60"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.4, ease: EASE_OUT, delay: 0.25 }}
              />
            </svg>
            {[
              [8, 16, 1.1],
              [22, 78, 0.7],
              [46, 10, 0.9],
              [62, 86, 0.6],
              [88, 22, 1.2],
              [94, 64, 0.8],
              [36, 46, 0.5],
            ].map(([x, y, s], i) => (
              <span
                key={i}
                className="menu-star"
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  scale: String(s),
                  animationDelay: `${i * 0.4}s`,
                }}
              />
            ))}
            <img
              className="menu-cloud mc-1"
              src={asset("clouds/cloud-c.webp")}
              alt=""
            />
            <img
              className="menu-cloud mc-2"
              src={asset("clouds/cloud-d.webp")}
              alt=""
            />
          </div>

          <div className="menu-layout">
            <nav aria-label="Main navigation" className="menu-nav">
              <ol className="menu-links">
                {links.map((l, i) => (
                  <li key={l.key}>
                    <a
                      href={l.href}
                      aria-current={l.current ? "page" : undefined}
                      onClick={l.onClick}
                      onPointerEnter={() => setHover(i)}
                      onFocus={() => setHover(i)}
                      className={hover === i ? "is-hover" : ""}
                    >
                      <span className="menu-num" aria-hidden="true">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="menu-mask">
                        <motion.span
                          className="menu-word"
                          initial={reduce ? false : { y: "110%", rotate: 4 }}
                          animate={{ y: "0%", rotate: 0 }}
                          transition={{
                            duration: 0.7,
                            ease: EASE_OUT,
                            delay: 0.22 + i * 0.05,
                          }}
                        >
                          {l.label}
                        </motion.span>
                      </span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            <div className="menu-preview" aria-hidden="true">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.figure
                  key={active.key}
                  className="menu-frame"
                  initial={
                    reduce
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.9, rotate: -6 }
                  }
                  animate={{ opacity: 1, scale: 1, rotate: -2 }}
                  exit={
                    reduce
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 1.04, rotate: 3 }
                  }
                  transition={{ duration: 0.45, ease: EASE_OUT }}
                >
                  <img src={active.image} alt="" />
                  <figcaption>{active.note}</figcaption>
                </motion.figure>
              </AnimatePresence>
              <motion.img
                className="menu-astrobani"
                src={asset("astrobani-wonder-cut.webp")}
                alt=""
                initial={reduce ? false : { x: 220, rotate: 18, opacity: 0 }}
                animate={{ x: 0, rotate: -8, opacity: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 140,
                  damping: 15,
                  delay: 0.45,
                }}
              />
            </div>
          </div>

          <motion.div
            className="menu-footer"
            initial={reduce ? false : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.55, ease: EASE_OUT }}
          >
            {footer}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
