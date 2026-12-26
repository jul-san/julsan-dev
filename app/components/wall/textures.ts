import * as THREE from "three";
import type { Format, Polaroid } from "../../data/wall";
import { FRAMES } from "./arrange";

type Ctx = CanvasRenderingContext2D;

function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const el = document.createElement("canvas");
  el.width = Math.round(w);
  el.height = Math.round(h);
  return [el, el.getContext("2d")!];
}

function toTexture(el: HTMLCanvasElement, color = true) {
  const texture = new THREE.CanvasTexture(el);
  if (color) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export async function loadImage(src: string) {
  const img = new Image();
  img.src = src;
  // Decoding ahead of time keeps it off the main thread.
  await img.decode();
  return img;
}

/** The whole front of a Polaroid: paper frame, photo and handwritten caption. */
export function drawPolaroid(item: Polaroid, img: HTMLImageElement | null, font: string, scale: number) {
  const { w, h, photo } = FRAMES[item.format];
  const [el, ctx] = canvas(w * scale, h * scale);
  const [px, py, pw, ph] = photo.map((v) => v * scale);

  const paper = ctx.createLinearGradient(0, 0, w * scale, h * scale);
  paper.addColorStop(0, "#fbf8f0");
  paper.addColorStop(1, "#eee8da");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, el.width, el.height);

  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();
  ctx.fillStyle = item.tint ?? "#23262b";
  ctx.fillRect(px, py, pw, ph);
  if (img && item.tint) {
    // Logos: contained, and multiplied so their white background disappears.
    const fit = Math.min((pw * 0.66) / img.width, (ph * 0.66) / img.height);
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(img, px + (pw - img.width * fit) / 2, py + (ph - img.height * fit) / 2, img.width * fit, img.height * fit);
    ctx.globalCompositeOperation = "source-over";
  } else if (img) {
    const [fx, fy] = item.focus ?? [0.5, 0.5];
    const fit = Math.max(pw / img.width, ph / img.height);
    ctx.drawImage(img, px + (pw - img.width * fit) * fx, py + (ph - img.height * fit) * fy, img.width * fit, img.height * fit);
  }
  // Instant film: lifted blacks, a warm cast and darker corners.
  ctx.fillStyle = "rgba(255, 186, 120, 0.07)";
  ctx.fillRect(px, py, pw, ph);
  const vignette = ctx.createRadialGradient(px + pw / 2, py + ph / 2, ph * 0.35, px + pw / 2, py + ph / 2, Math.hypot(pw, ph) * 0.56);
  vignette.addColorStop(0, "rgba(20, 14, 30, 0)");
  vignette.addColorStop(1, item.tint ? "rgba(20, 14, 30, 0.12)" : "rgba(20, 14, 30, 0.3)");
  ctx.fillStyle = vignette;
  ctx.fillRect(px, py, pw, ph);
  ctx.restore();

  ctx.strokeStyle = "rgba(60, 50, 40, 0.28)";
  ctx.lineWidth = Math.max(1, scale * 0.005);
  ctx.strokeRect(px, py, pw, ph);

  const space = h * scale - py - ph;
  let size = space * (item.detail ? 0.5 : 0.82);
  ctx.font = `${size}px ${font}`;
  const width = ctx.measureText(item.caption).width;
  if (width > pw * 0.96) size *= (pw * 0.96) / width;
  ctx.font = `${size}px ${font}`;
  ctx.fillStyle = item.ink ?? "#1f1d24";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.translate((w * scale) / 2, py + ph + space * (item.detail ? 0.31 : 0.5));
  ctx.rotate(-0.018);
  ctx.fillText(item.caption, 0, 0);
  // Thicken the strokes, so it reads as a marker from across the wall.
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = scale * 0.007;
  ctx.lineJoin = "round";
  ctx.strokeText(item.caption, 0, 0);
  if (item.detail) {
    size = space * 0.3;
    ctx.font = `${size}px ${font}`;
    size *= Math.min(1, (pw * 0.96) / ctx.measureText(item.detail).width);
    ctx.font = `${size}px ${font}`;
    ctx.fillText(item.detail, 0, space * 0.47);
  }

  const texture = toTexture(el);
  texture.anisotropy = 8;
  return texture;
}

/** A hand-sketched white outline. Two versions alternate, so the line looks alive. */
export function sketchOutline(format: Format, variant: number) {
  const { w, h } = FRAMES[format];
  const s = 220;
  const pad = 0.14;
  const [el, ctx] = canvas((w + pad * 2) * s, (h + pad * 2) * s);
  const wobble = (n: number) => Math.sin(n * 12.9898 + variant * 78.233) * 0.02 * s;
  ctx.strokeStyle = "#fff";
  ctx.lineCap = "round";
  const [l, t, r, b] = [(pad - 0.05) * s, (pad - 0.05) * s, (pad + w + 0.05) * s, (pad + h + 0.05) * s];
  const sides = [[l, t, r, t], [r, t, r, b], [r, b, l, b], [l, b, l, t]];
  for (let pass = 0; pass < 2; pass++) {
    ctx.lineWidth = pass ? 3 : 6;
    sides.forEach(([x1, y1, x2, y2], i) => {
      const k = i * 7 + pass * 31;
      // Lines overshoot the corners, the way a quick pen stroke does.
      const [ox, oy] = [Math.sign(x2 - x1) * 0.03 * s, Math.sign(y2 - y1) * 0.03 * s];
      ctx.beginPath();
      ctx.moveTo(x1 - ox + wobble(k), y1 - oy + wobble(k + 1));
      ctx.bezierCurveTo(
        x1 + (x2 - x1) * 0.33 + wobble(k + 2), y1 + (y2 - y1) * 0.33 + wobble(k + 3),
        x1 + (x2 - x1) * 0.66 + wobble(k + 4), y1 + (y2 - y1) * 0.66 + wobble(k + 5),
        x2 + ox + wobble(k + 6), y2 + oy + wobble(k + 7),
      );
      ctx.stroke();
    });
  }
  return { texture: toTexture(el), w: w + pad * 2, h: h + pad * 2 };
}

/** Painted plaster: soft blotches plus fine grain. Used for both color and bumps. */
export function plaster() {
  const [el, ctx] = canvas(1024, 1024);
  ctx.fillStyle = "#c9c9c9";
  ctx.fillRect(0, 0, 1024, 1024);
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Everything is drawn again one tile away, so the texture repeats without seams.
  const tiled = (x: number, y: number, r: number, draw: (x: number, y: number) => void) => {
    for (const dx of [-1024, 0, 1024]) for (const dy of [-1024, 0, 1024]) {
      if (x + dx > -r && x + dx < 1024 + r && y + dy > -r && y + dy < 1024 + r) draw(x + dx, y + dy);
    }
  };
  for (let i = 0; i < 260; i++) {
    const [r, light] = [40 + random() * 150, random() > 0.5];
    tiled(random() * 1024, random() * 1024, r, (x, y) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, light ? "rgba(255,255,255,0.07)" : "rgba(70,70,80,0.07)");
      g.addColorStop(1, "rgba(128,128,128,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    });
  }
  // Roller and brush strokes.
  for (let i = 0; i < 2600; i++) {
    const [len, tilt, w] = [14 + random() * 60, (random() - 0.5) * 0.7, 1 + random() * 3];
    ctx.strokeStyle = random() > 0.5 ? "rgba(255,255,255,0.045)" : "rgba(60,60,70,0.035)";
    ctx.lineWidth = w;
    tiled(random() * 1024, random() * 1024, len, (x, y) => {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + len / 2, y + tilt * len + 4, x + len, y + tilt * len);
      ctx.stroke();
    });
  }
  const texture = toTexture(el);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/** Late sun through a window with leaves outside. Projected by the key light. */
export function windowLight() {
  const [el, ctx] = canvas(512, 512);
  ctx.fillStyle = "#3a3a48";
  ctx.fillRect(0, 0, 512, 512);
  ctx.filter = "blur(5px)";
  const glow = ctx.createLinearGradient(0, 0, 512, 512);
  glow.addColorStop(0, "#ffd9a0");
  glow.addColorStop(1, "#ffb070");
  ctx.fillStyle = glow;
  for (let col = 0; col < 3; col++) for (let row = 0; row < 3; row++) {
    ctx.fillRect(66 + col * 130, 58 + row * 136, 116, 122);
  }
  let seed = 23;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  ctx.filter = "blur(4px)";
  ctx.fillStyle = "rgba(52, 38, 50, 0.6)";
  for (let i = 0; i < 70; i++) {
    // Leaves gather in the upper right and thin out toward the lower left.
    const along = random();
    ctx.save();
    ctx.translate(200 + along * 310, 40 + (1 - along) * 60 + random() * 190 * along);
    ctx.rotate(random() * Math.PI);
    ctx.beginPath();
    ctx.ellipse(0, 0, 9 + random() * 13, 4 + random() * 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  return toTexture(el);
}

export function glowDot() {
  const [el, ctx] = canvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,0.55)");
  g.addColorStop(0.5, "rgba(255,255,255,0.12)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return toTexture(el);
}

export function tapeStrip() {
  const [el, ctx] = canvas(160, 56);
  ctx.beginPath();
  ctx.moveTo(4, 2);
  ctx.lineTo(156, 2);
  // Torn, zigzag ends.
  for (let i = 0; i <= 8; i++) ctx.lineTo(156 - (i % 2) * 6, 2 + i * 6.5);
  ctx.lineTo(4, 54);
  for (let i = 8; i >= 0; i--) ctx.lineTo(4 + (i % 2) * 6, 2 + i * 6.5);
  ctx.closePath();
  ctx.fillStyle = "rgba(247, 232, 190, 0.66)";
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
  for (let i = 0; i < 5; i++) ctx.fillRect(12 + i * 30, 2, 9, 52);
  return toTexture(el);
}

/** The right-hand wing of a blue butterfly. The left one is mirrored. */
export function butterflyWing() {
  const [el, ctx] = canvas(256, 256);
  const wing = (path: Path2D, from: string, to: string) => {
    const g = ctx.createRadialGradient(10, 130, 10, 60, 130, 210);
    g.addColorStop(0, from);
    g.addColorStop(0.75, to);
    g.addColorStop(1, "#122a63");
    ctx.fillStyle = g;
    ctx.fill(path);
    ctx.lineWidth = 11;
    ctx.strokeStyle = "#141a33";
    ctx.stroke(path);
    ctx.save();
    ctx.clip(path);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "rgba(16, 26, 66, 0.55)";
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(2, 132);
      ctx.quadraticCurveTo(90, 100 + i * 12, 250, -30 + i * 38);
      ctx.stroke();
    }
    ctx.restore();
  };
  wing(new Path2D("M4 136 C50 150 120 150 150 178 C172 204 140 246 100 240 C56 232 20 176 4 136Z"), "#bfeaff", "#3f8fe6");
  wing(new Path2D("M4 128 C24 60 110 6 214 12 C252 18 240 84 206 116 C168 150 70 152 4 128Z"), "#c9f0ff", "#3b86ea");
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  for (const [x, y, r] of [[212, 34, 5], [218, 56, 4], [210, 80, 4], [140, 214, 4], [120, 226, 3]]) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return toTexture(el);
}
