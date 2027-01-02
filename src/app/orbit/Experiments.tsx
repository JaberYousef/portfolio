"use client";
import { useEffect, useState } from "react";
import Faults from "./Faults";
import Shell from "./Shell";
import { statuses, ticks } from "./incident";
import { measurements } from "./measurements";
import { useIncident } from "./useIncident";

import { endurance, mutations } from "./validation.json";

const format = (n: number) => n.toLocaleString("en-US");
const scale = 300; // ms, the full width of the batch chart

export default function Experiments() {
  const { data } = useIncident();
  const [index, pick] = useState(4);
  const [swap, setSwap] = useState(false);
  const [rate, setRate] = useState(1);
  const [delay, setDelay] = useState(0);
  const row = measurements[index];
  const pair = data?.frames[10][1][5];

  // The receiver log renders after the replay is decoded, so a direct link has to be honored late.
  useEffect(() => {
    if (data && ["#performance","#evidence","#faults","#navigation","#identity","#endurance","#mutations"].includes(location.hash)) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [data]);

  return (
    <Shell section="experiments">
      <div className="ob-title">
        <small>Engineering experiments</small>
        <h1>What did I test?</h1>
        <p>I can make a map show ten thousand dots. The harder question is whether the database can keep up with ten thousand reports. Pick a test to see what I measured and where it breaks down.</p>
      </div>

      <nav className="ob-jumps" aria-label="Experiment groups">
        <a href="#performance">01 / Performance<span>Can storage keep up?</span></a>
        <a href="#evidence">02 / Reliability<span>Which updates went missing?</span></a>
        <a href="#navigation">03 / Autonomy<span>Did it get home?</span></a>
        <a href="#endurance">04 / Verification<span>What counts as a pass?</span></a>
      </nav>
      <section className="ob-brief" id="performance">
        <small>01 / Performance · Measured run · Single host</small>
        <h2>Where does it slow down?</h2>
        <p className="ob-tip">Select a workload. I sent one batch at a time and waited for confirmation that it was saved. At a rate of {row.hz} Hz, the next batch is due in {1000/row.hz} ms. Compare that with the white bar and the orange marker.</p>
      </section>
      <section className="ob-load" aria-label="Measured workloads">
        <div className="ob-load-chart" role="group" aria-label="Workload">
          <div className="ob-load-head" aria-hidden="true"><span>Devices × rate</span><span>Batch time, 0 to {scale} ms</span><span>Median</span></div>
          {measurements.map((m, i) => (
            <button type="button" key={i} aria-pressed={index === i} onClick={() => pick(i)} aria-label={`${m.devices.toLocaleString("en-US")} devices at ${m.hz} hertz, median ${m.p50ms} milliseconds, 95th percentile ${m.p95ms}`}>
              <span>{m.devices.toLocaleString("en-US")} × {m.hz} Hz</span>
              <span className="track"><i style={{ width: (m.p50ms / scale) * 100 + "%" }} /><b style={{ left: (m.p95ms / scale) * 100 + "%" }} /></span>
              <span>{m.p50ms} ms</span>
            </button>
          ))}
          <p className="ob-key-line"><i /> Median <b /> 95th percentile</p>
        </div>
        <dl className="ob-stats">
          {[[row.recordsPerSecond.toLocaleString("en-US"), "Updates per second"], [row.p50ms + " ms", "Median batch"], [row.p95ms + " ms", "95th percentile"], [row.lateStarts + " / " + row.rounds, "Starts over one interval late"]].map(([n, l]) => <div key={l}><dd>{n}</dd><dt>{l}</dt></div>)}
        </dl>
        <p className="ob-note">{row.stored.toLocaleString("en-US")} updated rows. Target {(row.devices * row.hz).toLocaleString("en-US")}/s. Times include reading the generator pipe, HTTP, queue delivery, storage and receipt polling. A separate connection test uses a loopback collector. These short runs count virtual identities on a shared connection. They cannot predict performance with independent radio links.</p>
      </section>

      <section className="ob-study">
        <div><small>What if / estimate only</small><h2>Try a slower database</h2></div>
        <div>
          <label>Added delay<output>{delay} ms</output><input type="range" aria-label="Added delay" min={0} max={1000} value={delay} onChange={(e) => setDelay(+e.target.value)} /></label>
          <label>Requested rate<output>{rate} Hz</output><input type="range" aria-label="Requested rate" min={1} max={10} value={rate} onChange={(e) => setRate(+e.target.value)} /></label>
          <p role="status">At a fixed {+(row.p50ms + delay).toFixed(2)} ms per batch, this serial client could process about <b>{Math.floor(row.devices * Math.min(rate, 1000 / (row.p50ms + delay))).toLocaleString("en-US")}</b> records/s. This estimate assumes a constant processing time.</p>
        </div>
      </section>

      <section className="ob-study">
        <div><small>Separate test / 10,000 open TCP sessions</small><h2>How long did 10,000 connections take?</h2></div>
        <div>
          <p>It took 2.759 seconds to connect 10,000 clients to one collector. Each sent a record, then waited until the database confirmed the complete batch. All 30,000 updates across three rounds were stored.</p>
          <dl className="ob-kv">{[810.66, 945.99, 797.48].map((ms, i) => <div key={ms}><dt>Round {i + 1}</dt><dd>{ms} ms</dd></div>)}</dl>
          <p>The clients and collector shared one machine. This measures local socket handling and storage acknowledgment. A wide-area test would need separate hosts.</p>
        </div>
      </section>

      <section className="ob-study" id="evidence">
        <div><small>02 / Reliability · Recorded air group</small><h2>Trace the incident</h2><p>These counts come from the same 60 simulated seconds as Mission. Gaps count missing updates at that second. CRC rejections and worker retries accumulate across the group.</p></div>
        <div className="ob-log">
          {data && ticks.map((t) => {
            const [, clock, rejected, , retries, assets] = data.frames[t - 1][1];
            const gaps = assets.filter((a) => a[1] !== 0).length;
            return <a key={t} href={"/orbit/mission/#air/1/" + t} data-flag={gaps ? "" : undefined}><b>{t} s</b><span>{gaps} gaps · {clock}</span><span>{rejected} rejected · {retries} retries</span></a>;
          })}
        </div>
      </section>

      <section className="ob-study" id="faults">
        <div><small>Fault bench / independent browser models</small><h2>Break one thing at a time</h2><p>These small models let you change one input and inspect the result. They run separately from the recorded mission and the backend protocol tests.</p></div>
        <Faults />
      </section>

      <section className="ob-study" id="identity">
        <div><small>Identity check</small><h2>One alarm. Which vehicle?</h2></div>
        <div>
          {pair && <dl className="ob-kv"><div data-flag={!swap ? "" : undefined}><dt>Air 01 at 11 s</dt><dd>{statuses[pair[swap ? 1 : 0][0]]}</dd></div><div data-flag={swap ? "" : undefined}><dt>Air 02 at 11 s</dt><dd>{statuses[pair[swap ? 0 : 1][0]]}</dd></div></dl>}
          <div className="ob-actions"><button type="button" onClick={() => setSwap(!swap)}>Swap labels</button></div>
          <p role="status">The count stays correct. The identity check {swap ? "fails" : "passes"}. The full campaign checked 54,000 classifications and caught 96 deliberate swaps.</p>
        </div>
      </section>

      <section className="ob-study" id="navigation">
        <div><small>03 / Autonomy · Simulated flights</small><h2>How far from home?</h2></div>
        <div><p>I first counted how many aircraft landed. All 1,200 did. That hid the most interesting failure. When GPS never returned, one aircraft landed 312.32 m from home.</p>
        <p>Compare six sets of 200 flights. The map replays one run at a time. The worst landing distance comes from the full set for that scenario.</p>
        <a className="ob-link" href="/orbit/autonomy/">Explore GPS loss in flight →</a></div>
      </section>
      <section className="ob-study" id="endurance">
        <div><small>04 / Verification · Endurance over three sessions</small><h2>What counted as a cycle?</h2></div>
        <div>
          <dl className="ob-kv">
            {endurance.audit.map((run, i) => (
              <div key={i}><dt>Session {String(i + 1).padStart(2, "0")}</dt><dd>{format(run.groups)} cycles</dd></div>
            ))}
            <div><dt>Total</dt><dd>{format(endurance.cycles)} cycles</dd></div>
          </dl>
          <p>The first session stopped early. I checked the saved work, counted the next two sessions separately and excluded the time between runs. That adds up to 24 hours of cumulative software endurance testing.</p>
          <p>Each one-second cycle produced four packets. I checked sequence numbers, timestamps and received bytes against the saved records. The audit accounted for all {format(endurance.packets)} packets.</p>
          <p>A separate accelerated test exercised a full simulated day. I excluded it from the wall-clock total.</p>
          <a className="ob-link" href="/orbit/engineering/">Read the engineering notes</a>
        </div>
      </section>

      <section className="ob-study" id="mutations">
        <div><small>Mutation testing / C and C++</small><h2>Would a broken check still pass?</h2></div>
        <div>
          <p>I changed one comparison, constant or flag in a temporary copy, rebuilt the code and ran the tests. Each trial started from the original source.</p>
          <dl className="ob-kv">
            {mutations.map(({ label, caught, total }) => (
              <div key={label}><dt>{label}</dt><dd>{caught} / {total} caught</dd></div>
            ))}
          </dl>
          <p>The tests caught all {mutations.reduce((sum, row) => sum + row.caught, 0)} eligible changes. I left out 10 that failed to compile and two that preserved the original behavior.</p>
        </div>
      </section>

      <section className="ob-study">
        <div><h2>Separate fleet experiments</h2></div>
        <div><p>120 models × 86,400 accelerated seconds gave 10,368,000 vehicle steps. Five restored receiver states matched uninterrupted runs. In a separate run, 95% of 441 measured steps finished within 6.202 ms. The slowest took 246.758 ms. That timer excludes database writes, pacing, rendering and initial steps.</p></div>
      </section>
    </Shell>
  );
}
