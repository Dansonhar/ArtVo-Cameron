/*
 * The park's button family. Each important action is an object that belongs
 * in Moonlight Garden, and each moves in its own way:
 *   TicketButton   a golden admission ticket: shimmer, stub tilt, punch
 *   CompassButton  an adventure compass: turns, needle dips, path appears
 *   ShopSign       a hanging shop sign: swings, awning lifts, window glows
 *   MapButton      a folded treasure map: unfolds, route draws, pin drops
 *   DiscoverLink   hand-drawn underline: label rolls, line redraws
 *   SkySwitch      a tiny landscape: sun and moon travel with the sky
 *   SaveStar       a star souvenir: burst of stars when collected
 *   MenuButton     a hand-cut circle: lines fold into a cross
 *   Envelope       an envelope that seals when a draft is ready
 * All keep native semantics, visible focus and 44px+ targets; motion is
 * removed under reduced motion (journey.css).
 */
import { useEffect, useId, useRef, useState } from "react";
import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  ReactNode,
  Ref,
} from "react";
import { ArrowRight, Ticket } from "lucide-react";

function Rolling({ children }: { children: string }) {
  return (
    <span className="roll">
      <span>{children}</span>
      <span aria-hidden="true">{children}</span>
    </span>
  );
}

/* ---------------- 01 · Golden admission ticket ---------------- */

type TicketProps = {
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  magnetic?: boolean;
  href?: string;
  onClick?: () => void;
};

export function TicketButton({
  label = "Buy Tickets",
  size = "md",
  className = "",
  magnetic,
  href,
  onClick,
}: TicketProps) {
  const [punched, setPunched] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const punch = () => {
    setPunched((n) => n + 1);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPunched(0), 700);
  };
  const face = (
    <>
      <span className="ticket-main">
        <Ticket size={size === "lg" ? 21 : 18} aria-hidden="true" />
        <Rolling>{label}</Rolling>
      </span>
      <span className="ticket-stub" aria-hidden="true">
        <svg viewBox="0 0 20 20">
          <path d="M10 1.5l2.4 5.3 5.8.6-4.3 3.9 1.2 5.7L10 14.1 4.9 17l1.2-5.7L1.8 7.4l5.8-.6Z" />
        </svg>
        {punched > 0 && <span key={punched} className="ticket-hole" />}
      </span>
    </>
  );
  const shared = {
    className: `ticket ticket-${size} ${className}`,
    "data-magnetic": magnetic || undefined,
    "data-punched": punched > 0 || undefined,
  };
  return href ? (
    <a {...shared} href={href} target="_blank" rel="noreferrer" onClick={punch}>
      {face}
    </a>
  ) : (
    <button
      {...shared}
      type="button"
      aria-haspopup="dialog"
      onClick={() => {
        punch();
        onClick?.();
      }}
    >
      {face}
    </button>
  );
}

/* ---------------- 02 · Adventure compass ---------------- */

export function CompassButton({
  children,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { children: string }) {
  return (
    <a className="compass-btn" {...rest}>
      <span className="compass" aria-hidden="true">
        <svg viewBox="0 0 64 64">
          <circle className="compass-face" cx="32" cy="32" r="27" />
          <g className="compass-ticks">
            {Array.from({ length: 16 }, (_, i) => (
              <line
                key={i}
                x1="32"
                y1={i % 4 ? 8.5 : 7}
                x2="32"
                y2={i % 4 ? 11 : 13}
                transform={`rotate(${i * 22.5} 32 32)`}
              />
            ))}
          </g>
          <g className="compass-needle">
            <path className="needle-s" d="M32 54 26.5 32h11Z" />
            <path className="needle-n" d="M32 10l5.5 22h-11Z" />
            <circle cx="32" cy="32" r="3.2" />
          </g>
        </svg>
      </span>
      <span className="compass-label">
        <Rolling>{children}</Rolling>
      </span>
      <svg className="compass-trail" viewBox="0 0 24 70" aria-hidden="true">
        <path d="M12 2c-8 12 8 20 0 32s8 20 0 32" />
      </svg>
    </a>
  );
}

/* ---------------- 03 · Hanging shop sign ---------------- */

export function ShopSign({
  children,
  compact,
  className = "",
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  children: ReactNode;
  compact?: boolean;
}) {
  return (
    <a
      className={`shop-sign ${compact ? "shop-sign-compact" : ""} ${className}`}
      {...rest}
    >
      <span className="sign-swing">
        <svg
          className="sign-awning"
          viewBox="0 0 120 22"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path className="awning-base" d="M0 0h120v12H0Z" />
          {Array.from({ length: 6 }, (_, i) => (
            <path
              key={i}
              className="awning-stripe"
              d={`M${i * 20} 0h10v12h-10Z`}
            />
          ))}
          <path
            className="awning-scallop"
            d="M0 12h120v1c0 5-4 8-10 8s-10-3-10-8c0 5-4 8-10 8s-10-3-10-8c0 5-4 8-10 8s-10-3-10-8c0 5-4 8-10 8s-10-3-10-8c0 5-4 8-10 8s-10-3-10-8c0 5-4 8-10 8S0 18 0 13Z"
          />
        </svg>
        <span className="sign-board">
          <span className="sign-window" aria-hidden="true" />
          <span className="sign-text">{children}</span>
        </span>
      </span>
    </a>
  );
}

/* ---------------- 04 · Folded treasure map ---------------- */

export function MapButton({
  children,
  className = "",
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & { children: string }) {
  return (
    <a className={`map-btn ${className}`} {...rest}>
      <span className="fold-map" aria-hidden="true">
        <span className="fold f1" />
        <span className="fold f2" />
        <span className="fold f3" />
        <svg viewBox="0 0 60 40">
          <path
            className="map-route"
            d="M6 32c8-2 10-14 20-12s10 10 18 4 6-14 10-16"
          />
          <path
            className="map-pin-drop"
            d="M54 4c-3.3 0-6 2.6-6 5.8C48 14 54 20 54 20s6-6 6-10.2C60 6.6 57.3 4 54 4Z"
            transform="translate(-2 -3) scale(.9)"
          />
        </svg>
      </span>
      <Rolling>{children}</Rolling>
    </a>
  );
}

/* ---------------- 05 · Discover more ---------------- */

type DiscoverProps = { children: string; srExtra?: string } & (
  | ({ as?: "button" } & ButtonHTMLAttributes<HTMLButtonElement>)
  | ({ as: "a" } & AnchorHTMLAttributes<HTMLAnchorElement>)
);

export function DiscoverLink(props: DiscoverProps) {
  const { children, srExtra, className = "", ...rest } = props;
  const inner = (
    <>
      <Rolling>{children}</Rolling>
      {srExtra && <span className="sr-only"> {srExtra}</span>}
      <ArrowRight size={18} aria-hidden="true" />
      <svg
        className="scribble"
        viewBox="0 0 200 12"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path pathLength={1} d="M2 8c30-5 62-6 96-3s70 3 100-2" />
      </svg>
    </>
  );
  if (rest.as === "a") {
    const { as: _a, ...a } = rest;
    void _a;
    return (
      <a className={`discover-link ${className}`} {...a}>
        {inner}
      </a>
    );
  }
  const { as: _b, ...b } = rest as {
    as?: "button";
  } & ButtonHTMLAttributes<HTMLButtonElement>;
  void _b;
  return (
    <button type="button" className={`discover-link ${className}`} {...b}>
      {inner}
    </button>
  );
}

/* ---------------- 06 · Day and night landscape switch ---------------- */

export function SkySwitch({
  night,
  onToggle,
}: {
  night: boolean;
  onToggle: () => void;
}) {
  // Until the first toggle, bodies rest in place instead of animating in.
  const [moved, setMoved] = useState(false);
  const id = useId().replace(/:/g, "");
  return (
    <button
      type="button"
      className={`sky-switch ${night ? "is-night" : "is-day"} ${moved ? "has-moved" : ""}`}
      aria-label={`Switch to ${night ? "day" : "night"} experience`}
      onClick={() => {
        setMoved(true);
        onToggle();
      }}
    >
      <svg viewBox="0 0 72 38" aria-hidden="true">
        <defs>
          <clipPath id={`${id}-clip`}>
            <rect width="72" height="38" rx="19" />
          </clipPath>
          <mask id={`${id}-moon`}>
            <circle r="4.6" fill="#fff" />
            <circle cx="2.4" cy="-2" r="3.8" fill="#000" />
          </mask>
        </defs>
        <g clipPath={`url(#${id}-clip)`}>
          <rect className="sw-sky" width="72" height="38" />
          <g className="sw-stars">
            <circle cx="16" cy="10" r=".9" />
            <circle cx="30" cy="6" r=".7" />
            <circle cx="47" cy="9" r="1" />
            <circle cx="58" cy="15" r=".7" />
            <circle cx="24" cy="15" r=".6" />
          </g>
          <circle className="sw-body sw-sun" r="5.2" />
          <g className="sw-body sw-moon">
            <circle r="4.6" mask={`url(#${id}-moon)`} />
          </g>
          <path
            className="sw-cloud"
            d="M41 22c-2.6 0-4.2-1.5-4.2-3.3 0-1.7 1.4-3 3.3-3 .5-2.3 2.6-4 5.1-4 2.2 0 4 1.3 4.8 3.1 2.3 0 4 1.5 4 3.5S52.4 22 50 22Z"
          />
          <path
            className="sw-hill-far"
            d="M0 30 14 21l11 6 12-9 14 9 10-5 11 7V38H0Z"
          />
          <path className="sw-hill" d="M0 33c12-6 22-6 34-1s24 3 38-3V38H0Z" />
          <g className="sw-lamps">
            <circle cx="12" cy="33" r="1" />
            <circle cx="31" cy="33.6" r="1" />
            <circle cx="53" cy="32.4" r="1" />
          </g>
        </g>
      </svg>
    </button>
  );
}

/* ---------------- 07 · Star souvenir ---------------- */

export function SaveStar({
  saved,
  onToggle,
  label,
  children,
  className = "",
}: {
  saved: boolean;
  onToggle: () => void;
  label?: string;
  children?: ReactNode;
  className?: string;
}) {
  const [burst, setBurst] = useState(0);
  return (
    <button
      type="button"
      className={`save-star ${saved ? "is-saved" : ""} ${children ? "has-text" : ""} ${className}`}
      aria-pressed={saved}
      aria-label={label}
      onClick={() => {
        if (!saved) setBurst((n) => n + 1);
        onToggle();
      }}
    >
      <span className="star-token" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <path d="M12 2.2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17.1l-6.1 3.5 1.5-6.8-5.2-4.6 6.9-.7Z" />
        </svg>
        {burst > 0 && (
          <span key={burst} className="star-burst">
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} style={{ rotate: `${i * 45}deg` }} />
            ))}
          </span>
        )}
      </span>
      {children}
    </button>
  );
}

/* ---------------- 08 · Menu button ---------------- */

export function MenuButton({
  open,
  onToggle,
  controls,
  ref,
}: {
  open: boolean;
  onToggle: () => void;
  controls: string;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={ref}
      type="button"
      className={`menu-btn ${open ? "is-open" : ""}`}
      aria-label={open ? "Close navigation" : "Open navigation"}
      aria-expanded={open}
      aria-controls={controls}
      onClick={onToggle}
    >
      <svg className="menu-blob" viewBox="0 0 56 56" aria-hidden="true">
        <path d="M29 3.5c11.6.4 22.8 8.6 23.4 21.4.7 13.4-8.4 26.6-23.2 27.3C14.6 52.9 3.4 43 3.6 28.6 3.8 14.6 15.2 3 29 3.5Z" />
      </svg>
      <span className="menu-lines" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}

/* ---------------- 09 · Envelope ---------------- */

export function Envelope({ sealed = false }: { sealed?: boolean }) {
  return (
    <span
      className={`envelope ${sealed ? "is-sealed" : ""}`}
      aria-hidden="true"
    >
      <svg viewBox="0 -4 40 34">
        <path className="env-flap-back" d="M3 9.5h34L20 -2.5Z" />
        <g className="env-letter">
          <rect x="7" y="3" width="26" height="20" rx="2" />
          <path d="M11 9h14M11 13h18M11 17h10" />
        </g>
        <path
          className="env-body"
          d="M3 9.5 20 21 37 9.5V26a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"
        />
        <path className="env-flap" d="M3 9.5h34L20 21Z" />
        <circle className="env-seal" cx="20" cy="19" r="3.4" />
      </svg>
    </span>
  );
}
