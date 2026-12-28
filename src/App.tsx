import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { FormEvent, MouseEvent as RMouseEvent, ReactNode } from "react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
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
  Mail,
  MapPin,
  Maximize2,
  Expand,
  Minimize,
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
import { useParkMotion, scrollParkTo, scrollParkToY } from "./useParkMotion";
import { attractions, categories, trails, faqs } from "./data";
import type { Attraction, Category } from "./data";
import {
  TICKET_URL,
  GENERAL_EMAIL,
  LEASING_EMAIL,
  MAPS_URL,
  TOWNSHIP_URL,
} from "./config";
import { Divider, HeroFoliage } from "./Decor";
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
import { Portal } from "./Portal";
import { CloudPassage } from "./CloudPassage";
import { Memories } from "./Memories";
import { Landmarks } from "./Landmarks";
import { Guide } from "./Guide";
import { MapTeaser } from "./MapTeaser";
import { useHeaderTone } from "./useHeaderTone";
import type { Memory } from "./Memories";
import {
  CompassButton,
  DiscoverLink,
  Envelope,
  MapButton,
  MenuButton,
  SaveStar,
  ShopSign,
  SkySwitch,
  TicketButton,
} from "./Buttons";
import { SiteMenu } from "./SiteMenu";
import type { MenuLink } from "./SiteMenu";
import { CoverflowCarousel } from "./components/ui/coverflow-carousel";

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
      initial={{ opacity: 0, y: 90, rotate: 14 }}
      animate={{ opacity: 1, y: 0, rotate: -6 }}
      transition={{ type: "spring", stiffness: 150, damping: 13, delay: 1.45 }}
      whileHover={{ rotate: 0, scale: 1.05, transition: { duration: T.hover } }}
      whileTap={{ scale: 0.94, transition: { duration: T.tap } }}
    >
      <motion.img
        key={hello}
        src={asset("astrobani-hello-cut.webp")}
        alt=""
        width="528"
        height="794"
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
  const mapArt = useRef<HTMLDivElement>(null);
  const [mapFull, setMapFull] = useState(false);
  const [pinching, setPinching] = useState(false);
  const pinch = useRef<{
    pts: Map<number, { x: number; y: number }>;
    d0: number;
    z0: number;
  }>({ pts: new Map(), d0: 0, z0: 1 });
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
  const [featured, setFeatured] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  const instantNav = useRef(false);
  const [launch, setLaunch] = useState(false);
  const [guideSay, setGuideSay] = useState<{ text: string; n: number } | null>(
    null,
  );
  const themeSeen = useRef(false);
  useParkMotion(page, motionPaused);
  useHeaderTone([page, night]);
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
  const midY = useTransform(scrollY, [0, 900], [0, 80]);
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
    let frame = 0;
    const check = () => {
      frame = 0;
      setScrolled(window.scrollY > 40);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("moonlight-saved", JSON.stringify(saved));
    } catch {}
  }, [saved]);
  // The painted mountains rise from just under the hero heading, wherever
  // that falls at this width, so the lede always sits on the pale ridges.
  // Layout offsets ignore the scroll and entrance transforms.
  useLayoutEffect(() => {
    if (page !== "home") return;
    const opening = document.querySelector<HTMLElement>(".opening");
    const inner = document.querySelector<HTMLElement>(".opening-inner");
    const head = document.querySelector<HTMLElement>(".hero-head");
    if (!opening || !inner || !head) return;
    const measure = () =>
      opening.style.setProperty(
        "--head-end",
        `${inner.offsetTop + head.offsetTop + head.offsetHeight}px`,
      );
    const ro = new ResizeObserver(measure);
    ro.observe(opening);
    ro.observe(head);
    measure();
    return () => ro.disconnect();
  }, [page]);
  useEffect(() => {
    const sync = () =>
      setMapFull(
        document.fullscreenElement === mapArt.current && !!mapArt.current,
      );
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);
  useEffect(() => {
    if (!themeSeen.current) {
      themeSeen.current = true;
      return;
    }
    setGuideSay((g) => ({
      text: night
        ? "Moonrise! The garden is glowing."
        : "Good morning! The sun’s up.",
      n: (g?.n ?? 0) + 1,
    }));
  }, [night]);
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
    const instant = instantNav.current;
    instantNav.current = false;
    if (route.anchor) {
      scrollToId(route.anchor, samePage && !instant);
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
    if (!saved.includes(id))
      setGuideSay((g) => ({
        text: "Dal-Bit! Saved to your journey.",
        n: (g?.n ?? 0) + 1,
      }));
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
      const target =
        el.querySelector<HTMLElement>("[data-focus-target]") ??
        (el.dataset.focus ? document.getElementById(el.dataset.focus) : null) ??
        el;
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
    return (
      <TicketButton
        label={label}
        size={
          /button-lg/.test(className)
            ? "lg"
            : /action|footer-ticket/.test(className)
              ? "sm"
              : "md"
        }
        className={className}
        magnetic={/button-lg|nav-ticket/.test(className)}
        href={TICKET_URL || undefined}
        onClick={() => {
          setMenu(false);
          setModal("tickets");
        }}
      />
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
  const menuLinks: MenuLink[] = (
    [
      [
        "home",
        undefined,
        "Home",
        "garden-scene.webp",
        "#1c1752",
        "The whole garden, drawn by hand",
      ],
      [
        "discover",
        undefined,
        "Discover",
        night ? "moon-night.webp" : "moon-illustration.webp",
        "#14432c",
        "Twenty-one discoveries",
      ],
      [
        "home",
        "day-night",
        "Day & Night",
        night ? "hobbit-night.webp" : "hobbit-day.webp",
        "#3a1b5e",
        "Watch the garden turn to moonlight",
      ],
      [
        "astrobani",
        undefined,
        "Meet Astrobani",
        "astrobani-love-cut.webp",
        "#5e1543",
        "Your moon-rabbit guide",
      ],
      [
        "map",
        undefined,
        "Garden Map",
        night ? "map-night.webp" : "map-day.webp",
        "#103e48",
        "The illustrated garden map",
      ],
      [
        "visit",
        undefined,
        "Plan Your Visit",
        "garden-day.webp",
        "#2a1c66",
        "Tickets, location and questions",
      ],
      [
        "business",
        undefined,
        "Business Opportunities",
        "candy-illustration.webp",
        "#4a1f63",
        "Shops, cafés and pop-ups",
      ],
      [
        "behind-the-magic",
        undefined,
        "Behind the Magic",
        "making.jpg",
        "#1d1b3a",
        "Films and artwork from the making",
      ],
    ] as const
  ).map(([to, anchor, label, img, tint, note]) => {
    const p = navProps(to, anchor);
    return {
      key: label,
      label,
      href: p.href,
      current: p["aria-current"] === "page",
      image: asset(img),
      tint,
      note,
      onClick: p.onClick,
    };
  });
  const memories: Memory[] = [
    {
      src: asset("garden-day.webp"),
      title: "Morning on the terraces",
      kind: "Site photo",
      text: "Sunshine over the garden terraces and the green hills of Cameron Highlands.",
      alt: "Site photo of the garden terraces and hills on a sunny day",
    },
    {
      src: asset("rainbow.jpg"),
      title: "Under the rainbow arches",
      kind: "Lighting concept",
      text: "Rainbow arches glowing over a shining path, as imagined for after dark.",
      alt: "Rainbow arches glowing over a path at night while a visitor is photographed — proposed lighting concept",
    },
    {
      src: asset("hobbit-day.webp"),
      title: "Up the Hobbit House steps",
      kind: "Site photo",
      text: "Stone steps, giant mushrooms and a little house tucked into the garden.",
      alt: "Site photo of the Hobbit House with stone steps and giant mushroom sculptures",
    },
    {
      src: asset("whale.jpg"),
      title: "Evening at the plaza",
      kind: "Lighting concept film",
      text: "A still from the lighting concept film: families wander the plaza as the lights come up.",
      alt: "Families walking across a softly lit plaza at dusk — still from the lighting concept film",
    },
    {
      src: asset("christmas.jpg"),
      title: "A very big teddy",
      kind: "Christmas making-of",
      text: "A giant pink teddy beside a brick fireplace, from the Christmas making-of teaser.",
      alt: "Giant pink teddy bear beside a brick fireplace with gifts — Christmas making-of still",
    },
    {
      src: asset("storybook.jpg"),
      title: "The fairytale carriage",
      kind: "Lighting concept",
      text: "A storybook carriage glowing after dark, as imagined in the lighting design.",
      alt: "Fairytale carriage glowing at night — proposed lighting concept",
    },
    {
      src: asset("pavilion.jpg"),
      title: "The Pavilion, aglow",
      kind: "Lighting concept",
      text: "The Pavilion outlined in warm light — a proposed evening scene.",
      alt: "The Pavilion outlined in warm light — proposed lighting concept",
    },
    {
      src: asset("museum.jpg"),
      title: "A moon-landing mural",
      kind: "Concept artwork",
      text: "The ArtVo Gallery facade and its moon-landing mural, from the supplied concept artwork.",
      alt: "ArtVo Gallery facade with its moon-landing mural — supplied concept artwork",
    },
    {
      src: asset("making.jpg"),
      title: "From the ground up",
      kind: "Construction · 02 Sep 2026",
      text: "The terraced site from above during construction. Progress shown does not establish opening status.",
      alt: "Aerial view of the terraced garden site under construction, 2 September 2026",
    },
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
    initial: reduce ? false : { y: "108%", rotate: 3 },
    animate: { y: "0%", rotate: 0 },
    transition: { duration: 0.8, ease: EASE_OUT, delay: 0.6 + i * 0.16 },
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

        {/* ---------------- Floating header ---------------- */}
        <header
          className={`site-header float-header ${scrolled ? "is-scrolled" : ""} ${menu ? "menu-open" : ""} ${page === "home" && !scrolled && !menu ? "hide-brand" : ""}`}
        >
          <div className="hdr-left">
            <MenuButton
              ref={menuButton}
              open={menu}
              onToggle={() => setMenu(!menu)}
              controls="site-menu"
            />
            <span className="hdr-menu-label" aria-hidden="true">
              {menu ? "Close" : "Menu"}
            </span>
            <button
              className="motion-control"
              aria-label={motionPaused ? "Resume motion" : "Pause motion"}
              aria-pressed={motionPaused}
              onClick={() => setMotionPaused(!motionPaused)}
            >
              <span aria-hidden="true">{motionPaused ? "▷" : "Ⅱ"}</span>
            </button>
          </div>
          <div className="hdr-center">
            <Brand {...navProps("home")} />
          </div>
          <div className="hdr-right">
            <ShopSign
              compact
              className="hdr-business"
              {...navProps("business")}
            >
              Business Opportunities
            </ShopSign>
            {ticketButton("nav-ticket")}
            <SkySwitch night={night} onToggle={() => setNight(!night)} />
          </div>
        </header>
        <SiteMenu
          open={menu}
          onClose={() => setMenu(false)}
          links={menuLinks}
          toggleRef={menuButton}
          asset={asset}
          footer={
            <>
              <a href={`mailto:${GENERAL_EMAIL}`}>{GENERAL_EMAIL}</a>
              <span>Habu, Ringlet · Cameron Highlands</span>
              <button
                type="button"
                onClick={() => {
                  setMenu(false);
                  openEnquiry();
                }}
              >
                Visitor enquiries <ArrowUpRight size={16} />
              </button>
            </>
          }
        />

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
                  <div className="sky hero-clouds" aria-hidden="true">
                    {(
                      [
                        ["c1", cloudFar, "cloud-b", 0.5],
                        ["c2", cloudNear, "cloud-d", 1.4],
                        ["c3", cloudMid, "cloud-c", 0.9],
                      ] as const
                    ).map(([c, x, img, d]) => (
                      <div
                        key={c}
                        className={`cloud-wrap ${c}`}
                        data-depth=""
                        style={{ "--d": d } as React.CSSProperties}
                      >
                        <motion.img
                          className="sky-cloud-img"
                          src={asset(`clouds/${img}.webp`)}
                          alt=""
                          style={parallax ? { x } : undefined}
                        />
                      </div>
                    ))}
                  </div>
                  <div
                    className="landscape has-photo"
                    aria-hidden="true"
                    data-depth=""
                    style={{ "--d": 0.6 } as React.CSSProperties}
                  >
                    <motion.div
                      className="mountains"
                      style={parallax ? { y: midY } : undefined}
                    >
                      {(["day", "night"] as const).map((t) => (
                        <img
                          key={t}
                          className={`mtn mtn-${t}`}
                          src={asset(`hero-mountains-${t}.webp`)}
                          srcSet={`${asset(`hero-mountains-${t}-820.webp`)} 820w, ${asset(`hero-mountains-${t}.webp`)} 1493w`}
                          sizes="(max-width: 700px) 820px, 104vw"
                          alt=""
                          width="1493"
                          height="640"
                          decoding="async"
                        />
                      ))}
                      <span className="mtn-mist" />
                    </motion.div>
                  </div>
                  <div className="hero-curtain" aria-hidden="true">
                    <motion.img
                      className="curtain curtain-l"
                      src={asset("clouds/cloud-a.webp")}
                      alt=""
                      initial={reduce ? false : { x: "18%", opacity: 1 }}
                      animate={{ x: "-58%", opacity: 0 }}
                      transition={{
                        duration: 1.1,
                        delay: 0.3,
                        ease: [0.65, 0, 0.35, 1],
                      }}
                    />
                    <motion.img
                      className="curtain curtain-r"
                      src={asset("clouds/cloud-b.webp")}
                      alt=""
                      initial={reduce ? false : { x: "-18%", opacity: 1 }}
                      animate={{ x: "58%", opacity: 0 }}
                      transition={{
                        duration: 1.1,
                        delay: 0.3,
                        ease: [0.65, 0, 0.35, 1],
                      }}
                    />
                  </div>

                  <div className="opening-inner">
                    <div className="hero-head">
                      <motion.img
                        className="opening-logo"
                        src={asset("moonlight-logo.png")}
                        alt="Moon Light Garden by ArtVo"
                        width="700"
                        height="316"
                        initial={
                          reduce ? false : { opacity: 0, scale: 0.86, y: 10 }
                        }
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{
                          duration: 0.8,
                          delay: 0.45,
                          ease: EASE_OUT,
                        }}
                      />
                      <h1 id="hero-title" tabIndex={-1} data-page-title="">
                        <span className="line">
                          <motion.span {...lineUp(0)}>
                            Three Ways to
                          </motion.span>
                        </span>{" "}
                        <span className="line">
                          <motion.span className="hl-glow" {...lineUp(1)}>
                            Find Your Wonder.
                          </motion.span>
                        </span>
                      </h1>
                      <motion.p
                        className="opening-lede"
                        initial={reduce ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 1.15 }}
                      >
                        Step into art. Wander through daydreams. Follow the
                        glow.
                      </motion.p>
                    </div>

                    <div
                      className="portals"
                      data-depth=""
                      style={{ "--d": -0.35 } as React.CSSProperties}
                    >
                      <Portal
                        kind="gallery"
                        index={0}
                        image={asset("museum.jpg")}
                        label="Concept artwork"
                        title="ArtVo Gallery"
                        tagline="Step into the picture."
                        icon={<ArrowRight size={22} />}
                        href={hashFor("discover", "artvo-gallery")}
                        onActivate={() => {
                          instantNav.current = true;
                          nav("discover", "artvo-gallery");
                        }}
                      />
                      <Portal
                        kind="day"
                        index={1}
                        image={asset("garden-day.webp")}
                        label="Site photo"
                        title={
                          <>
                            Garden <span>by Day</span>
                          </>
                        }
                        tagline="A colourful world of little discoveries."
                        icon={<Sun size={22} />}
                        onActivate={() => {
                          instantNav.current = true;
                          chooseTheme(false);
                        }}
                      />
                      <Portal
                        kind="night"
                        index={2}
                        image={asset("rainbow-night.webp")}
                        label="Lighting concept"
                        title={
                          <>
                            Garden <span>by Night</span>
                          </>
                        }
                        tagline="Watch your imagination glow."
                        icon={<Moon size={22} />}
                        onActivate={() => {
                          instantNav.current = true;
                          chooseTheme(true);
                        }}
                      />
                      <Mascot />
                    </div>

                    <motion.div
                      className="opening-actions"
                      initial={reduce ? false : { opacity: 0, y: 18 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.6, delay: 1.8, ease: EASE_OUT }}
                    >
                      <CompassButton
                        href="#/welcome"
                        onClick={(e) => {
                          e.preventDefault();
                          scrollToId("welcome");
                        }}
                      >
                        Continue Exploring
                      </CompassButton>
                      {ticketButton("button-lg")}
                      <ShopSign {...navProps("business")}>
                        Business Opportunities
                      </ShopSign>
                    </motion.div>
                  </div>
                  <div
                    className="hero-foreground"
                    aria-hidden="true"
                    data-depth=""
                    style={{ "--d": 1.6 } as React.CSSProperties}
                  >
                    <HeroFoliage side="left" />
                    <HeroFoliage side="right" />
                  </div>
                </section>

                {/* ================= 2 · Welcome scene ================= */}
                <section className="welcome" aria-labelledby="welcome-title">
                  <CloudPassage
                    asset={asset}
                    paused={motionPaused}
                    guide={
                      <>
                        <img
                          src={asset("astrobani-wonder-cut.webp")}
                          alt=""
                          width="563"
                          height="749"
                        />
                        <span className="guide-say" aria-hidden="true">
                          Dal-Bit! This way…
                        </span>
                      </>
                    }
                  >
                    <div className="welcome-copy">
                      <span className="eyebrow">
                        Welcome to Moonlight Garden
                      </span>
                      <h2 id="welcome-title" tabIndex={-1} data-focus-target>
                        Some places you visit.{" "}
                        <span className="hl-swash">
                          This one, you step into.
                        </span>
                      </h2>
                      <p className="lede">
                        ArtVo Cameron is a hillside world of immersive art,
                        larger-than-life garden landmarks and photo discoveries
                        in the cool green heights of Cameron Highlands.
                      </p>
                    </div>
                  </CloudPassage>
                  <WelcomeScene />
                </section>

                {/* ================= 3 · A day of discovery ================= */}
                <section
                  className="memories-section"
                  id="memories"
                  aria-labelledby="memories-title"
                >
                  <div className="container">
                    <SectionTitle
                      id="memories-title"
                      eyebrow="A day of discovery"
                      lede="Sunny terraces, glowing arches and a very big teddy. Tap a photograph to take a closer look."
                    >
                      Little Moments,{" "}
                      <span className="hl-swash">Magical Memories.</span>
                    </SectionTitle>
                  </div>
                  <Memories
                    items={memories}
                    sticker={asset("astrobani-love-cut.webp")}
                  />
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
                    <div className="lm-intro">
                      <SectionTitle
                        id="highlights-title"
                        eyebrow="Around every corner, a little wonder"
                        lede="Five landmarks to start with: a golden moon, a maze of light, a pink whale, a rainbow and a very big teddy."
                      >
                        Say Hello to the Extraordinary.
                      </SectionTitle>
                      <a
                        className="lm-skip"
                        href="#/all-discoveries"
                        onClick={(e) => {
                          e.preventDefault();
                          scrollToId("all-discoveries");
                        }}
                      >
                        Skip to all 21 discoveries <ArrowDown size={17} />
                      </a>
                    </div>
                  </div>
                  <Landmarks
                    items={["moon", "maze", "whale", "rainbow", "bear"].map(
                      find,
                    )}
                    art={night ? nightArt : dayArt}
                    paused={motionPaused}
                    saved={saved}
                    onSave={toggle}
                    onOpen={(a) => setModal(a)}
                  />
                  <div
                    className="container all-discoveries"
                    id="all-discoveries"
                  >
                    <div className="all-head">
                      <h3 tabIndex={-1} data-focus-target>
                        Twenty-one discoveries in all.
                      </h3>
                      <p>Drag, swipe or tap a card to meet the next one.</p>
                    </div>
                    <motion.div
                      className="highlight-coverflow"
                      variants={rise}
                      {...onView}
                    >
                      <CoverflowCarousel
                        label="Discoveries in the garden"
                        slides={attractions.map((a) => ({
                          src: night ? nightArt(a) : dayArt(a),
                          alt: `${a.name}${night ? " after dark" : ""}`,
                          title: a.name,
                        }))}
                        cardWidth="clamp(180px, 26vw, 330px)"
                        cardClassName="highlight-card"
                        showNavigation
                        instant={!!reduce || motionPaused}
                        onSelect={setFeatured}
                        onActivate={(i) => setModal(attractions[i])}
                      />
                      <div className="highlight-caption" aria-live="polite">
                        <span className="eyebrow">
                          No. {attractions[featured].number} ·{" "}
                          {attractions[featured].kicker.toLowerCase()}
                        </span>
                        <h3>{attractions[featured].name}</h3>
                        <p>{attractions[featured].description}</p>
                        <button
                          type="button"
                          className="card-cta"
                          onClick={() => setModal(attractions[featured])}
                        >
                          Discover the story
                          <span className="sr-only">
                            {" "}
                            of {attractions[featured].name}
                          </span>
                          <ArrowRight size={17} />
                        </button>
                      </div>
                    </motion.div>
                    <div className="highlights-cta">
                      <DiscoverLink as="a" {...navProps("discover")}>
                        Explore All 21 Discoveries
                      </DiscoverLink>
                    </div>
                  </div>
                </section>

                {/* ================= Home · Map reveal ================= */}
                <section
                  className="map-teaser"
                  id="map-teaser"
                  aria-labelledby="teaser-title"
                >
                  <div className="container">
                    <SectionTitle
                      id="teaser-title"
                      eyebrow="Let curiosity be your compass"
                      lede="Every landmark has its own place in the garden. Step back and see how the whole world fits together."
                    >
                      A Garden Worth Getting Lost In.
                    </SectionTitle>
                    <MapTeaser
                      img={asset(night ? "map-night.webp" : "map-day.webp")}
                      focus={(() => {
                        const m = find("moon");
                        return night
                          ? { x: m.nx, y: m.ny }
                          : { x: m.x, y: m.y };
                      })()}
                      paused={motionPaused}
                      pins={["moon", "maze", "whale", "rainbow", "bear"].map(
                        (id) => {
                          const a = find(id);
                          return {
                            n: a.number,
                            name: a.name,
                            x: night ? a.nx : a.x,
                            y: night ? a.ny : a.y,
                          };
                        },
                      )}
                    >
                      <MapButton {...navProps("map")}>
                        Explore the map
                      </MapButton>
                    </MapTeaser>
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
                    <div className="counter">
                      <div className="counter-awning" aria-hidden="true" />
                      <p className="counter-sign" aria-hidden="true">
                        Garden information
                      </p>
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
                              night
                                ? "storybook-night.webp"
                                : "garden-day.webp",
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
                      <div className="counter-top" aria-hidden="true" />
                    </div>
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
                                <SaveStar
                                  saved={saved.includes(a.id)}
                                  onToggle={() => toggle(a.id)}
                                >
                                  {saved.includes(a.id) ? "Saved" : "Save"}
                                  <span className="sr-only">
                                    {" "}
                                    {a.name} to my journey
                                  </span>
                                </SaveStar>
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
                              <SaveStar
                                className="save-attraction"
                                label={`${saved.includes(a.id) ? "Remove" : "Save"} ${a.name}`}
                                saved={saved.includes(a.id)}
                                onToggle={() => toggle(a.id)}
                              />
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
                    <div
                      className="map-art"
                      ref={mapArt}
                      onPointerDown={(e) => {
                        if (e.pointerType !== "touch") return;
                        const p = pinch.current;
                        p.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
                        if (p.pts.size === 2) {
                          const [a, b] = [...p.pts.values()];
                          p.d0 = Math.hypot(a.x - b.x, a.y - b.y);
                          p.z0 = zoom;
                          setPinching(true);
                        }
                      }}
                      onPointerMove={(e) => {
                        const p = pinch.current;
                        if (!p.pts.has(e.pointerId)) return;
                        p.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
                        if (p.pts.size !== 2 || !p.d0) return;
                        const [a, b] = [...p.pts.values()];
                        const d = Math.hypot(a.x - b.x, a.y - b.y);
                        setZoom(clamp((p.z0 * d) / p.d0, 1, 2.4));
                      }}
                      onPointerUp={(e) => {
                        pinch.current.pts.delete(e.pointerId);
                        if (pinch.current.pts.size < 2) {
                          pinch.current.d0 = 0;
                          setPinching(false);
                          setZoom((z) => (z < 1.08 ? 1 : z));
                        }
                      }}
                      onPointerCancel={(e) => {
                        pinch.current.pts.delete(e.pointerId);
                        pinch.current.d0 = 0;
                        setPinching(false);
                      }}
                    >
                      <div
                        className={`map-canvas ${pinching ? "is-pinching" : ""}`}
                        style={{
                          transform: `translate(${tx}%, ${ty}%) scale(${zoom})`,
                        }}
                      >
                        <svg
                          className="map-route-path"
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                        >
                          <path
                            pathLength={1}
                            d={[...attractions]
                              .sort((a, b) => a.number - b.number)
                              .map(
                                (a, i) =>
                                  `${i ? "L" : "M"}${night ? a.nx : a.x} ${night ? a.ny : a.y}`,
                              )
                              .join("")}
                          />
                        </svg>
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
                        {typeof document !== "undefined" &&
                          document.fullscreenEnabled && (
                            <button
                              className="icon-button"
                              aria-label={
                                mapFull
                                  ? "Exit full-screen map"
                                  : "View the map full screen"
                              }
                              onClick={() =>
                                mapFull
                                  ? document.exitFullscreen()
                                  : mapArt.current
                                      ?.requestFullscreen()
                                      .catch(() => {})
                              }
                            >
                              {mapFull ? (
                                <Minimize size={17} />
                              ) : (
                                <Expand size={17} />
                              )}
                            </button>
                          )}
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
                      <span className="sheet-handle" aria-hidden="true" />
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
                            <div className="map-detail-actions">
                              <DiscoverLink
                                onClick={() => setModal(selected)}
                                srExtra={`about ${selected.name}`}
                              >
                                Discover more
                              </DiscoverLink>
                              <SaveStar
                                saved={saved.includes(selected.id)}
                                onToggle={() => toggle(selected.id)}
                                label={`${saved.includes(selected.id) ? "Remove" : "Save"} ${selected.name}`}
                              />
                            </div>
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

                  <div className="market-head">
                    <SectionTitle
                      id="market-title"
                      eyebrow="The garden marketplace"
                      lede="Three kinds of space, each with its own little shopfront. Knock on a door to tell us what you have in mind."
                    >
                      Bring Your Brand Into Our World.
                    </SectionTitle>
                  </div>
                  <motion.ul
                    className="opportunities market-street"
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
                        <span className="shop-awning" aria-hidden="true" />
                        <span className="shop-board">
                          <h3>{o.t}</h3>
                        </span>
                        <span className="shop-front">
                          <span className="shop-window">
                            <span className="shop-icon" aria-hidden="true">
                              {o.icon}
                            </span>
                            <p>{o.d}</p>
                          </span>
                          <button
                            className="opp-link shop-door"
                            onClick={() => openBusiness(o.t)}
                          >
                            <span className="door-panel" aria-hidden="true" />
                            <span className="door-label">
                              Enquire{" "}
                              <span className="sr-only">about {o.t}</span>
                              <ArrowRight size={17} />
                            </span>
                          </button>
                        </span>
                        <span className="shop-lamp" aria-hidden="true" />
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
                                  <Envelope /> Prepare my business enquiry
                                </button>
                                <small>
                                  Nothing is sent automatically or stored on a
                                  server.
                                </small>
                              </form>
                            ) : (
                              <div className="enquiry-preview business-preview">
                                <p className="draft-status" role="status">
                                  <Envelope sealed /> Your enquiry is prepared —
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
          </div>
        </main>

        <footer className="site-footer">
          <div className="footer-scene" aria-labelledby="goodbye-title">
            <div className="fs-sky" aria-hidden="true">
              <span className="fs-moon" />
              {Array.from({ length: 14 }, (_, i) => (
                <i
                  key={i}
                  className="firefly"
                  style={
                    {
                      left: `${(i * 37) % 100}%`,
                      top: `${38 + ((i * 23) % 50)}%`,
                      animationDelay: `${-(i * 0.9) % 6}s`,
                      "--fx": `${((i * 13) % 30) - 15}px`,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
            <svg
              className="fs-ridge fs-far"
              viewBox="0 0 1440 260"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M0 150 120 70l110 60 140-96 130 88 120-54 150 84 140-110 150 98 120-46 160 76V260H0Z" />
            </svg>
            <svg
              className="fs-ridge fs-near"
              viewBox="0 0 1440 260"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M0 190c90-30 180-50 280-26s170 40 260 8 200-60 330-24 190 46 300 14 170-34 270-10V260H0Z" />
            </svg>
            <svg
              className="fs-forest"
              viewBox="0 0 1440 200"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {Array.from({ length: 36 }, (_, i) => {
                const x = i * 41 + ((i * 17) % 23);
                const h = 70 + ((i * 53) % 80);
                return (
                  <path
                    key={i}
                    d={`M${x} 200V${200 - h * 0.2}l-${h * 0.22} 0 ${h * 0.2}-${h * 0.42}-${h * 0.13} 0 ${h * 0.13}-${h * 0.34}-${h * 0.08} 0L${x} ${200 - h}l${h * 0.13} ${h * 0.24}-${h * 0.08} 0 ${h * 0.13} ${h * 0.34}-${h * 0.13} 0 ${h * 0.2} ${h * 0.42}-${h * 0.22} 0V200Z`}
                  />
                );
              })}
            </svg>
            <div className="fs-content">
              <img
                className="fs-logo"
                src={asset("moonlight-logo.png")}
                alt=""
                width="700"
                height="316"
                loading="lazy"
              />
              <h2 id="goodbye-title" className="fs-title">
                <span>Come curious.</span>{" "}
                <span className="hl-glow">Leave a little enchanted.</span>
              </h2>
              <div className="fs-actions">
                {ticketButton("button-lg")}
                {page !== "home" && (
                  <DiscoverLink as="a" {...navProps(NEXT[page][0])}>
                    {`Next: ${NEXT[page][1]}`}
                  </DiscoverLink>
                )}
              </div>
            </div>
            <img
              className="fs-astrobani"
              src={asset("astrobani-hello-cut.webp")}
              alt=""
              width="528"
              height="794"
              loading="lazy"
            />
            <button
              type="button"
              className={`shooting-star ${launch ? "is-launching" : ""}`}
              aria-label="Back to the top"
              onClick={() => {
                setLaunch(true);
                setTimeout(() => setLaunch(false), 1100);
                const smooth = !reduce && !motionPaused;
                if (!scrollParkToY(0, smooth))
                  window.scrollTo({
                    top: 0,
                    behavior: smooth ? "smooth" : "auto",
                  });
                setTimeout(
                  () =>
                    document
                      .querySelector<HTMLElement>("[data-page-title]")
                      ?.focus({ preventScroll: true }),
                  smooth ? 1000 : 0,
                );
              }}
            >
              <svg viewBox="0 0 60 60" aria-hidden="true">
                <path className="ss-trail" d="M8 52 38 22" />
                <path
                  className="ss-star"
                  d="M42 8l3.6 8 8.4.9-6.3 5.7 1.8 8.3L42 26.6 34.5 31l1.8-8.3-6.3-5.7 8.4-.9Z"
                />
              </svg>
              <span>Back to the top</span>
            </button>
          </div>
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

        <Guide
          face={asset("astrobani-hello-cut.webp")}
          say={guideSay}
          hidden={menu || modal !== null}
          waitForScroll={page === "home"}
          actions={[
            {
              key: "discover",
              label: "Explore attractions",
              icon: <Sparkles size={18} />,
              run: () => nav("discover"),
            },
            {
              key: "map",
              label: "Open the garden map",
              icon: <MapPin size={18} />,
              run: () => nav("map"),
            },
            {
              key: "tickets",
              label: "Buy tickets",
              icon: <Ticket size={18} />,
              run: () =>
                TICKET_URL
                  ? window.open(TICKET_URL, "_blank")
                  : setModal("tickets"),
            },
            {
              key: "business",
              label: "Business enquiries",
              icon: <Store size={18} />,
              run: () => openBusiness(),
            },
            {
              key: "contact",
              label: "Contact us",
              icon: <Mail size={18} />,
              run: () => openEnquiry(),
            },
          ]}
        />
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
                <SaveStar
                  className="dialog-save"
                  saved={saved.includes(modal.id)}
                  onToggle={() => toggle(modal.id)}
                >
                  {saved.includes(modal.id)
                    ? "Saved to your journey"
                    : "Add to my journey"}
                </SaveStar>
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
                    <Envelope /> Prepare my enquiry
                  </button>
                  <small>
                    Nothing is sent automatically or stored on a server.
                  </small>
                </form>
              ) : (
                <div className="enquiry-preview">
                  <p className="draft-status" role="status">
                    <Envelope sealed /> Your draft is ready — it has not been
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
