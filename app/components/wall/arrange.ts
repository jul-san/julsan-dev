import { GALLERY, SECTIONS, type Format, type Polaroid, type SectionId } from "../../data/wall";

/** All sizes are in wall units. A square Polaroid is 1 unit wide. */
export const FRAMES: Record<Format, { w: number; h: number; photo: [x: number, y: number, w: number, h: number] }> = {
  square: { w: 1, h: 1.2, photo: [0.07, 0.07, 0.86, 0.86] },
  mini: { w: 0.9, h: 1.36, photo: [0.07, 0.08, 0.76, 1.02] },
  wide: { w: 1.46, h: 1.2, photo: [0.07, 0.07, 1.32, 0.86] },
  banner: { w: 1.46, h: 1, photo: [0.07, 0.07, 1.32, 0.66] },
};

export type Orientation = "landscape" | "portrait";
export type Box = { x: number; y: number; w: number; h: number };
export type Placed = { item: Polaroid; section: SectionId; x: number; y: number; z: number; rot: number; scale: number };
export type Cluster = { id: SectionId; box: Box; label: { x: number; y: number }; items: Placed[] };
export type WallLayout = { home: Box; clusters: Cluster[]; items: Placed[] };

/** `rows` lists how many go in each row, or is one number to share them out evenly. */
type Spec = { x: number; y: number; scale: number; rows: number[] | number; gapY: number; labelX?: number; mess?: number };

const SPECS: Record<Orientation, { home: Box; sections: Record<SectionId, Spec> }> = {
  landscape: {
    home: { x: 0, y: 0, w: 19.2, h: 11.2 },
    sections: {
      experience: { x: -6.55, y: 2.55, scale: 1.55, rows: [3, 2], gapY: 1.12 },
      education: { x: 0, y: 3.5, scale: 1.5, rows: [2], gapY: 1.2 },
      projects: { x: 6.75, y: 2.5, scale: 1.36, rows: [2, 2, 1], gapY: 0.99 },
      about: { x: -6.6, y: -2.95, scale: 1.42, rows: [2, 3], gapY: 1.14 },
      moments: { x: 3.45, y: -3.4, scale: 1.05, rows: [9, 8, 7], gapY: 1.17, labelX: 5.2 },
      "all-moments": { x: 23, y: -0.3, scale: 1, rows: 6, gapY: 1.12, mess: 1.7 },
    },
  },
  portrait: {
    home: { x: 0, y: 0, w: 9.4, h: 19.6 },
    sections: {
      experience: { x: -2.3, y: 5.5, scale: 1.75, rows: [2, 2, 1], gapY: 1.14 },
      education: { x: 2.35, y: 7.4, scale: 1.75, rows: [2], gapY: 1.2 },
      projects: { x: 2.35, y: 3.85, scale: 1.2, rows: [2, 2, 1], gapY: 0.99 },
      about: { x: -2.3, y: -6, scale: 1.55, rows: [2, 2, 1], gapY: 1.16 },
      moments: { x: 2.3, y: -6.35, scale: 0.92, rows: [4, 4, 4, 4, 4, 4], gapY: 1.16 },
      "all-moments": { x: 14, y: -2.1, scale: 1, rows: 19, gapY: 1.12, mess: 1.5 },
    },
  },
};

/** Small seeded random numbers, so the wall looks the same on every visit. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };
}

/** Shares items between rows so that every row comes out about as wide as the others. */
function shareOut(items: Polaroid[], rows: number): number[] {
  const width = (list: Polaroid[]) => list.reduce((sum, item) => sum + FRAMES[item.format].w + 0.08, 0);
  const target = width(items) / rows;
  const counts = Array<number>(rows).fill(0);
  let reached = 0;
  for (const item of items) {
    const w = width([item]);
    counts[Math.min(rows - 1, Math.floor((reached + w / 2) / target))]++;
    reached += w;
  }
  return counts;
}

export function buildLayout(orientation: Orientation): WallLayout {
  const { home, sections } = SPECS[orientation];

  const clusters = [...SECTIONS, GALLERY].map((section, sectionIndex): Cluster => {
    const spec = sections[section.id];
    const random = seeded(4021 + sectionIndex * 977);
    const mess = spec.mess ?? 1;
    const rows = typeof spec.rows === "number" ? shareOut(section.items, spec.rows) : spec.rows;
    const items: Placed[] = [];
    let next = 0;

    rows.forEach((count, row) => {
      const rowItems = section.items.slice(next, next + count);
      next += count;
      const total = rowItems.reduce((sum, item) => sum + FRAMES[item.format].w, 0) + (rowItems.length - 1) * 0.08;
      let x = -total / 2;
      for (const item of rowItems) {
        const { w } = FRAMES[item.format];
        items.push({
          item,
          section: section.id,
          x: spec.x + (x + w / 2 + random() * 0.05 * mess) * spec.scale,
          y: spec.y + (((rows.length - 1) / 2 - row) * spec.gapY + random() * 0.07 * mess) * spec.scale,
          // Upper rows rest on top of lower ones, so a photo never covers the caption above it.
          z: 0.03 + (rows.length - 1 - row) * Math.min(0.035, 0.2 / rows.length) + (items.length % 2) * 0.005,
          rot: random() * 0.14 * mess,
          scale: spec.scale,
        });
        x += w + 0.08;
      }
    });

    let [left, right, bottom, top] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const p of items) {
      const { w, h } = FRAMES[p.item.format];
      left = Math.min(left, p.x - (w * p.scale) / 2);
      right = Math.max(right, p.x + (w * p.scale) / 2);
      bottom = Math.min(bottom, p.y - (h * p.scale) / 2);
      top = Math.max(top, p.y + (h * p.scale) / 2);
    }
    const label = { x: spec.labelX ?? (left + right) / 2, y: top + 0.36 };
    top += 0.7;
    return {
      id: section.id,
      label,
      items,
      box: { x: (left + right) / 2, y: (top + bottom) / 2, w: right - left, h: top - bottom },
    };
  });

  return { home, clusters, items: clusters.flatMap((c) => c.items) };
}
