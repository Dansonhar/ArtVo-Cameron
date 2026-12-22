export type Category =
  "All experiences" | "Adventure" | "Family play" | "Nature & discovery";
export type Attraction = {
  id: string;
  name: string;
  kicker: string;
  category: Category;
  description: string;
  detail: string;
  imageClass: string;
  color: string;
  x: number;
  y: number;
};

export const attractions: Attraction[] = [
  {
    id: "slide",
    name: "100m Extreme Slide",
    kicker: "LET THE GOOD TIMES SLIDE",
    category: "Adventure",
    description: "A rainbow of colour. A whole lot of wheeee.",
    detail:
      "The park concept features a sweeping, colourful 100m slide set among the trees. Explore this signature attraction in the supplied park overview. Opening, operating details and rider requirements are still to be confirmed.",
    imageClass: "crop-slide",
    color: "peach",
    x: 29,
    y: 66,
  },
  {
    id: "luge",
    name: "Luge",
    kicker: "FIND YOUR ADVENTUROUS SIDE",
    category: "Adventure",
    description: "A little mountain adventure, with a playful twist.",
    detail:
      "A luge experience is labelled in the park concept. The exact route, vehicles, age and height requirements, and opening availability have not yet been announced.",
    imageClass: "crop-luge",
    color: "yellow",
    x: 47,
    y: 43,
  },
  {
    id: "balloon",
    name: "Hot-Air Balloon",
    kicker: "DREAM A LITTLE BIGGER",
    category: "Adventure",
    description: "Big balloons. Even bigger daydreams.",
    detail:
      "Colourful hot-air balloons are a signature part of the supplied concept artwork. Flight or tethering arrangements, schedules, weather policies and visitor availability are not confirmed.",
    imageClass: "crop-balloon",
    color: "blue",
    x: 31,
    y: 21,
  },
  {
    id: "trampoline",
    name: "Mega Trampoline",
    kicker: "BOUNCE INTO YOUR HAPPY PLACE",
    category: "Family play",
    description: "For the days when your energy has no off switch.",
    detail:
      "The concept includes a mega trampoline area. Session arrangements, equipment, supervision and participant requirements will need to be confirmed by the operator before a visit.",
    imageClass: "crop-trampoline",
    color: "mint",
    x: 41,
    y: 73,
  },
  {
    id: "playground",
    name: "Children’s Playground",
    kicker: "LITTLE EXPLORERS, BIG IMAGINATIONS",
    category: "Family play",
    description: "Make room for play, discovery and one more go.",
    detail:
      "A dedicated children’s playground is shown in the concept rendering. Final play equipment, age suitability, accessibility and operating arrangements are to be confirmed.",
    imageClass: "crop-playground",
    color: "peach",
    x: 55,
    y: 62,
  },
  {
    id: "zoo",
    name: "Mini Zoo",
    kicker: "TAKE A WALK ON THE CURIOUS SIDE",
    category: "Nature & discovery",
    description: "A slower stop for your curious little adventurers.",
    detail:
      "A mini zoo is labelled in the supplied park concept. Animal species, encounters, welfare information, accessibility and opening details have not been published in the reference material.",
    imageClass: "crop-zoo",
    color: "yellow",
    x: 26,
    y: 53,
  },
];

export const categories: Category[] = [
  "All experiences",
  "Adventure",
  "Family play",
  "Nature & discovery",
];
export const trails = [
  {
    id: "thrills",
    label: "Chase the thrills",
    title: "A little more “again!”",
    subtitle: "Colourful slides, playful descents and big daydreams.",
    stops: ["slide", "luge", "balloon"],
    icon: "spark",
  },
  {
    id: "family",
    label: "Play together",
    title: "Their best day. Yours too.",
    subtitle: "Room to bounce, explore and make memories together.",
    stops: ["playground", "trampoline", "zoo"],
    icon: "smile",
  },
  {
    id: "slow",
    label: "Take it slow",
    title: "Less rush. More wonder.",
    subtitle: "Follow your curiosity and leave space for a daydream.",
    stops: ["zoo", "balloon", "playground"],
    icon: "leaf",
  },
] as const;

export const faqs = [
  {
    question: "Is the park open yet?",
    answer:
      "An official opening date and current operating status have not been confirmed in the available reference material. This website presents the park concept. Please enquire with the township team before making travel plans.",
  },
  {
    question: "How much are tickets?",
    answer:
      "Official ticket prices, packages and booking arrangements have not been announced in the reference material. You can prepare an enquiry below to request the latest information from the Armani Cameron township team.",
  },
  {
    question: "Where is Starvalley?",
    answer:
      "The leisure development is promoted as part of Armani Cameron Township in Habu, near Ringlet, Cameron Highlands, Pahang, Malaysia. The exact visitor entrance, parking and arrival instructions are still to be confirmed.",
  },
  {
    question: "What about weather and ride requirements?",
    answer:
      "Attraction schedules, weather policies, age and height requirements, and supervision arrangements are to be confirmed by the operator. Ask for the latest details for each experience before visiting.",
  },
  {
    question: "Is the park accessible for everyone?",
    answer:
      "Step-free routes, accessible parking, toilets, rest areas, and individual attraction access have not been confirmed. Please describe your group’s needs in an enquiry so the team can advise you.",
  },
];
