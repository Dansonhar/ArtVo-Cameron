/**
 * Shared motion language for the whole site.
 * Small interactions 150–250 ms · section entrances 500–800 ms ·
 * related-element stagger 70–120 ms · ambient cycles are slow (CSS).
 */
import type { Transition, Variants } from "motion/react";

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;

export const T = {
  tap: 0.2,
  section: 0.7,
  theme: 1.0,
  stagger: 0.09,
} as const;

export const springSoft: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 24,
};

/** Fade + rise, used for headings, copy and cards entering view. */
export const rise: Variants = {
  hidden: { opacity: 0, y: 32 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: T.section, ease: EASE_OUT },
  },
};

/** Picture frames settle into place with a slight rotation. */
export const settle = (rotate = -3): Variants => ({
  hidden: { opacity: 0, y: 40, rotate: rotate * 3, scale: 0.94 },
  show: {
    opacity: 1,
    y: 0,
    rotate,
    scale: 1,
    transition: { duration: 0.8, ease: EASE_OUT },
  },
});

export const group = (
  delayChildren = 0,
  stagger: number = T.stagger,
): Variants => ({
  hidden: {},
  show: { transition: { delayChildren, staggerChildren: stagger } },
});

const prefersReduced =
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Trigger once, when a fifth of the element is visible. With reduced
 * motion, content starts in its final state instead of waiting to fade in. */
export const onView = {
  initial: prefersReduced ? "show" : "hidden",
  whileInView: "show",
  viewport: { once: true, amount: 0.2 },
} as const;

export const finePointer = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches;
