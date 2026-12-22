import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  Bookmark,
  Check,
  Compass,
  Copy,
  ExternalLink,
  Heart,
  Leaf,
  Mail,
  MapPin,
  Menu,
  Mountain,
  Navigation,
  Plus,
  Route,
  Smile,
  Sparkles,
  Sun,
  Tent,
  Ticket,
  Trees,
  Utensils,
  X,
} from "lucide-react";
import { attractions, categories, faqs, trails } from "./data";
import type { Attraction, Category } from "./data";

type DialogState =
  { type: "attraction"; attraction: Attraction } | { type: "enquiry" } | null;
const findAttraction = (id: string) =>
  attractions.find((item) => item.id === id)!;

function getSaved(): string[] {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem("starvalley-saved") || "[]",
    );
    return Array.isArray(saved)
      ? saved.filter(
          (id): id is string =>
            typeof id === "string" && attractions.some((a) => a.id === id),
        )
      : [];
  } catch {
    return [];
  }
}

function Brand({ footer = false }: { footer?: boolean }) {
  return (
    <a
      className={`brand ${footer ? "brand-footer" : ""}`}
      href="#home"
      aria-label="Starvalley home"
    >
      <span className="brand-name">
        starvalley
        <span className="brand-star" aria-hidden="true">
          ✦
        </span>
      </span>
      <span className="brand-description">
        AMUSEMENT PARK · CAMERON HIGHLANDS
      </span>
    </a>
  );
}

function Balloon({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={`balloon-doodle ${className}`}
      viewBox="0 0 92 130"
      fill="none"
    >
      <path
        d="M46 5C12 5-3 30 8 58c6 16 23 31 29 47h18c6-16 23-31 29-47C95 30 80 5 46 5Z"
        fill="#F47B38"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <path
        d="M46 5C23 21 23 58 41 105M46 5c23 16 23 53 5 100"
        stroke="#FFD34E"
        strokeWidth="12"
      />
      <path
        d="m37 105 3 12h12l3-12M38 118h16v9H38z"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <path d="M8 49h76" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function Wave({
  fill = "var(--cream)",
  className = "",
}: {
  fill?: string;
  className?: string;
}) {
  return (
    <svg
      className={`section-wave ${className}`}
      viewBox="0 0 1440 70"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M0 42C170 88 301 0 509 24c201 24 245 60 462 27s318-38 469-9v28H0Z"
        fill={fill}
      />
    </svg>
  );
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [category, setCategory] = useState<Category>("All experiences");
  const [saved, setSaved] = useState<string[]>(getSaved);
  const [trail, setTrail] = useState<(typeof trails)[number]>(trails[0]);
  const [routeSaved, setRouteSaved] = useState(false);
  const [mapSelection, setMapSelection] = useState("slide");
  const [showLabels, setShowLabels] = useState(false);
  const [dialogState, setDialogState] = useState<DialogState>(null);
  const [enquiryDraft, setEnquiryDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const lastFocused = useRef<HTMLElement | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const base = import.meta.env.BASE_URL;

  useEffect(() => {
    try {
      localStorage.setItem("starvalley-saved", JSON.stringify(saved));
    } catch {
      /* Browsing without storage still works. */
    }
  }, [saved]);

  useEffect(() => {
    if (dialogState && dialog.current) {
      lastFocused.current = document.activeElement as HTMLElement;
      dialog.current.showModal();
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [dialogState]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
      clearTimeout(toastTimer.current);
    };
  }, []);

  function notify(message: string) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4000);
  }
  function toggleSaved(id: string) {
    const exists = saved.includes(id);
    setSaved((previous) =>
      exists ? previous.filter((item) => item !== id) : [...previous, id],
    );
    setRouteSaved(false);
    notify(
      exists ? "Removed from your adventure." : "Added to your adventure!",
    );
  }
  function closeDialog() {
    dialog.current?.close();
    setDialogState(null);
    setEnquiryDraft("");
    setCopied(false);
    lastFocused.current?.focus();
  }
  function prepareEnquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const selected = saved.map((id) => findAttraction(id).name).join(", ");
    setEnquiryDraft(
      `Hello Armani Cameron team,\n\nI’d like the latest information about Starvalley Amusement Park.\n\nName: ${data.get("name")}\nEmail: ${data.get("email")}\nInterested in: ${data.get("interest")}${selected ? `\nMy saved attractions: ${selected}` : ""}\n\n${data.get("message")}\n\nPlease share the confirmed opening date, attraction availability and current prices. Thank you!`,
    );
  }
  const activeMapAttraction = findAttraction(mapSelection);
  const visibleAttractions = attractions.filter(
    (a) => category === "All experiences" || a.category === category,
  );
  const navLinks = [
    { href: "#attractions", label: "The fun stuff" },
    { href: "#park-map", label: "Explore the park" },
    { href: "#stay-dine", label: "Stay & dine" },
    { href: "#visit", label: "Plan your visit" },
  ];

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="announcement">
        <span>
          <Sun size={14} /> A little altitude. A lot of adventure.
        </span>
        <span className="announcement-location">
          <MapPin size={13} /> Cameron Highlands, Malaysia
        </span>
      </div>
      <header className="site-header">
        <div className="nav-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Main navigation">
            {navLinks.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>
          <a className="button button-green nav-ticket" href="#tickets">
            <Ticket size={17} /> Tickets & packages <ArrowUpRight size={16} />
          </a>
          <button
            className="menu-toggle icon-button"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
        {menuOpen && (
          <nav
            id="mobile-nav"
            className="mobile-nav"
            aria-label="Mobile navigation"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
                <ArrowUpRight size={18} />
              </a>
            ))}
            <a href="#tickets" onClick={() => setMenuOpen(false)}>
              Tickets & packages
              <Ticket size={18} />
            </a>
          </nav>
        )}
      </header>

      <main id="main">
        <section id="home" className="hero" aria-labelledby="hero-title">
          <picture className="hero-picture">
            <source
              media="(max-width: 600px)"
              srcSet={`${base}images/park-mobile.webp`}
            />
            <img
              src={`${base}images/park-hero.webp`}
              alt="Concept rendering of colourful slides, hot-air balloons, play areas and glamping nestled in a forested mountain valley"
              fetchPriority="high"
              width="1536"
              height="1025"
            />
          </picture>
          <div className="hero-shade" />
          <div className="hero-content container">
            <span className="eyebrow hero-eyebrow">
              <span className="tiny-star">✦</span> A MOUNTAIN FULL OF ADVENTURES
            </span>
            <h1 id="hero-title">
              Big thrills.
              <br />
              Cool mountain
              <br />
              <span className="hero-air">
                air.
                <svg viewBox="0 0 150 17" aria-hidden="true">
                  <path d="M4 11c39-12 79-12 140-5M17 15c45-7 77-5 113-5" />
                </svg>
              </span>
            </h1>
            <p>
              More colour. More play. More “one more go.”
              <br />
              Your next happy place is up in the highlands.
            </p>
            <a className="button button-orange" href="#attractions">
              Let’s find your adventure{" "}
              <span className="button-circle">
                <ArrowUpRight size={20} />
              </span>
            </a>
            <div className="hero-note">
              <Trees size={16} /> Forest views. Family fun. A breath of fresh
              air.
            </div>
          </div>
          <a
            className="hero-sticker"
            href="#trail"
            aria-label="Find your happy trail"
          >
            <span>LESS SCROLLING</span>
            <Smile size={43} strokeWidth={1.6} />
            <strong>More wheeee!</strong>
            <span>FIND YOUR HAPPY TRAIL ↗</span>
          </a>
          <span className="hero-caption">
            Park concept artwork · Experiences subject to confirmation
          </span>
          <a className="scroll-cue" href="#welcome" aria-label="Discover more">
            <ArrowDown size={19} />
          </a>
          <Wave />
        </section>

        <section
          id="welcome"
          className="welcome container"
          aria-label="Welcome to Starvalley"
        >
          <div className="welcome-intro">
            <span className="eyebrow">TAKE THE SCENIC ROUTE TO HAPPY</span>
            <h2>
              A little escape.
              <br />A <span>big</span> adventure.
            </h2>
          </div>
          <p>
            Tucked into the green hills of Cameron Highlands, a colourful world
            of play is taking shape. Come for the adventure. Stay for the
            moments in between.
          </p>
          <div className="welcome-sketch" aria-hidden="true">
            <Balloon />
            <span>
              Meet you
              <br />
              up here!
            </span>
            <svg viewBox="0 0 100 40">
              <path d="M8 8c38 48 81 8 60 3-17-3-10 33 22 23m-10-7 11 7-11 2" />
            </svg>
          </div>
        </section>

        <div className="ribbon-window" aria-hidden="true">
          <div className="fun-ribbon">
            <div>
              SLIDE <span>✳</span> SOAR <span>✳</span> BOUNCE <span>✳</span>{" "}
              EXPLORE <span>✳</span> REPEAT <span>✳</span> SLIDE <span>✳</span>{" "}
              SOAR <span>✳</span> BOUNCE <span>✳</span> EXPLORE <span>✳</span>
            </div>
          </div>
        </div>

        <section
          id="attractions"
          className="attractions-section section-space container"
          aria-labelledby="attractions-title"
        >
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                <Sparkles size={15} /> THE FUN STARTS HERE
              </span>
              <h2 id="attractions-title">
                Pick your kind
                <br />
                of <span className="serif-play">happy.</span>
              </h2>
            </div>
            <div className="section-aside">
              <p>
                Big adventures for the thrill seekers.
                <br />
                Little discoveries for the daydreamers.
                <br />A whole mountain of possibilities.
              </p>
              <span className="handwritten">
                Go on. Pick your favourite. <ArrowDown size={22} />
              </span>
            </div>
          </div>
          <div
            className="filter-bar"
            role="group"
            aria-label="Filter attractions"
          >
            {categories.map((item) => (
              <button
                key={item}
                className={`filter-chip ${category === item ? "active" : ""}`}
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
              >
                {item === "All experiences" && <Compass size={16} />}
                {item}
              </button>
            ))}
            <span className="filter-count" aria-live="polite">
              {visibleAttractions.length} experiences to explore
            </span>
          </div>
          <div className="attractions-grid">
            {visibleAttractions.map((attraction, index) => (
              <article
                key={attraction.id}
                className={`attraction-card ${attraction.color} ${index === 0 && category === "All experiences" ? "feature-card" : ""}`}
              >
                <button
                  className="attraction-image-button"
                  aria-label={`Discover ${attraction.name}`}
                  onClick={() =>
                    setDialogState({ type: "attraction", attraction })
                  }
                >
                  <span
                    className={`park-crop ${attraction.imageClass}`}
                    role="img"
                    aria-label={`${attraction.name} area in the park concept artwork`}
                  />
                  <span className="image-concept">CONCEPT PREVIEW</span>
                  {attraction.id === "slide" && (
                    <span className="ride-badge">
                      100
                      <span>
                        METRES OF
                        <br />
                        WHEEEE!
                      </span>
                    </span>
                  )}
                </button>
                <button
                  className={`save-attraction icon-button ${saved.includes(attraction.id) ? "is-saved" : ""}`}
                  aria-label={`${saved.includes(attraction.id) ? "Remove" : "Save"} ${attraction.name}`}
                  aria-pressed={saved.includes(attraction.id)}
                  onClick={() => toggleSaved(attraction.id)}
                >
                  <Bookmark
                    size={19}
                    fill={
                      saved.includes(attraction.id) ? "currentColor" : "none"
                    }
                  />
                </button>
                <div className="attraction-copy">
                  <span className="card-kicker">{attraction.kicker}</span>
                  <h3>
                    <button
                      onClick={() =>
                        setDialogState({ type: "attraction", attraction })
                      }
                    >
                      {attraction.name}
                      <ArrowUpRight size={25} />
                    </button>
                  </h3>
                  <p>{attraction.description}</p>
                </div>
              </article>
            ))}
          </div>
          <p className="section-footnote">
            <Sun size={15} /> A peek at what’s planned. Attraction availability
            and requirements are to be confirmed.
          </p>
        </section>

        <section
          id="trail"
          className="trail-section section-space"
          aria-labelledby="trail-title"
        >
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">
                  <Route size={15} /> YOUR DAY, YOUR WAY
                </span>
                <h2 id="trail-title">
                  Follow your
                  <br />
                  <span className="serif-play">happy trail.</span>
                </h2>
              </div>
              <p className="trail-intro">
                No two adventures have to be the same.
                <br />
                Tell us your mood. We’ll find your fun.
              </p>
            </div>
            <div className="trail-layout">
              <div className="trail-controls">
                <div
                  className="trail-options"
                  role="group"
                  aria-label="Choose your adventure style"
                >
                  {trails.map((option) => (
                    <button
                      key={option.id}
                      className={`trail-option ${trail.id === option.id ? "selected" : ""}`}
                      aria-pressed={trail.id === option.id}
                      onClick={() => {
                        setTrail(option);
                        setRouteSaved(false);
                      }}
                    >
                      {option.icon === "spark" ? (
                        <Sparkles size={22} />
                      ) : option.icon === "smile" ? (
                        <Smile size={22} />
                      ) : (
                        <Leaf size={22} />
                      )}
                      <span>{option.label}</span>
                      <ArrowUpRight size={20} />
                    </button>
                  ))}
                </div>
                <p className="trail-hint">
                  A little inspiration, not a timed itinerary.
                  <br />
                  Check attraction availability before visiting.
                </p>
                {saved.length > 0 && (
                  <div className="saved-summary">
                    <Bookmark size={17} />
                    <span>
                      {saved.length}{" "}
                      {saved.length === 1 ? "experience" : "experiences"} in
                      your adventure
                    </span>
                    <button
                      onClick={() => {
                        setSaved([]);
                        setRouteSaved(false);
                        notify("Your saved adventure has been cleared.");
                      }}
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>
              <div className="trail-postcard">
                <div className="postcard-top">
                  <span>THE STARVALLEY FIELD NOTES</span>
                  <Compass size={23} />
                </div>
                <div className="postcard-body">
                  <div className="trail-illustration" aria-hidden="true">
                    <svg viewBox="0 0 300 240" fill="none">
                      <path
                        d="M0 174 58 99l42 50 53-97 70 104 41-48 36 65v67H0Z"
                        fill="#d9e2c6"
                      />
                      <path
                        d="M0 208 48 162l43 24 59-65 64 60 44-25 42 40v44H0Z"
                        fill="#a3bb8e"
                      />
                      <path
                        d="M52 201c-30-63 126-17 158-71s-96-17-49-71"
                        stroke="#fff8e9"
                        strokeWidth="19"
                        strokeLinecap="round"
                      />
                      <path
                        d="M52 201c-30-63 126-17 158-71s-96-17-49-71"
                        stroke="#173e2d"
                        strokeWidth="2"
                        strokeDasharray="5 7"
                      />
                      <circle cx="161" cy="59" r="18" fill="#f47b38" />
                      <circle cx="211" cy="130" r="18" fill="#f47b38" />
                      <circle cx="52" cy="201" r="18" fill="#f47b38" />
                      <text
                        x="161"
                        y="65"
                        textAnchor="middle"
                        fill="#173e2d"
                        fontSize="18"
                        fontWeight="700"
                      >
                        1
                      </text>
                      <text
                        x="211"
                        y="136"
                        textAnchor="middle"
                        fill="#173e2d"
                        fontSize="18"
                        fontWeight="700"
                      >
                        2
                      </text>
                      <text
                        x="52"
                        y="207"
                        textAnchor="middle"
                        fill="#173e2d"
                        fontSize="18"
                        fontWeight="700"
                      >
                        3
                      </text>
                      <circle cx="49" cy="41" r="22" fill="#ffd34e" />
                    </svg>
                    <Balloon />
                  </div>
                  <div className="trail-route" key={trail.id}>
                    <span className="card-kicker">
                      YOUR SUGGESTED ADVENTURE
                    </span>
                    <h3>{trail.title}</h3>
                    <p>{trail.subtitle}</p>
                    <ol>
                      {trail.stops.map((id, index) => (
                        <li key={id}>
                          <span>{index + 1}</span>
                          <button
                            onClick={() =>
                              setDialogState({
                                type: "attraction",
                                attraction: findAttraction(id),
                              })
                            }
                          >
                            {findAttraction(id).name}
                            <ArrowUpRight size={15} />
                          </button>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
                <div className="postcard-bottom">
                  <span>
                    GOOD MEMORIES AHEAD <span aria-hidden="true">✦</span>
                  </span>
                  <button
                    className="text-button"
                    onClick={() => {
                      setSaved((previous) => [
                        ...new Set([...previous, ...trail.stops]),
                      ]);
                      setRouteSaved(true);
                      notify(
                        "Trail saved on this device. Let the daydreaming begin!",
                      );
                    }}
                  >
                    {routeSaved ? <Check size={16} /> : <Plus size={16} />}
                    {routeSaved ? "Trail saved" : "Save this trail"}
                  </button>
                </div>
              </div>
            </div>
          </div>
          <Wave />
        </section>

        <section
          id="park-map"
          className="map-section section-space container"
          aria-labelledby="map-title"
        >
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                <MapPin size={15} /> GET THE BIG PICTURE
              </span>
              <h2 id="map-title">
                A whole valley
                <br />
                of <span className="serif-play">“what’s next?”</span>
              </h2>
            </div>
            <p>
              Follow your curiosity.
              <br />
              Tap a marker and take a closer look.
            </p>
          </div>
          <div className="map-layout">
            <div className="map-art">
              <img
                src={`${base}images/${showLabels ? "park-overview" : "park-hero"}.webp`}
                width="1536"
                height="1025"
                loading="lazy"
                alt={
                  showLabels
                    ? "Original supplied concept overview with attraction labels"
                    : "Clean concept overview of the proposed forest amusement park"
                }
              />
              <button
                className="map-label-toggle"
                aria-pressed={showLabels}
                onClick={() => setShowLabels(!showLabels)}
              >
                <MapPin size={14} />
                {showLabels ? "Hide artwork labels" : "View original labels"}
              </button>
              {attractions.map((attraction, index) => (
                <button
                  key={attraction.id}
                  className={`map-pin ${mapSelection === attraction.id ? "selected" : ""}`}
                  style={{ left: `${attraction.x}%`, top: `${attraction.y}%` }}
                  aria-label={`Show ${attraction.name} on overview`}
                  aria-pressed={mapSelection === attraction.id}
                  onClick={() => setMapSelection(attraction.id)}
                >
                  {index + 1}
                </button>
              ))}
              <span className="map-art-caption">
                CONCEPT OVERVIEW · NOT A NAVIGATION MAP
              </span>
            </div>
            <aside className="map-sidebar">
              <span className="eyebrow">YOUR NEXT DISCOVERY</span>
              <div
                className={`map-detail-image park-crop ${activeMapAttraction.imageClass}`}
                role="img"
                aria-label={`${activeMapAttraction.name} concept detail`}
              />
              <h3>{activeMapAttraction.name}</h3>
              <p>{activeMapAttraction.description}</p>
              <button
                className="text-button"
                onClick={() =>
                  setDialogState({
                    type: "attraction",
                    attraction: activeMapAttraction,
                  })
                }
              >
                Take a closer look <ArrowUpRight size={18} />
              </button>
              <div
                className="map-list"
                role="group"
                aria-label="Park overview attractions"
              >
                {attractions.map((attraction, index) => (
                  <button
                    key={attraction.id}
                    className={mapSelection === attraction.id ? "active" : ""}
                    aria-pressed={mapSelection === attraction.id}
                    onClick={() => setMapSelection(attraction.id)}
                  >
                    <span>{index + 1}</span>
                    {attraction.name}
                    <ArrowUpRight size={15} />
                  </button>
                ))}
              </div>
            </aside>
          </div>
          <p className="section-footnote">
            Based on the supplied concept artwork. Layout, experiences and
            operational details may change.
          </p>
        </section>

        <section
          id="stay-dine"
          className="stay-section section-space"
          aria-labelledby="stay-title"
        >
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">
                  <Tent size={15} /> THERE’S NO NEED TO RUSH
                </span>
                <h2 id="stay-title">
                  A little more
                  <br />
                  <span className="serif-play">mountain time.</span>
                </h2>
              </div>
              <p>
                When your day deserves an encore.
                <br />
                Dream of a longer escape among the trees.
              </p>
            </div>
            <div className="stay-grid">
              <article className="stay-card glamping-card">
                <div
                  className="stay-image park-crop crop-glamping"
                  role="img"
                  aria-label="Premium glamping in the park concept"
                />
                <span className="image-concept">CONCEPT PREVIEW</span>
                <div className="stay-copy">
                  <Tent size={27} />
                  <span className="card-kicker">STAY A LITTLE LONGER</span>
                  <h3>
                    Wake up somewhere
                    <br />a little more wonderful.
                  </h3>
                  <p>
                    Explore the premium glamping concept, tucked into the green.
                  </p>
                  <button
                    className="text-button"
                    onClick={() => setDialogState({ type: "enquiry" })}
                  >
                    Enquire about glamping <ArrowUpRight size={18} />
                  </button>
                </div>
              </article>
              <div className="dining-stack">
                <article className="dining-card">
                  <div
                    className="dining-image park-crop crop-restaurant"
                    role="img"
                    aria-label="Mongolian camp restaurant concept"
                  />
                  <div>
                    <Utensils size={24} />
                    <h3>
                      Good food.
                      <br />
                      Great company.
                    </h3>
                    <p>
                      A Mongolian camp restaurant is part of the park concept.
                    </p>
                    <button
                      className="text-button"
                      onClick={() => setDialogState({ type: "enquiry" })}
                    >
                      Dining enquiries <ArrowUpRight size={17} />
                    </button>
                  </div>
                </article>
                <article className="rest-card">
                  <div>
                    <Sun size={26} />
                    <h3>Pause. Refuel. Repeat.</h3>
                    <p>
                      Sheltered dining and resting areas are shown in the
                      concept. Because a great day needs little breaks, too.
                    </p>
                  </div>
                  <Heart size={57} strokeWidth={1.2} />
                </article>
              </div>
            </div>
            <p className="section-footnote">
              Accommodation rates, menus, facilities and reservations are to be
              confirmed.
            </p>
          </div>
        </section>

        <section
          id="tickets"
          className="ticket-section section-space container"
          aria-labelledby="ticket-title"
        >
          <div className="giant-ticket">
            <div className="ticket-main">
              <span className="eyebrow">
                <Ticket size={16} /> YOUR NEXT HAPPY PLACE
              </span>
              <h2 id="ticket-title">
                Good times
                <br />
                are on the way<span>!</span>
              </h2>
              <p>
                Already imagining your day here?
                <br />
                Let’s get your adventure on the horizon.
              </p>
              <button
                className="button button-green"
                onClick={() => setDialogState({ type: "enquiry" })}
              >
                Enquire about your visit <ArrowUpRight size={19} />
              </button>
              <span className="ticket-disclaimer">
                Opening date and ticket details coming soon.
              </span>
            </div>
            <div className="ticket-stub">
              <span>ONE BIG DAY OF</span>
              <Smile size={86} strokeWidth={1.2} />
              <strong>happy.</strong>
              <div className="ticket-barcode" aria-hidden="true" />
              <span>CAMERON HIGHLANDS, MALAYSIA</span>
            </div>
          </div>
        </section>

        <section
          id="visit"
          className="visit-section section-space container"
          aria-labelledby="visit-title"
        >
          <div className="visit-intro">
            <span className="eyebrow">
              <Navigation size={15} /> BEFORE THE ADVENTURE
            </span>
            <h2 id="visit-title">
              A little planning.
              <br />A lot to look
              <br />
              <span className="serif-play">forward to.</span>
            </h2>
            <div className="location-note">
              <MapPin size={23} />
              <div>
                <strong>See you in the highlands.</strong>
                <p>
                  Armani Cameron Township
                  <br />
                  Habu, Ringlet · Cameron Highlands
                  <br />
                  Pahang, Malaysia
                </p>
                <a
                  className="text-button"
                  href="https://www.google.com/maps/search/?api=1&query=Armani+Cameron+Township+Habu+Ringlet"
                  target="_blank"
                  rel="noreferrer"
                >
                  Explore the area <ExternalLink size={15} />
                </a>
                <span className="location-caption">
                  Visitor entrance and parking to be confirmed.
                </span>
              </div>
            </div>
          </div>
          <div className="faq-list">
            {faqs.map((faq) => (
              <details key={faq.question}>
                <summary>
                  {faq.question}
                  <Plus size={21} />
                </summary>
                <p>{faq.answer}</p>
              </details>
            ))}
            <div className="faq-contact">
              <span>Something else on your mind?</span>
              <button
                className="text-button"
                onClick={() => setDialogState({ type: "enquiry" })}
              >
                Let’s talk <ArrowUpRight size={17} />
              </button>
            </div>
          </div>
        </section>

        <section
          className="closing-banner"
          aria-label="Plan your mountain adventure"
        >
          <div className="container">
            <Mountain size={46} strokeWidth={1.4} />
            <p>
              Fresh air. Full hearts.
              <br />
              <strong>See you up here.</strong>
            </p>
            <a className="button button-cream" href="#trail">
              Find your happy trail <ArrowUpRight size={18} />
            </a>
            <span className="closing-spark" aria-hidden="true">
              ✳
            </span>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-main">
            <div>
              <Brand footer />
              <p>
                A mountain full of adventures.
                <br />A day full of possibilities.
              </p>
            </div>
            <div className="footer-links">
              <span>COME ON IN</span>
              {navLinks.map((link) => (
                <a key={link.href} href={link.href}>
                  {link.label}
                </a>
              ))}
            </div>
            <div className="footer-contact">
              <span>LET’S MAKE A DAY OF IT</span>
              <button
                className="text-button"
                onClick={() => setDialogState({ type: "enquiry" })}
              >
                Get in touch <ArrowUpRight size={17} />
              </button>
              <a href="mailto:contact.armanicameron@gmail.com">
                Township enquiries <Mail size={15} />
              </a>
              <p>
                Habu, Cameron Highlands
                <br />
                Pahang, Malaysia
              </p>
            </div>
            <Balloon className="footer-balloon" />
          </div>
          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} Starvalley website concept.
            </span>
            <p>
              Working name · Concept artwork · Details subject to confirmation
            </p>
            <a
              href="https://armanicameron.com.my/leisure/"
              target="_blank"
              rel="noreferrer"
            >
              Township reference <ArrowUpRight size={13} />
            </a>
          </div>
        </div>
      </footer>

      <dialog
        ref={dialog}
        className={`detail-dialog ${dialogState?.type === "enquiry" ? "enquiry-dialog" : ""}`}
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
        onClick={(event) => {
          if (event.target === dialog.current) closeDialog();
        }}
        aria-labelledby="dialog-title"
      >
        <button
          className="dialog-close icon-button"
          aria-label="Close details"
          onClick={closeDialog}
        >
          <X size={22} />
        </button>
        {dialogState?.type === "attraction" && (
          <>
            <div
              className={`dialog-image park-crop ${dialogState.attraction.imageClass}`}
              role="img"
              aria-label={`${dialogState.attraction.name} in the concept rendering`}
            />
            <div className="dialog-copy">
              <span className="eyebrow">
                {dialogState.attraction.category} · CONCEPT PREVIEW
              </span>
              <h2 id="dialog-title">{dialogState.attraction.name}</h2>
              <p>{dialogState.attraction.detail}</p>
              <div className="detail-status">
                <Sun size={19} />
                <div>
                  <strong>Good to know before you go</strong>
                  <span>
                    Availability, prices and participation requirements to be
                    confirmed.
                  </span>
                </div>
              </div>
              <button
                className="button button-green"
                onClick={() => toggleSaved(dialogState.attraction.id)}
              >
                {saved.includes(dialogState.attraction.id) ? (
                  <Check size={17} />
                ) : (
                  <Bookmark size={17} />
                )}{" "}
                {saved.includes(dialogState.attraction.id)
                  ? "Saved to your adventure"
                  : "Add to my adventure"}
              </button>
            </div>
          </>
        )}
        {dialogState?.type === "enquiry" && (
          <div className="dialog-copy">
            <span className="eyebrow">
              <Mail size={15} /> LET THE DAYDREAMING BEGIN
            </span>
            <h2 id="dialog-title">
              Your next adventure
              <br />
              starts with a hello.
            </h2>
            <p>
              Prepare an enquiry for the Armani Cameron township team.
              Ticketing, opening and booking details are still to be confirmed.
            </p>
            {!enquiryDraft ? (
              <form className="enquiry-form" onSubmit={prepareEnquiry}>
                <div className="form-row">
                  <label>
                    Your name
                    <input
                      name="name"
                      autoComplete="name"
                      placeholder="Adventure starts with you"
                      required
                      maxLength={100}
                    />
                  </label>
                  <label>
                    Email address
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      required
                      maxLength={254}
                    />
                  </label>
                </div>
                <label>
                  What are you dreaming of?
                  <select name="interest" defaultValue="Park tickets & opening">
                    <option>Park tickets & opening</option>
                    <option>Family or group visit</option>
                    <option>Premium glamping</option>
                    <option>Dining</option>
                    <option>Accessibility & visitor facilities</option>
                  </select>
                </label>
                <label>
                  Anything you’d like to ask?
                  <textarea
                    name="message"
                    rows={3}
                    maxLength={2000}
                    placeholder="Tell the team what you have in mind…"
                    required
                  />
                </label>
                {saved.length > 0 && (
                  <p className="form-saved">
                    <Bookmark size={15} />
                    {saved.length} saved experiences will be included in your
                    enquiry.
                  </p>
                )}
                <button className="button button-green" type="submit">
                  Prepare my enquiry <ArrowUpRight size={18} />
                </button>
                <span className="form-note">
                  Nothing is sent or stored on a server. You’ll review your
                  draft first.
                </span>
              </form>
            ) : (
              <div className="enquiry-preview">
                <div className="draft-heading">
                  <Check size={19} />
                  <strong>Your draft is ready to review.</strong>
                </div>
                <pre>{enquiryDraft}</pre>
                <p>To: contact.armanicameron@gmail.com</p>
                <div className="draft-actions">
                  <a
                    className="button button-green"
                    href={`mailto:contact.armanicameron@gmail.com?subject=${encodeURIComponent("Starvalley Amusement Park enquiry")}&body=${encodeURIComponent(enquiryDraft)}`}
                  >
                    <Mail size={17} /> Open in email app
                  </a>
                  <button
                    className="button button-outline"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(enquiryDraft);
                        setCopied(true);
                      } catch {
                        notify("Please select and copy the draft text above.");
                      }
                    }}
                  >
                    {copied ? <Check size={17} /> : <Copy size={17} />}
                    {copied ? "Copied" : "Copy draft"}
                  </button>
                </div>
                <button
                  className="text-button edit-draft"
                  onClick={() => setEnquiryDraft("")}
                >
                  Start a new draft
                </button>
                <span className="form-note">
                  Opening your email app does not send the message. Review it
                  and send when you’re ready.
                </span>
              </div>
            )}
          </div>
        )}
      </dialog>
      <div
        className={`toast ${toast ? "visible" : ""}`}
        role="status"
        aria-live="polite"
      >
        {toast && (
          <>
            <Check size={17} />
            {toast}
          </>
        )}
      </div>
    </>
  );
}

export default App;
