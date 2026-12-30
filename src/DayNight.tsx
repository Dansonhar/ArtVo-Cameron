/**
 * "One Garden. Two Kinds of Magic." — a day in the garden, told by scroll.
 *
 * This is the text column of the valley film (home/ValleyFilm.tsx): four
 * chapters in normal flow over the pinned stage. Each chapter names the time
 * of day it belongs to (data-time) and the film reaches that time where the
 * site's anchor navigation lands for it, so copy and sky always agree.
 *
 * A chapter's copy is a .beat: it holds its place under the header while the
 * chapter scrolls by, and the film hands it over to the next one. Chapters
 * overlap a little (see the grid in valley.css), so both beats are held
 * still for that hand-over.
 */
import type { ReactNode } from "react";
import { Moon, Sun } from "lucide-react";
import { asset } from "./ui";

/** From this time on the film counts as night (copy, chips, header). */
export const NIGHT_FROM = 0.76;

/** The Hobbit House, photographed by day and lit by night. */
export const PHOTO = {
  day: {
    file: "hobbit-day",
    widths: [640, 1000, 1600],
    alt: "Site photo of the Hobbit House, mushroom and flower beds on a bright day",
    chip: "Site photo · Hobbit House",
  },
  night: {
    file: "hobbit-night",
    widths: [640, 1000],
    alt: "The Hobbit House glowing with warm light — proposed lighting concept",
    chip: "Lighting concept · Hobbit House",
  },
} as const;

/** src and srcSet of one of the two photos (the largest copy is the file). */
export function photoSources(kind: keyof typeof PHOTO) {
  const { file, widths } = PHOTO[kind];
  const full = widths[widths.length - 1];
  const name = (w: number) =>
    asset(w === full ? `${file}.webp` : `${file}-${w}.webp`);
  return {
    src: name(full),
    srcSet: widths.map((w) => `${name(w)} ${w}w`).join(", "),
  };
}

/**
 * The photo inside a chapter: phones and tablets, and the static layout.
 * Wide screens show one framed window on the stage instead (valley/Stage).
 */
function Snapshot({ kind }: { kind: keyof typeof PHOTO }) {
  return (
    <figure className="vf-snap">
      <img
        {...photoSources(kind)}
        sizes="(max-width: 640px) 92vw, 600px"
        alt={PHOTO[kind].alt}
        width="1600"
        height="900"
        loading="lazy"
        decoding="async"
      />
      <figcaption className="chip">{PHOTO[kind].chip}</figcaption>
    </figure>
  );
}

export function Journey({ title }: { title: ReactNode }) {
  return (
    <div className="day-night" id="day-night">
      <div className="vf-chapter vf-ch-intro" data-time="0.1">
        <div className="beat vf-beat">
          <div className="vf-card">
            {title}
            <p className="vf-hint" aria-hidden="true">
              Keep scrolling to watch the day go by
            </p>
          </div>
        </div>
      </div>

      <div className="vf-chapter vf-ch-day" id="daylight" data-time="0.42">
        <div className="beat vf-beat">
          <div className="vf-card">
            <span className="vf-time">
              <Sun size={18} aria-hidden="true" /> Morning to midday
            </span>
            <h3 tabIndex={-1} data-focus-target>
              Explore by daylight
            </h3>
            <p>
              Find the Hobbit House, colourful paths and giant garden
              sculptures.
            </p>
          </div>
          <Snapshot kind="day" />
        </div>
      </div>

      <div
        className="vf-chapter vf-ch-dusk"
        data-time="0.71"
        data-arrive="0.67"
      >
        <div className="beat vf-beat">
          <div className="vf-card">
            <span className="vf-time">
              <Sun size={18} aria-hidden="true" /> Golden hour
            </span>
            <h3>Golden hour in the Highlands</h3>
          </div>
        </div>
      </div>

      <div className="vf-chapter vf-ch-night" id="moonrise" data-time="0.94">
        <div className="beat vf-beat">
          <div className="vf-card">
            <span className="vf-time">
              <Moon size={18} aria-hidden="true" /> Moonrise
            </span>
            <h3 tabIndex={-1} data-focus-target>
              Explore by moonlight
            </h3>
            <p>See the garden’s illuminated arches, paths and landmarks.</p>
          </div>
          <Snapshot kind="night" />
        </div>
      </div>
    </div>
  );
}
