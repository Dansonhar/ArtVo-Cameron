export type Category =
  "All experiences" | "Family favourites" | "After dark" | "Art & wonder";
export type Attraction = {
  id: string;
  name: string;
  kicker: string;
  category: Category;
  description: string;
  detail: string;
  image: string;
  night?: string;
  x: number;
  y: number;
};
export const attractions: Attraction[] = [
  {
    id: "moon",
    name: "The Giant Moon",
    kicker: "MEET YOUR NEW FAVOURITE MOON",
    category: "After dark",
    description: "One big moon. A thousand little moments.",
    detail:
      "The giant moon is the signature centrepiece in the illustrated garden concept. The construction film shows the spherical structure taking shape. Final lighting, dimensions and visitor access remain subject to confirmation.",
    image: "moon",

    x: 32,
    y: 36,
  },
  {
    id: "maze",
    name: "The Colourful Maze",
    kicker: "GET A LITTLE LOST IN WONDER",
    category: "Family favourites",
    description: "Take a turn. Find a surprise. Make it your story.",
    detail:
      "The illustrated map features a colourful maze on its own garden terrace. Its final route, accessibility and day or evening operating arrangements are to be confirmed.",
    image: "maze",
    x: 69,
    y: 49,
  },
  {
    id: "whale",
    name: "The Whale Fountain",
    kicker: "A WHALE OF A DAYDREAM",
    category: "After dark",
    description: "A larger-than-life encounter, with a splash of magic.",
    detail:
      "The whale plaza appears in the map and construction footage. The lighting proposal imagines an illuminated fountain setting. The proposed water and lighting effects are concept imagery, not a confirmed show schedule.",
    image: "whale",
    night: "whale.jpg",
    x: 67,
    y: 11,
  },
  {
    id: "rainbow",
    name: "Rainbow Paths",
    kicker: "FOLLOW THE COLOUR",
    category: "Family favourites",
    description: "There’s something wonderful around the bend.",
    detail:
      "Rainbow arches and a colourful tunnel feature in the illustrated garden. The lighting concept explores glowing arches after dark. Final names and availability are to be confirmed.",
    image: "rainbow",
    night: "rainbow.jpg",
    x: 40,
    y: 28,
  },
  {
    id: "bear",
    name: "The Giant Teddy Bear",
    kicker: "BIG BEAR. BIGGER SMILES.",
    category: "Family favourites",
    description: "A picture-perfect hello from the garden’s gentle giant.",
    detail:
      "The pink bear and gift installations appear in both the supplied map and the Christmas construction teaser. This demonstrates physical progress, rather than an announcement that the attraction is open.",
    image: "bear",
    x: 17,
    y: 36,
  },
  {
    id: "storybook",
    name: "Storybook Garden",
    kicker: "ONCE UPON YOUR NEXT ADVENTURE",
    category: "Art & wonder",
    description: "Step into a page from your own fairytale.",
    detail:
      "The map shows a storybook and carriage-inspired installation. A large purple book appears in the Christmas footage. The lighting presentation imagines a warmly illuminated carriage and book setting; final visitor arrangements are unconfirmed.",
    image: "storybook",
    night: "storybook.jpg",
    x: 45,
    y: 16,
  },
  {
    id: "museum",
    name: "ArtVo Museum",
    kicker: "BECOME PART OF THE PICTURE",
    category: "Art & wonder",
    description: "A little imagination. A whole new perspective.",
    detail:
      "The communications proposal describes hand-painted art and a 3D Art Museum as part of the daytime experience. The museum building is shown in the illustrated overview. Exhibits, admission arrangements and opening details await confirmation.",
    image: "museum",
    night: "museum.jpg",
    x: 20,
    y: 65,
  },
  {
    id: "pavilion",
    name: "Moonlit Pavilions",
    kicker: "PAUSE SOMEWHERE MAGICAL",
    category: "After dark",
    description: "Little places to pause. Lovely moments to keep.",
    detail:
      "Pavilions appear in the illustrated garden, with atmospheric lighting explored in the design concept. This is a descriptive working name; final installations and accessibility are to be confirmed.",
    image: "pavilion",
    night: "pavilion.jpg",
    x: 24,
    y: 25,
  },
];
export const categories: Category[] = [
  "All experiences",
  "Family favourites",
  "After dark",
  "Art & wonder",
];
export const trails = [
  {
    id: "moonlit",
    label: "Chase the moonlight",
    title: "An evening full of wonder.",
    subtitle: "Big landmarks and little moments after dark.",
    stops: ["moon", "whale", "pavilion"],
  },
  {
    id: "family",
    label: "Make family memories",
    title: "Small explorers. Big smiles.",
    subtitle: "Colour, curiosity and a story to share together.",
    stops: ["bear", "maze", "rainbow"],
  },
  {
    id: "art",
    label: "Step into the story",
    title: "Your imagination leads the way.",
    subtitle: "Discover art, fairytales and a new perspective.",
    stops: ["museum", "storybook", "rainbow"],
  },
] as const;
export const faqs = [
  {
    question: "When can we visit?",
    answer:
      "The supplied communications proposal targets April 2027, but this is a proposed launch timeline, not a confirmed opening announcement. Please enquire before making travel plans.",
  },
  {
    question: "How much are tickets?",
    answer:
      "Official admission prices, packages and booking availability have not been confirmed. Prepare an enquiry below for the Armani Cameron township team. No tickets are sold through this concept website.",
  },
  {
    question: "Can we explore by day and by night?",
    answer:
      "The materials describe daytime art and garden discovery, followed by illuminated experiences after dark. Separate admission, operating hours and show arrangements still need confirmation.",
  },
  {
    question: "Where is Moonlight Garden?",
    answer:
      "The project is in Habu, near Ringlet, within Armani Cameron Township, Cameron Highlands, Pahang, Malaysia. Visitor entrance, parking and arrival instructions are to be confirmed.",
  },
  {
    question: "What about accessibility and weather?",
    answer:
      "Step-free routes, toilets, accessible parking, weather policies and participation requirements have not been confirmed. Include your group’s needs in an enquiry so the team can advise you.",
  },
];
