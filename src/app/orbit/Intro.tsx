"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { MARK } from "./Mark";

type Kind = "short" | "film";
// Both recordings include three extra seconds for the quiet audio tail.
export function useIntro() {
  const [kind, setKind] = useState<Kind | null>(null);
  const [phase, setPhase] = useState<"play" | "land">("play");
  const [status, setStatus] = useState<"loading" | "playing" | "paused" | "error">("loading");
  const video = useRef<HTMLVideoElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const play = useCallback((next: Kind) => {
    opener.current = document.activeElement as HTMLElement | null;
    setStatus("loading");
    setPhase("play");
    setKind(next);
  }, []);

  const close = useCallback(() => {
    setKind(null);
    opener.current?.focus({ preventScroll: true });
  }, []);

  // Arriving from the portfolio with ?intro plays the film first. The cover is set before hydration in page.tsx.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (!params.has("intro")) return;
    const id = requestAnimationFrame(() => {
      const requested = params.get("intro") === "play";
      params.delete("intro");
      history.replaceState(history.state, "", location.pathname + (params.size ? "?" + params : "") + location.hash);
      if (requested || !matchMedia("(prefers-reduced-motion: reduce)").matches) play("short");
    });
    return () => cancelAnimationFrame(id);
  }, [play]);

  useEffect(() => {
    if (!kind) return;
    const root = document.documentElement;
    root.dataset.film = "on";
    const clip = video.current!;
    const duration = kind === "short" ? 10 : 65;
    let timer = 0;
    const advance = () => {
      if (timer || clip.currentTime < duration) return;
      delete root.dataset.intro;
      root.dataset.film = "landing";
      setPhase("land");
      timer = window.setTimeout(close, 3600);
      window.scrollTo({ top: 0, behavior: "instant" });
      const logo = document.querySelector<SVGSVGElement>(".ob-head .ob-mark");
      if (!logo || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const box = logo.getBoundingClientRect();
      if (!box.width) return;
      const unit = box.width / MARK.width;
      const ox = MARK.x * unit;
      const oy = MARK.y * unit;
      const height = Math.min(innerHeight, innerWidth / 2.39);
      const scale = height / 96;
      const from = `translate(${innerWidth / 2 - 4.24 * 12 * scale - box.left - ox}px, ${innerHeight / 2 - box.top - oy}px) scale(${scale / unit})`;
      logo.style.transformOrigin = `${ox}px ${oy}px`;
      logo.animate([{ transform: from }, { transform: "none" }], { duration: 1150, delay: 240, easing: "cubic-bezier(.72,0,.12,1)", fill: "backwards" });
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    clip.addEventListener("timeupdate", advance);
    window.addEventListener("keydown", onKey);
    clip.focus({preventScroll:true});
    return () => {
      window.removeEventListener("keydown", onKey);
      clip.removeEventListener("timeupdate", advance);
      window.clearTimeout(timer);
      delete root.dataset.film;
      delete root.dataset.intro;
    };
  }, [kind, close]);

  const resume = useCallback(() => {
    const clip = video.current;
    if (!clip) return;
    setStatus("loading");
    clip.play().catch(error => {
      if (clip !== video.current || error.name === "AbortError" || !clip.paused) return;
      setStatus(error.name === "NotAllowedError" ? "paused" : "error");
    });
  }, []);
  useEffect(() => {
    if (kind) resume();
  }, [kind, resume]);

  const layer = kind && (
    <div className="ob-film" data-phase={phase} role="dialog" aria-modal={phase === "play"} aria-label="ORBIT film">
      <video key={kind} ref={video} controls autoPlay playsInline muted preload="auto"
        aria-label={kind === "film" ? "Last Contact, a 65-second film" : "ORBIT intro, 10 seconds"}
        onPlaying={() => setStatus("playing")}
        onWaiting={() => setStatus("loading")}
        onPause={() => setStatus("paused")}
        onError={() => setStatus("error")}>
        {kind === "short" && <source src="/film/last-contact-short.webm" type='video/webm; codecs="vp9, opus"' />}
        <source src={kind === "short" ? "/film/last-contact-short.mp4" : "/film/last-contact.mp4"} type="video/mp4" />
      </video>
      {phase === "play" && <>
        <button type="button" className="ob-skip-film" onClick={close}>{kind === "short" ? "Skip intro" : "Return to ORBIT"}</button>
        {status !== "playing" && <div className="ob-film-status">
          {status === "loading" && <span role="status">Loading film…</span>}
          {status === "paused" && <button type="button" onClick={resume}>Play</button>}
          {status === "error" && <>
            <span role="status">The video couldn’t load.</span>
            <button type="button" onClick={() => { video.current?.load(); resume(); }}>Retry</button>
            <a href={kind === "short" ? "/film/last-contact-short.mp4" : "/film/last-contact.mp4"}>Open MP4</a>
          </>}
        </div>}
      </>}
    </div>
  );
  return { play, layer };
}
