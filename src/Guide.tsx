/*
 * Astrobani, the park guide: a floating button that opens five quick
 * actions, says a word when the garden changes (theme, saved discoveries)
 * and steps aside while the goodbye scene in the footer is on screen.
 */
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export type GuideAction = {
  key: string;
  label: string;
  icon: ReactNode;
  run: () => void;
};

export function Guide({
  face,
  actions,
  say,
  hidden,
  waitForScroll = false,
}: {
  face: string;
  actions: GuideAction[];
  say: { text: string; n: number } | null;
  hidden: boolean;
  waitForScroll?: boolean;
}) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [bubble, setBubble] = useState<string | null>(null);
  const [atFooter, setAtFooter] = useState(false);
  const [pastHero, setPastHero] = useState(!waitForScroll);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!say) return;
    setBubble(say.text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setBubble(null), 2600);
  }, [say]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // On the home page she waits until the visitor has stepped past the
  // portals, so she never sits on top of them.
  useEffect(() => {
    if (!waitForScroll) {
      setPastHero(true);
      return;
    }
    let raf = 0;
    const check = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() =>
        setPastHero(window.scrollY > window.innerHeight * 0.75),
      );
    };
    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", check);
    };
  }, [waitForScroll]);

  // Step aside while the footer's own Astrobani says goodbye.
  useEffect(() => {
    const scene = document.querySelector(".footer-scene");
    if (!scene) return;
    const io = new IntersectionObserver(
      ([e]) => setAtFooter(e.isIntersecting),
      { threshold: 0.15 },
    );
    io.observe(scene);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() =>
      panel.current?.querySelector<HTMLElement>("button")?.focus(),
    );
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const away = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !button.current?.contains(t))
        setOpen(false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", away);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", away);
    };
  }, [open]);

  const away = hidden || !pastHero || (atFooter && !open);

  return (
    <div className={`guide ${away ? "is-away" : ""} ${open ? "is-open" : ""}`}>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={panel}
            id="guide-actions"
            className="guide-actions"
            role="group"
            aria-label="Quick actions from Astrobani"
            initial="hidden"
            animate="show"
            exit="hidden"
            variants={{
              hidden: {
                transition: { staggerChildren: 0.03, staggerDirection: -1 },
              },
              show: {
                transition: { staggerChildren: 0.05, delayChildren: 0.05 },
              },
            }}
          >
            {actions.map((a) => (
              <motion.button
                key={a.key}
                type="button"
                className={`guide-action ga-${a.key}`}
                onClick={() => {
                  setOpen(false);
                  a.run();
                }}
                variants={
                  reduce
                    ? { hidden: { opacity: 0 }, show: { opacity: 1 } }
                    : {
                        hidden: {
                          opacity: 0,
                          x: 30,
                          y: 16,
                          scale: 0.8,
                          rotate: 6,
                        },
                        show: {
                          opacity: 1,
                          x: 0,
                          y: 0,
                          scale: 1,
                          rotate: 0,
                          transition: {
                            type: "spring",
                            stiffness: 320,
                            damping: 22,
                          },
                        },
                      }
                }
              >
                <span className="ga-icon" aria-hidden="true">
                  {a.icon}
                </span>
                {a.label}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {bubble && !open && (
          <motion.span
            className="guide-bubble"
            role="status"
            initial={reduce ? false : { opacity: 0, scale: 0.6, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            {bubble}
          </motion.span>
        )}
      </AnimatePresence>
      <button
        ref={button}
        type="button"
        className="guide-button"
        aria-label={
          open
            ? "Close Astrobani’s quick actions"
            : "Ask Astrobani: quick actions"
        }
        aria-expanded={open}
        aria-controls="guide-actions"
        onClick={() => setOpen((o) => !o)}
      >
        <motion.img
          key={say?.n ?? 0}
          src={face}
          alt=""
          animate={
            reduce || !say
              ? undefined
              : { y: [0, -16, 0, -6, 0], rotate: [0, -10, 8, -4, 0] }
          }
          transition={{ duration: 0.9, ease: "easeOut" }}
        />
        <span className="guide-close" aria-hidden="true" />
      </button>
    </div>
  );
}
