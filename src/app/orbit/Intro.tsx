"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { MARK } from "./Mark";

type Kind = "short" | "film";
type Note = { type: "orbit-intro"; event: "end" | "skip"; x: number; y: number; unit: number };

/**
 * Plays the film over the page. When it ends, the site's own logo picks up where the film's mark stopped and
 * travels to its place in the header. The frame stays mounted a little longer so the music can finish.
 */
export function useIntro() {
  const [kind, setKind] = useState<Kind | null>(null);
  const [phase, setPhase] = useState<"play" | "land" | "leave">("play");
  const [failed, setFailed] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const opener = useRef<HTMLElement | null>(null);

  const play = useCallback((next: Kind) => {
    opener.current = document.activeElement as HTMLElement | null;
    setFailed(!navigator.onLine);
    setPhase("play");
    setKind(next);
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
    let timer = 0;
    const watchdog = window.setTimeout(() => setFailed(true), kind === "film" ? 85000 : 30000);
    const close = () => {
      setKind(null);
      delete root.dataset.film;
      delete root.dataset.intro;
      opener.current?.focus({ preventScroll: true });
    };
    const onNote = (e: MessageEvent<Note>) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow || e.data?.type !== "orbit-intro") return;
      if (timer || (e.data.event !== "skip" && e.data.event !== "end")) return;
      window.clearTimeout(watchdog);
      delete root.dataset.intro;
      const logo = document.querySelector<SVGSVGElement>(".ob-head .ob-mark");
      if (e.data.event === "skip" || !logo) {
        setPhase("leave");
        root.dataset.film = "leaving";
        timer = window.setTimeout(close, 420);
        return;
      }
      window.scrollTo({ top: 0, behavior: "instant" });
      const box = logo.getBoundingClientRect();
      const unit = box.width / MARK.width;
      const ox = MARK.x * unit;
      const oy = MARK.y * unit;
      const from = `translate(${e.data.x - box.left - ox}px, ${e.data.y - box.top - oy}px) scale(${e.data.unit / unit})`;
      logo.style.transformOrigin = `${ox}px ${oy}px`;
      root.dataset.film = "landing";
      setPhase("land");
      logo.animate([{ transform: from }, { transform: "none" }], { duration: 1150, delay: 240, easing: "cubic-bezier(.72,0,.12,1)", fill: "backwards" });
      frame.current?.contentWindow?.postMessage("orbit-intro:taken", location.origin);
      timer = window.setTimeout(close, 3600);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("message", onNote);
    return () => {
      window.removeEventListener("message", onNote);
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(watchdog);
      window.clearTimeout(timer);
      delete root.dataset.film;
      delete root.dataset.intro;
    };
  }, [kind]);

  const layer = kind && (
    <div className="ob-film" data-phase={phase} role="dialog" aria-modal={phase === "play"} aria-label="ORBIT film">
      {failed ? (
        <div style={{ display: "grid", placeContent: "center", height: "100%", color: "#fafafa", padding: 24 }}>
          <p role="status">Film unavailable. You can continue to the replay.</p>
          <button type="button" ref={node => { node?.focus(); }}
            style={{ color: "inherit", background: "transparent", border: "1px solid", minHeight: 48 }}
            onClick={() => {
              setKind(null);
              opener.current?.focus({ preventScroll: true });
            }}>Return to ORBIT</button>
        </div>
      ) : <iframe
        ref={frame}
        src={"/intro/?embed" + (kind === "film" ? "&film" : "")}
        title={kind === "film" ? "Last Contact, a 65-second film" : "ORBIT intro, 10 seconds"}
        allow="autoplay"
        onError={() => setFailed(true)}
        onLoad={() => {
          const view = frame.current;
          if (!view?.contentDocument?.querySelector("canvas,video,script")) setFailed(true);
          else view.contentWindow?.focus();
        }}
      />}
    </div>
  );
  return { play, layer };
}
