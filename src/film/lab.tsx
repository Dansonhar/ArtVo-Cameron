/**
 * Film lab: a development-only harness for the scroll engine. It is the
 * script of film-lab.html (dev server only, not a build entry) and mounts
 * two demonstration scenes built with the real API:
 *
 *   #valley  the valley sequence (see-through sky) scrubbed over a CSS sky
 *   #moon    the moon sequence scrubbed full-bleed, object-fit: cover
 *
 * plus a readout of frame position, frames decoded and long tasks. The
 * same numbers are on window.__lab for scripts.
 */
import { StrictMode, useEffect, useRef } from "react";
import type { RefObject } from "react";
import { createRoot } from "react-dom/client";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import "./film.css";
import {
  attachLenis,
  detachLenis,
  fitGuard,
  mediaUrl,
  onToneRelease,
  piecewise,
  remap,
  sceneProgress,
  setToneLock,
  smooth,
  toneUnderHeader,
  useFramePlayer,
  useScene,
} from "./index";
import type { FilmHandle, FramePlayerOptions } from "./index";

const asked = new URLSearchParams(window.location.search);
const number = (name: string) =>
  asked.has(name) ? Number(asked.get(name)) : undefined;
const options: FramePlayerOptions = {
  blend: asked.get("blend") !== "0",
  window: number("window"),
  keyEvery: number("key"),
};

const sceneStats = () => ({
  p: 0,
  position: 0,
  static: false,
  enters: 0,
  leaves: 0,
  renders: 0,
});
const stats = {
  y: 0,
  dir: 0,
  valley: sceneStats(),
  moon: sceneStats(),
  longTasks: 0,
  longest: 0,
};
const films: Record<"valley" | "moon", FilmHandle | null> = {
  valley: null,
  moon: null,
};
Object.assign(window, { __lab: { stats, films } });

/** A beat is fully there through the middle of its track. */
const fade = piecewise([
  [-0.45, 0],
  [-0.2, 1],
  [0.45, 1],
  [0.7, 0],
]);

const BEATS = {
  valley: [
    ["Valley sequence", "Frames with a see-through sky, over a CSS sky."],
    ["Scrub both ways", "Each frame cross-fades into the next."],
    ["Still in reach", "Tab here: a focused beat is never left faded out."],
  ],
  moon: [
    ["Moon sequence", "Opaque frames, full-bleed, object-fit: cover."],
    ["Fling it", "Fast scrolls fade between keyframes, then sharpen."],
    ["The end", "The last frame holds as the stage lets go."],
  ],
} as const;

function Beats({ name, to }: { name: "valley" | "moon"; to: string }) {
  return (
    <div className="film-col">
      {BEATS[name].map(([title, text], i) => (
        <div className="lab-track" key={title}>
          <div className="beat lab-beat">
            <h2>{title}</h2>
            <p>{text}</p>
            {i === 2 && <a href={to}>Jump to {to}</a>}
          </div>
        </div>
      ))}
    </div>
  );
}

/** What both demonstrations share: beats, the fit guard, the bookkeeping. */
function useLabScene(
  name: "valley" | "moon",
  section: RefObject<HTMLElement | null>,
  film: FilmHandle,
  /** The frames took over from the still picture, or gave it back. */
  swap: (live: boolean) => void,
  /** Whatever else the scene scrubs. */
  paint?: (p: number) => void,
) {
  films[name] = film;
  useScene(() => {
    const el = section.current;
    if (!el) return null;
    const mine = stats[name];
    const beats = [...el.querySelectorAll<HTMLElement>(".beat")];
    const tracks = beats.map(() => ({ top: 0, height: 1 }));
    let live = false;
    return {
      el,
      // frames start loading about a viewport before the scene arrives
      margin: window.innerHeight,
      measure(box, frame) {
        mine.static = fitGuard(el, [[beats[0], frame.vh * 0.6]]);
        beats.forEach((beat, i) => {
          const track = beat.parentElement!;
          const rect = track.getBoundingClientRect();
          tracks[i].top = rect.top + frame.y - box.top;
          tracks[i].height = rect.height;
        });
      },
      render(frame, box) {
        const p = sceneProgress(box, frame);
        stats.y = frame.y;
        stats.dir = frame.dir;
        mine.p = p;
        mine.renders++;
        // while the header sits over this scene, say what it is over
        toneUnderHeader(
          name,
          name === "moon" || p > 0.55 ? "dark" : "light",
          box,
          frame,
        );
        if (mine.static) return;
        for (let i = 0; i < beats.length; i++) {
          // how far the track's middle is from the middle of the screen
          const middle = box.top + tracks[i].top + tracks[i].height / 2;
          const off = (frame.y + frame.vh / 2 - middle) / tracks[i].height;
          beats[i].style.opacity = fade(off).toFixed(3);
        }
        paint?.(p);
        const player = film.current;
        if (player?.ready) {
          mine.position = p * (player.set.count - 1);
          player.draw(mine.position);
        }
        // styles are written when they change, not on every frame
        if (live !== !!player?.ready) {
          live = !live;
          swap(live);
        }
      },
      onEnter() {
        mine.enters++;
        film.start();
      },
      onLeave() {
        mine.leaves++;
        film.rest();
        setToneLock(name, null);
      },
    };
  }, []);
}

function Valley() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useRef<HTMLImageElement>(null);
  const night = useRef<HTMLDivElement>(null);
  const film = useFramePlayer(canvas, "valley", options);
  useLabScene(
    "valley",
    section,
    film,
    (live) => {
      // the frames take over from the still painting once they can scrub
      canvas.current!.style.opacity = live ? "1" : "0";
      still.current!.style.opacity = live ? "0" : "1";
    },
    (p) => {
      night.current!.style.opacity = smooth(remap(p, 0.25, 0.8, 0, 1)).toFixed(
        3,
      );
    },
  );
  const set = film.set;
  return (
    <section ref={section} id="valley" className="film">
      <Beats name="valley" to="#moon" />
      <div className="film-stage" aria-hidden="true">
        <div className="lab-sky lab-sky-day" />
        <div ref={night} className="lab-sky lab-sky-night" />
        <div className="lab-painting">
          <img
            ref={still}
            src={mediaUrl("images/moonlight/hero-mountains-day.webp")}
            alt=""
          />
          <canvas
            ref={canvas}
            style={
              set
                ? { left: `${set.cropX * 100}%`, width: `${set.cropW * 100}%` }
                : undefined
            }
          />
        </div>
      </div>
    </section>
  );
}

function Moon() {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const still = useRef<HTMLImageElement>(null);
  const film = useFramePlayer(canvas, "moon", options);
  useLabScene("moon", section, film, (live) => {
    canvas.current!.style.opacity = live ? "1" : "0";
    if (still.current) still.current.style.opacity = live ? "0" : "1";
  });
  return (
    <section ref={section} id="moon" className="film">
      <Beats name="moon" to="#valley" />
      <div className="film-stage" aria-hidden="true">
        {film.set && (
          <img
            ref={still}
            className="lab-fill"
            src={mediaUrl(film.set.first)}
            alt=""
          />
        )}
        <canvas ref={canvas} className="lab-fill" />
      </div>
    </section>
  );
}

function Readout() {
  const out = useRef<HTMLPreElement>(null);
  useEffect(() => {
    let seen: PerformanceObserver | undefined;
    try {
      seen = new PerformanceObserver((list) => {
        for (const task of list.getEntries()) {
          stats.longTasks++;
          stats.longest = Math.max(stats.longest, Math.round(task.duration));
        }
      });
      seen.observe({ entryTypes: ["longtask"] });
    } catch {
      // no long-task timing in this browser
    }
    const line = (name: "valley" | "moon") => {
      const s = stats[name];
      const player = films[name]?.current;
      const set = films[name]?.set;
      const size = set ? `${set.w}x${set.h}` : "no set";
      const state = !player
        ? "no player"
        : `${player.decoded} decoded, ${player.loaded}/${player.set.count} loaded${player.failed ? ", FAILED" : player.ready ? "" : ", loading"}`;
      return `${name.padEnd(6)} p ${s.p.toFixed(3)}  frame ${s.position.toFixed(2).padStart(5)}  ${size}${s.static ? " static" : ""}\n         ${state}`;
    };
    // a few times a second and never from the scroll path: the readout
    // must not show up in what it measures
    const timer = window.setInterval(() => {
      const text = `y ${Math.round(stats.y)}  dir ${stats.dir}\n${line("valley")}\n${line("moon")}\nlong tasks ${stats.longTasks}  longest ${stats.longest} ms`;
      if (out.current && out.current.textContent !== text)
        out.current.textContent = text;
    }, 250);
    return () => {
      seen?.disconnect();
      window.clearInterval(timer);
    };
  }, []);
  return <pre ref={out} className="lab-readout" aria-hidden="true" />;
}

function Lab() {
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    // stand-in for the site's sampler: back to "light" when no scene locks
    const off = onToneRelease(() => {
      if (header.current) header.current.dataset.tone = "light";
    });
    if (!asked.has("lenis")) return off;
    // the site's own Lenis settings (useParkMotion.ts)
    const lenis = new Lenis({
      autoRaf: false,
      duration: 0.9,
      smoothWheel: true,
      syncTouch: false,
    });
    // ?lenis=detached leaves the clock on its native listener, to show the
    // frame of lag that attachLenis removes
    if (asked.get("lenis") !== "detached") attachLenis(lenis);
    let id = requestAnimationFrame(function loop(time) {
      lenis.raf(time);
      id = requestAnimationFrame(loop);
    });
    return () => {
      off();
      cancelAnimationFrame(id);
      detachLenis(lenis);
      lenis.destroy();
    };
  }, []);
  return (
    <>
      <header
        ref={header}
        className="float-header lab-header"
        data-tone="light"
      />
      <main>
        <section className="lab-pad">
          <h1>Film lab</h1>
          <p>A development harness for src/film. Scroll down.</p>
        </section>
        <Valley />
        <section className="lab-pad">
          <p>Between the scenes.</p>
        </section>
        <Moon />
        <section className="lab-pad">
          <p>The end.</p>
        </section>
      </main>
      <Readout />
    </>
  );
}

createRoot(document.getElementById("lab")!).render(
  <StrictMode>
    <Lab />
  </StrictMode>,
);
