/*
 * The valley film's pinned stage: every picture of the opening and of the
 * day-to-night journey, back to front. Nothing here moves by itself; the
 * scroll scene (scene.ts) writes transforms and opacities onto these layers.
 */
import { forwardRef, useImperativeHandle, useState } from "react";
import type { RefObject } from "react";
import { Celestial } from "../../Celestial";
import { PHOTO, photoSources } from "../../DayNight";
import { SKY_TIMES, skyPlate } from "../../Sky";
import type { ValleySet } from "../../film";
import { asset } from "../../ui";

/** Where the lamps come on in the Hobbit House photo, in percent. */
const LAMPS = [
  [22, 38],
  [48, 30],
  [63, 58],
  [80, 44],
  [35, 70],
];

export type WindowHandle = {
  /** Night has fallen in the film: the window names its lighting concept. */
  setDusk(dusk: boolean): void;
};

/**
 * Wide screens: the Hobbit House in a framed window, lit as the film's day
 * turns. Its caption and alt text follow the picture that is showing; that
 * swap is the only thing on the stage React renders again, and it happens
 * once per crossing, never per frame.
 */
const HobbitWindow = forwardRef<WindowHandle>(function HobbitWindow(_, ref) {
  const [dusk, setDusk] = useState(false);
  useImperativeHandle(ref, () => ({ setDusk }), []);
  return (
    <div className="vf-window">
      <div className="vf-window-frame">
        <img
          className="vf-win-day"
          {...photoSources("day")}
          sizes="(max-width: 1555px) 36vw, 560px"
          alt={dusk ? "" : PHOTO.day.alt}
          aria-hidden={dusk}
          loading="lazy"
          decoding="async"
        />
        <div className="vf-win-night">
          <img
            {...photoSources("night")}
            sizes="(max-width: 1555px) 36vw, 560px"
            alt={dusk ? PHOTO.night.alt : ""}
            aria-hidden={!dusk}
            loading="lazy"
            decoding="async"
          />
        </div>
        <span className="vf-win-golden" aria-hidden="true" />
        {/* the lamps come on at dusk, a little before the night picture */}
        <div className="vf-win-lamps" aria-hidden="true">
          {LAMPS.map(([x, y]) => (
            <span
              key={`${x}${y}`}
              className="vf-lamp"
              style={{ left: `${x}%`, top: `${y}%` }}
            />
          ))}
        </div>
      </div>
      <span className="chip">{PHOTO[dusk ? "night" : "day"].chip}</span>
    </div>
  );
});

type Props = {
  night: boolean;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  /** The frame set this device plays (null until the canvas is mounted). */
  set: ValleySet | null;
  windowRef: RefObject<WindowHandle | null>;
  /** True once the opening's own sky has faded out of the stage. */
  skyAway: () => boolean;
};

export function Stage({ night, canvasRef, set, windowRef, skyAway }: Props) {
  return (
    <div className="film-stage vf-stage">
      {/* 1 · the sky through the day: one still plate per time, cross-faded */}
      <div className="vf-sky" aria-hidden="true">
        {SKY_TIMES.map((time, i) => (
          <span
            key={time}
            className="vf-plate"
            style={{ backgroundImage: skyPlate(i) }}
          />
        ))}
      </div>
      {/* 2 · stars and the glow on the horizon */}
      <div className="vf-stars" aria-hidden="true">
        <span className="vf-stars-a" />
        <span className="vf-stars-b" />
      </div>
      <span className="vf-glow" aria-hidden="true" />
      {/* 3 · sun and moon: they rise and set behind the ridges */}
      <div className="vf-body vf-sun" aria-hidden="true">
        <span className="vf-halo" />
        <span className="vf-disc vf-disc-high" />
        <span className="vf-disc vf-disc-low" />
      </div>
      <div className="vf-body vf-moon" aria-hidden="true">
        <span className="vf-halo" />
        <span className="vf-disc" />
      </div>
      {/* 4 · the opening's own sky, day or night with the site's theme. The
          wrapper is what the film fades; the sky inside keeps its own show */}
      <div className="vf-theme" aria-hidden="true">
        <Celestial night={night} away={skyAway} />
      </div>
      {/* 5 · the valley: day painting, the filmed day over it, night on top */}
      <div className="vf-valley" aria-hidden="true">
        <img
          className="vf-val vf-val-day"
          src={asset("hero-mountains-day.webp")}
          alt=""
          width="1493"
          height="640"
          fetchPriority={night ? "low" : "high"}
        />
        <canvas
          ref={canvasRef}
          className="vf-val vf-val-film"
          style={
            set
              ? { left: `${set.cropX * 100}%`, width: `${set.cropW * 100}%` }
              : undefined
          }
        />
        <img
          className="vf-val vf-val-night"
          src={asset("hero-mountains-night.webp")}
          alt=""
          width="1493"
          height="640"
          fetchPriority={night ? "high" : "low"}
        />
        {/* 6 · the mist lying in the valley (it travels with the painting) */}
        <span className="vf-mist" />
      </div>
      {/* … and the warmth of golden hour over sky and valley alike */}
      <span className="vf-wash" aria-hidden="true" />
      {/* 7 · the Hobbit House, by day and lit at night */}
      <HobbitWindow ref={windowRef} />
    </div>
  );
}
