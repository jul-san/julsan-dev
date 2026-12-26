// Makes the small and large web copies of every photo on the Polaroid wall.
// Run `npm run wall:images` after adding a photo here and in app/data/wall.ts.
import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const IN = "public/image";
const OUT = "public/image/wall";

const NAMED = {
  symbotic: "resume/symbotic-logo.png",
  "jhu-apl": "resume/jhu-apl-logo.jpg",
  pfizer: "resume/pfizer-logo-new.jpg",
  "mit-ll": "resume/mitll-logo.jpg",
  "northrop-grumman": "resume/ng-logo.jpg",
  fsu: "resume/fsu-logo-seal.jpg",
  snu: "resume/snu-logo.jpg",
  hackprinceton: "projects/play-it-first.png",
  rusteric: "projects/rusteric-banner.png",
  "expense-insight": "projects/expense-insight-banner.png",
  "chess-cli": "projects/chesscli-banner.png",
  "starlink-observer": "projects/starlink-observer-banner.png",
  me: "taiwan-headshot.jpg",
  photography: "taiwan.jpg",
  hiking: "hiking-headshot.jpg",
  food: "moments/jul-22-2024.jpg",
  games: "blog/video-games/ow.jpeg",
};

const MOMENTS = [
  "aug-4-2025", "aug-2-2025", "jul-12-2025", "jun-21-2025", "jun-20-2025", "jun-19-2025",
  "jun-14-2025", "may-19-2025", "may-9-2025", "apr-27-2025", "mar-28-2025", "mar-23-2025",
  "mar-15-2025", "mar-5-2025", "oct-13-2024", "jul-27-2024", "jul-13-2024", "jul-6-2024",
  "jun-10-2024", "mar-23-2024", "dec-18-2023", "oct-14-2023", "mar-12-2023", "oct-7-2022-2",
];

const sources = { ...NAMED, ...Object.fromEntries(MOMENTS.map((m) => [m, `moments/${m}.jpg`])) };

await mkdir(`${OUT}/sm`, { recursive: true });
await mkdir(`${OUT}/lg`, { recursive: true });

async function build([id, file]) {
  // rotate() applies the camera's orientation; metadata such as GPS is dropped.
  const base = sharp(`${IN}/${file}`).rotate().flatten({ background: "#ffffff" });
  const { autoOrient } = await sharp(`${IN}/${file}`).metadata();
  // `size` is the short edge, because photos are cropped to fill their frame.
  const fit = (size) => (autoOrient.width < autoOrient.height ? { width: size } : { height: size });
  const large = await base.resize(fit(1200)).png({ compressionLevel: 1 }).toBuffer();
  await Promise.all([
    sharp(large).webp({ quality: 80 }).toFile(`${OUT}/lg/${id}.webp`),
    sharp(large).resize(fit(460)).webp({ quality: 74 }).toFile(`${OUT}/sm/${id}.webp`),
  ]);
}

const queue = Object.entries(sources);
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let next = queue.shift(); next; next = queue.shift()) await build(next);
  }),
);
console.log(`Built ${Object.keys(sources).length} photos in ${OUT}`);
