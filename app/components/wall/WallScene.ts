import * as THREE from "three";
import { findSection, type Format, type SectionId } from "../../data/wall";
import { buildLayout, FRAMES, type Box, type Cluster, type Orientation, type Placed, type WallLayout } from "./arrange";
import {
  butterflyWing, drawPolaroid, glowDot, loadImage, plaster, sketchOutline, tapeStrip, windowLight,
} from "./textures";

export type View = { section?: SectionId; item?: string };
export type Hover = View | null;

type Options = {
  canvas: HTMLCanvasElement;
  font: string;
  reducedMotion: boolean;
  /** Pixels at the bottom of the page that the browser draws its own buttons over. */
  covered: number;
  /** What to show first, from the address bar. */
  view: View;
  /** Elements pinned to the wall. They move and grow with the camera. */
  anchors: { hero: HTMLElement; labels: Map<SectionId, HTMLElement>; notes: Map<SectionId, HTMLElement> };
  onSelect: (view: View) => void;
  onHover: (hover: Hover) => void;
};

type Card = {
  placed: Placed;
  group: THREE.Group;
  mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
  outline: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  develop: { value: number };
  clarity: { value: number };
  small?: THREE.Texture;
  large?: THREE.Texture;
};

type Pose = { pos: THREE.Vector3; look: THREE.Vector3 };
/** Moments on their own stretch of wall can be taller than the screen, so that view scrolls. */
type Scroll = { range: number; unitsPerPx: number; at: number; goal: number };
type Padding = { left: number; right: number; top: number; bottom: number };

const FOV = 35;
const TRAVEL_SECONDS = 1.35;
/** The smallest a Polaroid may get before a view scrolls instead of shrinking, in CSS pixels per wall unit. */
const MIN_PX_PER_UNIT = 72;
/** How far a chosen Polaroid comes off the wall. */
const LIFT = 1.5;
/** How much of a photo's own color shows through the room's light, from 0 to 1. */
const AMBIENT_CLARITY = 0.45;
const SUN = 5.6;
const SKY = 0.8;
/** Room for the line under a label. Matches `data-rise` in wall.module.css. */
const NOTE_HEIGHT = 0.5;
/** One wall unit is this many CSS pixels in the pinned HTML, before scaling. */
export const ANCHOR_PX = 100;

const damp = (from: number, to: number, speed: number, dt: number) => THREE.MathUtils.damp(from, to, speed, dt);
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class WallScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  private layout!: WallLayout;
  private orientation?: Orientation;
  private cards: Card[] = [];
  private outlines = {} as Record<Format, ReturnType<typeof sketchOutline>[]>;
  private key!: THREE.SpotLight;
  private shade!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  private lights = new THREE.Group();
  private bulbs?: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private dust!: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
  private butterfly = { group: new THREE.Group(), left: new THREE.Group(), right: new THREE.Group(), home: new THREE.Vector3(), speed: 0 };
  private dot = glowDot();

  private view: View = {};
  private hover: Hover = null;
  private byKeyboard = false;
  private from: Pose = { pos: new THREE.Vector3(0, 0, 20), look: new THREE.Vector3() };
  private to: Pose = { pos: new THREE.Vector3(0, 0, 20), look: new THREE.Vector3() };
  private now: Pose = { pos: new THREE.Vector3(0, 0, 20), look: new THREE.Vector3() };
  private travel = 1;
  private travelSeconds = TRAVEL_SECONDS;
  private pullBack = 0;
  private scroll: Scroll = { range: 0, unitsPerPx: 0, at: 0, goal: 0 };
  private rig = new THREE.Group();
  private pointer = new THREE.Vector2();
  private drift = new THREE.Vector2();
  private raycaster = new THREE.Raycaster();
  private press?: { x: number; y: number; lastY: number };
  private size = { w: 1, h: 1 };
  private time = 0;
  private last = 0;
  private pace = { frames: 0, seconds: 0 };
  private sharpness = 1;
  private loaded = new Set<string>();
  /** Work that would make the picture stutter if it all ran at once. A little is done each frame. */
  private jobs: (() => void)[] = [];
  private soft!: THREE.DirectionalLight;
  private disposed = false;
  private resizer: ResizeObserver;
  private scratch = new THREE.Vector3();

  constructor(private options: Options) {
    const { canvas } = options;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    // Shadows only need redrawing while a Polaroid is moving.
    this.renderer.shadowMap.autoUpdate = false;
    this.scene.background = new THREE.Color("#2b3444");

    for (const format of Object.keys(FRAMES) as Format[]) {
      this.outlines[format] = [0, 1, 2].map((v) => sketchOutline(format, v));
    }
    this.addRoom();
    this.addCards();
    this.addButterfly();

    this.view = options.view;
    this.resizer = new ResizeObserver(() => this.resize());
    this.resizer.observe(canvas);
    this.resize();
    this.now.pos.copy(this.to.pos);
    this.now.look.copy(this.to.look);
    if (options.view.section?.endsWith("moments")) void this.loadPhotos("all-moments");
    const linked = this.selected();
    if (linked) void this.loadLarge(linked);
    if (!options.view.section && !options.reducedMotion) {
      // Open close to the wall, then step back to take it all in.
      this.from.look.copy(this.to.look).x -= 0.6;
      this.from.pos.copy(this.to.pos).multiplyScalar(0.66).add(new THREE.Vector3(-3.4, -1.4, 0));
      this.travel = -0.15;
    }

    canvas.addEventListener("pointermove", this.onPointerMove);
    canvas.addEventListener("pointerdown", this.onPointerDown);
    canvas.addEventListener("pointerup", this.onPointerUp);
    canvas.addEventListener("wheel", this.onWheel, { passive: true });
    canvas.addEventListener("pointerleave", this.onPointerLeave);
    // Prepare the photos that are off screen too, so panning to them does not stall.
    this.renderer.compile(this.scene, this.camera);
    this.renderer.setAnimationLoop(this.frame);
    void this.loadPhotos();
  }

  /** Moves the camera. `{}` is the whole wall. */
  setView(view: View) {
    if (view.section === this.view.section && view.item === this.view.item) return;
    const previous = this.selected();
    this.view = view;
    const card = this.selected();
    if (previous && previous !== card) this.dropLarge(previous);
    if (card) void this.loadLarge(card);
    // Fetched on the way into Moments, so they are ready before anyone pans over.
    if (view.section?.endsWith("moments")) void this.loadPhotos("all-moments");
    this.setHover(null);
    this.aim(false);
  }

  setHover(hover: Hover, byKeyboard = false) {
    this.byKeyboard = byKeyboard;
    if (hover?.section === this.hover?.section && hover?.item === this.hover?.item) return;
    this.hover = hover;
    if (hover?.item) this.reveal(hover.item);
    this.options.onHover(hover);
  }

  dispose() {
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    this.resizer.disconnect();
    const { canvas } = this.options;
    canvas.removeEventListener("pointermove", this.onPointerMove);
    canvas.removeEventListener("pointerdown", this.onPointerDown);
    canvas.removeEventListener("pointerup", this.onPointerUp);
    canvas.removeEventListener("wheel", this.onWheel);
    canvas.removeEventListener("pointerleave", this.onPointerLeave);
    this.scene.traverse((node) => {
      if (!(node instanceof THREE.Mesh || node instanceof THREE.Points)) return;
      node.geometry.dispose();
      node.material.map?.dispose();
      node.material.dispose();
    });
    Object.values(this.outlines).flat().forEach((o) => o.texture.dispose());
    this.key.map?.dispose();
    this.renderer.dispose();
  }

  // ---------------------------------------------------------------- building

  private addRoom() {
    const surface = plaster();
    surface.repeat.set(15, 7);
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 56),
      new THREE.MeshStandardMaterial({ color: "#98a196", map: surface, bumpMap: surface, bumpScale: 0.35, roughness: 0.95 }),
    );
    wall.receiveShadow = true;
    this.scene.add(wall);

    this.scene.add(new THREE.HemisphereLight("#a9c8ea", "#7f86a8", 1.55));

    const soft = new THREE.DirectionalLight("#dbe6f5", SKY);
    soft.position.set(-5, 9, 12);
    soft.castShadow = true;
    soft.shadow.mapSize.set(2048, 2048);
    Object.assign(soft.shadow.camera, { left: -13, right: 13, top: 13, bottom: -15, near: 1, far: 38 });
    soft.shadow.radius = 5;
    soft.shadow.normalBias = 0.02;
    this.soft = soft;
    this.rig.add(soft, soft.target);

    this.key = new THREE.SpotLight("#ffc77e", SUN, 0, 0.5, 0.35, 0);
    this.key.position.set(-15, 10, 19);
    this.key.target.position.set(0.5, -0.4, 0);
    this.key.map = windowLight();
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.camera.near = 8;
    this.key.shadow.camera.far = 45;
    this.key.shadow.radius = 3;
    this.key.shadow.normalBias = 0.02;
    this.rig.add(this.key, this.key.target);
    this.scene.add(this.rig);

    // Darkens the wall behind a chosen Polaroid.
    this.shade = new THREE.Mesh(
      new THREE.PlaneGeometry(120, 56),
      new THREE.MeshBasicMaterial({ color: "#10131f", transparent: true, opacity: 0, depthWrite: false }),
    );
    this.shade.position.z = 0.8;
    this.shade.visible = false;
    this.scene.add(this.shade);

    const specks = new Float32Array(90 * 3);
    for (let i = 0; i < 90; i++) {
      specks.set([(Math.random() - 0.5) * 22, (Math.random() - 0.5) * 20, 0.6 + Math.random() * 6], i * 3);
    }
    const geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(specks, 3));
    this.dust = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        map: this.dot, color: "#ffd9a8", size: 0.09, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending,
      }),
    );
    this.rig.add(this.dust);
    this.scene.add(this.lights);
  }

  private cardGeometry(format: Format, bend: number) {
    const { w, h } = FRAMES[format];
    const geometry = new THREE.PlaneGeometry(w, h, 8, 12);
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i) / w;
      const down = 0.5 - position.getY(i) / h;
      // Held at the top, curling away from the wall toward the bottom corners.
      position.setZ(i, down * down * 0.1 * bend + x * x * down * 0.12);
    }
    geometry.computeVertexNormals();
    return geometry;
  }

  private addCards() {
    const shapes = Object.fromEntries(
      (Object.keys(FRAMES) as Format[]).map((f) => [f, [0.5, 1, 1.5].map((bend) => this.cardGeometry(f, bend))]),
    ) as unknown as Record<Format, THREE.BufferGeometry[]>;
    const tapeGeometry = new THREE.PlaneGeometry(0.34, 0.12);
    const tapeMaterial = new THREE.MeshStandardMaterial({ map: tapeStrip(), transparent: true, roughness: 0.6, depthWrite: false });
    const pinGeometry = new THREE.SphereGeometry(0.042, 16, 12);
    const pinMaterials = ["#d8413a", "#3f8fd6", "#f2c14b"].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.25 }));

    // The layout only decides positions, so either orientation lists the same cards.
    buildLayout("landscape").items.forEach((placed, i) => {
      const { format } = placed.item;
      const { w, h, photo } = FRAMES[format];
      const develop = { value: 0 };
      const clarity = { value: AMBIENT_CLARITY };
      const area = new THREE.Vector4(photo[0] / w, 1 - (photo[1] + photo[3]) / h, (photo[0] + photo[2]) / w, 1 - photo[1] / h);
      const material = new THREE.MeshStandardMaterial({ roughness: 0.5, side: THREE.DoubleSide });
      material.map = drawPolaroid(placed.item, null, this.options.font, 64);
      // Photos fade in from dark, like instant film developing.
      material.onBeforeCompile = (shader) => {
        shader.uniforms.develop = develop;
        shader.uniforms.clarity = clarity;
        shader.uniforms.area = { value: area };
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform float develop;\nuniform float clarity;\nuniform vec4 area;")
          .replace(
            "#include <map_fragment>",
            `#include <map_fragment>
            vec2 inside = step(area.xy, vMapUv) * step(vMapUv, area.zw);
            float hidden = inside.x * inside.y * (1.0 - develop);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.045, 0.05, 0.06), hidden);
            vec3 print = diffuseColor.rgb;`,
          )
          // Blend the lit color with the photo's own, so faces stay readable in shade and in strong sun.
          .replace("#include <opaque_fragment>", "outgoingLight = mix(outgoingLight, print * 0.94, clarity);\n#include <opaque_fragment>");
      };
      const mesh = new THREE.Mesh(shapes[format][i % 3], material);
      mesh.castShadow = mesh.receiveShadow = true;

      const sketch = this.outlines[format][0];
      const outline = new THREE.Mesh(
        new THREE.PlaneGeometry(sketch.w, sketch.h),
        new THREE.MeshBasicMaterial({ map: sketch.texture, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }),
      );
      outline.position.z = 0.07;
      outline.visible = false;

      const group = new THREE.Group();
      group.add(mesh, outline);
      if (i % 3 === 1) {
        const pin = new THREE.Mesh(pinGeometry, pinMaterials[i % pinMaterials.length === 1 ? (i >> 1) % 3 : 0]);
        pin.position.set(0, h / 2 - 0.045, 0.04);
        pin.castShadow = true;
        group.add(pin);
      } else {
        const tape = new THREE.Mesh(tapeGeometry, tapeMaterial);
        tape.position.set(((i * 37) % 10) / 40 - 0.12, h / 2, 0.012);
        tape.rotation.z = ((i * 53) % 11) / 22 - 0.25;
        group.add(tape);
      }
      this.scene.add(group);
      this.cards.push({ placed, group, mesh, outline, develop, clarity });
    });
  }

  private addButterfly() {
    const map = butterflyWing();
    const material = new THREE.MeshStandardMaterial({
      map, transparent: true, side: THREE.DoubleSide, alphaTest: 0.3, emissive: "#2f7fe8", emissiveIntensity: 0.35, roughness: 0.6,
    });
    const geometry = new THREE.PlaneGeometry(0.34, 0.34).translate(0.165, 0, 0);
    const { group, left, right } = this.butterfly;
    for (const side of [left, right]) {
      const wing = new THREE.Mesh(geometry, material);
      side.add(wing);
      group.add(side);
    }
    left.scale.x = -1;
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.13, 4, 8), new THREE.MeshStandardMaterial({ color: "#1b1a26" }));
    group.add(body);
    this.scene.add(group);
  }

  private hangLights() {
    for (const child of [...this.lights.children]) {
      this.lights.remove(child);
      const mesh = child as THREE.Mesh;
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
    const { w, h } = this.layout.home;
    const points: number[] = [];
    const wire = new THREE.MeshStandardMaterial({ color: "#2a2f35", roughness: 0.8 });
    // From off the left edge of very wide screens to past the end of the gallery.
    const left = -w * 0.9;
    const right = this.galleryX() + w * 0.75;
    const hooks = Math.round((right - left) / (this.orientation === "landscape" ? 5.8 : 5.6));
    for (let i = 0; i < hooks; i++) {
      const [x1, x2] = [left + (i / hooks) * (right - left), left + ((i + 1) / hooks) * (right - left)];
      const y = h / 2 - 0.12;
      const sag = 0.5 + (i % 2) * 0.22;
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x1, y, 0.1), new THREE.Vector3((x1 + x2) / 2, y - sag * 2, 0.16), new THREE.Vector3(x2, y, 0.1),
      );
      const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.012, 5), wire);
      cable.castShadow = true;
      this.lights.add(cable);
      for (let b = 0; b < 7; b++) {
        const p = curve.getPoint((b + 0.5) / 7);
        points.push(p.x, p.y - 0.05, p.z + 0.04);
      }
    }
    const geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
    this.bulbs = new THREE.Points(
      geometry,
      new THREE.PointsMaterial({
        map: this.dot, color: "#ffcf8a", size: 0.62, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
      }),
    );
    this.lights.add(this.bulbs);
  }

  private galleryX() {
    return this.layout.clusters.find((c) => c.id === "all-moments")!.box.x;
  }

  /** Loads the main wall, or the gallery, which waits until someone heads that way. */
  private async loadPhotos(part: "main" | "all-moments" = "main") {
    if (this.loaded.has(part)) return;
    this.loaded.add(part);
    const gallery = part === "all-moments";
    const queue = this.cards.filter((c) => (c.placed.section === "all-moments") === gallery);
    const detail = (this.size.w < 700 ? 380 : 500) * (gallery ? 0.6 : 1);
    const worker = async () => {
      for (let card = queue.shift(); card && !this.disposed; card = queue.shift()) {
        try {
          const img = await loadImage(`/image/wall/sm/${card.placed.item.id}.webp`);
          if (this.disposed) return;
          const target = card;
          this.jobs.push(() => {
            target.small = drawPolaroid(target.placed.item, img, this.options.font, detail);
            // Sent to the graphics card now, not in the middle of a camera move.
            this.renderer.initTexture(target.small);
            if (!target.large) this.setMap(target, target.small);
          });
        } catch {
          // The caption still shows on an undeveloped photo.
        }
      }
    };
    await Promise.all(Array.from({ length: 6 }, worker));
  }

  private async loadLarge(card: Card) {
    try {
      const img = await loadImage(`/image/wall/lg/${card.placed.item.id}.webp`);
      if (this.disposed || this.selected() !== card || card.large) return;
      card.large = drawPolaroid(card.placed.item, img, this.options.font, 1000);
      this.setMap(card, card.large);
    } catch {
      // Keep showing the small version.
    }
  }

  private dropLarge(card: Card) {
    if (!card.large || !card.small) return;
    this.setMap(card, card.small);
    card.large = undefined;
  }

  private setMap(card: Card, texture: THREE.Texture) {
    const old = card.mesh.material.map;
    card.mesh.material.map = texture;
    if (old && old !== card.small && old !== texture) old.dispose();
  }

  // ------------------------------------------------------------------ camera

  private selected() {
    return this.view.item ? this.cards.find((c) => c.placed.section === this.view.section && c.placed.item.id === this.view.item) : undefined;
  }

  private resize() {
    const { canvas } = this.options;
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h || (w === this.size.w && h === this.size.h)) return;
    this.size = { w, h };
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * this.sharpness);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();

    const orientation: Orientation = w / h < 0.95 ? "portrait" : "landscape";
    if (orientation !== this.orientation) {
      this.orientation = orientation;
      this.layout = buildLayout(orientation);
      this.layout.items.forEach((placed, i) => {
        const card = this.cards[i];
        card.placed = placed;
        card.group.position.set(placed.x, placed.y, placed.z);
        card.group.rotation.z = placed.rot;
        card.group.scale.setScalar(placed.scale);
      });
      this.hangLights();
      this.butterfly.home.set(orientation === "landscape" ? 4.05 : 3.75, orientation === "landscape" ? 1.85 : 2.05, 0.12);
      this.butterfly.group.position.copy(this.butterfly.home);
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.aim(true);
  }

  /** Works out where the camera stands so `box` fills the space left by `pad`. */
  private frameBox(box: Box, z: number, pad: Padding, yaw: number, pitch: number): Pose {
    const { w, h } = this.size;
    const free = { w: w - pad.left - pad.right, h: h - pad.top - pad.bottom };
    const unitsPerPx = Math.max(box.w / free.w, box.h / free.h);
    const distance = (unitsPerPx * h) / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    const look = new THREE.Vector3(
      box.x - ((pad.left - pad.right) / 2) * unitsPerPx,
      box.y + ((pad.top - pad.bottom) / 2) * unitsPerPx,
      z,
    );
    const pos = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    return { look, pos: pos.multiplyScalar(distance).add(look) };
  }

  /** Shows the whole gallery if its photos stay big enough, or else its full width, to scroll down. */
  private frameGallery(box: Box, pad: Padding): Pose {
    const free = { w: this.size.w - pad.left - pad.right, h: this.size.h - pad.top - pad.bottom };
    const fitsWhole = Math.min(free.w / box.w, free.h / box.h) >= MIN_PX_PER_UNIT;
    const shown = fitsWhole ? box.h : Math.min(box.h, (free.h * box.w) / free.w);
    const range = box.h - shown;
    const goal = Math.min(this.scroll.goal, range);
    this.scroll = { range, unitsPerPx: box.w / free.w, at: goal, goal };
    return this.frameBox({ ...box, y: box.y + range / 2 - goal, h: shown }, 0, pad, 0, 0);
  }

  /** Some labels rise to make room for a line underneath, once the camera is there. */
  private boxWithNote({ id, box }: Cluster): Box {
    const extra = findSection(id)?.note ? NOTE_HEIGHT : 0;
    return { ...box, y: box.y + extra / 2, h: box.h + extra };
  }

  private canScroll() {
    return this.view.section === "all-moments" && !this.view.item && this.scroll.range > 0;
  }

  private scrollBy(px: number) {
    if (!this.canScroll()) return;
    this.scroll.goal = THREE.MathUtils.clamp(this.scroll.goal + px * this.scroll.unitsPerPx, 0, this.scroll.range);
  }

  /** Scrolls so that a gallery photo is on screen, for people using a keyboard. */
  private reveal(id: string) {
    if (!this.canScroll() || !this.byKeyboard) return;
    const gallery = this.layout.clusters.find((c) => c.id === "all-moments")!;
    const placed = gallery.items.find((p) => p.item.id === id);
    if (!placed) return;
    const box = this.boxWithNote(gallery);
    const shown = box.h - this.scroll.range;
    this.scroll.goal = THREE.MathUtils.clamp(box.y + box.h / 2 - placed.y - shown / 2, 0, this.scroll.range);
  }

  private aim(instant: boolean) {
    const { w, h } = this.size;
    const phone = w < 760;
    const card = this.selected();
    const cluster = this.layout.clusters.find((c) => c.id === this.view.section);
    if (card) {
      const { w: cw, h: ch } = FRAMES[card.placed.item.format];
      const s = card.placed.scale;
      const pad = phone
        ? { left: 36, right: 36, top: 72, bottom: h * 0.47 }
        : { left: w * 0.06, right: Math.min(w * 0.46, 620), top: h * 0.12, bottom: h * 0.12 };
      this.to = this.frameBox({ x: card.placed.x, y: card.placed.y, w: cw * s, h: ch * s }, LIFT, pad, phone ? 0 : -0.1, 0.03);
    } else if (cluster) {
      const box = this.boxWithNote(cluster);
      const pad = phone ? { left: 14, right: 14, top: 76, bottom: 40 } : { left: w * 0.08, right: w * 0.08, top: 76, bottom: 44 };
      // Leave room for the button at the bottom.
      if (cluster.id === "moments") pad.bottom = 104;
      pad.bottom += this.options.covered;
      if (cluster.id === "all-moments") {
        if (!phone) pad.left = pad.right = w * 0.04;
        this.to = this.frameGallery(box, pad);
      } else {
        // Seen from a little toward the middle of the wall, so the photos have depth.
        this.to = this.frameBox(box, 0, pad, phone ? 0 : THREE.MathUtils.clamp(-cluster.box.x * 0.035, -0.2, 0.2), 0);
      }
    } else {
      this.to = this.frameBox(this.layout.home, 0, { left: 0, right: 0, top: 0, bottom: 0 }, 0, 0);
    }
    this.from = { pos: this.now.pos.clone(), look: this.now.look.clone() };
    // Longer trips take longer, and step back from the wall on the way.
    const far = Math.min(1, Math.max(0, Math.abs(this.to.look.x - this.from.look.x) - 8) / 14);
    this.travelSeconds = TRAVEL_SECONDS + far * 0.75;
    this.pullBack = far * 3;
    this.travel = instant || this.options.reducedMotion ? 1 : 0;
  }

  // ----------------------------------------------------------------- pointer

  private hit(event: PointerEvent): Card | undefined {
    const rect = this.options.canvas.getBoundingClientRect();
    const at = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((event.clientY - rect.top) / rect.height) * 2);
    this.raycaster.setFromCamera(at, this.camera);
    const [first] = this.raycaster.intersectObjects(this.cards.map((c) => c.mesh), false);
    return first && this.cards.find((c) => c.mesh === first.object);
  }

  private onWheel = (event: WheelEvent) => this.scrollBy(event.deltaMode ? event.deltaY * 30 : event.deltaY);

  private onPointerMove = (event: PointerEvent) => {
    if (this.press && this.canScroll()) {
      this.scrollBy(this.press.lastY - event.clientY);
      this.press.lastY = event.clientY;
    }
    if (event.pointerType === "touch") return;
    this.pointer.set((event.clientX / this.size.w) * 2 - 1, 1 - (event.clientY / this.size.h) * 2);
    if (this.view.item) return;
    const card = this.hit(event);
    if (!card) this.setHover(null);
    else if (card.placed.section === this.view.section) this.setHover({ section: card.placed.section, item: card.placed.item.id });
    else this.setHover({ section: card.placed.section });
    this.options.canvas.style.cursor = card ? "pointer" : "";
  };

  private onPointerLeave = () => {
    this.press = undefined;
    this.pointer.set(0, 0);
    this.setHover(null);
  };

  private onPointerDown = (event: PointerEvent) => {
    this.press = { x: event.clientX, y: event.clientY, lastY: event.clientY };
  };

  private onPointerUp = (event: PointerEvent) => {
    const press = this.press;
    this.press = undefined;
    if (!press || Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) return;
    const card = this.hit(event);
    this.options.canvas.style.cursor = "";
    if (this.view.item) {
      if (card !== this.selected()) this.options.onSelect({ section: this.view.section });
    } else if (!card) {
      if (this.view.section) this.options.onSelect(this.view.section === "all-moments" ? { section: "moments" } : {});
    } else if (card.placed.section === this.view.section) {
      this.options.onSelect({ section: card.placed.section, item: card.placed.item.id });
    } else {
      this.options.onSelect({ section: card.placed.section });
    }
  };

  // ------------------------------------------------------------------- frame

  private frame = (ms: number) => {
    const elapsed = (ms - this.last) / 1000;
    const dt = Math.min(elapsed, 0.05);
    this.last = ms;
    this.time += dt;
    const still = this.options.reducedMotion;

    if (this.jobs.length) this.runJobs(elapsed);
    else this.keepSmooth(elapsed);
    // Camera moves take the same time on slow devices, just with fewer frames.
    this.moveCamera(dt, Math.min(elapsed, 0.25), still);
    this.moveCards(dt, still);
    this.moveButterfly(dt, still);

    const shade = this.shade.material;
    shade.opacity = still ? (this.view.item ? 0.62 : 0) : damp(shade.opacity, this.view.item ? 0.62 : 0, 5, dt);
    this.shade.visible = shade.opacity > 0.01;
    if (!still) {
      // Bulbs glowing, and dust drifting through the light.
      if (this.bulbs) this.bulbs.material.size = 0.62 + Math.sin(this.time * 1.7) * 0.03;
      const p = this.dust.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        p.setX(i, p.getX(i) + Math.sin(this.time * 0.3 + i) * 0.0016);
        const y = p.getY(i) - 0.0012 - (i % 5) * 0.0003;
        p.setY(i, y < -10 ? 10 : y);
      }
      p.needsUpdate = true;
    }

    this.renderer.render(this.scene, this.camera);
    this.pinAnchors();
  };

  private runJobs(elapsed: number) {
    const start = performance.now();
    do this.jobs.shift()?.();
    // Slow devices draw few frames, so they get more done in each.
    while (this.jobs.length && performance.now() - start < Math.max(3, elapsed * 200));
  }

  /** Lowers the resolution a step at a time on devices that can't keep up. */
  private keepSmooth(elapsed: number) {
    if (elapsed > 1 || this.sharpness <= 0.5) return;
    this.pace.frames++;
    this.pace.seconds += elapsed;
    if (this.pace.frames < 40) return;
    if (this.pace.seconds / this.pace.frames > 1 / 28) {
      this.sharpness -= 0.25;
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * this.sharpness);
      this.renderer.setSize(this.size.w, this.size.h, false);
    }
    this.pace = { frames: 0, seconds: 0 };
  }

  private moveCamera(dt: number, elapsed: number, still: boolean) {
    this.travel = Math.min(1, this.travel + elapsed / this.travelSeconds);
    const t = ease(Math.max(0, this.travel));
    if (this.canScroll()) {
      const { at, goal } = this.scroll;
      this.scroll.at = still ? goal : damp(at, goal, 12, dt);
      this.to.pos.y -= this.scroll.at - at;
      this.to.look.y -= this.scroll.at - at;
    }
    this.now.pos.lerpVectors(this.from.pos, this.to.pos, t);
    this.now.pos.z += Math.sin(Math.PI * t) * this.pullBack;
    this.now.look.lerpVectors(this.from.look, this.to.look, t);
    this.camera.position.copy(this.now.pos);
    if (!still) {
      this.drift.x = damp(this.drift.x, this.pointer.x + Math.sin(this.time * 0.22) * 0.18, 3, dt);
      this.drift.y = damp(this.drift.y, this.pointer.y + Math.cos(this.time * 0.17) * 0.14, 3, dt);
      const reach = this.now.pos.distanceTo(this.now.look) * 0.1;
      this.camera.position.x += this.drift.x * reach;
      this.camera.position.y += this.drift.y * reach * 0.7;
    }
    this.camera.lookAt(this.now.look);

    // Each end of the wall has its own window. Between them the sun fades out, and the one set of
    // lights moves over in the dark, so shadows are redrawn once instead of on every frame.
    const along = this.now.look.x / this.galleryX();
    const x = along > 0.5 ? this.galleryX() : 0;
    if (x !== this.rig.position.x) {
      this.rig.position.x = x;
      this.renderer.shadowMap.needsUpdate = true;
    }
    const sun = THREE.MathUtils.smoothstep(Math.abs(along - 0.5), 0.02, 0.24);
    this.key.intensity = (SUN + (still ? 0 : Math.sin(this.time * 0.35) * 0.35)) * sun;
    this.soft.intensity = SKY * sun;
  }

  private moveCards(dt: number, still: boolean) {
    const selected = this.selected();
    const sketch = still ? 0 : Math.floor(this.time * 5) % 3;
    for (const card of this.cards) {
      const { placed, group, outline } = card;
      const isSelected = card === selected;
      const inHover = this.hover?.section === placed.section && (!this.hover.item || this.hover.item === placed.item.id);
      const z = isSelected ? LIFT : placed.z + (inHover ? 0.16 : 0);
      const rot = isSelected ? 0 : inHover ? placed.rot * 0.4 : placed.rot;
      if (Math.abs(group.position.z - z) > 0.0005 || Math.abs(group.rotation.z - rot) > 0.0005) {
        group.position.z = still ? z : damp(group.position.z, z, isSelected ? 4 : 7, dt);
        group.rotation.z = still ? rot : damp(group.rotation.z, rot, 6, dt);
        this.renderer.shadowMap.needsUpdate = true;
      }
      const clear = isSelected ? 0.85 : AMBIENT_CLARITY;
      card.clarity.value = still ? clear : damp(card.clarity.value, clear, 4, dt);
      const glow = inHover && !isSelected ? 1 : 0;
      outline.material.opacity = still ? glow : damp(outline.material.opacity, glow, 12, dt);
      outline.visible = outline.material.opacity > 0.02;
      if (outline.visible) outline.material.map = this.outlines[placed.item.format][sketch].texture;
      if (card.small && card.develop.value < 1) card.develop.value = still ? 1 : Math.min(1, card.develop.value + dt / 1.6);
    }
  }

  private moveButterfly(dt: number, still: boolean) {
    const { group, left, right, home } = this.butterfly;
    const selected = this.selected();
    const cluster = this.layout.clusters.find((c) => c.id === this.view.section);
    const goal = this.scratch;
    if (selected) {
      const { w, h } = FRAMES[selected.placed.item.format];
      const s = selected.placed.scale;
      goal.set(selected.placed.x + (w / 2 - 0.04) * s, selected.placed.y + (h / 2 - 0.22) * s, LIFT + 0.12);
    } else if (cluster) {
      goal.set(cluster.label.x + (cluster.id === "all-moments" ? 1.9 : 1.35), cluster.label.y + 0.02 + (findSection(cluster.id)?.note ? NOTE_HEIGHT : 0), 0.2);
    } else goal.copy(home);

    const distance = group.position.distanceTo(goal);
    const flying = still ? 0 : THREE.MathUtils.clamp(distance * 2.5, 0, 1);
    if (still) group.position.copy(goal);
    else {
      group.position.lerp(goal, 1 - Math.exp(-2.4 * dt));
      group.position.y += Math.sin(this.time * 9) * 0.02 * flying;
      group.position.z += Math.abs(Math.sin(this.time * 2.3)) * 0.05 * flying;
    }
    group.rotation.z = -0.35 + Math.sin(this.time * 0.8) * 0.05 * (still ? 0 : 1);
    const size = selected ? 0.8 : cluster ? 1.1 : 1.6;
    group.scale.setScalar(still ? size : damp(group.scale.x, size, 3, dt));
    // Resting wings open and close slowly; in flight they beat quickly.
    const rest = 0.45 + Math.sin(this.time * 1.4) * 0.3;
    const beat = 0.5 + Math.sin(this.time * 26) * 0.75;
    const fold = still ? 0.35 : THREE.MathUtils.lerp(rest, beat, flying);
    right.rotation.y = -fold;
    left.rotation.y = fold;
  }

  private pinAnchors() {
    const { hero, labels, notes } = this.options.anchors;
    this.pin(hero, 0, this.orientation === "landscape" ? 0.4 : -0.22);
    for (const cluster of this.layout.clusters) {
      const el = labels.get(cluster.id);
      if (el) this.pin(el, cluster.label.x, cluster.label.y);
      const note = notes.get(cluster.id);
      if (note) this.pin(note, cluster.label.x, cluster.label.y + 0.02);
    }
  }

  private pin(el: HTMLElement, x: number, y: number) {
    const { w, h } = this.size;
    const point = this.scratch.set(x, y, 0.05).applyMatrix4(this.camera.matrixWorldInverse);
    const depth = -point.z;
    if (depth <= 0.1) return;
    const pxPerUnit = h / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * depth);
    const [sx, sy] = [w / 2 + point.x * pxPerUnit, h / 2 - point.y * pxPerUnit];
    el.style.transform = `translate(${sx.toFixed(2)}px, ${sy.toFixed(2)}px) translate(-50%, -50%) scale(${(pxPerUnit / ANCHOR_PX).toFixed(4)})`;
  }
}
