/*
 * The opening: logo, headline and the three portals. It is see-through flow
 * content that scrolls over the valley film's pinned stage (ValleyFilm.tsx):
 * the sky and the painted valley behind it belong to the stage, so the
 * valley the visitor meets here is the one that later lives through the day.
 * It keeps a band of mist under the portals, where their captions sit, and
 * ends in a fringe of cloud that lifts off the valley as it scrolls away.
 */
import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { ArrowRight, Moon, Sun } from "lucide-react";
import { HeroFoliage } from "../Decor";
import { Portal } from "../Portal";
import { EASE_OUT } from "../motion";
import { asset } from "../ui";
import { Mascot } from "./Mascot";
import type { HomeProps } from "./types";

type Props = Pick<
  HomeProps,
  | "night"
  | "reduce"
  | "curtainsDone"
  | "onCurtainsDone"
  | "galleryHref"
  | "onGallery"
  | "onChooseTheme"
>;

/** Drifting clouds: [class, cut-out]. */
const CLOUDS = [
  ["c1", "cloud-b"],
  ["c2", "cloud-d"],
  ["c3", "cloud-c"],
] as const;

/**
 * The cloud fringe along the lower edge, left to right: [class, cut-out].
 * (Not cloud-a: its peak is cut off by the picture's own edge, which shows
 * once it hangs upside down.)
 */
const FRINGE = [
  ["vf-p1", "cloud-c"],
  ["vf-p2", "cloud-b"],
  ["vf-p3", "cloud-d"],
  ["vf-p4", "cloud-b"],
  ["vf-p5", "cloud-c"],
] as const;

/** A portal picture and its smaller copies, as src + srcSet. */
const picture = (full: string, copies: [string, number][], width: number) => ({
  image: asset(full),
  srcSet: [...copies, [full, width] as [string, number]]
    .map(([file, w]) => `${asset(file)} ${w}w`)
    .join(", "),
});

export function Opening({
  night,
  reduce,
  curtainsDone,
  onCurtainsDone,
  galleryHref,
  onGallery,
  onChooseTheme,
}: Props) {
  const lineUp = (i: number) => ({
    initial: reduce ? false : { y: "108%", rotate: 3 },
    animate: { y: "0%", rotate: 0 },
    transition: { duration: 0.8, ease: EASE_OUT, delay: 0.6 + i * 0.16 },
  });
  // (at night the cloud curtain is dimmed by plain opacity, not a filter)
  const veil = night ? 0.5 : 1;

  // The header shows its own logo only once the hero's logo has gone up
  // under it, so the two never sit one over the other (journey.css keys on
  // data-hero-gone). An observer, not a scroll read: it fires twice a pass.
  const logo = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const el = logo.current;
    const header = document.querySelector<HTMLElement>(".float-header");
    if (!el || !header) return;
    const io = new IntersectionObserver(
      (entries) => {
        const e = entries[entries.length - 1];
        header.toggleAttribute(
          "data-hero-gone",
          !e.isIntersecting && e.boundingClientRect.top < 0,
        );
      },
      // gone once all of it has passed up behind the header's logo, so the
      // two are never seen one over the other
      { rootMargin: "-8px 0px 0px 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      header.removeAttribute("data-hero-gone");
    };
  }, []);

  return (
    <section className="opening" id="home" aria-labelledby="hero-title">
      <div className="sky hero-clouds" aria-hidden="true">
        {CLOUDS.map(([c, img]) => (
          <div key={c} className={`cloud-wrap ${c}`}>
            <img
              className="sky-cloud-img"
              src={asset(`clouds/${img}.webp`)}
              alt=""
            />
          </div>
        ))}
      </div>
      {!curtainsDone && (
        <div className="hero-curtain" aria-hidden="true">
          <motion.img
            className="curtain curtain-l"
            src={asset("clouds/cloud-a.webp")}
            alt=""
            initial={reduce ? false : { x: "18%", opacity: veil }}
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
            initial={reduce ? false : { x: "-18%", opacity: veil }}
            animate={{ x: "58%", opacity: 0 }}
            transition={{
              duration: 1.1,
              delay: 0.3,
              ease: [0.65, 0, 0.35, 1],
            }}
            onAnimationComplete={() => onCurtainsDone()}
          />
        </div>
      )}

      <div className="opening-inner">
        <div className="hero-head">
          <motion.img
            ref={logo}
            className="opening-logo"
            src={asset("moonlight-logo.png")}
            alt="Moon Light Garden by ArtVo"
            width="700"
            height="316"
            fetchPriority="high"
            initial={reduce ? false : { opacity: 0, scale: 0.86, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{
              duration: 0.8,
              delay: 0.45,
              ease: EASE_OUT,
            }}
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
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 1.15 }}
          >
            Immersive art and illuminated gardens in Cameron Highlands.
          </motion.p>
        </div>

        <div className="vf-lower">
          {/* the mist the portals stand in: it travels with them, so their
              captions never lie on the bare valley */}
          <div className="vf-ground" aria-hidden="true" />
          <div className="portals">
            <Portal
              kind="gallery"
              index={0}
              {...picture(
                "museum.jpg",
                [
                  ["museum-640.webp", 640],
                  ["museum-960.webp", 960],
                ],
                1920,
              )}
              sizes="(max-width: 860px) 320px, 52vw"
              label="Concept artwork"
              title="ArtVo Gallery"
              tagline="Step into the picture."
              icon={<ArrowRight size={22} />}
              href={galleryHref}
              onActivate={onGallery}
            />
            <Portal
              kind="day"
              index={1}
              {...picture(
                "garden-day.webp",
                [
                  ["garden-day-640.webp", 640],
                  ["garden-day-960.webp", 960],
                ],
                1200,
              )}
              sizes="(max-width: 860px) 320px, 38vw"
              label="Site photo"
              title={
                <>
                  Garden <span>by Day</span>
                </>
              }
              tagline="A colourful world of little discoveries."
              icon={<Sun size={22} />}
              onActivate={() => onChooseTheme(false)}
            />
            <Portal
              kind="night"
              index={2}
              {...picture(
                "rainbow-night.webp",
                [["rainbow-night-640.webp", 640]],
                1000,
              )}
              sizes="(max-width: 860px) 320px, 54vw"
              label="Lighting concept"
              title={
                <>
                  Garden <span>by Night</span>
                </>
              }
              tagline="Watch your imagination glow."
              icon={<Moon size={22} />}
              onActivate={() => onChooseTheme(true)}
            />
            <Mascot />
          </div>
        </div>
      </div>
      <div className="hero-foreground" aria-hidden="true">
        <HeroFoliage side="left" />
        <HeroFoliage side="right" />
      </div>
      <div className="vf-fringe" aria-hidden="true">
        {FRINGE.map(([c, img]) => (
          <img
            key={c}
            className={`vf-puff ${c}`}
            src={asset(`clouds/${img}.webp`)}
            alt=""
            loading="lazy"
            decoding="async"
          />
        ))}
      </div>
    </section>
  );
}
