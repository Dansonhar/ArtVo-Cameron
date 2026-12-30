/*
 * The cloud wipe that meets a page when it arrives: two cloud cut-outs sweep
 * in over the new page and part, in under half a second (shell.css).
 *
 * It is decoration on top of a page that is already there: the route, the
 * scroll reset and focus never wait for it, and it never takes a click. App
 * calls play() after a page change; the overlay leaves the page as soon as
 * the clouds have gone.
 */
import { useEffect, useImperativeHandle, useRef, useState } from "react";
import type { Ref } from "react";
import { useReducedMotion } from "motion/react";
import { FLAGS } from "./film/flags";
import { asset } from "./ui";

export type RouteWipeHandle = { play: () => void };

/** From the left, from the right. */
const CLOUDS = ["clouds/cloud-b.webp", "clouds/cloud-c.webp"] as const;
/** Twice the wipe: the overlay never outstays this, whatever happens. */
const BACKSTOP = 900;

// kept so the fetched clouds stay in memory for the first wipe
const ahead: HTMLImageElement[] = [];

export function RouteWipe({ ref }: { ref?: Ref<RouteWipeHandle> }) {
  const reduce = useReducedMotion();
  const on = FLAGS.routeWipe && !reduce;
  // which wipe is on the page (each play gets a fresh overlay); 0 for none
  const [run, setRun] = useState(0);
  const played = useRef(0);

  useImperativeHandle(
    ref,
    () => ({
      play: () => {
        if (on) setRun(++played.current);
      },
    }),
    [on],
  );

  // Fetch the clouds once the page has settled (on the home page they are
  // the hero's own, so this is free), so the first wipe does not wait.
  useEffect(() => {
    if (!on || ahead.length) return;
    const timer = setTimeout(() => {
      for (const cloud of CLOUDS) {
        const img = new Image();
        img.src = asset(cloud);
        ahead.push(img);
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [on]);

  // Should the clouds never report that they finished, leave anyway.
  useEffect(() => {
    if (!run) return;
    const timer = setTimeout(() => setRun(0), BACKSTOP);
    return () => clearTimeout(timer);
  }, [run]);

  if (!run) return null;
  return (
    <div
      key={run}
      className="route-wipe"
      aria-hidden="true"
      onAnimationEnd={() => setRun(0)}
    >
      <img
        className="route-wipe-cloud route-wipe-l"
        src={asset(CLOUDS[0])}
        alt=""
      />
      <img
        className="route-wipe-cloud route-wipe-r"
        src={asset(CLOUDS[1])}
        alt=""
      />
    </div>
  );
}
