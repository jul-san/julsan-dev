import { Covered_By_Your_Grace, Patrick_Hand } from "next/font/google";

/** Marker handwriting: the name, section labels and Polaroid captions. */
export const marker = Covered_By_Your_Grace({ weight: "400", subsets: ["latin"], variable: "--font-marker" });
/** Neater handwriting for anything longer than a few words. */
export const hand = Patrick_Hand({ weight: "400", subsets: ["latin"], variable: "--font-hand" });
