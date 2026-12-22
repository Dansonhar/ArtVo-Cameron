import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowUpRight,
  ArrowDown,
  Bookmark,
  Check,
  Compass,
  Copy,
  ExternalLink,
  Heart,
  Mail,
  MapPin,
  Menu,
  Moon,
  Plus,
  Route,
  Smile,
  Sparkles,
  Sun,
  Ticket,
  X,
  Play,
} from "lucide-react";
import { attractions, categories, trails, faqs } from "./data";
import type { Attraction, Category } from "./data";
const base = import.meta.env.BASE_URL;
const asset = (p: string) =>
  new URL(`${base}images/moonlight/${p}`, document.baseURI).href;
const find = (id: string) => attractions.find((a) => a.id === id)!;
function readSaved(): string[] {
  try {
    const a: unknown = JSON.parse(
      localStorage.getItem("moonlight-saved") || "[]",
    );
    return Array.isArray(a)
      ? a.filter(
          (v): v is string =>
            typeof v === "string" && attractions.some((a) => a.id === v),
        )
      : [];
  } catch {
    return [];
  }
}
function Brand() {
  return (
    <a href="#home" className="brand" aria-label="Moonlight Garden home">
      <img
        src={asset("moonlight-logo.png")}
        alt="Moon Light Garden"
        width="700"
        height="320"
      />
      <small>BY ARTVO · CAMERON HIGHLANDS</small>
    </a>
  );
}
function Art({
  item,
  className = "",
}: {
  item: Attraction;
  className?: string;
}) {
  return (
    <div
      className={`artwork supplied-artwork ${className}`}
      style={
        {
          "--day-image": `url("${asset(item.image + "-illustration.webp")}")`,
          "--night-image": `url("${asset(item.night || item.image + "-illustration.webp")}")`,
        } as React.CSSProperties
      }
      role="img"
      aria-label={`${item.name} — supplied concept artwork`}
    />
  );
}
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
  const [trail, setTrail] = useState<(typeof trails)[number]>(trails[0]);
  const [mapId, setMapId] = useState("moon");
  const [modal, setModal] = useState<Attraction | "enquiry" | null>(null);
  const [draft, setDraft] = useState("");
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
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
      ?.setAttribute("content", night ? "#15132f" : "#faf5e9");
  }, [night]);
  useEffect(() => {
    if (modal) {
      previousFocus.current = document.activeElement as HTMLElement;
      dialog.current?.showModal();
      document.body.style.overflow = "hidden";
    }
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
  function close() {
    dialog.current?.close();
    setModal(null);
    setDraft("");
    setCopied(false);
    previousFocus.current?.focus();
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    setDraft(
      `Hello Armani Cameron team,\n\nI would love to learn more about Moonlight Garden.\n\nName: ${d.get("name")}\nEmail: ${d.get("email")}\nInterest: ${d.get("interest")}\n${saved.length ? "My journey: " + saved.map((id) => find(id).name).join(", ") + "\n" : ""}\n${d.get("message")}\n\nPlease share confirmed opening, admission and visitor information. Thank you!`,
    );
  }
  const filtered = attractions.filter(
    (a) => category === "All experiences" || a.category === category,
  );
  const visibleAttractions =
    category === "All experiences" && !expanded
      ? filtered.slice(0, 8)
      : filtered;
  const links = [
    ["#attractions", "Discover the magic"],
    ["#day-night", "Day & night"],
    ["#park-map", "Garden map"],
    ["#making", "Behind the magic"],
  ];
  return (
    <div className="moonlight-site" data-theme={night ? "night" : "day"}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="announcement">
        <span>
          <Sparkles size={13} /> A little imagination. A whole world of wonder.
        </span>
        <span>
          <MapPin size={12} /> Habu, Cameron Highlands
        </span>
      </div>
      <header className="site-header">
        <div className="nav-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Main navigation">
            {links.map(([href, label]) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
          </nav>
          <button
            className="theme-toggle"
            onClick={() => setNight(!night)}
            aria-label={`Switch to ${night ? "day" : "night"} experience`}
          >
            <Sun size={15} className={!night ? "selected" : ""} />
            <span className="toggle-track">
              <span className={night ? "night-position" : ""} />
            </span>
            <Moon size={15} className={night ? "selected" : ""} />
          </button>
          <a className="button button-small nav-ticket" href="#visit">
            <Ticket size={16} />
            <span>Plan your visit</span>
            <ArrowUpRight size={15} />
          </a>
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
        {menu && (
          <nav
            className="mobile-nav"
            id="mobile-nav"
            aria-label="Mobile navigation"
          >
            {[...links, ["#visit", "Plan your visit"]].map(([h, l]) => (
              <a key={h} href={h} onClick={() => setMenu(false)}>
                {l}
                <ArrowUpRight size={17} />
              </a>
            ))}
          </nav>
        )}
      </header>
      <main id="main">
        <section className="hero" id="home" aria-labelledby="hero-title">
          <div className="hero-night-scene" />
          <div className="hero-day-scene" />
          <div className="hero-wash" />
          <div className="hero-stars" aria-hidden="true">
            ✦<span>✧</span>
            <i>✧</i>
          </div>
          <div className="hero-content container">
            <span className="eyebrow">
              <span className="live-dot" />
              {night
                ? "WHEN THE GARDEN STARTS TO GLOW"
                : "LET YOUR DAYDREAMS COME OUT TO PLAY"}
            </span>
            <h1 id="hero-title">
              Follow the moon.
              <br />
              Find your <em>magic.</em>
            </h1>
            <p>
              Meet Astrobani in a garden of colourful discoveries,
              <br className="desktop-break" /> and moments that shine a little
              brighter.
            </p>
            <a className="button" href="#attractions">
              Step into the wonder <ArrowUpRight size={20} />
            </a>
            <a className="hero-secondary" href="#day-night">
              <Play size={13} /> One garden. Two kinds of magic.
            </a>
          </div>
          <div className="hero-bottom container">
            <span>
              <MapPin size={14} /> CAMERON HIGHLANDS, MALAYSIA
            </span>
            <a href="#welcome" aria-label="Discover the garden">
              <ArrowDown size={19} />
            </a>
            <span>LIGHTING & GARDEN CONCEPT PREVIEW</span>
          </div>
          <a className="hero-guide" href="#astrobani">
            <img
              src={asset("astrobani-hello.webp")}
              alt="Astrobani, the cheerful pink-eared moon rabbit"
              width="240"
              height="320"
            />
            <span>
              <small>YOUR MOON RABBIT GUIDE</small>
              <strong>
                Dal-Bit!<span aria-hidden="true"> ✦</span>
              </strong>
              Come find your wonder. <ArrowUpRight size={15} />
            </span>
          </a>
        </section>
        <section className="welcome container" id="welcome">
          <span className="eyebrow">WELCOME TO MOONLIGHT GARDEN</span>
          <h2>
            Some places you visit.
            <br />
            <em>This one, you step into.</em>
          </h2>
          <p>
            Let curiosity take the lead. Wander through colourful gardens, meet
            larger-than-life creations, and become part of the art. Then stay in
            your daydream a little longer — there’s a whole new world imagined
            after dark.
          </p>
          <div className="welcome-charm" aria-hidden="true">
            ✧
            <span>
              a little out
              <br />
              of the ordinary
            </span>
          </div>
        </section>
        <section
          className="mascot-story container section-space"
          id="astrobani"
          aria-labelledby="astrobani-title"
        >
          <div className="mascot-portrait">
            <span className="mascot-orbit" aria-hidden="true">
              ✦ <span>✧</span> ✦
            </span>
            <img
              src={asset("astrobani-wonder.webp")}
              alt="Astrobani sitting with wide, starry eyes and a yellow star bag"
              width="620"
              height="825"
              loading="lazy"
            />
            <span className="mascot-name">
              Astrobani<small>A LITTLE RABBIT. A BIG ADVENTURE.</small>
            </span>
          </div>
          <div className="mascot-copy">
            <span className="eyebrow">
              <Sparkles size={15} /> MEET YOUR COMPANION IN WONDER
            </span>
            <h2 id="astrobani-title">
              A little lost.
              <br />
              <em>A lot to discover.</em>
            </h2>
            <p>
              Say “Dal-Bit!” to Astrobani, our curious moon rabbit. A fragrant
              meteor leads to an unexpected adventure: a colourful maze, Wal the
              pink whale, and new friends along the way.
            </p>
            <p>
              Follow a little of that story through the garden. Sometimes the
              loveliest discovery is finding where you belong.
            </p>
            <ol className="story-stops" aria-label="Discover Astrobani’s story">
              {[
                ["maze", "A curious turn"],
                ["whale", "A new friend"],
                ["moon", "A familiar glow"],
              ].map(([id, label], i) => (
                <li key={id}>
                  <button onClick={() => setModal(find(id))}>
                    <span>0{i + 1}</span>
                    <strong>{label}</strong>
                    <small>{find(id).name}</small>
                    <ArrowUpRight size={17} />
                  </button>
                </li>
              ))}
            </ol>
            <a
              className="text-link"
              href="#trail"
              onClick={() => setTrail(trails[3])}
            >
              Explore with Astrobani <ArrowUpRight size={17} />
            </a>
          </div>
        </section>
        <section className="day-night section-space" id="day-night">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">FROM DAYDREAMS TO MOONBEAMS</span>
                <h2>
                  One garden.
                  <br />
                  <em>Twice the wonder.</em>
                </h2>
              </div>
              <p>
                Pick your light. Find your moment.
                <br />
                From colourful daydreams to a golden evening glow.
              </p>
            </div>
            <div
              className="experience-switch"
              role="group"
              aria-label="Choose day or night"
            >
              <button
                className={!night ? "active" : ""}
                aria-pressed={!night}
                onClick={() => setNight(false)}
              >
                <Sun size={20} />
                <span>
                  By daylight<small>Colour. Curiosity. Discovery.</small>
                </span>
                <ArrowUpRight size={18} />
              </button>
              <button
                className={night ? "active" : ""}
                aria-pressed={night}
                onClick={() => setNight(true)}
              >
                <Moon size={20} />
                <span>
                  By moonlight<small>Glow. Wonder. A little romance.</small>
                </span>
                <ArrowUpRight size={18} />
              </button>
            </div>
            <div className="experience-feature">
              <div className="experience-visual">
                {night ? (
                  <video
                    controls
                    playsInline
                    preload="none"
                    poster={asset("rainbow-night.webp")}
                    aria-label="Moonlight Garden lighting concept film"
                    src={`${base}media/after-dark.mp4`}
                  />
                ) : (
                  <img
                    src={asset("rainbow-day.webp")}
                    alt="Supplied daytime render of the Starlight Rainbow arches"
                    width="1200"
                    height="675"
                    loading="lazy"
                  />
                )}
                <span className="image-label">
                  {night ? "LIGHTING DESIGN CONCEPT" : "DAYTIME GARDEN RENDER"}
                </span>
              </div>
              <div className="experience-copy">
                <span className="eyebrow">
                  {night ? "THE EVENING CHAPTER" : "THE DAYLIGHT CHAPTER"}
                </span>
                <h3>
                  {night ? (
                    <>
                      When the ordinary
                      <br />
                      turns <em>extraordinary.</em>
                    </>
                  ) : (
                    <>
                      A little fresh air.
                      <br />A lot of <em>imagination.</em>
                    </>
                  )}
                </h3>
                <p>
                  {night
                    ? "Rainbow arches glow. Garden paths shimmer. Familiar shapes take on a little mystery. Discover the atmosphere imagined in the lighting design concept."
                    : "Follow rainbow paths, get happily lost in the maze, and meet the giant creations that make this garden a world of its own."}
                </p>
                <a className="text-link" href="#attractions">
                  Explore this chapter <ArrowUpRight size={17} />
                </a>
                <small>
                  Concept experience. Final operating hours and admission
                  arrangements to be confirmed.
                </small>
              </div>
            </div>
          </div>
        </section>
        <section
          className="attractions-section section-space container"
          id="attractions"
        >
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                <Sparkles size={14} /> AROUND EVERY CORNER, A LITTLE WONDER
              </span>
              <h2>
                Say hello to
                <br />
                <em>the extraordinary.</em>
              </h2>
            </div>
            <p>
              Giant smiles. Colourful detours.
              <br />
              And a moon you’ll remember.
            </p>
          </div>
          <div className="filters" role="group" aria-label="Filter attractions">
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
            <span aria-live="polite">
              {
                attractions.filter(
                  (a) =>
                    category === "All experiences" || a.category === category,
                ).length
              }{" "}
              little worlds to discover
            </span>
          </div>
          <div className="attractions-grid">
            {visibleAttractions.map((a) => (
              <article className={`attraction-card item-${a.id}`} key={a.id}>
                <button
                  className="attraction-image-button"
                  aria-label={`Discover ${a.name}`}
                  onClick={() => setModal(a)}
                >
                  <Art item={a} />
                  <span className="image-label">
                    {night
                      ? "NIGHT LIGHTING CONCEPT"
                      : "SUPPLIED LANDMARK ILLUSTRATION"}
                  </span>
                  {a.id === "moon" && (
                    <span className="moon-card-tag">
                      Meet me
                      <br />
                      <em>under the moon.</em>
                    </span>
                  )}
                </button>
                <button
                  className="save-attraction icon-button"
                  aria-label={`${saved.includes(a.id) ? "Remove" : "Save"} ${a.name}`}
                  aria-pressed={saved.includes(a.id)}
                  onClick={() => toggle(a.id)}
                >
                  <Bookmark
                    size={17}
                    fill={saved.includes(a.id) ? "currentColor" : "none"}
                  />
                </button>
                <div className="attraction-copy">
                  <span className="eyebrow">{a.kicker}</span>
                  <h3>
                    <button onClick={() => setModal(a)}>
                      {a.name}
                      <ArrowUpRight size={22} />
                    </button>
                  </h3>
                  <p>{a.description}</p>
                </div>
              </article>
            ))}
          </div>
          {category === "All experiences" && (
            <div className="discover-more">
              <button
                className="button"
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
              >
                {expanded
                  ? "Show featured discoveries"
                  : `See all ${attractions.length} discoveries`}{" "}
                {expanded ? <ArrowUpRight size={18} /> : <Plus size={18} />}
              </button>
              <span>
                {expanded
                  ? "Your next favourite is in here somewhere."
                  : "A whole garden of little worlds awaits."}
              </span>
            </div>
          )}
          <p className="footnote">
            Attraction names follow the supplied park map and signage
            references. Illustrations and proposed lighting scenes preview the
            design; final availability may change.
          </p>
        </section>
        <section className="journey section-space" id="trail">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">
                  <Route size={14} /> EVERY VISIT STARTS WITH A LITTLE CURIOSITY
                </span>
                <h2>
                  How will your
                  <br />
                  <em>story unfold?</em>
                </h2>
              </div>
              <p>
                Your very own garden journey.
                <br />A few ideas. Endless imagination.
              </p>
            </div>
            <div className="journey-layout">
              <div>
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
                        <Moon size={21} />
                      ) : i === 1 ? (
                        <Smile size={21} />
                      ) : (
                        <Sparkles size={21} />
                      )}
                      <span>{t.label}</span>
                      <ArrowUpRight size={18} />
                    </button>
                  ))}
                </div>
                <p className="footnote">
                  Suggested discoveries, not a timed or navigational route.
                </p>
                {saved.length > 0 && (
                  <div className="saved-summary">
                    <Bookmark size={15} />
                    <span>{saved.length} saved discoveries</span>
                    <button onClick={() => setSaved([])}>Clear</button>
                    <div>
                      {saved.map((id) => (
                        <button key={id} onClick={() => setModal(find(id))}>
                          {find(id).name}
                          <ArrowUpRight size={12} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="journey-card">
                <div className="journey-card-top">
                  <span>YOUR LITTLE BOOK OF WONDER</span>
                  <Compass size={22} />
                </div>
                <div className="journey-inner">
                  <div className="journey-moon journey-mascot">
                    <img
                      src={asset("astrobani-love.webp")}
                      alt="Astrobani holding a pink heart"
                      width="300"
                      height="400"
                      loading="lazy"
                    />
                    <small>
                      save a little
                      <br />
                      wonder
                    </small>
                  </div>
                  <div className="trail-route">
                    <span className="eyebrow">
                      CHAPTER {trails.indexOf(trail) + 1}
                    </span>
                    <h3>{trail.title}</h3>
                    <p>{trail.subtitle}</p>
                    <ol>
                      {trail.stops.map((id, i) => (
                        <li key={id}>
                          <span>{i + 1}</span>
                          <button onClick={() => setModal(find(id))}>
                            {find(id).name}
                            <ArrowUpRight size={14} />
                          </button>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
                <div className="journey-card-bottom">
                  <span>GOOD STORIES START HERE ✧</span>
                  <button
                    className="text-link"
                    onClick={() => {
                      setSaved((p) => [...new Set([...p, ...trail.stops])]);
                      toast("Your chapter is saved on this device.");
                    }}
                  >
                    <Plus size={16} /> Save this journey
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section className="map-section section-space container" id="park-map">
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                <MapPin size={14} /> LET CURIOSITY BE YOUR COMPASS
              </span>
              <h2>
                A map to your
                <br />
                <em>next “wow”.</em>
              </h2>
            </div>
            <p>
              Tap a little world.
              <br />
              Find something wonderful.
            </p>
          </div>
          <div className="map-layout">
            <div className="map-art">
              <img
                src={asset(night ? "map-night.webp" : "map-day.webp")}
                alt={`Supplied ${night ? "night" : "day"} Moonlight Garden illustrated map with named landmarks`}
                width="1448"
                height="1086"
                loading="lazy"
              />
              {attractions.map((a) => (
                <button
                  key={a.id}
                  className={`map-pin ${mapId === a.id ? "selected" : ""}`}
                  style={{
                    left: `${night ? a.nx : a.x}%`,
                    top: `${night ? a.ny : a.y}%`,
                  }}
                  aria-label={`Show ${a.name} on overview`}
                  aria-pressed={mapId === a.id}
                  onClick={() => setMapId(a.id)}
                >
                  <span aria-hidden="true">{a.number}</span>
                </button>
              ))}
            </div>
            <aside className="map-sidebar">
              <span className="eyebrow">A LITTLE CLOSER LOOK</span>
              <h3>{find(mapId).name}</h3>
              <p>{find(mapId).description}</p>
              <button
                className="text-link"
                onClick={() => setModal(find(mapId))}
              >
                Discover the story <ArrowUpRight size={16} />
              </button>
              <div
                className="map-list"
                role="group"
                aria-label="Garden map attractions"
              >
                {attractions.map((a) => (
                  <button
                    key={a.id}
                    className={mapId === a.id ? "active" : ""}
                    aria-pressed={mapId === a.id}
                    onClick={() => setMapId(a.id)}
                  >
                    <span>{a.number}</span>
                    {a.name}
                    <ArrowUpRight size={13} />
                  </button>
                ))}
              </div>
            </aside>
          </div>
          <p className="footnote">
            Illustrated design overview, not a visitor navigation map. Numbers
            follow the supplied map; 21 marks Habu Exit. Facilities and visitor
            access await confirmation.{" "}
            <a
              className="map-download"
              href={asset(night ? "map-night.webp" : "map-day.webp")}
              target="_blank"
              rel="noreferrer"
            >
              Open full-size {night ? "night" : "day"} map{" "}
              <ExternalLink size={12} />
            </a>
          </p>
        </section>
        <section className="making section-space" id="making">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">MADE BY HAND. DREAMED UP BIG.</span>
                <h2>
                  Before the magic,
                  <br />
                  <em>there are the makers.</em>
                </h2>
              </div>
              <p>
                A peek behind the scenes.
                <br />
                Real hands bringing a dream to life.
              </p>
            </div>
            <div className="making-grid">
              <article className="making-film">
                <video
                  controls
                  playsInline
                  preload="none"
                  poster={asset("making.jpg")}
                  src={`${base}media/the-making.mp4`}
                  aria-label="Construction progress at ArtVo Cameron dated 2 September 2026"
                />
                <div>
                  <span className="eyebrow">
                    THE GARDEN TAKES SHAPE · 02 SEPTEMBER 2026
                  </span>
                  <h3>Big dreams, from the ground up.</h3>
                  <p>
                    A dated look at the terraced garden and moon structure under
                    construction. A work in progress, with wonder on the
                    horizon.
                  </p>
                </div>
              </article>
              <article className="christmas-story">
                <video
                  controls
                  playsInline
                  preload="none"
                  poster={asset("christmas.jpg")}
                  src={`${base}media/christmas.mp4`}
                  aria-label="Christmas making-of teaser showing artists and installations"
                />
                <div>
                  <Heart size={22} />
                  <span className="eyebrow">
                    A LITTLE CHRISTMAS BEHIND THE SCENES
                  </span>
                  <h3>
                    The best gifts
                    <br />
                    take a little <em>making.</em>
                  </h3>
                  <p>
                    Mosaic by mosaic. Brushstroke by brushstroke. Meet the
                    people giving the garden its personality.
                  </p>
                </div>
              </article>
            </div>
            <p className="footnote">
              Construction and making-of footage shows progress at the time of
              filming. It does not establish current opening status. Video
              excerpts are silent.
            </p>
          </div>
        </section>
        <section className="visit-section section-space container" id="visit">
          <div className="visit-ticket">
            <div>
              <span className="eyebrow">
                <Ticket size={16} /> YOUR NEXT CHAPTER IS COMING
              </span>
              <h2>
                A little closer
                <br />
                to <em>the magic.</em>
              </h2>
              <p>
                Dreaming of a visit? Ask the team about the latest
                <br className="desktop-break" /> opening plans, admission and
                visitor details.
              </p>
              <button className="button" onClick={() => setModal("enquiry")}>
                Enquire about your visit <ArrowUpRight size={19} />
              </button>
              <small>Opening and ticket details to be confirmed.</small>
            </div>
            <div className="ticket-moon" aria-hidden="true">
              <Moon size={95} strokeWidth={0.8} />
              <span>
                ADMIT ONE
                <br />
                <em>imagination.</em>
              </span>
              <div className="barcode" />
            </div>
          </div>
          <div className="visit-layout">
            <div>
              <span className="eyebrow">BEFORE YOUR STORY BEGINS</span>
              <h2>
                A few things
                <br />
                <em>to know.</em>
              </h2>
              <p className="location">
                <MapPin size={18} /> Habu, Ringlet · Cameron Highlands
                <br />
                Pahang, Malaysia
              </p>
              <a
                className="text-link"
                href="https://www.google.com/maps/search/?api=1&query=Armani+Cameron+Township+Habu+Ringlet"
                target="_blank"
                rel="noreferrer"
              >
                Explore the township area <ExternalLink size={14} />
              </a>
              <p className="footnote">
                Exact visitor entrance and parking to be confirmed.
              </p>
            </div>
            <div className="faq-list">
              {faqs.map((f) => (
                <details key={f.question}>
                  <summary>
                    {f.question}
                    <Plus size={20} />
                  </summary>
                  <p>{f.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <div className="closing">
          <Sparkles size={30} />
          <p>
            Come curious. <em>Leave a little enchanted.</em>
          </p>
          <a href="#home" aria-label="Back to top">
            <ArrowUpRight size={24} />
          </a>
        </div>
      </main>
      <footer className="site-footer container">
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
            <span className="eyebrow">FIND YOUR WONDER</span>
            {links.map(([h, l]) => (
              <a href={h} key={h}>
                {l}
              </a>
            ))}
          </div>
          <div>
            <span className="eyebrow">LET’S START A CONVERSATION</span>
            <button className="text-link" onClick={() => setModal("enquiry")}>
              Township enquiries <ArrowUpRight size={16} />
            </button>
            <a
              href="https://armanicameron.com.my/leisure/"
              target="_blank"
              rel="noreferrer"
            >
              Armani Cameron <ExternalLink size={13} />
            </a>
            <p>
              Habu · Cameron Highlands
              <br />
              Pahang, Malaysia
            </p>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} Moonlight Garden website concept.
          </span>
          <span>Concept visuals · Final details subject to confirmation</span>
          <span>IMAGINATION LOOKS GOOD ON YOU ✧</span>
        </div>
      </footer>
      <dialog
        ref={dialog}
        className="detail-dialog"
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
        {modal && modal !== "enquiry" ? (
          <>
            <Art item={modal} className="dialog-image" />
            <div className="dialog-copy">
              <span className="eyebrow">
                {modal.category} · CONCEPT PREVIEW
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
        ) : modal === "enquiry" ? (
          <div className="dialog-copy enquiry-copy">
            <span className="eyebrow">
              <Mail size={15} /> YOUR STORY STARTS WITH A HELLO
            </span>
            <h2 id="dialog-title">
              A little curiosity.
              <br />
              <em>A lovely place to start.</em>
            </h2>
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
                      placeholder="Your name"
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
                      placeholder="you@example.com"
                    />
                  </label>
                </div>
                <label>
                  What are you curious about?
                  <select name="interest">
                    <option>Opening & tickets</option>
                    <option>Family visit</option>
                    <option>Day & night experiences</option>
                    <option>Group enquiries</option>
                    <option>Accessibility</option>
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
                <p>
                  <Check size={18} /> Your draft is ready.
                </p>
                <pre>{draft}</pre>
                <p className="draft-recipient">
                  To: contact.armanicameron@gmail.com
                </p>
                <div className="draft-actions">
                  <a
                    className="button"
                    href={`mailto:contact.armanicameron@gmail.com?subject=${encodeURIComponent("Moonlight Garden enquiry")}&body=${encodeURIComponent(draft)}`}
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
  );
}
export default App;
