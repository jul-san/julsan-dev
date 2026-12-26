"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { FaEnvelope, FaGithub, FaInstagram, FaLinkedinIn, FaXTwitter } from "react-icons/fa6";
import { findSection, GALLERY, PROFILE, SECTIONS, type SectionId } from "../../data/wall";
import { WallScene, type View } from "./WallScene";
import WallList from "./WallList";
import styles from "./wall.module.css";

const LINKS = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/jul-san", Icon: FaLinkedinIn },
  { label: "GitHub", href: "https://github.com/jul-san", Icon: FaGithub },
  { label: "Email", href: "mailto:julianwsan@pm.me", Icon: FaEnvelope },
  { label: "Instagram", href: "https://www.instagram.com/julianwsanchez/", Icon: FaInstagram },
  { label: "X", href: "https://x.com/julianwsanchez", Icon: FaXTwitter },
];

/** The address bar holds the view (#experience/pfizer), so Back and shared links work. */
const VIEW_CHANGE = "wall:view";
const subscribe = (notify: () => void) => {
  const events = ["hashchange", "popstate", VIEW_CHANGE];
  events.forEach((e) => window.addEventListener(e, notify));
  return () => events.forEach((e) => window.removeEventListener(e, notify));
};

function parseView(hash: string): View {
  const [sectionId, itemId] = hash.replace(/^#/, "").split("/");
  const section = findSection(sectionId);
  if (!section) return {};
  return { section: section.id, item: section.items.find((i) => i.id === itemId)?.id };
}

function go(view: View) {
  const hash = view.section ? `#${view.section}${view.item ? `/${view.item}` : ""}` : "";
  if (hash === window.location.hash) return;
  window.history.pushState(null, "", window.location.pathname + window.location.search + hash);
  window.dispatchEvent(new Event(VIEW_CHANGE));
}

export default function Wall() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const hero = useRef<HTMLElement>(null);
  const labels = useRef(new Map<SectionId, HTMLElement>());
  const notes = useRef(new Map<SectionId, HTMLElement>());
  const panel = useRef<HTMLDivElement>(null);
  const scene = useRef<WallScene | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unsupported">("loading");
  const [hovered, setHovered] = useState<SectionId>();

  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => "");
  const view = useMemo(() => parseView(hash), [hash]);
  const section = findSection(view.section);
  const index = section?.items.findIndex((i) => i.id === view.item) ?? -1;
  const item = section?.items[index];

  useEffect(() => {
    let cancelled = false;
    // X's in-app browser floats its own buttons over the bottom of the page.
    const covered = /Twitter/i.test(navigator.userAgent) ? 52 : 0;
    root.current!.style.setProperty("--covered", `${covered}px`);
    async function start() {
      const font = getComputedStyle(root.current!).getPropertyValue("--font-marker") || "cursive";
      // Captions are painted into the photos, so the font has to be ready first.
      await document.fonts.load(`40px ${font}`).catch(() => undefined);
      if (cancelled) return;
      try {
        scene.current = new WallScene({
          canvas: canvas.current!,
          font,
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          covered,
          view: parseView(window.location.hash),
          anchors: { hero: hero.current!, labels: labels.current, notes: notes.current },
          onSelect: go,
          onHover: (hover) => setHovered(hover?.section),
        });
        setStatus("ready");
      } catch {
        setStatus("unsupported");
      }
    }
    void start();
    return () => {
      cancelled = true;
      scene.current?.dispose();
      scene.current = null;
    };
  }, []);

  useEffect(() => {
    scene.current?.setView(view);
    if (view.item) panel.current?.focus({ preventScroll: true });
  }, [view]);

  const step = (by: number) => {
    if (!section || index < 0) return;
    const { length } = section.items;
    go({ section: section.id, item: section.items[(index + by + length) % length].id });
  };

  const parent: View = item ? { section: view.section } : section === GALLERY ? { section: "moments" } : {};
  const back = () => go(parent);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && view.section) back();
      else if (event.key === "ArrowRight") step(1);
      else if (event.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (status === "unsupported") return <WallList />;

  return (
    <div ref={root} className={styles.root} data-ready={status === "ready"}>
      <noscript>
        <WallList />
      </noscript>
      <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
      <div className={styles.grain} aria-hidden="true" />

      <header ref={hero} className={styles.hero} data-hidden={!!section} inert={!!section}>
        <h1 className={styles.name}>{PROFILE.name}</h1>
        <svg className={styles.underline} viewBox="0 0 600 24" aria-hidden="true">
          <path d="M6 14 C120 4 210 20 330 10 S520 6 594 12 M70 21 C200 13 380 22 540 17" />
        </svg>
        <p className={styles.subtitle}>
          {PROFILE.subtitles.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </p>
        <nav className={styles.links} aria-label="Find me online">
          {LINKS.map(({ label, href, Icon }) => (
            <a key={label} href={href} aria-label={label} title={label} {...(href.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })}>
              <Icon aria-hidden="true" />
            </a>
          ))}
        </nav>
      </header>

      <nav aria-label="Sections">
        {[...SECTIONS, GALLERY].map(({ id, label, note }) => (
          <button
            key={id}
            ref={(el) => {
              if (el) labels.current.set(id, el);
              return () => void labels.current.delete(id);
            }}
            className={styles.label}
            data-active={hovered === id && !section}
            data-hidden={section ? section.id !== id || !!item : id === GALLERY.id}
            inert={!!section || id === GALLERY.id}
            onClick={() => go({ section: id })}
            onMouseEnter={() => scene.current?.setHover({ section: id })}
            onMouseLeave={() => scene.current?.setHover(null)}
            onFocus={() => scene.current?.setHover({ section: id })}
            onBlur={() => scene.current?.setHover(null)}
          >
            <span className={styles.title} data-rise={!!note && section?.id === id}>
              {label}
            </span>
            <svg viewBox="0 0 200 16" preserveAspectRatio="none" aria-hidden="true">
              <path pathLength={1} d="M4 9 C50 2 90 14 130 7 S180 6 197 9" />
            </svg>
          </button>
        ))}
      </nav>

      {[...SECTIONS, GALLERY].map(
        ({ id, note }) =>
          note && (
            <p
              key={id}
              ref={(el) => {
                if (el) notes.current.set(id, el);
                return () => void notes.current.delete(id);
              }}
              className={styles.note}
              data-hidden={section?.id !== id || !!item}
            >
              {note}
            </p>
          ),
      )}

      {section && (
        <div className={styles.bar}>
          <button onClick={back} className={styles.barButton}>
            <span aria-hidden="true">←</span> {findSection(parent.section)?.label ?? "Whole wall"}
          </button>
        </div>
      )}

      {section?.id === "moments" && !item && (
        <button className={styles.more} onClick={() => go({ section: GALLERY.id })}>
          See all {GALLERY.items.length} moments <span aria-hidden="true">→</span>
        </button>
      )}

      {/* The photos are drawn on the canvas, so keyboards and screen readers use these. */}
      {section && !item && (
        <ul key={section.id} className={styles.srList} aria-label={`${section.label} photos`}>
          {section.items.map((i) => (
            <li key={i.id}>
              <button
                onClick={() => go({ section: section.id, item: i.id })}
                onFocus={() => scene.current?.setHover({ section: section.id, item: i.id }, true)}
                onBlur={() => scene.current?.setHover(null)}
              >
                {i.title}
              </button>
            </li>
          ))}
        </ul>
      )}

      {section && item && (
        <aside key={item.id} className={styles.panel} aria-label={item.title}>
          <div ref={panel} tabIndex={-1} className={styles.text}>
            <h2>{item.title}</h2>
            {item.subtitle && <p className={styles.when}>{item.subtitle}</p>}
            {item.body?.map((text) => <p key={text}>{text}</p>)}
            {item.link && (
              <a href={item.link.href} target="_blank" rel="noopener noreferrer">
                {item.link.label}
              </a>
            )}
          </div>
          <div className={styles.pager}>
            <button onClick={() => step(-1)} aria-label="Previous Polaroid">←</button>
            <span>
              {index + 1} of {section.items.length}
            </span>
            <button onClick={() => step(1)} aria-label="Next Polaroid">→</button>
          </div>
        </aside>
      )}
    </div>
  );
}
