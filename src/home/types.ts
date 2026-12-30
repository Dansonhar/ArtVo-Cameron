import type { Attraction } from "../data";
import type { NavLink } from "../ui";

/**
 * Everything the home page is given by App. Home hands the whole set to
 * each scene, and a scene declares the part it uses with
 * Pick<HomeProps, ...>, so a scene can change what it reads without
 * touching Home or the other scenes.
 */
export type HomeProps = {
  /** The site theme. */
  night: boolean;
  /** The visitor's system asks for reduced motion. */
  reduce: boolean | null;
  /** The opening's cloud curtains have parted; kept in App across pages. */
  curtainsDone: boolean | null;
  onCurtainsDone: () => void;
  /** Where the gallery portal's link points. */
  galleryHref: string;
  /** A portal's picture has filled the screen: arrive at the gallery. */
  onGallery: () => void;
  /** …or switch the site to day or night and arrive at its chapter. */
  onChooseTheme: (night: boolean) => void;
  /** Ids of the attractions saved to the visitor's journey. */
  saved: string[];
  onSave: (id: string) => void;
  /** Open an attraction's story in the detail dialog. */
  onOpen: (a: Attraction) => void;
  /** Routed links to the Discover and Plan Your Visit pages. */
  discoverLink: NavLink;
  visitLink: NavLink;
};
