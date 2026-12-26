import { MOMENTS } from "./moments";

/** Frame shapes: classic square, tall Instax mini, Instax wide, and a 2:1 banner for project art. */
export type Format = "square" | "mini" | "wide" | "banner";
export type SectionId = "experience" | "education" | "projects" | "about" | "moments" | "all-moments";

export type Polaroid = {
  /** Also the file name in public/image/wall/{sm,lg}, and the URL: #section/id */
  id: string;
  format: Format;
  /** Handwritten on the frame. Keep it short. */
  caption: string;
  /** A smaller second line under the caption. */
  detail?: string;
  title: string;
  subtitle?: string;
  body?: string[];
  link?: { label: string; href: string };
  /** Set for logos, which sit on a tinted background instead of filling the frame. */
  tint?: string;
  /** Which part of the photo to keep when cropping, from 0 (left/top) to 1. */
  focus?: [number, number];
  ink?: string;
};

export type Section = {
  id: SectionId;
  label: string;
  /** A line under the label, shown once the camera is there. */
  note?: string;
  items: Polaroid[];
};

export const PROFILE = {
  name: "Julian Sanchez",
  subtitles: [
    "software engineer",
    "food connoisseur",
    "broke traveler",
    "amateur photographer",
    "mediocre pickleballer",
  ],
};

const BLUE = "#23408f";
const RED = "#b3262b";

/** What's written on each moment's frame, and its shape. Titles and places come from moments.ts. */
const CAPTIONS: Record<string, [caption: string, format: Format, ink?: string]> = {
  "mt-monadnock": ["Mt. Monadnock", "square"],
  "williamsburg": ["Williamsburg", "square"],
  "last-night-out": ["last night out", "square", RED],
  "pre-pie": ["pre-pie", "square"],
  "cow-photobomb": ["cow photobomb", "square"],
  "caught-off-guard": ["caught off guard", "wide"],
  "the-fair": ["the fair", "square", BLUE],
  "sase-nationals": ["SASE nationals", "wide"],
  "midnight-subway": ["midnight subway", "wide"],
  "first-convention": ["first convention!", "wide", RED],
  "didnt-lose-a-bet": ["didn't lose a bet", "square"],
  "lotte-world-suits": ["Lotte World suits", "wide", RED],
  "back-to-the-future": ["back to the future", "square", RED],
  "my-roommate-the-mc": ["my roommate, the MC", "wide"],
  "connoisseurs": ["connoisseurs", "square"],
  "hanbok": ["hanbok", "square"],
  "k-pop-night": ["K-pop night?", "square"],
  "sleepy": ["sleepy", "square", BLUE],
  "han-river": ["Han River", "square"],
  "best-in-n-america": ["best in N. America?", "wide", RED],
  "cheffin": ["cheffin'", "square"],
  "bina-bulian": ["bina & bulian", "square", RED],
  "donut-hats": ["donut hats", "square", RED],
  "first-h-mart": ["first H Mart", "square"],
  "so-many-lights": ["so many lights", "mini"],
  "gwanaksan": ["Gwanaksan", "square"],
  "got-pied": ["got pied", "square"],
  "heytea-20": ["HEYTEA #20", "square", RED],
  "chicken-jockey": ["chicken jockey!", "wide"],
  "manhattanhenge": ["Manhattanhenge", "wide", RED],
  "1-4-kg-dinner": ["1.4 kg dinner", "wide"],
  "board-gamin": ["board gamin'", "wide"],
  "dragon-boats": ["dragon boats", "square", RED],
  "ken-in-a-fountain": ["Ken in a fountain", "wide"],
  "losing-at-poker": ["losing at poker", "square", RED],
  "hong-kong": ["Hong Kong", "square", BLUE],
  "rockefeller": ["Rockefeller", "square"],
  "beach-day": ["beach day", "wide", BLUE],
  "bing-chilling": ["bing chilling", "wide"],
  "kanye-bear": ["Kanye bear", "wide"],
  "cadillac-mtn": ["Cadillac Mtn.", "wide"],
  "sase": ["SASE", "wide"],
  "boda-borg": ["Boda Borg", "square", BLUE],
  "meerkats": ["meerkats", "square", BLUE],
  "charles-river": ["Charles River", "wide", BLUE],
  "sase-bonding": ["SASE bonding", "wide", BLUE],
  "farewell-boston": ["farewell Boston", "square", RED],
  "my-bigs": ["my bigs", "square", RED],
  "first-friends": ["first friends", "square"],
  "macau": ["Macau", "mini", RED],
  "photo-of-a-photo": ["photo of a photo", "square"],
  "lincoln-lab-reunion": ["Lincoln Lab reunion", "wide", BLUE],
  "pondering": ["pondering", "mini"],
  "we-started-at-4am": ["we started at 4am", "square", RED],
  "pho-dinner": ["pho dinner", "square", BLUE],
  "grazie": ["grazie", "wide"],
  "grad-pics": ["grad pics", "square"],
  "mid-tacos": ["mid tacos", "wide"],
  "holi": ["Holi", "square", RED],
  "pre-tag": ["pre-tag", "square"],
  "snorkeling": ["snorkeling", "square", BLUE],
  "we-over-ordered": ["we over-ordered", "wide"],
  "30-min-to-close": ["30 min to close", "square"],
  "shawarma": ["shawarma", "square", BLUE],
  "group-6": ["Group 6", "wide"],
  "halloween": ["Halloween", "wide", RED],
  "celtics-parade": ["Celtics parade", "square"],
  "elephant-mtn": ["Elephant Mtn.", "square"],
  "definitely-sober": ["definitely sober", "square"],
  "first-climb": ["first climb", "square", BLUE],
  "snu-buddies": ["SNU buddies", "wide", BLUE],
  "goodbye-kbbq": ["goodbye KBBQ", "wide", RED],
  "atlanta": ["Atlanta", "wide"],
  "sand-beach": ["Sand Beach", "square", BLUE],
  "post-1-4-kg": ["post-1.4 kg", "square", BLUE],
};

const ALL_MOMENTS = MOMENTS.map(({ id, caption: title, place }): Polaroid => {
  const [caption, format, ink] = CAPTIONS[id] ?? [title, "square"];
  return { id, format, caption, ink, title, subtitle: place };
});

const MOMENTS_NOTE = "Life's just about the friends we made along the way.";

const moment = (id: string) => ALL_MOMENTS.find((m) => m.id === id)!;

export const SECTIONS: Section[] = [
  {
    id: "about",
    label: "About me",
    items: [
      {
        id: "me",
        format: "mini",
        caption: "me!",
        title: "Hi, I'm Julian!",
        body: [
          "I'm an undergraduate at Florida State studying computer science. Lately I'm into aerospace, defense and robotics, though I'm always open to exploring new industries.",
          "I mostly work in backend with compiled languages like C++, Java and Rust, and I especially enjoy building tools that support engineers across many disciplines.",
        ],
        link: { label: "Read my resume", href: "/JulianSanchezResume.pdf" },
        ink: RED,
      },
      {
        id: "photography",
        format: "wide",
        caption: "camera in hand",
        title: "Photography",
        body: ["I love landscape photography, and I shoot on a Sony A6400."],
        focus: [0.6, 0.5],
      },
      {
        id: "hiking",
        format: "square",
        caption: "hiking",
        title: "Hiking and solo travel",
        body: ["I've summited Jirisan (지리산), mainland South Korea's tallest mountain, and traveled solo to Thailand."],
        ink: BLUE,
      },
      {
        id: "food",
        format: "square",
        caption: "always hungry",
        title: "Finding the best food",
        body: ["I've eaten at every restaurant in Boston's Chinatown (seriously!) and I'm always hunting for something new."],
        link: { label: "See my takes on Beli", href: "https://beliapp.co/app/julianwsanchez" },
      },
      {
        id: "games",
        format: "square",
        caption: "one more round",
        title: "Video games and board games",
        body: [
          "I used to rank top 500 globally in Overwatch for tank, and I hit Rank 1 as both Killer and Survivor in Dead by Daylight. Both are about as useful as they sound.",
          "I also like Fallout 4, Minecraft, Stardew Valley and Rainbow Six Siege.",
          "For board games, it's Catan, Risk, Monopoly and poker. I like losing at poker, too.",
        ],
        ink: RED,
      },
    ],
  },
  {
    id: "education",
    label: "Education",
    items: [
      {
        id: "fsu",
        format: "square",
        caption: "Florida State",
        title: "Florida State University",
        subtitle: "B.S. in Computer Science, May 2027",
        body: ["Go 'Noles! Bright Futures Scholar, and two-time second place at the FSU ACM Programming Contest."],
        link: { label: "fsu.edu", href: "https://www.fsu.edu/" },
        tint: "#efdfc4",
        ink: RED,
      },
      {
        id: "snu",
        format: "square",
        caption: "Seoul Nat'l",
        title: "Seoul National University",
        subtitle: "Exchange semester, Spring 2025",
        body: ["A semester of Computer Science and Engineering at the #1 ranked university in Seoul, South Korea."],
        link: { label: "snu.ac.kr", href: "https://www.snu.ac.kr/" },
        tint: "#d3deee",
        ink: BLUE,
      },
    ],
  },
  {
    id: "experience",
    label: "Experience",
    items: [
      {
        id: "symbotic",
        format: "square",
        caption: "Symbotic",
        title: "Symbotic",
        subtitle: "Software Engineering Co-op, Fall 2026",
        body: [
          "Built an internal web app in C# and .NET that simulates the orders and inventory flowing into a robotic warehouse.",
          "It brings test setup, data and visuals into one place, so engineers can test services on their own and track down bugs without digging through the database by hand.",
        ],
        link: { label: "symbotic.com", href: "https://www.symbotic.com/" },
        tint: "#dfe8cf",
      },
      {
        id: "jhu-apl",
        format: "square",
        caption: "Hopkins APL",
        title: "Johns Hopkins Applied Physics Laboratory",
        subtitle: "Software Engineering Intern, Summer 2026",
        body: [
          "Built a team of AI agents that takes a Jira ticket all the way to a pull request, with people checking the work along the way.",
          "It was handed off for continued development. I also worked with domain experts to sharpen AI-written test scenarios.",
        ],
        link: { label: "jhuapl.edu", href: "https://www.jhuapl.edu/" },
        tint: "#cfdcea",
        ink: BLUE,
      },
      {
        id: "pfizer",
        format: "square",
        caption: "Pfizer",
        title: "Pfizer",
        subtitle: "Software Engineering Intern, Summer 2025",
        body: [
          "Prototyped AI answers for the search on This Is Living With Cancer, so patients get a direct response drawn only from the site's own articles.",
          "I also built a pipeline that stress-tests the assistant with tricky prompts, and met with product managers across teams to keep improving it.",
        ],
        link: { label: "pfizer.com", href: "https://www.pfizer.com/" },
        tint: "#d5e2f2",
      },
      {
        id: "mit-ll",
        format: "square",
        caption: "Lincoln Lab",
        title: "MIT Lincoln Laboratory",
        subtitle: "Software Engineering Intern, Summer 2024",
        body: [
          "Built a Python tool that reads system diagrams and runs NASA's readiness assessment on them, to show how ready a system is.",
          "It replaced a slow process of filling in spreadsheets cell by cell, and I tested it against existing calculations to make sure the results matched.",
        ],
        link: { label: "ll.mit.edu", href: "https://www.ll.mit.edu/" },
        tint: "#e6dfee",
        ink: RED,
      },
      {
        id: "northrop-grumman",
        format: "square",
        caption: "Northrop",
        title: "Northrop Grumman",
        subtitle: "Software Engineering Intern, Summer 2023",
        body: [
          "Extended an aircraft data analysis tool, built in Java and JavaFX, to handle more types of avionics data.",
          "The new support was for a partner team, so they could work with their data in the same tool.",
        ],
        link: { label: "northropgrumman.com", href: "https://www.northropgrumman.com/" },
        tint: "#efe3cb",
      },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    items: [
      {
        id: "play-it-first",
        format: "banner",
        caption: "Play It First",
        detail: "(1st place at HackPrinceton, Capital One track)",
        title: "Play It First",
        subtitle: "1st place at HackPrinceton, Capital One track",
        focus: [0.5, 0.9],
        body: [
          "Turns real commercial spaces into multiplayer 3D businesses, so founders can run a café with friends and AI before risking their savings on one.",
          "Built with three teammates using React Three Fiber, WebSockets and LangChain.",
        ],
        link: { label: "See it on Devpost", href: "https://devpost.com/software/hackprinceton26" },
      },
      {
        id: "knight-daddy",
        format: "banner",
        caption: "Knight Daddy",
        title: "Knight Daddy",
        subtitle: "Hack Knight Fall 2026",
        body: [
          "A web and iPhone app that warns you when the news turns on a stock you follow. It tags each headline as bullish, bearish or neutral, and never tells you to buy or sell.",
          "Built with two teammates. We fine-tuned our own language model for it, which got 91.9% of 2,388 test headlines right, about 3 points better than FinBERT trained on the same data.",
        ],
        link: { label: "See it on Devpost", href: "https://devpost.com/software/knight-daddy" },
        focus: [0.5, 0.07],
        ink: BLUE,
      },
      {
        id: "rusteric",
        format: "banner",
        caption: "Rusteric",
        title: "Rusteric",
        subtitle: "Rust",
        body: ["A linear algebra library with core operations, decompositions, linear solvers and parallel matrix multiplication."],
        link: { label: "See it on GitHub", href: "https://github.com/jul-san/rusteric" },
        ink: RED,
      },
      {
        id: "chess-cli",
        format: "banner",
        caption: "Chess CLI",
        title: "Chess CLI",
        subtitle: "C++20",
        body: ["A fully playable chess game in the terminal, with move rules enforced for every piece."],
        link: { label: "See it on GitHub", href: "https://github.com/jul-san/chess-cli" },
      },
      {
        id: "starlink-observer",
        format: "banner",
        caption: "Starlink Observer",
        title: "Starlink Observer",
        body: ["Track and visualize Starlink satellites on a 3D globe."],
        link: { label: "See it on GitHub", href: "https://github.com/jul-san/starlink-observer" },
        ink: BLUE,
      },
    ],
  },
  {
    id: "moments",
    label: "Moments",
    note: MOMENTS_NOTE,
    items: [
      moment("midnight-subway"),
      moment("hong-kong"),
      moment("so-many-lights"),
      moment("williamsburg"),
      moment("lotte-world-suits"),
      moment("hanbok"),
      moment("holi"),
      moment("cadillac-mtn"),
      moment("macau"),
      moment("photo-of-a-photo"),
      moment("charles-river"),
      moment("grad-pics"),
      moment("elephant-mtn"),
      moment("sleepy"),
      moment("bing-chilling"),
      moment("heytea-20"),
      moment("pondering"),
      moment("atlanta"),
      moment("first-climb"),
      moment("han-river"),
      moment("donut-hats"),
      moment("sase"),
      moment("snorkeling"),
      moment("gwanaksan"),
    ],
  },
];

/** Every moment, on its own stretch of the wall. Reached from Moments, so it isn't on the home view. */
export const GALLERY: Section = {
  id: "all-moments",
  label: "All moments",
  note: MOMENTS_NOTE,
  items: ALL_MOMENTS,
};

export const findSection = (id?: string) => [...SECTIONS, GALLERY].find((s) => s.id === id);
