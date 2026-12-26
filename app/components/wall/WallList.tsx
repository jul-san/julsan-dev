import { GALLERY, PROFILE, SECTIONS } from "../../data/wall";
import styles from "./wall.module.css";

/** The same content as a plain page, for browsers that can't draw the 3D wall. */
export default function WallList() {
  return (
    <div className={styles.list}>
      <h1 className={styles.name}>{PROFILE.name}</h1>
      <p>{PROFILE.subtitles.join(", ")}</p>
      <p>
        <a href="https://www.linkedin.com/in/jul-san">LinkedIn</a> <a href="https://github.com/jul-san">GitHub</a>{" "}
        <a href="mailto:julianwsan@pm.me">Email</a>
      </p>
      {SECTIONS.map((s) => (s.id === "moments" ? GALLERY : s)).map((section) => (
        <section key={section.id}>
          <h2>{section.label}</h2>
          <div className={styles.listGrid}>
            {section.items.map((item) => (
              <article key={item.id}>
                {/* eslint-disable-next-line @next/next/no-img-element -- already sized for the web */}
                <img src={`/image/wall/sm/${item.id}.webp`} alt="" loading="lazy" />
                <h3>{item.title}</h3>
                {item.subtitle && <p>{item.subtitle}</p>}
                {item.body?.map((text) => <p key={text}>{text}</p>)}
                {item.link && <a href={item.link.href}>{item.link.label}</a>}
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
