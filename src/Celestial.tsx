import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
gsap.registerPlugin(MotionPathPlugin);

const STARS = Array.from({ length: 32 }, (_, i) => ({
  cx: 30 + ((i * 137) % 940),
  cy: 16 + ((i * 47) % 210),
  r: i % 4 === 0 ? 1.8 : 0.8,
}));
const star = (st: (typeof STARS)[number], i: number) => (
  <circle key={i} {...st} fill="#fff3cc" />
);

// Decorative scene: East is always left, West always right. Hidden bodies are
// reset behind the horizon; visible bodies only ever move east-to-west.
export function Celestial({
  night,
  paused,
}: {
  night: boolean;
  paused: boolean;
}) {
  const scene = useRef<HTMLDivElement>(null);
  const request = useRef<(value: boolean) => void>(() => {});
  useLayoutEffect(() => {
    const el = scene.current!;
    const sun = el.querySelector(".celestial-sun")!;
    const moon = el.querySelector(".celestial-moon")!;
    const stars = el.querySelector(".celestial-stars")!;
    const top = el.querySelector(".sky-top")!;
    const bottom = el.querySelector(".sky-bottom")!;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let current = night;
    let desired = night;
    let busy = false;
    let timeline: gsap.core.Timeline | undefined;
    const arc = [
      { x: -60, y: 380 },
      { x: 240, y: 115 },
      { x: 500, y: 58 },
      { x: 760, y: 115 },
      { x: 1060, y: 380 },
    ];
    const position = (body: Element, progress: number) =>
      gsap.set(body, {
        motionPath: {
          path: arc,
          fromCurrent: false,
          start: progress,
          end: progress,
          curviness: 1.3,
          autoRotate: false,
        },
      });
    const finish = (value: boolean) => {
      position(sun, value ? 1 : 0.43);
      position(moon, value ? 0.43 : 1);
      gsap.set(sun, { opacity: value ? 0 : 1 });
      gsap.set(moon, { opacity: value ? 1 : 0 });
      gsap.set(stars, { opacity: value ? 0.9 : 0 });
      gsap.set(top, { attr: { "stop-color": value ? "#111936" : "#71bcee" } });
      gsap.set(bottom, {
        attr: { "stop-color": value ? "#655080" : "#f6e4be" },
      });
      gsap.set(el, { "--dusk": value ? 1 : 0 });
      el.dataset.phase = value ? "night" : "day";
    };
    finish(current);
    const run = () => {
      if (busy || current === desired) return;
      const target = desired;
      if (reduced.matches || paused) {
        current = target;
        finish(target);
        return;
      }
      busy = true;
      el.dataset.phase = target ? "sunset" : "sunrise";
      const outgoing = target ? sun : moon;
      const incoming = target ? moon : sun;
      // Incoming object is fully occluded below the eastern mountain ridge.
      position(incoming, 0);
      gsap.set(incoming, { opacity: 0 });
      timeline = gsap.timeline({
        onComplete: () => {
          current = target;
          busy = false;
          finish(target);
          run();
        },
      });
      timeline
        .to(
          outgoing,
          {
            motionPath: {
              path: arc,
              fromCurrent: false,
              start: 0.43,
              end: 1,
              curviness: 1.3,
            },
            duration: 1.55,
            ease: "power1.inOut",
          },
          0,
        )
        .to(outgoing, { opacity: 0, duration: 0.35 }, 1.15)
        .to(
          top,
          {
            attr: { "stop-color": target ? "#9c6d9d" : "#a179b3" },
            duration: 1.25,
            ease: "sine.inOut",
          },
          0,
        )
        .to(bottom, { attr: { "stop-color": "#f2ab77" }, duration: 1.25 }, 0)
        .to(
          top,
          {
            attr: { "stop-color": target ? "#111936" : "#71bcee" },
            duration: 1.55,
          },
          1.25,
        )
        .to(
          bottom,
          {
            attr: { "stop-color": target ? "#655080" : "#f6e4be" },
            duration: 1.55,
          },
          1.25,
        )
        .to(incoming, { opacity: 1, duration: 0.4 }, 1.25)
        .to(
          incoming,
          {
            motionPath: {
              path: arc,
              fromCurrent: false,
              start: 0,
              end: 0.43,
              curviness: 1.3,
            },
            duration: 1.55,
            ease: "power1.inOut",
          },
          1.25,
        )
        .to(
          stars,
          { opacity: target ? 0.9 : 0, duration: 1.5 },
          target ? 1.05 : 0,
        )
        .to(
          el,
          { "--dusk": target ? 1 : 0, duration: 2.8, ease: "sine.inOut" },
          0,
        );
    };
    request.current = (value) => {
      desired = value;
      run();
    };
    const preference = () => {
      if (reduced.matches || paused) {
        timeline?.kill();
        busy = false;
        current = desired;
        finish(current);
      }
    };
    reduced.addEventListener("change", preference);
    return () => {
      timeline?.kill();
      request.current = () => {};
      reduced.removeEventListener("change", preference);
    };
    // The scene owns its timeline for its lifetime; later requests are queued.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused]);
  useLayoutEffect(() => request.current(night), [night]);
  return (
    <div ref={scene} className="celestial-environment" aria-hidden="true">
      <svg
        viewBox="0 0 1000 400"
        preserveAspectRatio="xMidYMid slice"
        className="celestial-sky"
      >
        <defs>
          <linearGradient id="garden-sky" x2="0" y2="1">
            <stop className="sky-top" stopColor="#111936" />
            <stop className="sky-bottom" offset="1" stopColor="#655080" />
          </linearGradient>
          <radialGradient id="sun-glow">
            <stop stopColor="#fff9d0" />
            <stop offset=".4" stopColor="#ffdf86" stopOpacity=".7" />
            <stop offset="1" stopColor="#ffc98a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path fill="url(#garden-sky)" d="M0 0H1000V400H0Z" />
        <g className="celestial-stars">
          {STARS.filter((_, i) => (i + 1) % 5 !== 0).map(star)}
        </g>
        <g className="celestial-sun">
          <circle r="65" fill="url(#sun-glow)" />
          <circle r="23" fill="#ffe6a1" />
        </g>
        <g className="celestial-moon">
          <circle r="42" fill="#dfd6ff" opacity=".08" />
          <circle r="20" fill="#fff4d4" />
          <circle cx="7" cy="-7" r="17" fill="#545278" />
        </g>
        <g className="sky-cloud cloud-far" fill="#fff" opacity=".2">
          <path d="M95 120c-18-17-47-5-47 12-25-7-35 21-10 25h135c28-4 14-34-8-28-4-30-46-36-70-9Z" />
        </g>
        <g className="sky-cloud cloud-near" fill="#fff" opacity=".3">
          <path d="M740 95c-18-17-47-5-47 12-25-7-35 21-10 25h135c28-4 14-34-8-28-4-30-46-36-70-9Z" />
        </g>
        <path
          className="mountain-far"
          fill="#697691"
          d="M0 355 120 235 205 295 350 215 490 335 670 225 790 302 910 210 1000 320V400H0Z"
        />
        <path
          className="mountain-near"
          fill="#364f64"
          d="M0 385 140 310 280 360 430 285 550 370 720 295 860 350 1000 270V400H0Z"
        />
        <g className="garden-lights" fill="#ffdfa0">
          {Array.from({ length: 15 }, (_, i) => (
            <circle key={i} cx={35 + i * 67} cy={365 + (i % 3) * 8} r="2.5" />
          ))}
        </g>
      </svg>
      {/* Twinkling stars live on their own layers: fading a whole layer is
          done by the GPU, while changing circles inside the sky would
          repaint the full-width sky every frame. */}
      {[0, 1].map((k) => (
        <span key={k} className={`celestial-twinkle tw-${k}`}>
          <svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid slice">
            {STARS.filter(
              (_, i) => (i + 1) % 5 === 0 && (i + 1) % 10 === (k ? 0 : 5),
            ).map(star)}
          </svg>
        </span>
      ))}
      <span className="horizon-east">EAST</span>
      <span className="horizon-west">WEST</span>
    </div>
  );
}
