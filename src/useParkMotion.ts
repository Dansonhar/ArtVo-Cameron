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
          const opening = el.closest(".opening");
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
            gsap.to(".opening .sky", {
              x: x * 7,
              y: y * 3,
              duration: 1,
              overwrite: "auto",
            });
          }
          const button = el.closest<HTMLElement>(".button");
          if (button) {
            const r = button.getBoundingClientRect();
            gsap.to(button, {
              x: (e.clientX - r.left - r.width / 2) * 0.07,
              y: (e.clientY - r.top - r.height / 2) * 0.1,
              duration: 0.3,
              overwrite: "auto",
            });
          }
        };
        const leave = (e: PointerEvent) => {
          const b = (e.target as HTMLElement).closest<HTMLElement>(".button");
          if (b && !b.contains(e.relatedTarget as Node | null))
            gsap.to(b, { x: 0, y: 0, duration: 0.4, overwrite: "auto" });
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
        root.addEventListener("pointerout", leave);
        return () => {
          ctx.revert();
          observer.disconnect();
          resize.disconnect();
          clearTimeout(timer);
          root.removeEventListener("pointermove", move);
          root.removeEventListener("pointerout", leave);
          gsap.ticker.remove(tick);
          lenis.destroy();
          scrolling = undefined;
          delete root.dataset.motion;
          root.style.removeProperty("--map-progress");
          root
            .querySelectorAll<HTMLElement>(".map-pin")
            .forEach((p) => delete p.dataset.revealed);
          gsap.killTweensOf(root.querySelectorAll(".button"));
          gsap.set(root.querySelectorAll(".button"), {
            clearProps: "transform",
          });
        };
      },
    );
    return () => media.revert();
  }, [page, paused]);
}
