/* ================= Garden Highlights ================= */
import { Divider } from "../Decor";
import { FLAGS } from "../film";
import { Landmarks } from "../Landmarks";
import { SectionTitle, find } from "../ui";
import type { HomeProps } from "./types";

type Props = Pick<HomeProps, "night" | "saved" | "onSave" | "onOpen">;

/* The moon comes last: its card hands over to the Golden Moon film, which
   opens on the same picture. */
const ITEMS = ["maze", "whale", "moon"].map(find);

export function Highlights({ night, saved, onSave, onOpen }: Props) {
  return (
    <section
      // gh-lights: the cards' lights follow the scroll and the scene is a
      // night scene whatever the theme (highlights.css). The class never
      // changes, so React leaves alone the ones the fit guard and App's
      // observer toggle on this element.
      className={FLAGS.lightsOn ? "highlights gh-lights" : "highlights"}
      id="highlights"
    >
      <Divider kind="treeline" />
      {/* gh-title: the stack fades the title as it reaches the header, so it
          never runs behind the menu button and the logo (Landmarks.tsx) */}
      <div className="container gh-title">
        <SectionTitle id="highlights-title">Garden Highlights</SectionTitle>
      </div>
      <Landmarks
        items={ITEMS}
        night={night}
        saved={saved}
        onSave={onSave}
        onOpen={onOpen}
      />
    </section>
  );
}
