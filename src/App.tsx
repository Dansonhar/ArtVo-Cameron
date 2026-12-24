import { useEffect, useRef, useState } from "react";
import type {
  FormEvent,
  MouseEvent as RMouseEvent,
  PointerEvent as RPointerEvent,
  ReactNode,
} from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Briefcase,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Heart,
  Mail,
  MapPin,
  Maximize2,
  Menu,
  Minus,
  Moon,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Smile,
  Sparkles,
  Store,
  Sun,
  Ticket,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Celestial } from "./Celestial";
import { useParkMotion, scrollParkTo } from "./useParkMotion";
import { attractions, categories, trails, faqs } from "./data";
import type { Attraction, Category } from "./data";
import {
  TICKET_URL,
  GENERAL_EMAIL,
  LEASING_EMAIL,
  MAPS_URL,
  TOWNSHIP_URL,
} from "./config";
import {
  Sparkle,
  Cloud,
  Flower,
  Crescent,
  Divider,
  HillsFar,
  HillsMid,
  HillsNear,
} from "./Decor";
import {
  EASE_OUT,
  T,
  finePointer,
  group,
  maskInner,
  maskReveal,
  onView,
  rise,
  settle,
  springSoft,
} from "./motion";
import { DayNightJourney } from "./DayNight";

const base = import.meta.env.BASE_URL;
const asset = (p: string) =>
  new URL(`${base}images/moonlight/${p}`, document.baseURI).href;
const find = (id: string) => attractions.find((a) => a.id === id)!;
const dayArt = (a: Attraction) => asset(`${a.image}-illustration.webp`);
const nightArt = (a: Attraction) =>
  asset(a.night || `${a.image}-illustration.webp`);

export const opportunityTypes = [
  "Shop & Retail Leasing",
  "Food & Beverage Spaces",
  "Pop-ups & Brand Collaborations",
] as const;
type Opportunity = (typeof opportunityTypes)[number];
const visitInterests = [
  "Opening & tickets",
  "Family visit",
  "Day & night experiences",
  "Group enquiries",
  "Accessibility",
];

/* ---------- Pages (hash routes keep GitHub Pages happy) ---------- */

const PAGES = [
  "home",
  "discover",
  "astrobani",
  "map",
  "visit",
  "business",
  "behind-the-magic",
] as const;
type Page = (typeof PAGES)[number];
type Route = { page: Page; anchor?: string; n: number };

/** Old single-page anchors, so shared links keep working. */
const LEGACY: Record<string, [Page, string?]> = {
  home: ["home"],
  welcome: ["home", "welcome"],
  "day-night": ["home", "day-night"],
  attractions: ["discover"],
  "artvo-gallery": ["discover", "artvo-gallery"],
  astrobani: ["astrobani"],
  trail: ["astrobani", "trail"],
  "park-map": ["map"],
  visit: ["visit"],
  business: ["business"],
  "business-form": ["business", "business-form"],
  making: ["behind-the-magic"],
};

function parseHash(hash: string): Omit<Route, "n"> | null {
  if (!hash || hash === "#" || hash === "#/") return { page: "home" };
  if (hash.startsWith("#/")) {
    const [first, anchor] = hash.slice(2).split("/");
    if ((PAGES as readonly string[]).includes(first))
      return { page: first as Page, anchor: anchor || undefined };
    return { page: "home", anchor: first };
  }
  const legacy = LEGACY[hash.slice(1)];
  return legacy ? { page: legacy[0], anchor: legacy[1] } : null;
}

/** A homepage refresh starts at the entrance, while fresh shared links still
 * open their requested section and dedicated page refreshes keep their route. */
export function resetHomeOnReload() {
  const navigation = performance.getEntriesByType("navigation")[0] as
    PerformanceNavigationTiming | undefined;
  if (
    navigation?.type !== "reload" ||
    parseHash(location.hash)?.page !== "home"
  )
    return;
  history.scrollRestoration = "manual";
  history.replaceState(
    history.state,
    "",
    `${location.pathname}${location.search}#/`,
  );
  const top = () => window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  top();
  window.addEventListener(
    "pageshow",
    () => requestAnimationFrame(() => requestAnimationFrame(top)),
    { once: true },
  );
}

const hashFor = (page: Page, anchor?: string) =>
  page === "home"
    ? `#/${anchor ?? ""}`
    : `#/${page}${anchor ? `/${anchor}` : ""}`;

const NEXT: Record<Page, [Page, string]> = {
  home: ["discover", "Discover the Garden"],
  discover: ["astrobani", "Meet Astrobani"],
  astrobani: ["map", "Garden Map"],
  map: ["visit", "Plan Your Visit"],
  visit: ["business", "Business Opportunities"],
  business: ["behind-the-magic", "Behind the Magic"],
  "behind-the-magic": ["home", "Back to the start"],
};

const PAGE_TITLES: Record<Page, string> = {
  home: "Moonlight Garden — Follow the moon. Find your magic.",
  discover: "Discover the garden · Moonlight Garden",
  astrobani: "Meet Astrobani · Moonlight Garden",
  map: "Garden map · Moonlight Garden",
  visit: "Plan your visit · Moonlight Garden",
  business: "Business opportunities · Moonlight Garden",
  "behind-the-magic": "Behind the magic · Moonlight Garden",
};

function readSaved(): string[] {
  try {
    const a: unknown = JSON.parse(
      localStorage.getItem("moonlight-saved") || "[]",
    );
    return Array.isArray(a)
      ? a.filter(
          (v): v is string =>
            typeof v === "string" && attractions.some((x) => x.id === v),
        )
      : [];
  } catch {
    return [];
  }
}

/* ======================================================================
   Small building blocks
   ====================================================================== */

function Brand({ onClick }: { onClick?: (e: RMouseEvent) => void }) {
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
function Art({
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

/** Two stacked photos that crossfade between day and night. */
function DayNightImage({
  day,
  night,
  dayAlt,
  nightAlt,
  className = "",
}: {
  day: string;
  night: string;
  dayAlt: string;
  nightAlt: string;
  className?: string;
}) {
  return (
    <div className={`dn-image ${className}`}>
      <img className="dn-day" src={asset(day)} alt={dayAlt} loading="lazy" />
      <img
        className="dn-night"
        src={asset(night)}
        alt={nightAlt}
        loading="lazy"
      />
    </div>
  );
}

function Reveal({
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

function SectionTitle({
  id,
  eyebrow,
  children,
  lede,
  className = "",
  level = 2,
}: {
  id: string;
  eyebrow: ReactNode;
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
      <motion.span className="eyebrow" variants={rise}>
        {eyebrow}
      </motion.span>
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

/* ----- Opening portal with lift, zoom and restrained pointer tilt ----- */

function Portal({
  kind,
  image,
  label,
  title,
  tagline,
  icon,
  index,
  href,
  onActivate,
}: {
  kind: "gallery" | "day" | "night";
  image: string;
  label: string;
  title: ReactNode;
  tagline: string;
  icon: ReactNode;
  index: number;
  href?: string;
  onActivate: () => void;
}) {
  const reduce = useReducedMotion();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const rotateX = useSpring(rx, { stiffness: 200, damping: 20 });
  const rotateY = useSpring(ry, { stiffness: 200, damping: 20 });
  const tilt = (e: RPointerEvent<HTMLElement>) => {
    if (reduce || !finePointer()) return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 8);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 6);
  };
  const reset = () => {
    rx.set(0);
    ry.set(0);
  };
  const restRotate = kind === "gallery" ? -2.5 : kind === "night" ? 2.5 : 0;
  const content = (
    <>
      <span className="portal-image">
        <img src={asset(image)} alt="" />
        <span className="portal-chip">{label}</span>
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
    initial: { opacity: 0, y: 90, rotate: restRotate * 3 },
    animate: { opacity: 1, y: 0, rotate: restRotate },
    transition: {
      duration: 0.75,
      ease: EASE_OUT,
      delay: 0.45 + index * T.stagger,
    },
    whileHover: { y: -12, rotate: 0, transition: { duration: T.tap } },
    whileFocus: { y: -12, rotate: 0, transition: { duration: T.tap } },
    whileTap: { scale: 0.98 },
    style: { rotateX, rotateY, transformPerspective: 900 },
    onPointerMove: tilt,
    onPointerLeave: reset,
  };
  return href ? (
    <motion.a
      {...shared}
      href={href}
      onClick={(e) => {
        e.preventDefault();
        onActivate();
      }}
    >
      {content}
    </motion.a>
  ) : (
    <motion.button {...shared} onClick={onActivate}>
      {content}
    </motion.button>
  );
}

/* ----- Astrobani's winding path that draws as visitors scroll ----- */

function StoryPath() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 80%", "end 55%"],
  });
  const length = useTransform(scrollYProgress, [0, 1], [0.02, 1]);
  const d =
    "M500 0C500 120 180 140 180 300S820 470 820 640 220 820 220 990 520 1140 520 1250";
  return (
    <div className="story-path" ref={ref} aria-hidden="true">
      <svg viewBox="0 0 1000 1250" preserveAspectRatio="none">
        <path className="path-ghost" d={d} />
        <motion.path
          className="path-drawn"
          d={d}
          style={{ pathLength: reduce ? 1 : length }}
        />
      </svg>
    </div>
  );
}

/* ----- Astrobani peeks over the portals and waves when greeted ----- */

function Mascot() {
  const [hello, setHello] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const greet = () => {
    setHello((n) => n + 1);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setHello(0), 2200);
  };
  return (
    <motion.button
      type="button"
      className="opening-mascot"
      aria-label="Say hello to Astrobani"
      onClick={greet}
      initial={{ opacity: 0, y: 60, rotate: 12 }}
      animate={{ opacity: 1, y: 0, rotate: -6 }}
      transition={{ ...springSoft, delay: 1.05 }}
      whileHover={{ rotate: 0, scale: 1.05, transition: { duration: T.hover } }}
      whileTap={{ scale: 0.94, transition: { duration: T.tap } }}
    >
      <motion.img
        key={hello}
        src={asset("astrobani-hello.webp")}
        alt=""
        width="620"
        height="827"
        animate={
          hello
            ? { rotate: [0, -12, 10, -7, 4, 0], y: [0, -10, 0, -4, 0, 0] }
            : undefined
        }
        transition={{ duration: 0.9, ease: "easeInOut" }}
      />
      <AnimatePresence>
        {hello > 0 && (
          <motion.span
            className="mascot-bubble"
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.5, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, transition: { duration: T.tap } }}
            transition={springSoft}
          >
            Dal-Bit!
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

/* ----- The garden illustration: labels light up in turn as you scroll ----- */

function WelcomeScene() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 75%", "end 35%"],
  });
  const [spot, setSpot] = useState(-1);
  useMotionValueEvent(scrollYProgress, "change", (v) =>
    setSpot(v <= 0 || v >= 1 ? -1 : Math.min(3, Math.floor(v * 4))),
  );
  return (
    <motion.div
      ref={ref}
      className="scene"
      initial={{ opacity: 0, scale: 0.96, y: 40 }}
      whileInView={{ opacity: 1, scale: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.9, ease: EASE_OUT }}
    >
      <img
        className="scene-art"
        src={asset("garden-scene.webp")}
        alt="Supplied illustration of the whole Moonlight Garden: the gallery, the giant moon, the rainbow maze, the whale plaza and winding paths across the hillside"
        width="1700"
        height="1203"
        loading="lazy"
      />
      {[
        [31, 33],
        [66, 10],
        [70, 50],
        [20, 66],
        [39, 27],
        [25, 22],
      ].map(([x, y]) => (
        <span
          key={`${x}-${y}`}
          className="scene-glow"
          style={{ left: `${x}%`, top: `${y}%` }}
          aria-hidden="true"
        />
      ))}
      <motion.ul
        className="scene-labels"
        variants={group(0.5, 0.12)}
        {...onView}
      >
        {[
          ["Immersive art", "Become part of the picture", 21, 62],
          ["Giant landmarks", "Meet the golden moon", 31, 31],
          ["Photo moments", "Say hi to Wal the whale", 65, 9],
          ["Lose your way", "A rainbow-coloured maze", 71, 47],
        ].map(([t, s, x, y], i) => (
          <motion.li
            key={t as string}
            className={`scene-label label-${i} ${spot === i ? "is-active" : ""}`}
            style={{ left: `${x}%`, top: `${y}%` }}
            variants={{
              hidden: { opacity: 0, scale: 0.6, y: 14 },
              show: {
                opacity: 1,
                scale: 1,
                y: 0,
                transition: springSoft,
              },
            }}
          >
            <span className="pin" aria-hidden="true" />
            <strong>{t}</strong>
            <span>{s}</span>
          </motion.li>
        ))}
      </motion.ul>
    </motion.div>
  );
}

type FieldErrors = Partial<Record<string, string>>;

/* ======================================================================
   App
   ====================================================================== */

function App() {
  const [night, setNight] = useState(() => {
    try {
      return localStorage.getItem("moonlight-theme") !== "day";
    } catch {
      return true;
    }
  });
  const [menu, setMenu] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [category, setCategory] = useState<Category>("All experiences");
  const [saved, setSaved] = useState<string[]>(readSaved);
  const [trail, setTrail] = useState<(typeof trails)[number]>(trails[3]);
  const [mapId, setMapId] = useState("moon");
  const [hintId, setHintId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [modal, setModal] = useState<Attraction | "enquiry" | "tickets" | null>(
    null,
  );
  const [interest, setInterest] = useState(visitInterests[0]);
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState("");
  const [bizOpen, setBizOpen] = useState(false);
  const [bizType, setBizType] = useState<Opportunity>(opportunityTypes[0]);
  const [bizErrors, setBizErrors] = useState<FieldErrors>({});
  const [bizDraft, setBizDraft] = useState("");
  const [bizCopied, setBizCopied] = useState(false);
  const [route, setRoute] = useState<Route>(() => ({
    ...(parseHash(window.location.hash) ?? { page: "home" as Page }),
    n: 0,
  }));
  const page = route.page;
  const [motionPaused, setMotionPaused] = useState(false);
  useParkMotion(page, motionPaused);
  const shownPage = useRef<Page | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const reduce = useReducedMotion();
  const [wide, setWide] = useState(
    () => window.matchMedia("(min-width: 701px)").matches,
  );

  /* Opening parallax: modest travel, desktop only, off for reduced motion */
  const { scrollY } = useScroll();
  const farY = useTransform(scrollY, [0, 900], [0, 140]);
  const midY = useTransform(scrollY, [0, 900], [0, 80]);
  const nearY = useTransform(scrollY, [0, 900], [0, 30]);
  // clouds ride the wind at their own speeds, independent of the hills
  const cloudFar = useTransform(scrollY, [0, 900], [0, -40]);
  const cloudMid = useTransform(scrollY, [0, 900], [0, -70]);
  const cloudNear = useTransform(scrollY, [0, 900], [0, -130]);
  const parallax = !reduce && !motionPaused && wide;

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 701px)");
    const fn = () => setWide(mq.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("moonlight-saved", JSON.stringify(saved));
    } catch {}
  }, [saved]);
  useEffect(() => {
    try {
      localStorage.setItem("moonlight-theme", night ? "night" : "day");
    } catch {}
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", night ? "#100d34" : "#fff6e6");
  }, [night]);
  useEffect(() => {
    if (modal && !dialog.current?.open) {
      previousFocus.current = document.activeElement as HTMLElement;
      dialog.current?.showModal();
    }
    document.body.style.overflow = modal ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [modal]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("keydown", esc);
      clearTimeout(timer.current);
    };
  }, []);

  /* Magnetic calls to action: desktop pointers only, never with reduced motion */
  useEffect(() => {
    if (reduce || motionPaused || !finePointer()) return;
    let el: HTMLElement | null = null;
    const release = () => {
      el?.style.removeProperty("--mx");
      el?.style.removeProperty("--my");
      el = null;
    };
    const move = (e: PointerEvent) => {
      const hit =
        e.target instanceof Element
          ? e.target.closest<HTMLElement>("[data-magnetic]")
          : null;
      if (hit !== el) release();
      if (!hit) return;
      el = hit;
      const r = hit.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - 0.5;
      const dy = (e.clientY - r.top) / r.height - 0.5;
      hit.style.setProperty("--mx", `${(dx * 12).toFixed(1)}px`);
      hit.style.setProperty("--my", `${(dy * 10).toFixed(1)}px`);
    };
    document.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", release);
    return () => {
      release();
      document.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", release);
    };
  }, [reduce, motionPaused]);

  useEffect(() => {
    const onHash = () => {
      const r = parseHash(window.location.hash);
      if (r) setRoute((prev) => ({ ...r, n: prev.n + 1 }));
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  useEffect(() => {
    const first = shownPage.current === null;
    const samePage = shownPage.current === route.page;
    shownPage.current = route.page;
    document.title = PAGE_TITLES[route.page];
    if (route.anchor) {
      scrollToId(route.anchor, samePage);
      return;
    }
    if (first) return;
    window.scrollTo({ top: 0, behavior: "auto" });
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>("[data-page-title]")
        ?.focus({ preventScroll: true }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  function toast(s: string) {
    setNotice(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(""), 3500);
  }
  function toggle(id: string) {
    setSaved((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
    toast(
      saved.includes(id)
        ? "Removed from your journey."
        : "A little wonder, saved to your journey.",
    );
  }
  /** Scroll to a section on this page and move keyboard focus to its heading. */
  function scrollToId(id: string, smooth = true) {
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (!el) return;
      if (!scrollParkTo(el, smooth && !reduce && !motionPaused))
        el.scrollIntoView({
          behavior: smooth && !reduce && !motionPaused ? "smooth" : "auto",
          block: "start",
        });
      const target = el.querySelector<HTMLElement>("[data-focus-target]") ?? el;
      target.focus({ preventScroll: true });
    });
  }
  /** Go to a page (and optionally a section on it). */
  function nav(to: Page, anchor?: string) {
    setMenu(false);
    const hash = hashFor(to, anchor);
    if (
      window.location.hash === hash ||
      (hash === "#/" && !window.location.hash)
    ) {
      setRoute((r) => ({ page: to, anchor, n: r.n + 1 }));
    } else {
      window.location.hash = hash;
    }
  }
  const navProps = (to: Page, anchor?: string) => ({
    href: hashFor(to, anchor),
    "aria-current": !anchor && to === page ? ("page" as const) : undefined,
    onClick: (e: RMouseEvent) => {
      e.preventDefault();
      nav(to, anchor);
    },
  });
  function chooseTheme(isNight: boolean) {
    setNight(isNight);
    nav("home", isNight ? "moonrise" : "day-night");
  }
  function close() {
    dialog.current?.close();
    setModal(null);
    setDraft("");
    setCopied(false);
    previousFocus.current?.focus();
  }
  function openEnquiry(topic = visitInterests[0]) {
    setInterest(topic);
    setDraft("");
    setModal("enquiry");
  }
  function openBusiness(type?: Opportunity) {
    if (type) setBizType(type);
    setBizOpen(true);
    setBizDraft("");
    setBizErrors({});
    nav("business", "business-form");
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    setDraft(
      `Hello Armani Cameron team,\n\nI would love to learn more about Moonlight Garden.\n\nName: ${d.get("name")}\nEmail: ${d.get("email")}\nInterest: ${d.get("interest")}\n${saved.length ? "My journey: " + saved.map((id) => find(id).name).join(", ") + "\n" : ""}\n${d.get("message")}\n\nPlease share confirmed opening, admission and visitor information. Thank you!`,
    );
  }
  function submitBusiness(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const d = new FormData(form);
    const v = (k: string) => String(d.get(k) ?? "").trim();
    const errors: FieldErrors = {};
    if (!v("contact")) errors.contact = "Please enter a contact name.";
    if (!v("brand")) errors.brand = "Please enter your business or brand name.";
    if (!v("email")) errors.email = "Please enter an email address.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v("email")))
      errors.email = "Please enter a valid email address, like name@brand.com.";
    if (v("phone") && !/^[+()\d\s-]{7,20}$/.test(v("phone")))
      errors.phone = "Please use digits, spaces, + or - only.";
    if (v("concept").length < 20)
      errors.concept =
        "Please describe your concept in a sentence or two (at least 20 characters).";
    setBizErrors(errors);
    const first = Object.keys(errors)[0];
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    const optional = [
      ["Phone", v("phone")],
      ["Website / social", v("website")],
      ["Preferred space size", v("size")],
      ["Preferred start period", v("start")],
    ]
      .filter(([, x]) => x)
      .map(([k, x]) => `${k}: ${x}`)
      .join("\n");
    setBizCopied(false);
    setBizDraft(
      `Hello ArtVo Cameron team,\n\nI would like to enquire about a business opportunity at Moonlight Garden.\n\nOpportunity type: ${v("type")}\nContact name: ${v("contact")}\nBusiness / brand: ${v("brand")}\nEmail: ${v("email")}${optional ? "\n" + optional : ""}\n\nAbout our concept:\n${v("concept")}\n\nPlease let me know which spaces or collaboration options may be available, and the next steps. Thank you!`,
    );
  }
  const err = (name: string) =>
    bizErrors[name]
      ? { "aria-invalid": true as const, "aria-describedby": `${name}-error` }
      : {};
  const errText = (name: string) =>
    bizErrors[name] ? (
      <span className="field-error" id={`${name}-error`}>
        {bizErrors[name]}
      </span>
    ) : null;

  function ticketButton(className = "", label = "Buy Tickets") {
    // the main ticket calls to action lean gently towards the pointer
    const magnetic = /button-lg|nav-ticket/.test(className) || undefined;
    return TICKET_URL ? (
      <a
        data-magnetic={magnetic}
        className={`button button-ticket ${className}`}
        href={TICKET_URL}
        target="_blank"
        rel="noreferrer"
      >
        <Ticket size={18} />{" "}
        <span className="rolling-label">
          <span>{label}</span>
          <span aria-hidden="true">{label}</span>
        </span>
      </a>
    ) : (
      <button
        data-magnetic={magnetic}
        className={`button button-ticket ${className}`}
        onClick={() => {
          setMenu(false);
          setModal("tickets");
        }}
        aria-haspopup="dialog"
      >
        <Ticket size={18} />{" "}
        <span className="rolling-label">
          <span>{label}</span>
          <span aria-hidden="true">{label}</span>
        </span>
      </button>
    );
  }

  const filtered = attractions.filter(
    (a) => category === "All experiences" || a.category === category,
  );
  const visibleAttractions =
    category === "All experiences" && !expanded
      ? filtered.slice(0, 8)
      : filtered;
  const links: [Page, string | undefined, string][] = [
    ["discover", undefined, "Discover"],
    ["home", "day-night", "Day & Night"],
    ["map", undefined, "Garden Map"],
    ["visit", undefined, "Plan Your Visit"],
    ["business", undefined, "Business Opportunities"],
  ];
  const bizEmail = LEASING_EMAIL || GENERAL_EMAIL;
  const selected = find(mapId);
  const sx = night ? selected.nx : selected.x;
  const sy = night ? selected.ny : selected.y;
  const clamp = (v: number, lo: number, hi: number) =>
    Math.min(hi, Math.max(lo, v));
  const tx = zoom === 1 ? 0 : clamp(50 - sx * zoom, 100 - 100 * zoom, 0);
  const ty = zoom === 1 ? 0 : clamp(50 - sy * zoom, 100 - 100 * zoom, 0);
  const lineUp = (i: number) => ({
    initial: { y: "105%" },
    animate: { y: "0%" },
    transition: { duration: 0.6, ease: EASE_OUT, delay: 0.15 + i * 0.1 },
  });

  return (
    <MotionConfig reducedMotion={motionPaused ? "always" : "user"}>
      <div
        className="moonlight-site"
        data-theme={night ? "night" : "day"}
        data-motion-paused={motionPaused}
      >
        <a
          className="skip-link"
          href="#main"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById("main")?.focus();
          }}
        >
          Skip to content
        </a>

        {/* ---------------- Header ---------------- */}
        <header className="site-header">
          <div className="nav-inner">
            <Brand {...navProps("home")} />
            <nav className="desktop-nav" aria-label="Main navigation">
              {links.map(([to, anchor, label]) => (
                <a key={label} {...navProps(to, anchor)}>
                  {label}
                </a>
              ))}
            </nav>
            <div className="header-actions">
              <button
                className="theme-toggle"
                onClick={() => setNight(!night)}
                aria-label={`Switch to ${night ? "day" : "night"} experience`}
              >
                <Sun size={16} />
                <span className="toggle-track">
                  <motion.span
                    className="toggle-knob"
                    animate={{ x: night ? 18 : 0 }}
                    transition={springSoft}
                  />
                </span>
                <Moon size={16} />
              </button>
              <button
                className="motion-control"
                aria-label={motionPaused ? "Resume motion" : "Pause motion"}
                aria-pressed={motionPaused}
                onClick={() => setMotionPaused(!motionPaused)}
              >
                <span aria-hidden="true">{motionPaused ? "▷" : "Ⅱ"}</span>
              </button>
              {ticketButton("nav-ticket")}
              <button
                className="menu-toggle icon-button"
                aria-label={menu ? "Close navigation" : "Open navigation"}
                aria-expanded={menu}
                aria-controls="mobile-nav"
                onClick={() => setMenu(!menu)}
              >
                {menu ? <X /> : <Menu />}
              </button>
            </div>
          </div>
          <AnimatePresence>
            {menu && (
              <motion.nav
                className="mobile-nav"
                id="mobile-nav"
                aria-label="Mobile navigation"
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: T.tap }}
              >
                {links.map(([to, anchor, label]) => (
                  <a key={label} {...navProps(to, anchor)}>
                    {label}
                    <ArrowUpRight size={20} />
                  </a>
                ))}
              </motion.nav>
            )}
          </AnimatePresence>
        </header>

        <main id="main" tabIndex={-1}>
          <div key={page} className={`page page-${page}`}>
            {page === "home" && (
              <>
                {/* ================= 1 · Opening ================= */}
                <section
                  className="opening"
                  id="home"
                  aria-labelledby="hero-title"
                >
                  <Celestial night={night} paused={motionPaused} />
                  <motion.div
                    className="sky"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.4 }}
                    aria-hidden="true"
                  >
                    <span className="sky-day" />
                    <span className="sky-night" />
                    <span className="stars" />
                    {(
                      [
                        ["c1", cloudFar],
                        ["c2", cloudNear],
                        ["c3", cloudMid],
                      ] as const
                    ).map(([c, x]) => (
                      <motion.div
                        key={c}
                        className={`cloud-wrap ${c}`}
                        style={parallax ? { x } : undefined}
                      >
                        <Cloud className="drift" />
                      </motion.div>
                    ))}
                  </motion.div>
                  <div className="landscape" aria-hidden="true">
                    <motion.div style={parallax ? { y: farY } : undefined}>
                      <HillsFar />
                    </motion.div>
                    <motion.div style={parallax ? { y: midY } : undefined}>
                      <HillsMid />
                    </motion.div>
                    <motion.div style={parallax ? { y: nearY } : undefined}>
                      <HillsNear />
                    </motion.div>
                  </div>

                  <div className="opening-inner">
                    <motion.img
                      className="opening-logo"
                      src={asset("moonlight-logo.png")}
                      alt="Moon Light Garden by ArtVo"
                      width="700"
                      height="316"
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.5, delay: 0.1 }}
                    />
                    <h1 id="hero-title" tabIndex={-1} data-page-title="">
                      <span className="line">
                        <motion.span {...lineUp(0)}>Three Ways to</motion.span>
                      </span>{" "}
                      <span className="line">
                        <motion.span className="hl-glow" {...lineUp(1)}>
                          Find Your Wonder.
                        </motion.span>
                      </span>
                    </h1>
                    <motion.p
                      className="opening-lede"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.5, delay: 0.4 }}
                    >
                      Step into art. Wander through daydreams. Follow the glow.
                    </motion.p>

                    <div className="portals">
                      <Portal
                        kind="gallery"
                        index={0}
                        image="museum.jpg"
                        label="Concept artwork"
                        title="ArtVo Gallery"
                        tagline="Step into the picture."
                        icon={<ArrowRight size={22} />}
                        href={hashFor("discover", "artvo-gallery")}
                        onActivate={() => nav("discover", "artvo-gallery")}
                      />
                      <Portal
                        kind="day"
                        index={1}
                        image="garden-day.webp"
                        label="Site photo"
                        title={
                          <>
                            Garden <span>by Day</span>
                          </>
                        }
                        tagline="A colourful world of little discoveries."
                        icon={<Sun size={22} />}
                        onActivate={() => chooseTheme(false)}
                      />
                      <Portal
                        kind="night"
                        index={2}
                        image="rainbow-night.webp"
                        label="Lighting concept"
                        title={
                          <>
                            Garden <span>by Night</span>
                          </>
                        }
                        tagline="Watch your imagination glow."
                        icon={<Moon size={22} />}
                        onActivate={() => chooseTheme(true)}
                      />
                      <Mascot />
                    </div>

                    <motion.div
                      className="opening-decor"
                      aria-hidden="true"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.4, delay: 1.1 }}
                    >
                      <Sparkle className="twinkle s1" />
                      <Sparkle className="twinkle s2" />
                      <Sparkle className="twinkle s3" />
                      <Flower className="f1" />
                      <Flower className="f2" />
                    </motion.div>

                    <div className="opening-actions">
                      <a
                        className="button button-soft"
                        href="#/welcome"
                        onClick={(e) => {
                          e.preventDefault();
                          scrollToId("welcome");
                        }}
                      >
                        Continue Exploring <ArrowDown size={19} />
                      </a>
                      {ticketButton("button-lg")}
                      <a className="text-link" {...navProps("business")}>
                        <Briefcase size={17} /> Business Opportunities
                      </a>
                    </div>
                  </div>
                </section>

                {/* ================= 2 · Welcome scene ================= */}
                <section className="welcome" id="welcome">
                  <Divider kind="hills" />
                  <div className="welcome-copy">
                    <Reveal>
                      <span className="eyebrow">
                        Welcome to Moonlight Garden
                      </span>
                    </Reveal>
                    <Reveal delay={0.08}>
                      <h2 tabIndex={-1} data-focus-target>
                        Some places you visit.{" "}
                        <span className="hl-swash">
                          This one, you step into.
                        </span>
                      </h2>
                    </Reveal>
                    <Reveal delay={0.16}>
                      <p className="lede">
                        ArtVo Cameron is a hillside world of immersive art,
                        larger-than-life garden landmarks and photo discoveries
                        in the cool green heights of Cameron Highlands.
                      </p>
                    </Reveal>
                  </div>
                  <WelcomeScene />
                </section>

                {/* ================= 3 · Day to night (scroll-driven) ================= */}
                <DayNightJourney
                  asset={asset}
                  paused={motionPaused}
                  onChoose={setNight}
                  title={
                    <SectionTitle
                      id="day-night-title"
                      eyebrow="From daydreams to moonbeams"
                    >
                      One Garden. <br />
                      <span className="hl-color">Two Kinds of Magic.</span>
                    </SectionTitle>
                  }
                  mapLink={(isNight) => (
                    <a className="text-link" {...navProps("map")}>
                      See the {isNight ? "night" : "day"} map{" "}
                      <ArrowUpRight size={16} />
                    </a>
                  )}
                />

                {/* ================= Home · Highlights ================= */}
                <section className="highlights" id="highlights">
                  <Divider kind="treeline" />
                  <div className="container">
                    <SectionTitle
                      id="highlights-title"
                      eyebrow="Around every corner, a little wonder"
                      lede="Three favourites to start with. Twenty-one discoveries in all."
                    >
                      Say Hello to the Extraordinary.
                    </SectionTitle>
                    <motion.ul
                      className="highlight-grid"
                      variants={group(0.1)}
                      {...onView}
                    >
                      {(
                        [
                          ["moon", "The heart of the garden"],
                          ["maze", "Take the colourful way round"],
                          ["whale", "Make a splash with Wal"],
                        ] as const
                      ).map(([id, line], i) => {
                        const a = find(id);
                        return (
                          <motion.li
                            key={id}
                            className={`highlight highlight-${i}`}
                            variants={group(0, 0.08)}
                          >
                            <motion.button
                              className="highlight-art"
                              onClick={() => setModal(a)}
                              aria-label={`Discover ${a.name}`}
                              variants={maskReveal}
                            >
                              <motion.span
                                className="mask-inner"
                                variants={maskInner}
                              >
                                <Art item={a} />
                              </motion.span>
                            </motion.button>
                            <motion.span className="eyebrow" variants={rise}>
                              {line}
                            </motion.span>
                            <motion.h3 variants={rise}>{a.name}</motion.h3>
                            <motion.p variants={rise}>{a.description}</motion.p>
                            <motion.button
                              className="card-cta"
                              variants={rise}
                              onClick={() => setModal(a)}
                            >
                              Discover the story
                              <span className="sr-only"> of {a.name}</span>
                              <ArrowRight size={17} />
                            </motion.button>
                          </motion.li>
                        );
                      })}
                    </motion.ul>
                    <div className="highlights-cta">
                      <a
                        className="button button-ticket-alt"
                        {...navProps("discover")}
                      >
                        Explore All 21 Discoveries <ArrowRight size={18} />
                      </a>
                    </div>
                  </div>
                </section>

                {/* ================= Home · Plan your day ================= */}
                <section className="plan" id="plan">
                  <Divider kind="dunes" />
                  <div className="container">
                    <SectionTitle
                      id="plan-title"
                      eyebrow="Your garden, your way"
                    >
                      Where would you like to go next?
                    </SectionTitle>
                    <motion.ul
                      className="plan-grid"
                      variants={group(0.05)}
                      {...onView}
                    >
                      {(
                        [
                          [
                            "map",
                            "Garden Map",
                            "Find the moon, the maze and the whale on the illustrated map.",
                            night ? "map-night.webp" : "map-day.webp",
                          ],
                          [
                            "visit",
                            "Plan Your Visit",
                            "Location, opening plans, tickets and visitor questions.",
                            night ? "storybook-night.webp" : "garden-day.webp",
                          ],
                          [
                            "business",
                            "Business Opportunities",
                            "Retail, food & beverage and brand collaborations.",
                            night
                              ? "galaxy-night.webp"
                              : "candy-illustration.webp",
                          ],
                          [
                            "behind-the-magic",
                            "Behind the Magic",
                            "Films, artwork and progress from the making of the garden.",
                            "making.jpg",
                          ],
                        ] as const
                      ).map(([to, title, text, img]) => (
                        <motion.li key={to} variants={rise}>
                          <a
                            className={`plan-card plan-${to}`}
                            {...navProps(to)}
                          >
                            <span className="plan-image">
                              <img src={asset(img)} alt="" loading="lazy" />
                            </span>
                            <span className="plan-text">
                              <strong>
                                {title} <ArrowRight size={18} />
                              </strong>
                              <span>{text}</span>
                            </span>
                          </a>
                        </motion.li>
                      ))}
                    </motion.ul>
                    <div className="plan-actions">
                      {ticketButton("button-lg")}
                      <button
                        className="button button-soft"
                        onClick={() => openBusiness()}
                      >
                        <Briefcase size={17} /> Enquire About a Space
                      </button>
                    </div>
                  </div>
                </section>
              </>
            )}

            {page === "discover" && (
              <>
                {/* ================= 4 · Attractions ================= */}
                <section className="attractions-section" id="attractions">
                  <Divider kind="treeline" />
                  <div className="container">
                    <SectionTitle
                      id="attractions-title"
                      eyebrow="Around every corner, a little wonder"
                      lede="Giant smiles. Colourful detours. And a moon you’ll remember."
                      level={1}
                    >
                      Discover the Garden.
                    </SectionTitle>
                    {/* ArtVo Gallery feature */}
                    <div
                      className="gallery-feature"
                      id="artvo-gallery"
                      aria-labelledby="gallery-title"
                    >
                      <motion.figure
                        className="gallery-hero"
                        variants={settle(-1.5)}
                        {...onView}
                      >
                        <DayNightImage
                          day="museum.jpg"
                          night="museum-night.webp"
                          dayAlt="ArtVo Gallery facade with its moon-landing mural — supplied concept artwork"
                          nightAlt="ArtVo Gallery facade lit at night — proposed lighting concept"
                        />
                        <figcaption className="chip">
                          {night ? "Lighting concept" : "Concept artwork"}
                        </figcaption>
                      </motion.figure>
                      <motion.figure
                        className="gallery-inset"
                        variants={settle(5)}
                        {...onView}
                      >
                        <img
                          src={asset("museum-illustration.webp")}
                          alt="Supplied illustration of the ArtVo Gallery building"
                          width="1000"
                          height="500"
                          loading="lazy"
                        />
                      </motion.figure>
                      <Reveal className="gallery-copy" delay={0.15}>
                        <span className="eyebrow">ArtVo Gallery</span>
                        <h3 id="gallery-title" tabIndex={-1} data-focus-target>
                          Step into the picture.
                        </h3>
                        <p>
                          Interactive 3D art where you become part of the
                          artwork. Bring your imagination — and your best pose.
                        </p>
                        <div className="button-row">
                          <button
                            className="button button-soft"
                            onClick={() => setModal(find("museum"))}
                          >
                            Discover the gallery <ArrowUpRight size={18} />
                          </button>
                          {ticketButton()}
                        </div>
                        <small className="footnote">
                          Final exhibits and admission arrangements await
                          confirmation.
                        </small>
                      </Reveal>
                    </div>

                    <div className="features">
                      {[
                        ["moon", "The heart of the garden"],
                        ["maze", "Take the colourful way round"],
                        ["whale", "Make a splash with Wal"],
                      ].map(([id, line], i) => {
                        const a = find(id);
                        return (
                          <article
                            className={`feature feature-${i} feature-${id}`}
                            key={id}
                            aria-labelledby={`feature-${id}`}
                          >
                            <motion.div
                              className="feature-art"
                              variants={settle(i === 1 ? 2 : -2)}
                              {...onView}
                            >
                              <Art item={a} />
                              <span className="chip">
                                {night
                                  ? "Night lighting concept"
                                  : "Landmark illustration"}
                              </span>
                            </motion.div>
                            <motion.div
                              className="feature-inset"
                              variants={settle(i === 1 ? -6 : 6)}
                              {...onView}
                            >
                              <img
                                src={night ? dayArt(a) : nightArt(a)}
                                alt=""
                                loading="lazy"
                              />
                              <span>{night ? "By day" : "After dark"}</span>
                            </motion.div>
                            <Reveal className="feature-copy" delay={0.12}>
                              <span
                                className="feature-number"
                                aria-hidden="true"
                              >
                                {String(a.number).padStart(2, "0")}
                              </span>
                              <span className="eyebrow">{line}</span>
                              <h3 id={`feature-${id}`}>{a.name}</h3>
                              <p>{a.detail}</p>
                              <div className="button-row">
                                <button
                                  className="button button-soft"
                                  onClick={() => setModal(a)}
                                >
                                  Read the {a.name} story{" "}
                                  <ArrowUpRight size={17} />
                                </button>
                                <button
                                  className="icon-text"
                                  aria-pressed={saved.includes(a.id)}
                                  onClick={() => toggle(a.id)}
                                >
                                  <Heart
                                    size={18}
                                    fill={
                                      saved.includes(a.id)
                                        ? "currentColor"
                                        : "none"
                                    }
                                  />
                                  {saved.includes(a.id) ? "Saved" : "Save"}
                                  <span className="sr-only">
                                    {" "}
                                    {a.name} to my journey
                                  </span>
                                </button>
                              </div>
                            </Reveal>
                          </article>
                        );
                      })}
                    </div>

                    <div className="collection">
                      <Reveal className="collection-head">
                        <h3>All 21 little worlds</h3>
                        <div
                          className="filters"
                          role="group"
                          aria-label="Filter attractions"
                        >
                          {categories.map((c) => (
                            <button
                              key={c}
                              className={category === c ? "active" : ""}
                              aria-pressed={category === c}
                              onClick={() => setCategory(c)}
                            >
                              {c}
                            </button>
                          ))}
                        </div>
                        <span className="count" aria-live="polite">
                          {filtered.length} little worlds to discover
                        </span>
                      </Reveal>
                      <motion.div className="attractions-grid" layout>
                        <AnimatePresence initial={false}>
                          {visibleAttractions.map((a, i) => (
                            <motion.article
                              layout
                              className={`attraction-card shape-${i % 6} item-${a.id}`}
                              key={a.id}
                              initial={{ opacity: 0, y: 24 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              transition={{
                                duration: 0.45,
                                ease: EASE_OUT,
                                delay: (i % 4) * 0.06,
                              }}
                            >
                              <motion.button
                                className="attraction-image-button"
                                aria-label={`Discover ${a.name}`}
                                onClick={() => setModal(a)}
                                variants={maskReveal}
                                {...onView}
                              >
                                <motion.span
                                  className="mask-inner"
                                  variants={maskInner}
                                >
                                  <Art item={a} />
                                </motion.span>
                                <span className="map-number" aria-hidden="true">
                                  {a.number}
                                </span>
                              </motion.button>
                              <button
                                className="save-attraction icon-button"
                                aria-label={`${saved.includes(a.id) ? "Remove" : "Save"} ${a.name}`}
                                aria-pressed={saved.includes(a.id)}
                                onClick={() => toggle(a.id)}
                              >
                                <Heart
                                  size={18}
                                  fill={
                                    saved.includes(a.id)
                                      ? "currentColor"
                                      : "none"
                                  }
                                />
                              </button>
                              <div className="attraction-copy">
                                <span className="eyebrow">{a.kicker}</span>
                                <h4>
                                  <button onClick={() => setModal(a)}>
                                    {a.name}
                                    <ArrowUpRight size={20} />
                                  </button>
                                </h4>
                                <p>{a.description}</p>
                              </div>
                            </motion.article>
                          ))}
                        </AnimatePresence>
                      </motion.div>
                      {category === "All experiences" && (
                        <div className="discover-more">
                          <button
                            className="button button-soft"
                            aria-expanded={expanded}
                            onClick={() => setExpanded(!expanded)}
                          >
                            {expanded
                              ? "Show featured discoveries"
                              : `Explore All ${attractions.length} Discoveries`}{" "}
                            {expanded ? (
                              <ArrowUpRight size={18} />
                            ) : (
                              <Plus size={18} />
                            )}
                          </button>
                        </div>
                      )}
                      <p className="footnote">
                        Names follow the supplied park map and signage.
                        Illustrations and proposed lighting scenes preview the
                        design; final availability may change.
                      </p>
                    </div>
                  </div>
                </section>
              </>
            )}

            {/* ================= 5 · Astrobani ================= */}
            {page === "astrobani" && (
              <>
                <section className="astrobani" id="astrobani">
                  <Divider kind="clouds" />
                  <div className="container">
                    <div className="mascot-intro">
                      <div>
                        <SectionTitle
                          id="astrobani-title"
                          eyebrow="Your moon-rabbit guide"
                          level={1}
                        >
                          Meet Astrobani.
                        </SectionTitle>
                        <Reveal delay={0.15}>
                          <p className="mascot-hello">“Dal-Bit!”</p>
                          <p className="lede">
                            A curious little moon rabbit follows a fragrant
                            meteor into the garden — through a colourful maze,
                            to a splash with Wal the pink whale, and all the way
                            back to the glow of the moon.
                          </p>
                        </Reveal>
                      </div>
                      <motion.div
                        className="mascot-hero"
                        initial={{ opacity: 0, y: 50, rotate: 10 }}
                        whileInView={{ opacity: 1, y: 0, rotate: -4 }}
                        viewport={{ once: true, amount: 0.3 }}
                        transition={springSoft}
                      >
                        <img
                          className="bob"
                          src={asset("astrobani-hello.webp")}
                          alt="Astrobani, the pink-eared moon rabbit, waving hello"
                          width="620"
                          height="827"
                          loading="lazy"
                        />
                        <span className="speech" aria-hidden="true">
                          Dal-Bit!
                        </span>
                      </motion.div>
                    </div>

                    <div className="journey-map">
                      <StoryPath />
                      <ol
                        className="story-stops"
                        aria-label="Astrobani’s story"
                      >
                        {[
                          [
                            "maze",
                            "A curious turn",
                            "The meteor’s sweet scent leads into a maze of every colour.",
                          ],
                          [
                            "whale",
                            "A new friend",
                            "Splash! Wal the pink whale helps a lost rabbit find the way.",
                          ],
                          [
                            "moon",
                            "A familiar glow",
                            "And there it is — the moon, shining like home.",
                          ],
                        ].map(([id, title, text], i) => (
                          <motion.li
                            key={id}
                            className={`story-stop stop-${i}`}
                            variants={group(0, 0.1)}
                            initial="hidden"
                            whileInView="show"
                            viewport={{ once: true, amount: 0.4 }}
                          >
                            <motion.button
                              className="stop-art"
                              onClick={() => setModal(find(id))}
                              variants={settle(i === 1 ? 3 : -3)}
                              aria-label={`Read about ${find(id).name}`}
                            >
                              <Art item={find(id)} />
                            </motion.button>
                            <motion.div className="stop-copy" variants={rise}>
                              <span className="stop-number">0{i + 1}</span>
                              <h3>{title}</h3>
                              <p>{text}</p>
                              <small>{find(id).name}</small>
                            </motion.div>
                            {i > 0 && (
                              <motion.img
                                className="stop-pose bob"
                                src={asset(
                                  i === 1
                                    ? "astrobani-wonder.webp"
                                    : "astrobani-love.webp",
                                )}
                                alt={
                                  i === 1
                                    ? "Astrobani sitting with wide, starry eyes"
                                    : "Astrobani hugging a pink heart"
                                }
                                width="620"
                                height="775"
                                loading="lazy"
                                variants={{
                                  hidden: {
                                    opacity: 0,
                                    x: i === 1 ? -40 : 40,
                                    rotate: 0,
                                  },
                                  show: {
                                    opacity: 1,
                                    x: 0,
                                    rotate: i === 1 ? -8 : 7,
                                    transition: { ...springSoft, delay: 0.3 },
                                  },
                                }}
                              />
                            )}
                          </motion.li>
                        ))}
                      </ol>
                      <div className="journey-cta">
                        <button
                          className="button button-ticket-alt"
                          onClick={() => {
                            setTrail(trails[3]);
                            scrollToId("trail");
                          }}
                        >
                          Follow Astrobani’s Journey <ArrowDown size={18} />
                        </button>
                      </div>
                    </div>

                    <div className="journey" id="trail">
                      <Reveal className="journey-picker">
                        <h3 tabIndex={-1} data-focus-target>
                          Choose a little adventure.
                        </h3>
                        <div
                          className="trail-options"
                          role="group"
                          aria-label="Choose your journey"
                        >
                          {trails.map((t, i) => (
                            <button
                              className={trail.id === t.id ? "selected" : ""}
                              key={t.id}
                              aria-pressed={trail.id === t.id}
                              onClick={() => setTrail(t)}
                            >
                              {i === 0 ? (
                                <Moon size={20} />
                              ) : i === 1 ? (
                                <Smile size={20} />
                              ) : i === 2 ? (
                                <Palette size={20} />
                              ) : (
                                <Sparkles size={20} />
                              )}
                              <span>{t.label}</span>
                            </button>
                          ))}
                        </div>
                        <p className="footnote">
                          Suggested discoveries, not a timed or navigational
                          route.
                        </p>
                      </Reveal>
                      <Reveal className="journey-card" delay={0.1}>
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.div
                            key={trail.id}
                            className="trail-route"
                            initial={{ opacity: 0, x: 16 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -12 }}
                            transition={{ duration: 0.25 }}
                          >
                            <span className="eyebrow">
                              Chapter {trails.indexOf(trail) + 1}
                            </span>
                            <h4>{trail.title}</h4>
                            <p>{trail.subtitle}</p>
                            <ol>
                              {trail.stops.map((id, i) => (
                                <li key={id}>
                                  <span>{i + 1}</span>
                                  <button onClick={() => setModal(find(id))}>
                                    {find(id).name}
                                    <ArrowUpRight size={15} />
                                  </button>
                                </li>
                              ))}
                            </ol>
                          </motion.div>
                        </AnimatePresence>
                        <button
                          className="button button-soft"
                          onClick={() => {
                            setSaved((p) => [
                              ...new Set([...p, ...trail.stops]),
                            ]);
                            toast("Your chapter is saved on this device.");
                          }}
                        >
                          <Plus size={17} /> Save this journey
                        </button>
                        {saved.length > 0 && (
                          <div className="saved-summary">
                            <p>
                              <Bookmark size={16} />
                              <span>{saved.length} saved discoveries</span>
                              <button onClick={() => setSaved([])}>
                                Clear
                              </button>
                            </p>
                            <div>
                              {saved.map((id) => (
                                <button
                                  key={id}
                                  onClick={() => setModal(find(id))}
                                >
                                  {find(id).name}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </Reveal>
                    </div>
                  </div>
                </section>
              </>
            )}

            {/* ================= 6 · Map ================= */}
            {page === "map" && (
              <section className="map-section" id="park-map">
                <Divider kind="planting" />
                <div className="container">
                  <SectionTitle
                    id="map-title"
                    level={1}
                    eyebrow="Let curiosity be your compass"
                    lede="Tap a number, zoom in for a closer look, or pick from the list."
                  >
                    Explore the Garden Map.
                  </SectionTitle>
                  <div className="map-story-progress" aria-hidden="true">
                    <span />
                  </div>
                  <motion.div
                    className="map-layout"
                    initial={{ opacity: 0, y: 40 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: T.section, ease: EASE_OUT }}
                  >
                    <div className="map-art">
                      <div
                        className="map-canvas"
                        style={{
                          transform: `translate(${tx}%, ${ty}%) scale(${zoom})`,
                        }}
                      >
                        <img
                          src={asset(night ? "map-night.webp" : "map-day.webp")}
                          alt={`Supplied ${night ? "night" : "day"} Moonlight Garden illustrated map with named landmarks`}
                          width="1448"
                          height="1086"
                          loading="lazy"
                        />
                        {attractions.map((a) => {
                          const px = night ? a.nx : a.x;
                          const py = night ? a.ny : a.y;
                          const tip = [
                            py < 16 ? "tip-below" : "",
                            px < 16 ? "tip-start" : px > 84 ? "tip-end" : "",
                          ].join(" ");
                          return (
                            <button
                              key={a.id}
                              className={`map-pin ${mapId === a.id ? "selected" : ""} ${hintId === a.id ? "hinted" : ""} ${tip}`}
                              style={
                                {
                                  left: `${px}%`,
                                  top: `${py}%`,
                                  scale: String(1 / zoom),
                                  "--i": a.number,
                                } as React.CSSProperties
                              }
                              aria-label={`Show ${a.name} on overview`}
                              aria-pressed={mapId === a.id}
                              onClick={() => setMapId(a.id)}
                            >
                              <span aria-hidden="true">{a.number}</span>
                              <span className="map-tip" aria-hidden="true">
                                {a.name}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <div
                        className="map-tools"
                        role="group"
                        aria-label="Map zoom"
                      >
                        <button
                          className="icon-button"
                          aria-label="Zoom in on the selected landmark"
                          disabled={zoom >= 2.4}
                          onClick={() => setZoom((z) => (z < 1.5 ? 1.6 : 2.4))}
                        >
                          <Plus size={18} />
                        </button>
                        <button
                          className="icon-button"
                          aria-label="Zoom out"
                          disabled={zoom <= 1}
                          onClick={() => setZoom((z) => (z > 2 ? 1.6 : 1))}
                        >
                          <Minus size={18} />
                        </button>
                        <button
                          className="icon-button"
                          aria-label="Reset map view"
                          disabled={zoom === 1}
                          onClick={() => setZoom(1)}
                        >
                          <RotateCcw size={17} />
                        </button>
                        <a
                          className="icon-button map-download"
                          href={asset(
                            night ? "map-night.webp" : "map-day.webp",
                          )}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open full-size ${night ? "night" : "day"} map`}
                        >
                          <Maximize2 size={17} />
                        </a>
                      </div>
                    </div>
                    <aside className="map-sidebar" aria-live="polite">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                          key={mapId}
                          className="map-detail"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: T.tap }}
                        >
                          <Art item={selected} className="map-thumb" />
                          <div>
                            <span className="eyebrow">
                              No. {selected.number}
                            </span>
                            <h3>{selected.name}</h3>
                            <p>{selected.description}</p>
                            <button
                              className="text-link"
                              onClick={() => setModal(selected)}
                            >
                              Discover the story <ArrowUpRight size={16} />
                            </button>
                          </div>
                        </motion.div>
                      </AnimatePresence>
                      <div
                        className="map-list"
                        role="group"
                        aria-label="Garden map attractions"
                      >
                        {[...attractions]
                          .sort((a, b) => a.number - b.number)
                          .map((a) => (
                            <button
                              key={a.id}
                              className={mapId === a.id ? "active" : ""}
                              aria-pressed={mapId === a.id}
                              onClick={() => setMapId(a.id)}
                              onPointerEnter={() => setHintId(a.id)}
                              onPointerLeave={() => setHintId(null)}
                              onFocus={() => setHintId(a.id)}
                              onBlur={() => setHintId(null)}
                            >
                              <span>{a.number}</span>
                              {a.name}
                            </button>
                          ))}
                      </div>
                    </aside>
                  </motion.div>
                  <p className="footnote">
                    Illustrated design overview, not a visitor navigation map.
                    Numbers follow the supplied map; 21 marks Habu Exit.
                    Facilities and visitor access await confirmation.
                  </p>
                </div>
              </section>
            )}

            {/* ================= 7 · Visit ================= */}
            {page === "visit" && (
              <section className="visit-section" id="visit">
                <Divider kind="dunes" />
                <div className="container visit-grid">
                  <div className="visit-main">
                    <SectionTitle
                      id="visit-title"
                      eyebrow="Plan your visit"
                      level={1}
                    >
                      A little closer to the magic.
                    </SectionTitle>
                    <Reveal delay={0.1}>
                      <p className="lede">
                        Ticket sales are coming soon. Ask the team about opening
                        plans, admission and visitor details in the meantime.
                      </p>
                      <div className="button-row">
                        {ticketButton("button-lg")}
                        <button
                          className="button button-soft"
                          onClick={() => openEnquiry()}
                        >
                          Enquire about your visit <ArrowUpRight size={18} />
                        </button>
                      </div>
                    </Reveal>
                    <motion.dl
                      className="facts"
                      variants={group(0.1)}
                      {...onView}
                    >
                      <motion.div variants={rise}>
                        <dt>
                          <MapPin size={18} /> Location
                        </dt>
                        <dd>
                          Habu, Ringlet · Cameron Highlands, Pahang, Malaysia.{" "}
                          <a href={MAPS_URL} target="_blank" rel="noreferrer">
                            Explore the township area <ExternalLink size={13} />
                          </a>
                        </dd>
                      </motion.div>
                      <motion.div variants={rise}>
                        <dt>
                          <Sun size={18} /> Opening
                        </dt>
                        <dd>
                          Not yet announced. The proposed target is April 2027 —
                          please enquire before making travel plans.
                        </dd>
                      </motion.div>
                      <motion.div variants={rise}>
                        <dt>
                          <Mail size={18} /> Contact
                        </dt>
                        <dd>
                          <a href={`mailto:${GENERAL_EMAIL}`}>
                            {GENERAL_EMAIL}
                          </a>
                        </dd>
                      </motion.div>
                    </motion.dl>
                  </div>
                  <Reveal className="faq-list" delay={0.15}>
                    <h3>Visitor questions</h3>
                    {faqs.map((f) => (
                      <details key={f.question}>
                        <summary>
                          {f.question}
                          <ChevronDown size={20} />
                        </summary>
                        <p>{f.answer}</p>
                      </details>
                    ))}
                  </Reveal>
                </div>
              </section>
            )}

            {/* ================= 8 · Business ================= */}
            {page === "business" && (
              <section className="business" id="business">
                <Divider kind="hills" />
                <div className="container">
                  <div className="business-hero">
                    <div className="business-copy">
                      <SectionTitle
                        id="business-title"
                        level={1}
                        eyebrow={
                          <>
                            <Briefcase size={15} /> Business opportunities
                          </>
                        }
                      >
                        Make Your Brand Part of the Magic.
                      </SectionTitle>
                      <Reveal delay={0.1}>
                        <p className="lede">
                          Interested in opening a shop, introducing your brand
                          or creating something special at ArtVo Cameron? Tell
                          us about your concept.
                        </p>
                        <div className="button-row">
                          <button
                            className="button button-business"
                            aria-expanded={bizOpen}
                            aria-controls="business-form"
                            onClick={() =>
                              openBusiness("Shop & Retail Leasing")
                            }
                          >
                            <Store size={18} /> Enquire About a Space
                          </button>
                          <button
                            className="button button-soft"
                            onClick={() =>
                              openBusiness("Pop-ups & Brand Collaborations")
                            }
                          >
                            <Sparkles size={18} /> Discuss a Collaboration
                          </button>
                        </div>
                      </Reveal>
                    </div>
                    <div className="business-art">
                      <motion.figure
                        className="biz-photo"
                        variants={settle(2)}
                        {...onView}
                      >
                        <DayNightImage
                          day="garden-day.webp"
                          night="galaxy-night.webp"
                          dayAlt="Site photo of the garden terraces and hills on a sunny day"
                          nightAlt="Galaxy Walk glowing in rainbow light — proposed lighting concept"
                        />
                        <figcaption className="chip">
                          {night ? "Lighting concept" : "Site photo"}
                        </figcaption>
                      </motion.figure>
                      <motion.img
                        className="biz-sticker"
                        src={asset("candy-illustration.webp")}
                        alt=""
                        loading="lazy"
                        variants={settle(-8)}
                        {...onView}
                      />
                    </div>
                  </div>

                  <motion.ul
                    className="opportunities"
                    variants={group(0, T.stagger)}
                    {...onView}
                  >
                    {[
                      {
                        t: "Shop & Retail Leasing" as Opportunity,
                        icon: <Store size={30} />,
                        d: "Gifts, souvenirs, art supplies or a concept store with a story to tell.",
                      },
                      {
                        t: "Food & Beverage Spaces" as Opportunity,
                        icon: <UtensilsCrossed size={30} />,
                        d: "Cafés, treats and highland flavours for curious visitors.",
                      },
                      {
                        t: "Pop-ups & Brand Collaborations" as Opportunity,
                        icon: <Sparkles size={30} />,
                        d: "Seasonal pop-ups, launches and creative partnerships.",
                      },
                    ].map((o, i) => (
                      <motion.li
                        key={o.t}
                        className={`opportunity opp-${i}`}
                        variants={rise}
                      >
                        {o.icon}
                        <h3>{o.t}</h3>
                        <p>{o.d}</p>
                        <button
                          className="opp-link"
                          onClick={() => openBusiness(o.t)}
                        >
                          Enquire <span className="sr-only">about {o.t}</span>
                          <ArrowRight size={17} />
                        </button>
                      </motion.li>
                    ))}
                  </motion.ul>
                  <p className="footnote">
                    These are enquiry interests. Specific units, sizes and terms
                    will only be shared once confirmed by the operator.
                  </p>

                  <div id="business-form" className="business-form-anchor">
                    <h3 className="sr-only" tabIndex={-1} data-focus-target>
                      Business enquiry form
                    </h3>
                    <AnimatePresence initial={false}>
                      {bizOpen && (
                        <motion.div
                          className="business-panel"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.5, ease: EASE_OUT }}
                        >
                          <div className="business-form-wrap">
                            <div className="business-form-intro">
                              <h3>Tell us about your concept.</h3>
                              <p>
                                Fill in the form to prepare an enquiry email you
                                can review and send yourself.
                              </p>
                              <p className="form-honesty">
                                <Mail size={16} />
                                {LEASING_EMAIL
                                  ? `Your draft will be addressed to ${LEASING_EMAIL}.`
                                  : `A dedicated leasing contact has not been confirmed yet, so drafts are addressed to the published township enquiry address (${GENERAL_EMAIL}).`}
                              </p>
                              <button
                                className="text-link"
                                onClick={() => setBizOpen(false)}
                              >
                                <X size={16} /> Close the form
                              </button>
                            </div>
                            {!bizDraft ? (
                              <form
                                className="business-form"
                                noValidate
                                onSubmit={submitBusiness}
                              >
                                {Object.keys(bizErrors).length > 0 && (
                                  <p className="form-alert" role="alert">
                                    Please check the highlighted fields.
                                  </p>
                                )}
                                <div className="form-row">
                                  <label>
                                    Contact name{" "}
                                    <span className="req">(required)</span>
                                    <input
                                      name="contact"
                                      autoComplete="name"
                                      maxLength={100}
                                      {...err("contact")}
                                    />
                                    {errText("contact")}
                                  </label>
                                  <label>
                                    Business / brand name{" "}
                                    <span className="req">(required)</span>
                                    <input
                                      name="brand"
                                      autoComplete="organization"
                                      maxLength={120}
                                      {...err("brand")}
                                    />
                                    {errText("brand")}
                                  </label>
                                </div>
                                <div className="form-row">
                                  <label>
                                    Email{" "}
                                    <span className="req">(required)</span>
                                    <input
                                      name="email"
                                      type="email"
                                      autoComplete="email"
                                      maxLength={254}
                                      {...err("email")}
                                    />
                                    {errText("email")}
                                  </label>
                                  <label>
                                    Phone{" "}
                                    <span className="opt">(optional)</span>
                                    <input
                                      name="phone"
                                      type="tel"
                                      autoComplete="tel"
                                      maxLength={20}
                                      {...err("phone")}
                                    />
                                    {errText("phone")}
                                  </label>
                                </div>
                                <label>
                                  Opportunity type
                                  <select
                                    name="type"
                                    value={bizType}
                                    onChange={(e) =>
                                      setBizType(e.target.value as Opportunity)
                                    }
                                  >
                                    {opportunityTypes.map((t) => (
                                      <option key={t}>{t}</option>
                                    ))}
                                  </select>
                                </label>
                                <label>
                                  Describe your business concept{" "}
                                  <span className="req">(required)</span>
                                  <textarea
                                    name="concept"
                                    rows={4}
                                    maxLength={2000}
                                    {...err("concept")}
                                  />
                                  {errText("concept")}
                                </label>
                                <div className="form-row form-row-3">
                                  <label>
                                    Preferred space size{" "}
                                    <span className="opt">(optional)</span>
                                    <input
                                      name="size"
                                      maxLength={60}
                                      placeholder="e.g. small kiosk"
                                    />
                                  </label>
                                  <label>
                                    Preferred start{" "}
                                    <span className="opt">(optional)</span>
                                    <input
                                      name="start"
                                      maxLength={60}
                                      placeholder="e.g. mid 2027"
                                    />
                                  </label>
                                  <label>
                                    Website or social{" "}
                                    <span className="opt">(optional)</span>
                                    <input
                                      name="website"
                                      maxLength={200}
                                      autoComplete="url"
                                    />
                                  </label>
                                </div>
                                <button
                                  className="button button-business"
                                  type="submit"
                                >
                                  Prepare my business enquiry{" "}
                                  <ArrowUpRight size={18} />
                                </button>
                                <small>
                                  Nothing is sent automatically or stored on a
                                  server.
                                </small>
                              </form>
                            ) : (
                              <div className="enquiry-preview business-preview">
                                <p className="draft-status" role="status">
                                  <Check size={18} /> Your enquiry is prepared —
                                  it has not been sent.
                                </p>
                                <pre>{bizDraft}</pre>
                                <p className="draft-recipient">
                                  To: {bizEmail}
                                </p>
                                <div className="draft-actions">
                                  <a
                                    className="button button-business"
                                    href={`mailto:${bizEmail}?subject=${encodeURIComponent(`Business enquiry: ${bizType}`)}&body=${encodeURIComponent(bizDraft)}`}
                                  >
                                    <Mail size={17} /> Open in email app
                                  </a>
                                  <button
                                    className="text-link"
                                    onClick={async () => {
                                      try {
                                        await navigator.clipboard.writeText(
                                          bizDraft,
                                        );
                                        setBizCopied(true);
                                      } catch {
                                        toast(
                                          "Please select and copy the draft above.",
                                        );
                                      }
                                    }}
                                  >
                                    {bizCopied ? (
                                      <Check size={16} />
                                    ) : (
                                      <Copy size={16} />
                                    )}{" "}
                                    {bizCopied ? "Copied" : "Copy draft"}
                                  </button>
                                  <button
                                    className="text-link"
                                    onClick={() => setBizDraft("")}
                                  >
                                    <Pencil size={16} /> Edit or start again
                                  </button>
                                </div>
                                <small>
                                  Opening your email app does not send the
                                  message. Review and send it when you’re ready.
                                </small>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </section>
            )}

            {/* ================= 9 · Behind the magic ================= */}
            {page === "behind-the-magic" && (
              <section className="making" id="making">
                <Divider kind="treeline" />
                <div className="container">
                  <SectionTitle
                    id="making-title"
                    level={1}
                    eyebrow="Made by hand. Dreamed up big."
                    lede="A peek at the artwork, the lights and the people bringing it to life."
                  >
                    Behind the Magic.
                  </SectionTitle>
                  <div className="photo-story">
                    <motion.figure
                      className="story-frame frame-film"
                      variants={settle(-1.5)}
                      {...onView}
                    >
                      <video
                        controls
                        playsInline
                        preload="none"
                        poster={asset("whale.jpg")}
                        aria-label="Moonlight Garden lighting concept film"
                        src={`${base}media/after-dark.mp4`}
                      />
                      <figcaption>
                        <strong>After dark, imagined</strong>
                        <span>Lighting concept film</span>
                      </figcaption>
                    </motion.figure>
                    <motion.figure
                      className="story-frame frame-build"
                      variants={settle(2.5)}
                      {...onView}
                    >
                      <video
                        controls
                        playsInline
                        preload="none"
                        poster={asset("making.jpg")}
                        src={`${base}media/the-making.mp4`}
                        aria-label="Construction progress at ArtVo Cameron dated 2 September 2026"
                      />
                      <figcaption>
                        <strong>From the ground up</strong>
                        <span>Construction · 02 Sep 2026</span>
                      </figcaption>
                    </motion.figure>
                    <motion.figure
                      className="story-frame frame-xmas"
                      variants={settle(-4)}
                      {...onView}
                    >
                      <video
                        controls
                        playsInline
                        preload="none"
                        poster={asset("christmas.jpg")}
                        src={`${base}media/christmas.mp4`}
                        aria-label="Christmas making-of teaser showing artists and installations"
                      />
                      <figcaption>
                        <strong>Made by hand</strong>
                        <span>Christmas making-of</span>
                      </figcaption>
                    </motion.figure>
                    <motion.figure
                      className="story-frame frame-still s-a"
                      variants={settle(5)}
                      {...onView}
                    >
                      <img
                        src={asset("storybook.jpg")}
                        alt="Fairytale carriage glowing at night — proposed lighting concept"
                        width="1920"
                        height="1080"
                        loading="lazy"
                      />
                      <figcaption>
                        <strong>Fairytale</strong>
                        <span>Lighting concept</span>
                      </figcaption>
                    </motion.figure>
                    <motion.figure
                      className="story-frame frame-still s-b"
                      variants={settle(-3)}
                      {...onView}
                    >
                      <img
                        src={asset("pavilion.jpg")}
                        alt="The Pavilion outlined in warm light — proposed lighting concept"
                        width="1920"
                        height="1080"
                        loading="lazy"
                      />
                      <figcaption>
                        <strong>The Pavilion</strong>
                        <span>Lighting concept</span>
                      </figcaption>
                    </motion.figure>
                  </div>
                  <p className="footnote">
                    Footage shows progress at the time of filming and does not
                    establish opening status. Videos are silent and play only
                    when you press play.
                  </p>
                </div>
              </section>
            )}

            {page !== "home" && (
              <section className="closing" aria-label="Keep exploring">
                <Divider kind="clouds" />
                <Reveal className="closing-inner">
                  <Crescent className="closing-moon" />
                  <p>
                    Come curious. <span>Leave a little enchanted.</span>
                  </p>
                  <div className="button-row">
                    <a
                      className="button button-soft button-lg"
                      {...navProps(NEXT[page][0])}
                    >
                      Next: {NEXT[page][1]} <ArrowRight size={18} />
                    </a>
                    {ticketButton("button-lg")}
                  </div>
                </Reveal>
              </section>
            )}
          </div>
        </main>

        <footer className="site-footer">
          <div className="container">
            <div className="footer-main">
              <div>
                <Brand />
                <p>
                  A world of art, imagination
                  <br />
                  and a little moonlight.
                </p>
              </div>
              <div>
                <h2 className="footer-heading">Explore</h2>
                {links.map(([to, anchor, label]) => (
                  <a key={label} {...navProps(to, anchor)}>
                    {label}
                  </a>
                ))}
                <a {...navProps("astrobani")}>Meet Astrobani</a>
                <a {...navProps("behind-the-magic")}>Behind the Magic</a>
              </div>
              <div>
                <h2 className="footer-heading">Visit & business</h2>
                {ticketButton("footer-ticket")}
                <button className="text-link" onClick={() => openBusiness()}>
                  Business enquiries <ArrowUpRight size={16} />
                </button>
                <button className="text-link" onClick={() => openEnquiry()}>
                  Visitor enquiries <ArrowUpRight size={16} />
                </button>
              </div>
              <div>
                <h2 className="footer-heading">Find us</h2>
                <p>
                  Habu, Ringlet · Cameron Highlands
                  <br />
                  Pahang, Malaysia
                </p>
                <a href={`mailto:${GENERAL_EMAIL}`}>{GENERAL_EMAIL}</a>
                <a href={TOWNSHIP_URL} target="_blank" rel="noreferrer">
                  Armani Cameron <ExternalLink size={13} />
                </a>
              </div>
            </div>
            <div className="footer-bottom">
              <span>
                © {new Date().getFullYear()} Moonlight Garden by ArtVo · website
                concept
              </span>
              <span>
                Concept visuals · Final details subject to confirmation
              </span>
            </div>
          </div>
        </footer>

        <div className="action-bar" aria-label="Quick actions" role="region">
          {ticketButton()}
          <button className="button button-soft" onClick={() => openBusiness()}>
            <Briefcase size={17} /> Business Enquiries
          </button>
        </div>

        <dialog
          ref={dialog}
          className={`detail-dialog ${modal && typeof modal !== "string" ? "" : "dialog-narrow"}`}
          aria-labelledby="dialog-title"
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
          onClick={(e) => {
            if (e.target === dialog.current) close();
          }}
        >
          <button
            className="dialog-close icon-button"
            aria-label="Close details"
            onClick={close}
          >
            <X size={21} />
          </button>
          {modal && typeof modal !== "string" ? (
            <>
              <Art item={modal} className="dialog-image" />
              <div className="dialog-copy">
                <span className="eyebrow">
                  No. {modal.number} · {modal.category} · concept preview
                </span>
                <h2 id="dialog-title">{modal.name}</h2>
                <p>{modal.detail}</p>
                <p className="detail-status">
                  <Sparkles size={18} /> Opening, admission and participation
                  details to be confirmed.
                </p>
                <button className="button" onClick={() => toggle(modal.id)}>
                  {saved.includes(modal.id) ? (
                    <Check size={17} />
                  ) : (
                    <Bookmark size={17} />
                  )}{" "}
                  {saved.includes(modal.id)
                    ? "Saved to your journey"
                    : "Add to my journey"}
                </button>
              </div>
            </>
          ) : modal === "tickets" ? (
            <div className="dialog-copy ticket-panel">
              <span className="ticket-panel-icon" aria-hidden="true">
                <Ticket size={34} />
              </span>
              <span className="eyebrow">Tickets</span>
              <h2 id="dialog-title">Ticket sales are coming soon.</h2>
              <p>Enquire for the latest admission information.</p>
              <ul className="ticket-facts">
                <li>
                  <Check size={17} /> Prices, packages and booking dates have
                  not been announced yet.
                </li>
                <li>
                  <Check size={17} /> No tickets are sold or reserved through
                  this website.
                </li>
                <li>
                  <Check size={17} /> We’ll help you prepare an email to the
                  Armani Cameron team.
                </li>
              </ul>
              <button
                className="button button-ticket"
                onClick={() => openEnquiry("Opening & tickets")}
              >
                <Mail size={18} /> Enquire about admission
              </button>
            </div>
          ) : modal === "enquiry" ? (
            <div className="dialog-copy enquiry-copy">
              <span className="eyebrow">
                <Mail size={15} /> Your story starts with a hello
              </span>
              <h2 id="dialog-title">A little curiosity. A lovely start.</h2>
              <p>
                Prepare an enquiry for the Armani Cameron township team. Review
                your draft before opening your email app.
              </p>
              {!draft ? (
                <form className="enquiry-form" onSubmit={submit}>
                  <div className="form-row">
                    <label>
                      Your name
                      <input
                        name="name"
                        autoComplete="name"
                        maxLength={100}
                        required
                      />
                    </label>
                    <label>
                      Email address
                      <input
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        maxLength={254}
                      />
                    </label>
                  </div>
                  <label>
                    What are you curious about?
                    <select
                      name="interest"
                      value={interest}
                      onChange={(e) => setInterest(e.target.value)}
                    >
                      {visitInterests.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Your message
                    <textarea
                      name="message"
                      rows={3}
                      maxLength={2000}
                      required
                      placeholder="Tell us what you’re dreaming of…"
                    />
                  </label>
                  {saved.length > 0 && (
                    <small>
                      {saved.length} saved discoveries will be included.
                    </small>
                  )}
                  <button className="button" type="submit">
                    Prepare my enquiry <ArrowUpRight size={17} />
                  </button>
                  <small>
                    Nothing is sent automatically or stored on a server.
                  </small>
                </form>
              ) : (
                <div className="enquiry-preview">
                  <p className="draft-status" role="status">
                    <Check size={18} /> Your draft is ready — it has not been
                    sent.
                  </p>
                  <pre>{draft}</pre>
                  <p className="draft-recipient">To: {GENERAL_EMAIL}</p>
                  <div className="draft-actions">
                    <a
                      className="button"
                      href={`mailto:${GENERAL_EMAIL}?subject=${encodeURIComponent("Moonlight Garden enquiry")}&body=${encodeURIComponent(draft)}`}
                    >
                      <Mail size={16} /> Open in email app
                    </a>
                    <button
                      className="text-link"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(draft);
                          setCopied(true);
                        } catch {
                          toast("Please select and copy the draft above.");
                        }
                      }}
                    >
                      {copied ? <Check size={16} /> : <Copy size={16} />}{" "}
                      {copied ? "Copied" : "Copy draft"}
                    </button>
                  </div>
                  <small>
                    Opening your email app does not send the message. Review and
                    send when you’re ready.
                  </small>
                </div>
              )}
            </div>
          ) : null}
        </dialog>
        <div
          className={`toast ${notice ? "visible" : ""}`}
          role="status"
          aria-live="polite"
        >
          {notice && (
            <>
              <Check size={16} />
              {notice}
            </>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}
export default App;
