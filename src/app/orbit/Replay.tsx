"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Globe from "./Globe";
import Shell, { href } from "./Shell";
import { domains, headerNotes, labels, reading, ticks, two, type Incident } from "./incident";
import { useIncident } from "./useIncident";

const stages = [
  ["What does healthy look like?", "Two aircraft send their battery readings once a second. Both readings are fresh. Look at the voltage and the packet age. In a moment, only one of those numbers will change."],
  ["Would you trust 4.00 V?", "Six packets just failed the integrity check. Air 01 still looks healthy if you only look at voltage. Which field tells you whether that reading is current?"],
  ["Can the aircraft still report?", "The air worker restarted and completed its calculation. All 24 aircraft readings are still stale. A successful computation tells us nothing about which packets reached the receiver."],
  ["Can we trust the timestamps yet?", "Packets are arriving again. The old clock estimate expired. The receiver needs five fresh timing probes before it trusts the timestamps again."],
  ["How do we know it recovered?", "All 120 observations have recovered. The retry and rejection counters preserve the history. A green fleet summary alone would hide what happened."],
];
const choices = ["Voltage", "Packet age", "Position"];
const feedback = [
  "The last accepted voltage can stay unchanged even when the battery drops. Look for a field measured in seconds.",
  "Exactly. The last valid reading came from second 10. The voltage has already fallen in the model, but the damaged packet never passed validation.",
  "A moving vehicle can still have a broken link. Check when its last measurement arrived.",
];
const moments = ["Baseline", "First alarm", "Outage", "Reconnect", "Recovery"];

function Trace({ data, tick, domain, unit, jump }: { data: Incident; tick: number; domain: number; unit: number; jump?: (t: number) => void }) {
  const samples = data.frames.map((f) => f[domain][5][unit]);
  const now = reading(samples[tick - 1], tick);
  const next = samples.findIndex((a, t) => t >= tick && a[1] === 0);
  const volts = samples.flatMap((a) => (a[3] === null ? [] : [a[3]]));
  const low = Math.min(...volts, 3);
  const high = Math.max(...volts, 4);
  return (
    <div className="ob-trace">
      <small>Battery / receiver history</small>
      <h3>{now.last === null ? "No accepted reading" : now.received ? `Updated at ${tick} s` : `Holding the reading from ${now.last} s`}</h3>
      <svg viewBox="0 0 360 72" role="img" aria-label={`${labels[domain]} battery, ${low} to ${high} volts. ${now.voltage} at second ${tick}`}>
        <path d="M0 6H360M0 66H360" stroke="currentColor" opacity=".2" />
        {samples.map((a, t) => (a[3] === null || t >= tick ? null : <circle key={t} cx={6 * t + 3} cy={66 - (60 * (a[3] - low)) / (high - low)} r="2.2" fill={a[1] === 0 ? "#ecebe4" : "#ff722f"} />))}
        <path d={`M${6 * tick - 3} 0v72`} stroke="#ecebe4" />
      </svg>
      <p>Each dot spans one second. White is an update. Orange repeats the last reading. The line marks the selected second.</p>
      {jump && (
        <div className="ob-actions">
          <button type="button" disabled={now.last === null || now.last === tick} onClick={() => now.last !== null && jump(now.last)}>Last accepted</button>
          <button type="button" disabled={next < 0} onClick={() => jump(next + 1)}>Next accepted</button>
          <a href={`#${domains[domain]}/${unit + 1}/${tick}`}>Link to this sample</a>
          <a href="/orbit/experiments/#evidence">Receiver log</a>
        </div>
      )}
    </div>
  );
}

export default function Replay({ section }: { section: "mission" | "tutorial" }) {
  const guide = section === "tutorial";
  const { data, failed } = useIncident();
  const [tick, setTick] = useState(guide ? 8 : 11);
  const [domain, setDomain] = useState(1);
  const [unit, setUnit] = useState(0);
  const [playing, setPlaying] = useState(false);
  const focusStep = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState(0);
  const [savedStep, setSavedStep] = useState(0);
  useEffect(() => {
    if (!guide) return;
    try {
      const last = Number(localStorage.getItem("orbit-investigation-v1"));
      if (Number.isInteger(last) && last > 0 && last < stages.length) {
        const id = requestAnimationFrame(() => setSavedStep(last));
        return () => cancelAnimationFrame(id);
      }
    } catch { /* local storage is optional */ }
  }, [guide]);
  const [answer, setAnswer] = useState(-1);
  const [word, setWord] = useState(0);
  const [packet, showPacket] = useState(!guide);

  useEffect(() => {
    if (!playing || tick === 60) return;
    const timer = setTimeout(() => setTick(tick + 1), 1000);
    return () => clearTimeout(timer);
  }, [playing, tick]);

  // #air/1/11 opens one vehicle at one second, and the address follows along afterwards.
  useEffect(() => {
    if (guide) return;
    const read = () => {
      const parts = location.hash.slice(1).split("/");
      const d = domains.findIndex((x) => x === parts[0]);
      const u = Number(parts[1]);
      const t = Number(parts[2]);
      if (parts.length !== 3 || d < 0 || !Number.isInteger(u) || u < 1 || u > 24 || !Number.isInteger(t) || t < 1 || t > 60) return;
      setPlaying(false);
      setDomain(d);
      setUnit(u - 1);
      setTick(t);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [guide]);
  useEffect(() => {
    if (guide || !data || !location.hash) return;
    const next = `#${domains[domain]}/${unit + 1}/${tick}`;
    if (location.hash !== next) history.replaceState(history.state, "", next);
  }, [guide, data, domain, unit, tick]);

  const frames = data?.frames;
  const frame = frames?.[tick - 1];
  const group = frame?.[domain];
  const asset = group?.[5][unit];
  const now = asset && reading(asset, tick);
  const compared = guide && step === 1 && unit === 1;
  const healthy = frame?.flatMap((g) => g[5]).filter((a) => a[0] === "nominal").length ?? 0;
  const jump = (t: number) => {
    setPlaying(false);
    setTick(t);
  };
  const choose = (u: number) => {
    if (guide && u !== unit) setAnswer(-1);
    setUnit(u);
  };
  // Finish the focus transfer before the next keyboard action can arrive.
  const focusPending = useRef(false);
  function focusHeading() {
    focusStep.current?.focus({preventScroll:true});
    focusStep.current?.closest("section")?.scrollIntoView({block:"start",behavior:"instant"});
  }
  useLayoutEffect(() => {
    if (!focusPending.current) return;
    focusPending.current = false;
    focusHeading();
  }, [step]);

  const goto = (k: number) => {
    try {
      if (k) localStorage.setItem("orbit-investigation-v1",String(k));
      else localStorage.removeItem("orbit-investigation-v1");
    } catch { /* keep navigation available without storage */ }
    setSavedStep(0);
    focusPending.current = k !== step;
    if (k === step) focusHeading();
    setStep(k);
    setAnswer(-1);
    jump(ticks[k]);
    setDomain(1);
    setUnit(0);
  };

  return (
    <Shell section={section}>
      <div className="ob-title">
        <small>Recorded simulation / T + {two(tick)} s / {!guide && playing && tick<60 ? "Playing" : "Paused"}</small>
        <h1>{guide ? "Guided investigation" : "Mission replay"}</h1>
        {frame && <b className="ob-count" data-cue={guide && step===4}>{healthy} / 120 nominal</b>}
      </div>
      {failed && <p role="alert" className="ob-alert">The replay could not be decoded. Reload online in a recent browser.</p>}
      {!failed && !data && <p role="status" className="ob-alert">Loading 60 recorded seconds…</p>}
      {data && frames && frame && group && asset && now && (
        <>
          {guide && (
            <section className="ob-guide" data-step={step+1}>
              {step===0 && <div className="ob-case">
                {savedStep>0 && <button type="button" onClick={()=>goto(savedStep)}>Resume step {savedStep+1}</button>}
                <small>Air 01 / Self-paced</small>
                <p>One battery display is about to freeze at 4.00 V. Can you tell when it stops telling the truth? Follow the orange highlight. Choose Next when you’re ready to move the clock.</p>
              </div>}
              <ol aria-label="Progress">{stages.map((s, i) => <li key={s[0]} aria-current={i === step ? "step" : undefined} data-done={i < step || undefined}><span className="sr-only">Step {i + 1}</span></li>)}</ol>
              <small>Step {step + 1} of 5 / Air {two(unit + 1)}</small>
              <h2 tabIndex={-1} ref={focusStep} aria-live="polite">{compared ? "Did Air 02 update?" : stages[step][0]}</h2>
              <p>{compared ? "Air 02 received a fresh sample while Air 01 held its previous voltage. Which field confirms that the Air 02 reading is current?" : stages[step][1]}</p>
              <div className="ob-spotlight" key={step} role="group" aria-label="Highlighted evidence">
                <small>T + {two(tick)} s / {["Fresh readings","Compare the two aircraft","Delivery during the outage","Clock synchronization","Recovery check"][step]}</small>
                <div className="ob-hint-row">
                {step < 2 ? [0,1].map(i=>{
                  const sample=reading(frame[1][5][i],tick);
                  return <div key={i} data-old={!sample.received}>
                    <small>Air {two(i+1)} · {sample.status.toLowerCase()}</small>
                    <strong>{sample.voltage} · <mark data-focus={step===1 && answer===1}>age {sample.age}</mark></strong>
                  </div>;
                }) : (step===2 ? [
                    ["Worker retries",group[4]],
                    ["Air updates accepted",group[5].filter(item=>item[1]===0).length+" / 24"]
                  ] : step===3 ? [
                    ["Packet age",now.age],["Group clock",group[1]]
                  ] : [
                    ["Fleet nominal",healthy+" / 120"],["Air packets rejected so far",group[2]]
                  ]).map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}
                </div>
                <p>{["Both packets arrived this second. Use this as your reference.",
                  answer===1?"The voltage matches. The ages don’t.":"Both screens say 4.00 V. Look at the numbers beside them.",
                  "One retry restored the calculation. Zero deliveries means the link was still down.",
                  "The age is back to zero. The clock is still learning how the two timelines line up.",
                  "The fleet is healthy again. The rejection count still tells you there was a problem."][step]}</p>
              </div>
              {step === 1 && (
                <>
                  <div className="ob-actions">{choices.map((c, i) => <button type="button" key={c} aria-pressed={answer === i} onClick={() => setAnswer(i)}>{c}</button>)}</div>
                  <p role="status">{compared && answer === 1 ? `Correct. Air 02 has a packet age of ${now.age}. Its last accepted sample arrived at second ${now.last}.` : feedback[answer]}</p>
                </>
              )}
              {step===1 && answer===1 && <details className="ob-truth">
                <summary>Reveal simulation truth</summary>
                <p>Air 01 dropped to 3.10 V at second 11. Its damaged packet never made it onto the display, which still showed {reading(frame[1][5][0],tick).voltage} from second 10. Air 02 kept reporting normally.</p>
              </details>}
              <div className="ob-actions">
                <button type="button" disabled={step===0} onClick={() => goto(step - 1)}>Back</button>
                {step<4 && <button type="button" className="primary" disabled={step === 1 && answer !== 1} onClick={() => goto(step+1)}>Next →</button>}
                <button type="button" className={step===4?"primary":""} onClick={() => goto(0)}>Restart tour</button>
                <a href={href("overview")}>Exit</a>
                {step===1 && answer!==1 && <small>Choose the field that tells you how recent the reading is to continue.</small>}
                {step === 4 && <><a href={`${href("mission")}#air/${unit + 1}/50`}>Inspect recovery</a><a href={href("experiments") + "#faults"}>Try a fault</a><a href={href("autonomy")}>Fly without GPS →</a></>}
              </div>
            </section>
          )}
          {!guide && (
            <section className="ob-transport" aria-label="Replay controls">
              <div className="ob-brief ob-tip">
                <small>{labels[domain]} {two(unit+1)} / {now.status}</small>
                <p>{domain===1 && tick===11 && unit===0 ? "Six aircraft lost an update. Air 01 still shows 4.00 V. Compare its packet age with Air 02, then check the last accepted reading." :
                domain===1 && tick===23 ? "The worker finished its calculation after a retry. None of the 24 air updates reached the receiver this second." :
                ({stale:"No fresh packet arrived. Check the time of the last accepted sample before trusting the value.",time:"The group clock is still acquiring a reliable time reference. Even fresh measurements can be hard to compare.",nominal:"No alarm is active for this vehicle. Use First alarm to jump to the missing update on Air 01.",protection:"A measurement crossed a protection limit. Compare this vehicle with its neighbors.",disagreement:"This sensor disagrees with its peers. Compare temperatures before assuming a fleet-wide change."})[asset[0]]}</p>
              </div>
              <Flags frames={frames} tick={tick} />
              <input aria-label="Replay second" type="range" min={1} max={60} value={tick} onChange={(e) => jump(+e.target.value)} />
              <div className="ob-actions">
                <button type="button" className="primary" onClick={() => { if (tick === 60) { setTick(1); setPlaying(true); } else setPlaying(!playing); }}>{playing && tick < 60 ? "Pause" : "Play"}</button>
                {ticks.map((t, i) => <button type="button" key={t} aria-pressed={tick === t} onClick={() => { jump(t); setDomain(1); setUnit(0); }}>{moments[i]}</button>)}
              </div>
            </section>
          )}
          {!guide && (
            <div className="ob-tabs" role="group" aria-label="Environment">
              {labels.map((l, i) => {
                const flagged = frame[i][5].filter((a) => a[0] !== "nominal").length;
                return <button type="button" key={l} aria-pressed={i === domain} onClick={() => { setDomain(i); setUnit(0); }}>{l}<span>{flagged ? flagged + " flagged" : "nominal"}</span></button>;
              })}
            </div>
          )}
          <section className="ob-split">
            <div>
              <div className="ob-line"><small>Last accepted sample</small><b data-flag={asset[0] !== "nominal" ? "" : undefined}>{now.status}</b></div>
              <h2>{labels[domain]} {two(unit + 1)}</h2>
              {!guide && domain===1 && unit===0 && tick===11 && (
                <details className="ob-truth">
                  <summary>Reveal simulation truth</summary>
                  <div><small>Aircraft model · 11 s</small><strong>3.10 V</strong></div>
                  <div><small>Ground station · {now.last} s</small><strong>{now.voltage}</strong></div>
                  <p>The simulator recorded the drop. The message carrying it failed its checksum, so the operator could only see the older value. This comparison is available after the fact.</p>
                </details>
              )}
              <dl className="ob-kv">
                {[["Battery", now.voltage], ["Packet age", now.age], ["Temperature", now.temperature], ["Sequence count", now.sequence], ["Group clock state", group[1]], ["Packets rejected by CRC", group[2]], ["Worker retries", group[4]]].map(([k, v]) => (
                  <div key={k} data-cue={guide && [["Battery","Packet age"],["Packet age","Packets rejected by CRC"],["Worker retries","Packet age"],["Group clock state"],["Packets rejected by CRC","Worker retries"]][step].includes(String(k))} data-flag={k === "Packet age" && !now.received ? "" : undefined}><dt>{k}</dt><dd>{v}</dd></div>
                ))}
              </dl>
              <div className="ob-actions">
                <button type="button" onClick={() => choose(unit === 0 ? 1 : 0)}>View {labels[domain]} {unit === 0 ? "02" : "01"}</button>
                <button type="button" aria-pressed={packet} onClick={() => showPacket(!packet)}>Packet inspector</button>
              </div>
              {packet && now.header && (
                <div className="ob-packet">
                  <small>Reconstructed CCSDS header. Select two bytes.</small>
                  <p className="ob-tip">These six bytes identify the measurement stream, its place in the sequence and the payload size. They belong to the last accepted packet.</p>
                  <div role="group" aria-label="Header words">{now.header.map((h, i) => <button type="button" key={i} aria-pressed={i === word} onClick={() => setWord(i)}>{h}</button>)}</div>
                  <p>{headerNotes(now.sequence)[word]}</p>
                </div>
              )}
              <Trace data={data} tick={tick} domain={domain} unit={unit} jump={guide ? undefined : jump} />
            </div>
            <div>
              {domain === 0 ? (
                <>
                  <div className="ob-line"><small>Model view</small><span>Orbit, 24 vehicles</span></div>
                  <Globe assets={frame[0][5]} select={choose} />
                  <p>Dots show simulated positions, including during telemetry loss. The curves are illustrative. Select a dot or choose a vehicle below.</p>
                  <div className="ob-units">{group[5].map((a, i) => <button type="button" key={i} aria-label={`Orbit ${two(i + 1)} ${a[0]}`} aria-pressed={unit === i} onClick={() => choose(i)}>{two(i + 1)}</button>)}</div>
                </>
              ) : (
                <>
                  <div className="ob-line"><small>Receiver history</small><span>{labels[domain]}, 24 vehicles</span></div>
                  <h2>Which packets arrived?</h2>
                  <p>Each column represents one second. A gap means the receiver had no valid update for that vehicle.</p>
                  <div className="ob-matrix-head"><span>01 s</span><span>30 s</span><span>60 s</span></div>
                  <div className="ob-matrix" data-cue={guide && step===2}>
                    {group[5].map((a, u) => (
                      <button type="button" key={u} disabled={guide && u > 1} aria-label={`${labels[domain]} ${two(u + 1)}, ${a[1] === 0 ? "received" : "missing"}`} aria-pressed={u === unit} onClick={() => choose(u)}>
                        <span>{two(u + 1)}</span>
                        {frames.map((f, t) => <i key={t} className={(t === tick - 1 ? "now " : "") + (t >= tick ? "later" : f[domain][5][u][1] === 0 ? "" : "gap")} />)}
                      </button>
                    ))}
                  </div>
                  <div className="ob-key"><span>Received</span><span>Gap</span><span>Later</span></div>
                  <p>{group[5].filter((a) => a[1] === 0).length} of 24 updates accepted at second {tick}. A fresh packet can still carry a health alarm.</p>
                </>
              )}
            </div>
          </section>
          {guide && <section className="ob-transport" aria-label="Flagged vehicles"><Flags frames={frames} tick={tick} /></section>}
        </>
      )}
    </Shell>
  );
}

function Flags({ frames, tick }: { frames: Incident["frames"]; tick: number }) {
  return (
    <>
      <small>Flagged vehicles / 60 seconds</small>
      <div className="ob-bars" aria-hidden="true">
        {frames.map((f, t) => {
          const n = f.flatMap((g) => g[5]).filter((a) => a[0] !== "nominal").length;
          return <i key={t} title={n + " flagged"} className={t + 1 === tick ? "now" : t < 4 ? "clock" : n ? "alarm" : ""} style={{ height: (t + 1 === tick ? 100 : 4 + (n / 120) * 96) + "%" }} />;
        })}
      </div>
      <p>Gray marks the first four seconds of clock acquisition. Orange marks later alarms. The full-height bar is the selected second.</p>
    </>
  );
}
