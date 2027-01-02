"use client";
import { useEffect, useRef, useState } from "react";
import { domains, labels, reading, type Incident } from "./incident";

const EARTH = 6371; // km, mean radius
const chapters = [
  {
    title: "Never misses a second.",
    text: "Twenty-four spacecraft, about 550 km up, on a gravity model corrected for Earth’s shape. After four seconds to settle the clock, this group stays nominal for the whole replay.",
    alt: "Concept render of a spacecraft with one solar array above the curve of the Earth",
  },
  {
    title: "This is the one that goes quiet.",
    text: "At second 11, six aircraft packets fail their integrity check. From second 21 to 27, none of the 24 get through. The aircraft keep flying. The receiver keeps the last number it could verify.",
    alt: "Concept render of an uncrewed aircraft flying low over desert ridges",
  },
  {
    title: "Same receiver. No gaps.",
    text: "The ground vehicles report every second while the aircraft are silent. That tells you the receiver still works, and the problem is somewhere on the way to it.",
    alt: "Concept render of a six-wheeled ground vehicle crossing a desert flat at low sun",
  },
  {
    title: "Twenty meters off its line.",
    text: "The first vessel holds 5 m/s and slides 20 meters sideways over the minute. Its height reading moves a meter either way. Every one of those steps arrives.",
    alt: "Concept render of an uncrewed surface vessel moving through open water",
  },
  {
    title: "Forty meters down, and cooling.",
    text: "The temperature starts at 20 °C and settles near 12 °C. Depth stays within a meter of 40. All of it comes from the model, not a real ocean.",
    alt: "Concept render of a yellow underwater vehicle with its lamps on",
  },
];

/** Position and pace of vehicle 01, straight from the model's coordinates in meters. */
function motion(data: Incident, domain: number, tick: number) {
  const at = (t: number) => data.frames[t - 1][domain][5][0].slice(5) as number[];
  const p = at(tick);
  const back = Math.max(1, tick - 8);
  const ahead = tick === back ? tick + 1 : tick;
  const a = at(back);
  const b = at(ahead);
  const speed = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (ahead - back);
  if (domain === 0) return { name: "Altitude", height: Math.round(Math.hypot(p[0], p[1], p[2]) / 1000 - EARTH) + " km", speed: (speed / 1000).toFixed(2) + " km/s" };
  return { name: domain === 4 ? "Depth" : domain === 3 ? "Heave" : "Altitude", height: (domain === 4 ? -p[2] : p[2]) + " m", speed: speed.toFixed(domain === 1 ? 0 : 1) + " m/s" };
}

function Picture({ index }: { index: number }) {
  const name = domains[index] === "land" ? "ground" : domains[index] === "orbit" ? "orbit" : domains[index];
  const box = useRef<HTMLDivElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<"still" | "armed" | "moving">("still");

  // The clip is one camera move that settles on the still. It is only fetched on wide screens, and only if it can be ready in time.
  useEffect(() => {
    const video = clip.current!;
    const link = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (!matchMedia("(min-width: 900px) and (prefers-reduced-motion: no-preference)").matches || link?.saveData) return;
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        video.src = `/chapters/${name}.mp4`;
        video.load();
      },
      { rootMargin: "120% 0px" },
    );
    const seen = new IntersectionObserver(
      ([e]) => {
        if (e.intersectionRatio < 0.35) return;
        seen.disconnect();
        if (video.readyState >= 3) video.play().then(() => setState("moving"), () => setState("still"));
        else setState("still");
      },
      { threshold: [0.35] },
    );
    const ready = () => {
      const top = box.current!.getBoundingClientRect().top;
      if (top > innerHeight * 0.65) setState("armed");
    };
    video.addEventListener("canplaythrough", ready, { once: true });
    near.observe(box.current!);
    seen.observe(box.current!);
    return () => {
      near.disconnect();
      seen.disconnect();
      video.removeEventListener("canplaythrough", ready);
    };
  }, [name]);

  return (
    <div ref={box} className="ob-shot">
      <picture>
        <source media="(max-width: 899px) and (orientation: portrait)" srcSet={`/chapters/${name}-tall.webp`} width={1080} height={1350} />
        <img src={`/chapters/${name}.webp`} width={2000} height={1000} alt={chapters[index].alt} loading="lazy" decoding="async" />
      </picture>
      <video ref={clip} muted playsInline preload="none" aria-hidden="true" data-state={state} />
    </div>
  );
}

export default function Vehicles({ data }: { data?: Incident }) {
  const [tick, setTick] = useState(8);
  const [running, setRunning] = useState(false);
  const root = useRef<HTMLElement>(null);

  // One clock for all five, so scrolling between vehicles compares them at the same second.
  useEffect(() => {
    if (!data || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(([e]) => setRunning(e.isIntersecting), { rootMargin: "-20% 0px" });
    seen.observe(root.current!);
    return () => seen.disconnect();
  }, [data]);
  const [held, hold] = useState(false);
  useEffect(() => {
    if (!running || held) return;
    const timer = setInterval(() => setTick((t) => (t >= 60 ? 1 : t + 1)), 1000);
    return () => clearInterval(timer);
  }, [running, held]);

  return (
    <section className="ob-vehicles" id="vehicles" ref={root} aria-labelledby="vehicles-title">
      <div className="ob-vehicles-head">
        <small>01 / Vehicles</small>
        <h2 id="vehicles-title">Five places to lose a signal.</h2>
        <p>Each of the 120 simulated vehicles sends one packet per second. Position and estimated speed come from the model, even during outages. Battery shows the last reading the receiver verified. Packet age tells you how old it is.</p>
      </div>
      {chapters.map((c, i) => {
        const asset = data?.frames[tick - 1][i][5][0];
        const now = asset && reading(asset, tick);
        const moved = data && motion(data, i, tick);
        const flagged = asset && asset[0] !== "nominal";
        return (
          <article className="ob-chapter" key={c.title} id={domains[i]}>
            <Picture index={i} />
            <div className="ob-chapter-body">
              <div className="ob-chapter-name">
                <small>{labels[i]} 01</small>
                <h3>{c.title}</h3>
              </div>
              <p>{c.text}</p>
              <div className="ob-readout">
                <div className="ob-readout-bar">
                  <span>T + {String(tick).padStart(2, "0")} s</span>
                  <button type="button" onClick={() => (running ? hold(!held) : (setRunning(true), hold(false)))} disabled={!data}>
                    {running && !held ? "Pause" : "Run"}
                  </button>
                </div>
                <dl>
                  <div>
                    <dt>{moved?.name ?? (i === 4 ? "Depth" : i === 3 ? "Heave" : "Altitude")}</dt>
                    <dd>{moved?.height ?? "..."}</dd>
                  </div>
                  <div>
                    <dt>Est. speed</dt>
                    <dd>{moved?.speed ?? "..."}</dd>
                  </div>
                  <div>
                    <dt>Battery</dt>
                    <dd>{now?.voltage ?? "..."}</dd>
                  </div>
                  <div data-flag={asset && asset[1] !== 0 ? "" : undefined}>
                    <dt>Packet age</dt>
                    <dd>{now?.age ?? "..."}</dd>
                  </div>
                </dl>
                <a href={`/orbit/mission/#${domains[i]}/1/${tick}`} data-flag={flagged ? "" : undefined}>
                  <span>{now?.status.toLowerCase() ?? "loading replay"}</span>
                  <span className="ob-go">Inspect</span>
                </a>
                {i===1 && <a href="/orbit/autonomy/">Can it fly without GPS? <span>→</span></a>}
              </div>
            </div>
          </article>
        );
      })}
      <p className="ob-credit">Concept renders of my own vehicle models. All telemetry is simulated.</p>
    </section>
  );
}
