import { useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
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
export function useParkMotion(page: string, paused: boolean) {
  useLayoutEffect(() => {
    const root = document.querySelector<HTMLElement>(".moonlight-site")!;
    if (paused) return;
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
        gsap.ticker.add(tick);
        root.dataset.motion = "ready";
        const ctx = gsap.context(() => {
          if (page === "home") {
            gsap.to(".celestial-environment", {
              yPercent: 8,
              ease: "none",
              scrollTrigger: {
                trigger: ".opening",
                start: "top top",
                end: "bottom top",
                scrub: 0.6,
              },
            });
            gsap.to(".celestial-environment .mountain-far", {
              y: 12,
              ease: "none",
              scrollTrigger: {
                trigger: ".opening",
                start: "top top",
                end: "bottom top",
                scrub: 1,
              },
            });
            gsap.to(".celestial-environment .mountain-near", {
              y: 28,
              ease: "none",
              scrollTrigger: {
                trigger: ".opening",
                start: "top top",
                end: "bottom top",
                scrub: 0.6,
              },
            });
            // Scene 01 · Arrival: the headline lifts away, the portals settle
            // back into the landscape and the foreground planting rises.
            const arrival = {
              trigger: ".opening",
              start: "top top",
              end: "bottom top",
              scrub: 0.7,
            };
            gsap.to(".opening .hero-head", {
              y: -110,
              opacity: 0.4,
              ease: "none",
              scrollTrigger: arrival,
            });
            gsap.to(".opening .portals", {
              y: -60,
              scale: 0.93,
              ease: "none",
              scrollTrigger: arrival,
            });
            gsap.to(".opening .hero-foreground", {
              y: -150,
              ease: "none",
              scrollTrigger: arrival,
            });
            gsap.to(".cloud-far", {
              x: 25,
              duration: 14,
              repeat: -1,
              yoyo: true,
              ease: "sine.inOut",
            });
            gsap.to(".cloud-near", {
              x: -30,
              duration: 11,
              repeat: -1,
              yoyo: true,
              ease: "sine.inOut",
            });
            gsap.to(".celestial-stars circle:nth-child(5n)", {
              opacity: 0.25,
              duration: 2.8,
              stagger: 0.15,
              repeat: -1,
              yoyo: true,
              ease: "sine.inOut",
            });
          }
          if (page === "map") {
            ScrollTrigger.create({
              trigger: ".map-layout",
              start: "top 85%",
              end: "bottom 65%",
              onUpdate: (self) => {
                root.style.setProperty("--map-progress", String(self.progress));
                root
                  .querySelectorAll<HTMLElement>(".map-pin")
                  .forEach(
                    (p, i, all) =>
                      (p.dataset.revealed = String(
                        self.progress >= i / all.length,
                      )),
                  );
              },
            });
          }
        }, root);
        const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
        const move = (e: PointerEvent) => {
          if (!fine.matches) return;
          const el = e.target as HTMLElement;
          const portal = el.closest<HTMLElement>(".portal");
          if (portal) {
            const r = portal.getBoundingClientRect();
            portal.style.setProperty(
              "--pointer-x",
              `${((e.clientX - r.left) / r.width) * 100}%`,
            );
            portal.style.setProperty(
              "--pointer-y",
              `${((e.clientY - r.top) / r.height) * 100}%`,
            );
          }
          const opening = el.closest<HTMLElement>(".opening");
          if (opening) {
            const r = opening.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - 0.5,
              y = (e.clientY - r.top) / r.height - 0.5;
            gsap.to(".celestial-environment", {
              x: x * 16,
              y: y * 7,
              duration: 1,
              overwrite: "auto",
            });
            // Every [data-depth] layer reads these through CSS `translate`,
            // scaled by its own --d, so near layers travel further.
            gsap.to(opening, {
              "--hx": x * 34,
              "--hy": y * 16,
              duration: 1.2,
              ease: "power3.out",
              overwrite: "auto",
            });
          }
          // Magnetic pull is reserved for the main ticket calls to action
          // ([data-magnetic], App.tsx) rather than applied to every button.
        };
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
        root.addEventListener("pointermove", move);
        return () => {
          ctx.revert();
          observer.disconnect();
          resize.disconnect();
          clearTimeout(timer);
          root.removeEventListener("pointermove", move);
          gsap.ticker.remove(tick);
          lenis.destroy();
          scrolling = undefined;
          delete root.dataset.motion;
          root.style.removeProperty("--map-progress");
          root
            .querySelector<HTMLElement>(".opening")
            ?.style.removeProperty("--hx");
          root
            .querySelector<HTMLElement>(".opening")
            ?.style.removeProperty("--hy");
          root
            .querySelectorAll<HTMLElement>(".map-pin")
            .forEach((p) => delete p.dataset.revealed);
        };
      },
    );
    return () => media.revert();
  }, [page, paused]);
}
