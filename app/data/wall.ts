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

export type Section = { id: SectionId; label: string; items: Polaroid[] };

export const PROFILE = {
  name: "Julian Sanchez",
  subtitles: [
    "software engineer",
    "professional dumpling eater",
    "mediocre pickleballer",
    "out-of-breath hiker",
    "golden hour chaser",
  ],
};

const BLUE = "#23408f";
const RED = "#b3262b";

/** What's written on each moment's frame, and its shape. Titles and dates come from moments.ts. */
const CAPTIONS: Record<string, [caption: string, format: Format, ink?: string]> = {
  "aug-4-2025": ["midnight subway", "wide"],
  "aug-2-2025": ["HEYTEA #20", "square", RED],
  "jul-12-2025": ["Williamsburg", "square"],
  "jul-11-2025": ["Manhattanhenge", "wide", RED],
  "jun-22-2025": ["cow photobomb", "square"],
  "jun-21-2025": ["Macau", "mini", RED],
  "jun-20-2025": ["pondering", "mini"],
  "jun-19-2025": ["Hong Kong", "square", BLUE],
  "jun-16-2025": ["caught off guard", "wide"],
  "jun-14-2025": ["Elephant Mtn.", "square"],
  "jun-13-2025": ["post-1.4 kg", "square", BLUE],
  "jun-7-2025": ["1.4 kg dinner", "wide"],
  "jun-6-2025": ["last night out", "square", RED],
  "jun-5-2025": ["SNU buddies", "wide", BLUE],
  "may-19-2025": ["snorkeling", "square", BLUE],
  "may-15-2025": ["my roommate, the MC", "wide"],
  "may-9-2025": ["so many lights", "mini"],
  "may-4-2025": ["we started at 4am", "square", RED],
  "apr-27-2025": ["Lotte World suits", "wide", RED],
  "apr-26-2025": ["chicken jockey!", "wide"],
  "apr-25-2025": ["meerkats", "square", BLUE],
  "apr-6-2025": ["Group 6", "wide"],
  "mar-28-2025": ["Han River", "square"],
  "mar-23-2025": ["photo of a photo", "square"],
  "mar-20-2025": ["losing at poker", "square", RED],
  "mar-15-2025": ["Gwanaksan", "square"],
  "mar-5-2025": ["hanbok", "square"],
  "feb-16-2025": ["Lincoln Lab reunion", "wide", BLUE],
  "oct-13-2024": ["sleepy", "square", BLUE],
  "oct-12-2024": ["SASE 2024", "wide"],
  "oct-10-2024": ["pre-tag", "square"],
  "aug-2-2024": ["farewell Boston", "square", RED],
  "aug-2-2024-2": ["connoisseurs", "square"],
  "jul-28-2024": ["Boda Borg", "square", BLUE],
  "jul-27-2024": ["Charles River", "wide", BLUE],
  "jul-22-2024": ["best in N. America?", "wide", RED],
  "jul-15-2024": ["we over-ordered", "wide"],
  "jul-13-2024": ["Cadillac Mtn.", "wide"],
  "jul-13-2024-2": ["Sand Beach", "square", BLUE],
  "jul-6-2024": ["donut hats", "square", RED],
  "jul-5-2024": ["Rockefeller", "square"],
  "jul-4-2024": ["mid tacos", "wide"],
  "jun-28-2024": ["back to the future", "square", RED],
  "jun-22-2024": ["grazie", "wide"],
  "jun-21-2024-2": ["shawarma", "square", BLUE],
  "jun-21-2024-3": ["Celtics parade", "square"],
  "jun-19-2024": ["beach day", "wide", BLUE],
  "jun-10-2024": ["first climb", "square", BLUE],
  "jun-9-2024": ["dragon boats", "square", RED],
  "jun-8-2024": ["didn't lose a bet", "square"],
  "jun-1-2024": ["Mt. Monadnock", "square"],
  "apr-30-2024": ["goodbye KBBQ", "wide", RED],
  "apr-19-2024": ["K-pop night?", "square"],
  "mar-23-2024": ["Holi", "square", RED],
  "feb-28-2024": ["pre-pie", "square"],
  "feb-25-2024": ["my bigs", "square", RED],
  "feb-3-2024": ["cheffin'", "square"],
  "jan-14-2024": ["Kanye bear", "wide"],
  "jan-13-2024": ["pho dinner", "square", BLUE],
  "dec-18-2023": ["grad pics", "square"],
  "oct-29-2023": ["Halloween", "wide", RED],
  "oct-22-2023": ["30 min to close", "square"],
  "oct-14-2023": ["SASE 2023", "wide"],
  "sep-24-2023": ["SASE bonding", "wide", BLUE],
  "sep-30-2023": ["got pied", "square"],
  "apr-25-2023": ["Ken in a fountain", "wide"],
  "mar-12-2023": ["bing chilling", "wide"],
  "mar-5-2023": ["bina & bulian", "square", RED],
  "dec-1-2022": ["board gamin'", "wide"],
  "nov-19-2022": ["definitely sober", "square"],
  "nov-11-2022": ["the fair", "square", BLUE],
  "oct-9-2022": ["first H Mart", "square"],
  "oct-7-2022-2": ["Atlanta", "wide"],
  "oct-7-2022": ["first convention!", "wide", RED],
  "aug-27-2022": ["first friends", "square"],
};

const ALL_MOMENTS = MOMENTS.map((source): Polaroid => {
  const id = source.path.replace(/^.*\/|\.jpg$/g, "");
  const [caption, format, ink] = CAPTIONS[id] ?? [source.caption, "square"];
  return { id, format, caption, ink, title: source.caption, subtitle: source.date };
});

const moment = (id: string) => ALL_MOMENTS.find((m) => m.id === id)!;

export const SECTIONS: Section[] = [
  {
    id: "experience",
    label: "Experience",
    items: [
      {
        id: "symbotic",
        format: "square",
        caption: "Symbotic",
        title: "Symbotic",
        subtitle: "Software Engineer (Co-op), Aug 2026 to present",
        body: ["Algorithm development and operations research in C# for robotic warehouse package distribution."],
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
          "Built a multi-threaded Rust backend that processes JSON messages and serves real-time data to a web interface.",
          "Ported an internal AI agent to Jira and BitBucket with Python and LangChain, for planning, code generation, reviews and testing with people in the loop.",
        ],
        link: { label: "jhuapl.edu", href: "https://www.jhuapl.edu/" },
        tint: "#cfdcea",
        ink: BLUE,
      },
      {
        id: "pfizer",
        format: "square",
        caption: "Pfizer, NYC",
        title: "Pfizer",
        subtitle: "Software Engineering Intern, Summer 2025",
        body: [
          "Prototyped a Python search tool that answers questions using only the articles on ThisIsLivingWithCancer.",
          "Built a red-team pipeline that logs prompts and outputs, so the team could collect and analyze them in one place.",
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
          "Implemented NASA's System Assessment algorithm in Python, automating readiness calculations from diagrams.",
          "Generated the calculation matrices straight from Visio files, so nobody had to configure them by hand.",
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
        body: ["Extended an internal Java and JavaFX analysis tool to support more types of flight avionics data."],
        link: { label: "northropgrumman.com", href: "https://www.northropgrumman.com/" },
        tint: "#efe3cb",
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
        subtitle: "B.S. in Computer Science, expected May 2027",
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
        body: ["A semester of Computer Science and Engineering in Seoul, South Korea."],
        link: { label: "snu.ac.kr", href: "https://www.snu.ac.kr/" },
        tint: "#d3deee",
        ink: BLUE,
      },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    items: [
      {
        id: "hackprinceton",
        format: "banner",
        caption: "HackPrinceton",
        title: "Play It First",
        subtitle: "HackPrinceton Fall '26, winner of Capital One's Best Usage of Nessie",
        body: [
          "Turns real commercial spaces into multiplayer 3D businesses, so founders can run a café with friends and AI before risking their savings on one.",
          "Built with three teammates using React Three Fiber, WebSockets and LangChain.",
        ],
        link: { label: "See it on Devpost", href: "https://devpost.com/software/hackprinceton26" },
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
        id: "expense-insight",
        format: "banner",
        caption: "Expense Insight",
        title: "Expense Insight",
        body: ["Upload Truist bank statements to track spending and account balance over time."],
        link: { label: "See it on GitHub", href: "https://github.com/jul-san/expense-insight" },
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
        title: "Video games",
        body: [
          "Top 500 globally in Overwatch, and Rank 1 as both Killer and Survivor in Dead by Daylight. Both are about as useful as they sound.",
          "I also like Fallout 4, Minecraft, Stardew Valley and Rainbow Six Siege.",
        ],
        focus: [0.5, 0.5],
        ink: RED,
      },
    ],
  },
  {
    id: "moments",
    label: "Moments",
    items: [
      moment("aug-4-2025"),
      moment("jun-19-2025"),
      moment("may-9-2025"),
      moment("jul-12-2025"),
      moment("apr-27-2025"),
      moment("mar-5-2025"),
      moment("mar-23-2024"),
      moment("jul-13-2024"),
      moment("jun-21-2025"),
      moment("mar-23-2025"),
      moment("jul-27-2024"),
      moment("dec-18-2023"),
      moment("jun-14-2025"),
      moment("oct-13-2024"),
      moment("mar-12-2023"),
      moment("aug-2-2025"),
      moment("jun-20-2025"),
      moment("oct-7-2022-2"),
      moment("jun-10-2024"),
      moment("mar-28-2025"),
      moment("jul-6-2024"),
      moment("oct-14-2023"),
      moment("may-19-2025"),
      moment("mar-15-2025"),
    ],
  },
];

/** Every moment, on its own stretch of the wall. Reached from Moments, so it isn't on the home view. */
export const GALLERY: Section = { id: "all-moments", label: "All moments", items: ALL_MOMENTS };

export const findSection = (id?: string) => [...SECTIONS, GALLERY].find((s) => s.id === id);
