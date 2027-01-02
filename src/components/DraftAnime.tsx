import Image from "next/image";
import styles from "./DraftAnime.module.css";

export default function DraftAnime() {
  return (
    <section id="draftanime" aria-labelledby="draft-title" className={styles.feature}>
      <a
        href="https://www.draftanime.com/"
        target="_blank"
        rel="noopener noreferrer"
        className={styles.link}
      >
        <div className="container-page grid items-center md:grid-cols-2">
          <div className={styles.copy}>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#ff795d]">Multiplayer party game</p>
            <h2 id="draft-title" className={styles.title}>Draft<span>Anime</span></h2>
            <p className="max-w-[41ch] text-base leading-relaxed text-[#d3cedc] md:text-lg">
              Pick your squad, challenge your friends and settle the debate over who drafted the better team.
            </p>
            <span className={styles.play}>
              Play DraftAnime
              <svg width="17" height="17" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M3 13 13 3M4 3h9v9" />
              </svg>
              <span className="sr-only">opens in a new tab</span>
            </span>
          </div>
          <div className={styles.art}>
            <Image src="/work/draftanime.png" width={1200} height={630} alt="" />
          </div>
        </div>
      </a>
    </section>
  );
}
