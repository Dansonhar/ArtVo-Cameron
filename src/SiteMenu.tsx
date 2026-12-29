import { useEffect, useRef } from "react";
import type { MouseEvent as RMouseEvent, RefObject } from "react";
import { Compass, MoonStar, Sparkles, Ticket } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { EASE_OUT } from "./motion";

const groupIcons = {
  explore: Compass,
  garden: MoonStar,
  visit: Ticket,
  more: Sparkles,
};

export type MenuGroup = {
  id: keyof typeof groupIcons;
  title: string;
  links: {
    label: string;
    href: string;
    "aria-current"?: "page";
    compactOnly?: boolean;
    onClick: (e: RMouseEvent) => void;
  }[];
};

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function SiteMenu({
  open,
  onClose,
  groups,
  toggleRef,
}: {
  open: boolean;
  onClose: () => void;
  groups: MenuGroup[];
  toggleRef: RefObject<HTMLElement | null>;
}) {
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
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
          <nav aria-label="Main navigation" className="menu-grid">
            {groups.map(({ id, title, links }, index) => {
              const Icon = groupIcons[id];
              const titleId = `menu-heading-${id}`;
              return (
                <motion.section
                  key={id}
                  className={`menu-group menu-group-${id}`}
                  aria-labelledby={titleId}
                  initial={reduce ? false : { opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.45,
                    ease: EASE_OUT,
                    delay: reduce ? 0 : 0.16 + index * 0.065,
                  }}
                >
                  <h2 id={titleId} className="menu-sign">
                    <span className="menu-sign-shape" aria-hidden="true" />
                    <Icon aria-hidden="true" />
                    <span>{title}</span>
                  </h2>
                  <ul className="menu-links">
                    {links.map(({ label, compactOnly, ...link }) => (
                      <li
                        key={label}
                        className={compactOnly ? "menu-business" : undefined}
                      >
                        <a {...link}>
                          <span className="menu-spark" aria-hidden="true">
                            ✦
                          </span>
                          {label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </motion.section>
              );
            })}
          </nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
