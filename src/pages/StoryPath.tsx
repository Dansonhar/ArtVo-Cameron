/*
 * Astrobani's winding path behind her three story stops.
 *
 * The line runs from the top of the story past each stop in turn and ends
 * above the button below them. There are two routes, and the stylesheet
 * shows the one that suits the layout. On wide screens the line bends
 * behind the pictures and crosses the gaps between the rows, so it never
 * runs behind the words, and a small Astrobani walks it (the page film
 * moves her, see film/pages.ts): she is decoration, part of the map and
 * never fixed to the screen. On narrow screens it is the plain S.
 *
 * The dotted line is one path; the golden trail over it is cut into the
 * path's four curves, each in its own small box, so a stretch can fade in
 * by opacity alone as the story reaches it. Without the film the whole
 * trail is simply there.
 */
import { asset } from "../ui";

/** The viewBox every stretch is cut from. */
const W = 1000;
const H = 1250;

/**
 * The curves of a route, start to end: M x y C x y x y x y. A curve only
 * ever runs down the page, which is how the page film finds the point of
 * the line at a given height.
 */
type Curve = readonly number[];

/**
 * Wide screens, where the stops zigzag. Each curve ends at the middle of a
 * stop's picture (the last, above the button), where the rows of the story
 * put them: 14%, 48% and 81% of the way down.
 */
const WIDE: Curve[] = [
  // along the top, clear of the first stop's words, then down to its picture
  [500, 0, 500, 32, 135, -11, 135, 178],
  // through the gap under those words and over the second stop's card
  [135, 178, 135, 533, 590, 339, 590, 597],
  [590, 597, 590, 888, 195, 726, 195, 1017],
  // out under the last stop's words to stand on the button
  [195, 1017, 195, 1250, 350, 1250, 520, 1250],
];

/**
 * Narrow screens, where the stops stack in the middle and their words
 * stand on a card: the even S this page has always drawn there.
 */
const TALL: Curve[] = [
  [500, 0, 500, 120, 180, 140, 180, 300],
  [180, 300, 180, 460, 820, 470, 820, 640],
  [820, 640, 820, 810, 220, 820, 220, 990],
  [220, 990, 220, 1160, 520, 1140, 520, 1250],
];

const handles = (c: Curve) => `C${c.slice(2).join(" ")}`;
const curve = (c: Curve) => `M${c[0]} ${c[1]}${handles(c)}`;

/** One route: its dotted line, and the golden stretches over it. */
function Route({ name, curves }: { name: string; curves: Curve[] }) {
  const whole = curves.map((c, i) => (i ? handles(c) : curve(c))).join("");
  return (
    <>
      <svg
        className={`pgf-route-${name}`}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
      >
        <path className="path-ghost" d={whole} />
      </svg>
      {curves.map((c, i) => {
        // each curve runs between two points that share no x or y and
        // stays inside the box they span: the box is the curve's own
        const x = Math.min(c[0], c[6]);
        const y = c[1];
        const w = Math.abs(c[6] - c[0]);
        const h = c[7] - c[1];
        return (
          <svg
            key={i}
            className={`pgf-trail pgf-route-${name}`}
            viewBox={`${x} ${y} ${w} ${h}`}
            preserveAspectRatio="none"
            // where this stretch starts and ends, as a share of the path
            data-from={y / H}
            data-to={(y + h) / H}
            style={{
              left: `${(x / W) * 100}%`,
              top: `${(y / H) * 100}%`,
              width: `${(w / W) * 100}%`,
              height: `${(h / H) * 100}%`,
            }}
          >
            <path className="pgf-trail-under" d={curve(c)} />
            <path className="pgf-trail-line" d={curve(c)} />
          </svg>
        );
      })}
    </>
  );
}

export function StoryPath() {
  return (
    <div className="story-path" aria-hidden="true">
      <Route name="wide" curves={WIDE} />
      <Route name="tall" curves={TALL} />
      <img
        className="pgf-rider"
        src={asset("astrobani-hello-cut.webp")}
        alt=""
        width="528"
        height="794"
        loading="lazy"
        draggable={false}
      />
    </div>
  );
}
