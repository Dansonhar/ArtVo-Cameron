/*
 * The home page, top to bottom: four scenes, each its own component and its
 * own <section>. They stay direct children of the page (CSS and App's
 * observer select "main .page > section"), so this returns a fragment.
 * Every scene is handed all of HomeProps and takes what it needs.
 */
import { Highlights } from "./Highlights";
import { MoonFilm } from "./MoonFilm";
import { Plan } from "./Plan";
import { ValleyFilm } from "./ValleyFilm";
import type { HomeProps } from "./types";

export function Home(props: HomeProps) {
  return (
    <>
      <ValleyFilm {...props} />
      <Highlights {...props} />
      <MoonFilm {...props} />
      <Plan {...props} />
    </>
  );
}
