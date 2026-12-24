/**
 * Shared motion language for the whole site (mirrored in CSS as --dur-*):
 *   micro-interactions  150–250 ms   presses, toggles, icon nudges
 *   hover               250–400 ms   lifts, image zoom, underline draws
 *   content reveals     500–800 ms   headings, cards, masked images
 *   cinematic           800–1200 ms  day ↔ night, the sun and moon
 *   environment         slow, continuous or tied to scroll
 * Easing is always a curve: EASE_OUT to arrive, EASE_IN_OUT to travel.
 */
import type { Transition, Variants } from "motion/react";

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;

export const T = {
  tap: 0.2,
  hover: 0.32,
  section: 0.7,
  theme: 1.0,
  cinematic: 1.1,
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

export const prefersReduced =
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

/** An image uncovered from a rounded window, used by attraction cards. */
export const maskReveal: Variants = {
  hidden: { clipPath: "inset(12% 8% 12% 8% round 48px)" },
  show: {
    clipPath: "inset(0% 0% 0% 0% round 0px)",
    transition: { duration: 0.8, ease: EASE_OUT },
  },
};
/** The picture inside settles back from a slight zoom as it is uncovered. */
export const maskInner: Variants = {
  hidden: { scale: 1.16 },
  show: { scale: 1, transition: { duration: 1.0, ease: EASE_OUT } },
};
