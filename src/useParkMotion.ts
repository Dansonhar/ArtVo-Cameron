import { useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { attachLenis, detachLenis } from "./film/clock";
gsap.registerPlugin(ScrollTrigger);
let scrolling: Lenis | undefined;
export function scrollParkTo(element: HTMLElement, smooth: boolean) {
  if (!scrolling) return false;
  scrolling.scrollTo(element, {
    offset: -110,
    immediate: !smooth,
    duration: 0.9,
  });
  return true;
}

/** Scroll to a page position through Lenis when it is running. */
export function scrollParkToY(y: number, smooth: boolean) {
  if (!scrolling) return false;
  // A native scroll Lenis has not heard about yet would leave it believing
  // it is already at `y`; catch it up before asking it to travel.
  const here = window.scrollY;
  if (!scrolling.isScrolling && Math.abs(scrolling.targetScroll - here) > 2)
    scrolling.scrollTo(here, { immediate: true });
  scrolling.scrollTo(y, { immediate: !smooth, duration: 1.1 });
  return true;
}

// Motion/React retains ownership of existing entrances, card tilt and routes.
// GSAP drives celestial scenery, scroll-linked map discovery and pointer depth.
export function useParkMotion(page: string) {
  useLayoutEffect(() => {
    const root = document.querySelector<HTMLElement>(".moonlight-site")!;
    const media = gsap.matchMedia();
    media.add(
      "(prefers-reduced-motion: no-preference) and (pointer: fine)",
      () => {
        const lenis = new Lenis({
          autoRaf: false,
          duration: 0.9,
          smoothWheel: true,
          syncTouch: false,
          prevent: (node) =>
            Boolean(node.closest("dialog, .mobile-nav, .map-list, textarea")),
        });
        scrolling = lenis;
        const tick = (time: number) => lenis.raf(time * 1000);
        lenis.on("scroll", ScrollTrigger.update);
        // scroll scenes render in the same frame Lenis moves the page
        attachLenis(lenis);
        gsap.ticker.add(tick);
        root.dataset.motion = "ready";
        const ctx = gsap.context(() => {
          // (home: the opening and the journey are scrubbed by the valley
          // film's own scene on the scroll clock, home/valley/scene.ts;
          // there is no ScrollTrigger on the home page)
          if (page === "map") {
            // The bar is scaled on its own element (a variable on the site
            // root would restyle the whole page each frame), and a pin is
            // written only when it crosses between waiting and revealed.
            const bar = root.querySelector<HTMLElement>(
              ".map-story-progress span",
            );
            const pins = [...root.querySelectorAll<HTMLElement>(".map-pin")];
            /** How many pins are revealed; -1 before the first update. */
            let shown = -1;
            ScrollTrigger.create({
              trigger: ".map-layout",
              start: "top 85%",
              end: "bottom 65%",
              onUpdate: (self) => {
                if (bar)
                  bar.style.transform = `scaleX(${self.progress.toFixed(4)})`;
                // pin i is revealed once progress reaches i / count
                const next = Math.min(
                  pins.length,
                  Math.floor(self.progress * pins.length) + 1,
                );
                if (next === shown) return;
                const from = shown < 0 ? 0 : Math.min(shown, next);
                const to = shown < 0 ? pins.length : Math.max(shown, next);
                for (let i = from; i < to; i++)
                  pins[i].dataset.revealed = String(i < next);
                shown = next;
              },
            });
          }
        }, root);
        // (pointer depth for the opening: home/valley/pointer.ts. Magnetic
        // pull is reserved for the main ticket calls to action,
        // [data-magnetic] in App.tsx, rather than applied to every button.)
        const observer = new MutationObserver(() => {
          if (root.querySelector("dialog[open]")) lenis.stop();
          else lenis.start();
        });
        observer.observe(root, {
          subtree: true,
          attributes: true,
          attributeFilter: ["open"],
        });
        let timer: ReturnType<typeof setTimeout>;
        const resize = new ResizeObserver(() => {
          clearTimeout(timer);
          timer = setTimeout(() => ScrollTrigger.refresh(), 160);
        });
        resize.observe(root);
        return () => {
          ctx.revert();
          observer.disconnect();
          resize.disconnect();
          clearTimeout(timer);
          gsap.ticker.remove(tick);
          detachLenis(lenis);
          lenis.destroy();
          scrolling = undefined;
          delete root.dataset.motion;
          root
            .querySelector<HTMLElement>(".map-story-progress span")
            ?.style.removeProperty("transform");
          root
            .querySelectorAll<HTMLElement>(".map-pin")
            .forEach((p) => delete p.dataset.revealed);
        };
      },
    );
    return () => media.revert();
  }, [page]);
}
