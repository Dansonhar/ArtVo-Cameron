/*
 * Pointer depth for the opening (mouse and trackpad only): as the pointer
 * crosses the screen the near layers lean further than the far ones.
 *
 * One eased value drives five layers through the CSS `translate` property,
 * which adds to the `transform` the scroll scene writes instead of fighting
 * it. No variable is written and nothing is restyled below these layers.
 */
import gsap from "gsap";
import { FLAGS, reducedMotion } from "../../film";

/** [layer, px across, px down] for a pointer at the edge of the screen. */
const LAYERS: [string, number, number][] = [
  [".celestial-environment", 16, 7],
  [".hero-clouds", 30, 14],
  // (across only: the valley stands on the lower edge of the screen)
  [".vf-valley", 20, 0],
  [".portals", -12, -6],
  [".hero-foreground", 54, 26],
];

/** Start leaning the opening's layers; returns the stop function. */
export function pointerDepth(section: HTMLElement): () => void {
  const opening = section.querySelector<HTMLElement>(".opening");
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (!FLAGS.pointerDepth || !opening) return () => {};

  const layers = LAYERS.flatMap(([q, x, y]) => {
    const el = section.querySelector<HTMLElement>(q);
    return el ? [{ el, x, y }] : [];
  });
  /** Where the pointer is, -0.5 .. 0.5 each way from the screen's middle. */
  const lean = { x: 0, y: 0 };
  const apply = () => {
    for (const l of layers)
      l.el.style.translate = `${(lean.x * l.x).toFixed(2)}px ${(lean.y * l.y).toFixed(2)}px`;
  };
  const ease = { duration: 1.2, ease: "power3.out" };
  const toX = gsap.quickTo(lean, "x", { ...ease, onUpdate: apply });
  const toY = gsap.quickTo(lean, "y", ease);

  // (the window's size is read here, never in the pointer handler)
  let w = window.innerWidth;
  let h = window.innerHeight;
  const resize = () => {
    w = window.innerWidth;
    h = window.innerHeight;
  };
  const move = (e: PointerEvent) => {
    if (!fine.matches || reducedMotion() || e.pointerType === "touch") return;
    toX(e.clientX / w - 0.5);
    toY(e.clientY / h - 0.5);
  };
  const leave = () => {
    toX(0);
    toY(0);
  };
  opening.addEventListener("pointermove", move);
  opening.addEventListener("pointerleave", leave);
  window.addEventListener("resize", resize);
  return () => {
    opening.removeEventListener("pointermove", move);
    opening.removeEventListener("pointerleave", leave);
    window.removeEventListener("resize", resize);
    gsap.killTweensOf(lean);
    for (const l of layers) l.el.style.removeProperty("translate");
  };
}
