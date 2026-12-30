/*
 * The valley film: the opening and the day-to-night journey as one scene.
 *
 * One <section> holds a column of words and a pinned stage of pictures
 * (film.css). The column is the opening (logo, headline, portals) followed
 * by the journey's four chapters; it scrolls over the stage, which stays on
 * screen from the first headline until moonrise. So the valley the visitor
 * meets behind the portals is the same one that then lives through a day.
 *
 *   Opening          the words and portals of the opening (see-through)
 *   Journey          the chapters                              DayNight.tsx
 *   valley/Stage     sky, sun, moon, valley, the Hobbit House window
 *   valley/scene     the clock: scroll position → time of day → the stage
 *   valley/pointer   pointer depth for the opening's layers
 */
import { useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import gsap from "gsap";
import { Journey } from "../DayNight";
import { addScene, reducedMotion, requestFrame, useFramePlayer } from "../film";
import { SectionTitle, asset } from "../ui";
import { Opening } from "./Opening";
import type { HomeProps } from "./types";
import { Stage } from "./valley/Stage";
import type { WindowHandle } from "./valley/Stage";
import { pointerDepth } from "./valley/pointer";
import { valleyScene } from "./valley/scene";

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

/* The two paintings, for the stills of the static layout (valley.css). A
   stylesheet cannot name them itself: the site is served from any folder. */
const ART = {
  "--vf-art-day": `url("${asset("hero-mountains-day.webp")}")`,
  "--vf-art-night": `url("${asset("hero-mountains-night.webp")}")`,
} as CSSProperties;

export function ValleyFilm({
  night,
  reduce,
  curtainsDone,
  onCurtainsDone,
  galleryHref,
  onGallery,
  onChooseTheme,
}: Props) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hobbit = useRef<WindowHandle>(null);
  const film = useFramePlayer(canvas, "valley");
  // What the scene reads on every frame, kept out of React state:
  // the theme as a number (0 day .. 1 night), and whether the opening's own
  // sky has faded out of the stage
  const [theme] = useState(() => ({ mix: night ? 1 : 0 }));
  const [sky] = useState(() => ({ away: false }));
  const [skyAway] = useState(() => () => sky.away);

  useLayoutEffect(() => {
    const el = section.current;
    const made = el && valleyScene({ section: el, film, theme, sky, hobbit });
    if (!el || !made) return;
    const remove = addScene(made.scene);
    const stopDepth = pointerDepth(el);
    return () => {
      remove();
      made.dispose();
      stopDepth();
    };
  }, [film, theme, sky]);

  // The header's switch: at the top of the page the paintings cross-fade
  // for as long as the sky's own sunrise or sunset takes (see Celestial).
  // Further down nobody is looking at them and the change is immediate.
  useLayoutEffect(() => {
    const mix = night ? 1 : 0;
    if (theme.mix === mix) return;
    if (reducedMotion() || sky.away) {
      theme.mix = mix;
      requestFrame();
      return;
    }
    const tween = gsap.to(theme, {
      mix,
      duration: 2.8,
      ease: "sine.inOut",
      onUpdate: requestFrame,
    });
    return () => {
      tween.kill();
    };
  }, [night, theme, sky]);

  return (
    <section
      ref={section}
      // (static from the first paint under reduced motion; otherwise the
      // fit guard in the scene decides, and its class outlives re-renders
      // because this string does not change)
      className={`film film-section valley-film${reduce ? " is-static" : ""}`}
      style={ART}
    >
      <div className="film-col">
        <Opening
          night={night}
          reduce={reduce}
          curtainsDone={curtainsDone}
          onCurtainsDone={onCurtainsDone}
          galleryHref={galleryHref}
          onGallery={onGallery}
          onChooseTheme={onChooseTheme}
        />
        <Journey
          title={
            <SectionTitle id="day-night-title">
              One Garden. <br />
              <span className="hl-color">Two Kinds of Magic.</span>
            </SectionTitle>
          }
        />
      </div>
      <Stage
        night={night}
        canvasRef={canvas}
        set={film.set}
        windowRef={hobbit}
        skyAway={skyAway}
      />
      {/* measured, never seen: the room a beat of copy may take (valley.css) */}
      <span className="vf-room" aria-hidden="true" />
    </section>
  );
}
