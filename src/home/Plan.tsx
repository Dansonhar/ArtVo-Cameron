/* ================= Plan Your Visit (home) ================= */
import { useRef } from "react";
import { MapPin } from "lucide-react";
import { DiscoverLink } from "../Buttons";
import { Divider } from "../Decor";
import { reducedMotion, useScene } from "../film";
import { SectionTitle, asset } from "../ui";
import type { HomeProps } from "./types";

type Props = Pick<HomeProps, "night" | "visitLink">;

/* The photo is about 340 CSS px wide on a phone and 620 at most elsewhere:
   the smaller copies do for both. */
const SIZES = "(max-width: 620px) 70vw, 50vw";

export function Plan({ night, visitLink }: Props) {
  const section = useRef<HTMLElement>(null);
  const photo = useRef<HTMLDivElement>(null);

  /* Frame in frame: the photo drifts and settles inside its rounded frame
     while the frame crosses the screen. One write per frame, none while the
     frame is off screen. */
  useScene(() => {
    const el = section.current;
    const pic = photo.current;
    const frameEl = pic?.parentElement;
    if (!el || !pic || !frameEl) return null;
    let top = 0;
    let height = 1;
    /** How far the photo travels either way, in % of its own height. */
    let reach = 5;
    let wrote = "";
    return {
      el,
      measure(_box, frame) {
        const rect = frameEl.getBoundingClientRect();
        top = rect.top + frame.y;
        height = rect.height;
        reach = frame.vw < 768 ? 3 : 5;
      },
      render(frame) {
        let next = "";
        if (!reducedMotion()) {
          // 0 as the frame's top edge comes in at the bottom of the screen,
          // 1 as its bottom edge leaves at the top
          const t = (frame.y + frame.vh - top) / (frame.vh + height);
          if (t < 0 || t > 1) return;
          const y = (t * 2 - 1) * reach;
          const scale = 1.1 - 0.08 * t;
          next = `translate3d(0,${y.toFixed(2)}%,0) scale(${scale.toFixed(4)})`;
        }
        if (next !== wrote) pic.style.transform = wrote = next;
      },
    };
  }, []);

  return (
    <section ref={section} className="plan home-visit" id="plan">
      <Divider kind="dunes" />
      <div className="container home-visit-layout">
        <div className="home-visit-copy">
          <SectionTitle id="plan-title">Plan Your Visit</SectionTitle>
          <p className="home-visit-location">
            <MapPin size={20} aria-hidden="true" />
            <span>Habu, Ringlet · Cameron Highlands, Pahang</span>
          </p>
          <DiscoverLink as="a" {...visitLink}>
            Visitor Information
          </DiscoverLink>
        </div>
        <figure className="home-visit-photo">
          <div className="pv-window">
            <div ref={photo} className="pv-pic">
              {/* both stay loaded so the theme can cross-fade them; only the
                  one showing is described */}
              <img
                className="pv-day"
                src={asset("garden-day.webp")}
                srcSet={`${asset("garden-day-640.webp")} 640w, ${asset("garden-day-960.webp")} 960w, ${asset("garden-day.webp")} 1200w`}
                sizes={SIZES}
                alt={
                  night
                    ? ""
                    : "Garden terraces set against the Cameron Highlands hills"
                }
                loading="lazy"
                decoding="async"
              />
              <img
                className="pv-night"
                src={asset("galaxy-night.webp")}
                srcSet={`${asset("galaxy-night-640.webp")} 640w, ${asset("galaxy-night.webp")} 1000w`}
                sizes={SIZES}
                alt={
                  night
                    ? "Lighting design for the rainbow arches at Galaxy Walk"
                    : ""
                }
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
          {/* each part stays whole, so a narrow chip breaks at the dot */}
          <figcaption className="chip">
            {night ? (
              <>
                <span>Galaxy Walk ·</span> <span>Lighting design</span>
              </>
            ) : (
              <span>Site photo</span>
            )}
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
