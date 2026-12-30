/*
 * Small building blocks shared by the app shell (App.tsx) and the pages:
 * where the artwork lives, the logo, theme-aware pictures, and titles and
 * blocks that rise into view.
 */
import type { MouseEvent as RMouseEvent, ReactNode } from "react";
import { motion } from "motion/react";
import { attractions } from "./data";
import type { Attraction } from "./data";
import { EASE_OUT, T, group, onView, rise } from "./motion";

export const base = import.meta.env.BASE_URL;
export const asset = (p: string) =>
  new URL(`${base}images/moonlight/${p}`, document.baseURI).href;
export const find = (id: string) => attractions.find((a) => a.id === id)!;
const dayArt = (a: Attraction) => asset(`${a.image}-illustration.webp`);
const nightArt = (a: Attraction) =>
  asset(a.night || `${a.image}-illustration.webp`);

/** What a routed link spreads onto its anchor (made by navProps in App). */
export type NavLink = {
  href: string;
  "aria-current": "page" | undefined;
  onClick: (e: RMouseEvent) => void;
};

export function Brand({ onClick }: { onClick?: (e: RMouseEvent) => void }) {
  return (
    <a
      href="#/"
      className="brand"
      aria-label="Moonlight Garden home"
      onClick={onClick}
    >
      <img
        src={asset("moonlight-logo.png")}
        alt="Moon Light Garden"
        width="700"
        height="316"
      />
      <small>BY ARTVO · CAMERON HIGHLANDS</small>
    </a>
  );
}

/** Theme-aware artwork: day and night layers crossfade with the theme. */
export function Art({
  item,
  className = "",
}: {
  item: Attraction;
  className?: string;
}) {
  return (
    <div
      className={`artwork ${className}`}
      role="img"
      aria-label={`${item.name} — supplied concept artwork`}
    >
      <span
        className="art-layer art-day"
        style={{ backgroundImage: `url("${dayArt(item)}")` }}
      />
      <span
        className="art-layer art-night"
        style={{ backgroundImage: `url("${nightArt(item)}")` }}
      />
    </div>
  );
}

export function Reveal({
  children,
  className = "",
  delay = 0,
  as = "div",
  id,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: "div" | "li" | "header";
  id?: string;
}) {
  const M = motion[as];
  return (
    <M
      id={id}
      className={className}
      variants={{
        hidden: rise.hidden,
        show: {
          ...(rise.show as object),
          transition: { duration: T.section, ease: EASE_OUT, delay },
        },
      }}
      {...onView}
    >
      {children}
    </M>
  );
}

export function SectionTitle({
  id,
  eyebrow,
  children,
  lede,
  className = "",
  level = 2,
}: {
  id: string;
  eyebrow?: ReactNode;
  children: ReactNode;
  lede?: ReactNode;
  className?: string;
  /** 1 when the title heads its own page. */
  level?: 1 | 2;
}) {
  const H = level === 1 ? motion.h1 : motion.h2;
  return (
    <motion.div
      className={`section-title ${className}`}
      variants={group(0, T.stagger)}
      {...onView}
    >
      {eyebrow && (
        <motion.span className="eyebrow" variants={rise}>
          {eyebrow}
        </motion.span>
      )}
      <H
        id={id}
        tabIndex={-1}
        data-focus-target
        data-page-title={level === 1 ? "" : undefined}
        variants={rise}
      >
        {children}
      </H>
      {lede && (
        <motion.p className="lede" variants={rise}>
          {lede}
        </motion.p>
      )}
    </motion.div>
  );
}
