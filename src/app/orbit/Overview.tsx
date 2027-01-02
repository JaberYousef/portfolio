"use client";
import { useState } from "react";
import { endurance, mutations } from "./validation.json";
import Globe from "./Globe";
import { useIntro } from "./Intro";
import Shell from "./Shell";
import Vehicles from "./Vehicles";
import { headerNotes, reading } from "./incident";
import { useIncident } from "./useIncident";

const stack = [
  ["Flight software", "C · C++ · Zephyr", "I tested the flight logic on a PC and ran Zephyr firmware on an emulated ARM Cortex-M4 in QEMU."],
  ["Telemetry", "Python · CCSDS · Wireshark", "Encode and inspect space packets, decode sensor values and follow gaps in the sequence. Separate experiments cover transfer frames and file delivery."],
  ["Simulation", "Python · SQLite · Linux", "Five workers advance the vehicle models. The coordinator saves one consistent fleet update at a time."],
  ["Load testing", "Rust · NATS JetStream · PostgreSQL", "Generate batches of virtual readings, queue them and measure how long it takes to confirm storage."],
  ["Observability", "OpenTelemetry · Prometheus · Grafana", "Trace a batch from ingestion to commit and compare processing time with queue depth."],
  ["Fleet Watch", "PWA · HTTPS · Tailscale", "A private iPhone app reads the latest committed fleet state once a second. Only the computer can start a fault exercise."],
  ["Browser", "TypeScript · React · Next.js", "Replay synthetic data, rotate the globe and run small experiments offline. The browser has no connection to a spacecraft."],
];

function SixBytes() {
  const [word, pick] = useState(0);
  const words = ["00 2A", "C0 06", "00 07"];
  return (
    <figure className="ob-bytes">
      <div role="group" aria-label="Packet header, two bytes at a time">
        {words.map((w, i) => (
          <button key={w} type="button" aria-pressed={word === i} onClick={() => pick(i)} onPointerEnter={(e) => e.pointerType === "mouse" && pick(i)}>
            {w}
          </button>
        ))}
      </div>
      <figcaption aria-live="polite">{headerNotes(6)[word]}</figcaption>
    </figure>
  );
}

export default function Overview() {
  const { data, failed } = useIncident();
  const { play, layer } = useIntro();
  const air = data?.frames[10][1][5];
  const a = air && reading(air[0], 11);
  const b = air && reading(air[1], 11);

  return (
    <>
      <Shell section="overview">
        <section className="ob-hero" aria-labelledby="orbit-title">
          <div className="ob-hero-text">
            <small>Aerospace software / Interactive simulation</small>
            <h1 id="orbit-title">ORBIT</h1>
            <p className="ob-lede">Mission operations and autonomous systems</p>
            <p>I built ORBIT to understand how software monitors and controls vehicles when sensors fail and communications drop. If the battery display still says 4.00 V, how do I know that reading is fresh?</p>
            <p className="ob-tip">I started with one spacecraft packet. Today ORBIT simulates 120 satellites, aircraft, ground vehicles, ships and underwater vehicles.</p>
            <a className="ob-core-stack" href="#stack">
              <span className="ob-core-label">Core tech stack <span>Full breakdown <span aria-hidden="true">↓</span></span></span>
              <span className="ob-core-tools">
                <span>C/C++ · Python · Rust · Zephyr</span>
                <span>Linux · CCSDS · TypeScript · React</span>
              </span>
            </a>
            <div className="ob-actions">
              <a className="primary" href="/orbit/tutorial/">
                Start guided investigation
              </a>
              <a href="/orbit/mission/">Mission replay</a>
            </div>
          </div>
          <figure>
            <Globe assets={data?.frames[7][0][5] ?? []} />
            <figcaption>Simulated orbits. Drag to rotate.</figcaption>
          </figure>
          <div className="ob-films">
            <button type="button" onClick={() => play("short")}>
              Play intro <span>0:10</span>
            </button>
            <button type="button" onClick={() => play("film")}>
              Watch the full film <span>1:05</span>
            </button>
          </div>
        </section>

        <nav className="ob-index" aria-label="On this page">
          <a href="#vehicles"><span>01</span> The vehicles</a>
          <a href="#origin"><span>02</span> Why I built it</a>
          <a href="#signal"><span>03</span> The incident</a>
          <a href="#stack"><span>04</span> Tech stack</a>
          <a href="#tested"><span>05</span> Test results</a>
        </nav>

        <dl className="ob-facts" aria-label="Across separate experiments">
          {[["120","Simulated vehicles"],["5","Environments"],["1,200","Simulated flights"],[endurance.packets.toLocaleString("en-US"),"Packets audited over three runs"]].map(([value,label])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        <Vehicles data={data} />
        {failed && <p role="alert" className="ob-alert">The replay could not be decoded. Reload online in a recent browser.</p>}

        <div className="ob-paper">
          <section id="origin" className="ob-origin">
            <small>02 / Purpose</small>
            <h2>I started with six bytes.</h2>
            <SixBytes />
            <div className="ob-prose">
              <p>Coming from full-stack development, I was used to getting data through an API. I wanted to follow it further back. How does a flight computer pack several fields into two bytes? What does a dropped packet look like in Wireshark?</p>
              <p>My first exercise was reading a spacecraft packet header by hand. I worked through binary, hexadecimal, bit masks and byte order. Then I wanted to see those bytes travel over a network, decode them on Linux and find out what a receiver could recover after a gap.</p>
              <p>That led me into embedded C and C++, real-time scheduling, signal processing and fault diagnosis. I built a simulator so I could stop a worker, change a clock or interrupt a link, then repeat the same experiment.</p>
              <a className="ob-link" href="/orbit/architecture/">Follow a measurement through the system</a>
            </div>
          </section>
        </div>

        <section id="signal" className="ob-incident">
          <small>03 / Case study</small>
          <h2>The voltage stayed at 4.00 V.</h2>
          <div className="ob-compare" role="group" aria-label="Battery readings at second 11">
            <div>
              <small>Air 01, in the model</small>
              <strong>3.10 V</strong>
              <span>The battery has already dropped</span>
            </div>
            <div data-flag="">
              <small>Air 01, on screen</small>
              <strong>{a?.voltage ?? "4.00 V"}</strong>
              <span>{a ? a.age + " old. Its packet was rejected" : "Loading replay"}</span>
            </div>
            <div>
              <small>Air 02, on screen</small>
              <strong>{b?.voltage ?? "4.00 V"}</strong>
              <span>{b ? b.age + " old. This one is current" : "Loading replay"}</span>
            </div>
          </div>
          <div className="ob-prose">
            <p>Eleven seconds into the replay, the battery on a simulated aircraft drops to 3.10 V. The screen still says 4.00 V. That second’s packet failed its integrity check, so the receiver kept the last value it could verify.</p>
            <p>That’s why I put the age of the reading beside the voltage. Try comparing Air 01 with Air 02. Both aircraft are moving, but only one delivered a valid reading that second.</p>
            <a className="ob-link" href="/orbit/mission/#air/1/11">Inspect the missing update</a>
          </div>
        </section>

        <div className="ob-paper">
          <section id="stack" className="ob-stack">
            <small>04 / Tech stack</small>
            <h2>How it fits together</h2>
            <dl>
              {stack.map(([name, tools, text]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd className="ob-tools">{tools}</dd>
                  <dd>{text}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section id="tested" className="ob-tested">
            <small>05 / Validation</small>
            <h2>What I tested</h2>
            <div className="ob-prose">
              <p>I ran 24 hours of cumulative software endurance testing across three sessions. I audited {endurance.packets.toLocaleString("en-US")} telemetry packets over {endurance.cycles.toLocaleString("en-US")} confirmed processing cycles.</p>
              <p>I also wanted to know if the tests would catch a mistake in the flight logic or decoder. The tests caught {mutations.reduce((n, m) => n + m.caught, 0)} of {mutations.reduce((n, m) => n + m.total, 0)} eligible changes across four C and C++ files.</p>
              <p>The vehicles and sensors in this replay are simulated. Hardware timing and performance over a satellite link remain open questions.</p>
              <a className="ob-link" href="/orbit/experiments/#endurance">See how I counted the cycles</a>
            </div>
          </section>
        </div>
      </Shell>
      {layer}
    </>
  );
}
