/*
 * A day and a night photograph, stacked to cross-fade with the theme.
 *
 * The theme rules (styles.css) key on .dn-image, .dn-day and .dn-night.
 * The smaller copies of each picture are offered to smaller screens.
 */
import { useState } from "react";
import { asset } from "../ui";

/** A picture's files, smallest first, each with its width in pixels. */
export type Copies = readonly (readonly [file: string, width: number])[];

const srcSet = (copies: Copies) =>
  copies.map(([file, width]) => `${asset(file)} ${width}w`).join(", ");
const largest = (copies: Copies) => asset(copies[copies.length - 1][0]);

/** The pictures the inner pages show, with the copies made of each. */
export const GARDEN_DAY: Copies = [
  ["garden-day-640.webp", 640],
  ["garden-day-960.webp", 960],
  ["garden-day.webp", 1200],
];
export const GALAXY_NIGHT: Copies = [
  ["galaxy-night-640.webp", 640],
  ["galaxy-night.webp", 1000],
];
export const GALLERY_DAY: Copies = [
  ["museum-640.webp", 640],
  ["museum-960.webp", 960],
  ["museum.jpg", 1920],
];
export const GALLERY_NIGHT: Copies = [["museum-night.webp", 1000]];

export function DayNightPhoto({
  day,
  night,
  dayAlt,
  nightAlt,
  sizes,
  showNight,
}: {
  day: Copies;
  night: Copies;
  dayAlt: string;
  nightAlt: string;
  /** How wide the picture is shown, as the img sizes attribute. */
  sizes: string;
  /** The theme on show. */
  showNight: boolean;
}) {
  // The picture of the other theme is fetched only once that theme has been
  // shown: until then its layer borrows the picture on show (one download,
  // not two), and the theme rules keep that layer transparent.
  const [seen, setSeen] = useState({ day: !showNight, night: showNight });
  if (showNight ? !seen.night : !seen.day)
    setSeen({ ...seen, [showNight ? "night" : "day"]: true });
  const dayCopies = seen.day ? day : night;
  const nightCopies = seen.night ? night : day;
  return (
    <div className="dn-image">
      <img
        className="dn-day"
        src={largest(dayCopies)}
        srcSet={srcSet(dayCopies)}
        sizes={sizes}
        alt={dayAlt}
        loading="lazy"
      />
      <img
        className="dn-night"
        src={largest(nightCopies)}
        srcSet={srcSet(nightCopies)}
        sizes={sizes}
        alt={nightAlt}
        loading="lazy"
      />
    </div>
  );
}
