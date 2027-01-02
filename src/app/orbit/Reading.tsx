"use client";
import { useState } from "react";
import Shell, { href } from "./Shell";

/** Title, text, and what that stage holds in the recorded replay or the measured run. */
const layers: [string, string, string, string][] = [
  ["Vehicle model", "Five processes each update 24 vehicles. Orbit uses a gravity model with a correction for Earth’s shape. Air, ground, surface and subsea models use local coordinates. Battery and temperature come from a separate synthetic model.", "Air 01 at second 11", "x 136  y 5  z 90 m"],
  ["Telemetry", "Each observation carries time, voltage and temperature in a housekeeping packet. A lab envelope adds an asset ID, timestamp and CRC. A damaged packet is discarded before its voltage can reach the screen.", "Header, sequence 6", "00 2A C0 06 00 07"],
  ["Clock and health", "Four timestamps estimate clock offset. After a long gap the receiver needs five fresh probes to lock again. Missing observations, invalid timing, protection limits and disagreement have different priorities.", "Air clock at second 30", "acquiring"],
  ["Commit", "One coordinator writes a whole fleet step and its history in one SQLite transaction. A worker can retry. A stopped coordinator must be relaunched. There is no leader election.", "Per step", "5 groups, 1 commit"],
  ["Observer", "Fleet Watch reads committed checkpoints over a private HTTPS connection. It flags stale data after three seconds. This website uses a recorded simulation and has no access to the private feed.", "In this browser", "60 s, 120 vehicles"],
  ["Scale experiment", "A separate Rust program produces binary batches. The API validates them and publishes to a durable queue. A worker updates the device inventory, alarms and receipt together in PostgreSQL. Acknowledgment follows commit. This path uses a smaller record than the space packet.", "10,000 devices at 1 Hz", "99.15 ms median"],
];
const notes = [
  ["One battery, two different answers", "At second 11 the model says 3.10 V. The receiver still has the 4.00 V reading from second 10. Showing the newest model value would be an easy way to make the dashboard look right and the experiment wrong. I keep the accepted value beside its age."],
  ["Five good probes", "A clock used to regain trust on its first reply after a long gap. It was getting credit for old measurements. Now the estimator discards a fit after more than eight seconds without a probe. Tests compare a jump in time with a series of missed seconds."],
  ["When a test triggered the wrong alarm", "Adding 25 °C to a sensor near 32 °C crossed the protection limit of 55 °C. I wanted to isolate peer disagreement. An 18 °C bias keeps that case separate from the hotter protection test."],
  ["The right total can hide a mistake", "Swap the labels on one healthy vehicle and one failed vehicle. The fleet total stays right. A separate calculation checks each identity at each step, including the decay of a thermal pulse after the fault ends."],
  ["Why the retry didn’t restore the link", "At second 23 the air worker restarts and finishes its computation. No air samples reach the ground. I wanted the retry counter and the age of each measurement to tell those two stories separately."],
  ["Watching an outage on my phone", "I turned off Wi-Fi on my iPhone and watched Fleet Watch over cellular while the simulator ran on my PC. When I interrupted the air link, 24 aircraft went stale. I could still see the other 96 vehicles. Revoking access switched the phone back to the offline replay."],
  ["Landing is only half the test", "In 200 flights with a 25-second GPS outage, the worst landing was 0.71 m from home. When GPS stayed unavailable, the worst miss reached 312.32 m. I kept landing distance beside the success count because both groups landed every time."],
  ["What the numbers leave out", "A simulated day can be accelerated. That checks state progression and restart behavior. It cannot establish a full day of wall-clock uptime. The hosted experiments use software and synthetic inputs."],
];

const evidence = [
  ["/orbit/mission/#air/1/11","Compare the two voltages"],
  ["/orbit/mission/#air/1/30","Watch the clock reconnect"],
  ["/orbit/experiments/#faults","Try the sensor bias test"],
  ["/orbit/experiments/#identity","Swap two classifications"],
  ["/orbit/mission/#air/1/23","Inspect the retry at 23 seconds"],
  ["/orbit/experiments/#evidence","See the recorded air outage"],
  ["/orbit/autonomy/","Compare GPS outages"],
  ["/orbit/experiments/#endurance","Check the session totals"],
];
const paths = [
  [
    ["Vehicle", "Python · vehicle model", "Time and vehicle state", "3.10 V at second 11", "The battery drops. Only the simulator knows that value so far."],
    ["Packet", "CCSDS · binary encoding", "Voltage, temperature and time", "A numbered message with a checksum", "A changed byte can make the whole message unusable."],
    ["Receiver", "Python · validation", "Incoming message", "Last verified value and age", "The checksum fails. The receiver holds 4.00 V from second 10."],
    ["Storage", "SQLite · transaction", "Results from five workers", "One committed fleet step", "A partial step must never replace the last complete one."],
    ["Display", "React · recorded replay", "Saved fleet history", "4.00 V, one second old", "If I hide the age, a stale reading looks healthy."],
  ],
  [
    ["Generator","Rust","Virtual device state","12 bytes per device","A repeated sequence must never replace a more recent reading."],
    ["API","Python · HTTP","Batch and checksum","Validated batch","Bad checksums stop here. Acceptance alone says nothing about storage."],
    ["Queue","NATS JetStream","Accepted batch","Work for a durable consumer","A stalled consumer builds a backlog. At the queue limit, new work is refused."],
    ["Database","PostgreSQL","Decoded records","Inventory, alarms and receipt","If a worker stops after commit, the same batch can arrive again."],
    ["Receipt","Python · load test","Batch identifier","Confirmation of storage","After a lost response the client can look up the receipt without writing the batch twice."],
  ],
];
function Flow(){
  const [path,switchPath]=useState(0);
  const [stage,pick]=useState(0);
  const [name,tech,input,output,failure]=paths[path][stage];
  return <section className="ob-flow" aria-label="Interactive system paths">
    <div className="ob-actions">{["Mission replay","Scale experiment"].map((label,i)=><button key={label} aria-pressed={path===i} onClick={()=>{switchPath(i);pick(0);}}>{label}</button>)}</div>
    <p className="ob-tip">{path?"Follow a batch of device updates until storage is confirmed.":"Select Receiver to see where the battery reading disappears."}</p>
    <div className="ob-track">{paths[path].map(([title],i)=><button key={title} aria-pressed={stage===i} onClick={()=>pick(i)}><small>0{i+1}</small>{title}</button>)}</div>
    <div className="ob-explain" aria-live="polite">
      <div><small>{tech}</small><h3>{name}</h3></div>
      <dl className="ob-kv"><div><dt>Input</dt><dd>{input}</dd></div><div><dt>Output</dt><dd>{output}</dd></div></dl>
      <div><small>Failure case</small><p>{failure}</p></div>
    </div>
    <a className="ob-link" href={path?"/orbit/experiments/#performance":"/orbit/mission/#air/1/11"}>{path?"Inspect the benchmark":"Inspect this sample"} →</a>
  </section>;
}

function Next() {
  return (
    <div className="ob-actions ob-next">
      <a className="primary" href={href("tutorial")}>Investigate the incident</a>
      <a href={href("experiments")}>Inspect the measurements</a>
    </div>
  );
}

export function Architecture() {
  return (
    <Shell section="architecture">
      <div className="ob-title"><small>System walkthrough</small><h1>Follow the data</h1><p>One measurement, from the model that made it to the screen that shows it.</p></div>
      <Flow />
      <ol className="ob-path">
        {layers.map(([title, text, where, value], i) => (
          <li key={title}>
            <span className="ob-node" aria-hidden="true" />
            <small>{String(i + 1).padStart(2, "0")}</small>
            <h2>{title}</h2>
            <p>{text}</p>
            <div className="ob-sample"><small>{where}</small><code>{value}</code></div>
          </li>
        ))}
      </ol>
      <Next />
    </Shell>
  );
}

export function Notebook() {
  return (
    <Shell section="engineering">
      <div className="ob-title"><small>Engineering notebook</small><h1>Decisions I keep coming back to</h1><p>I learned more from the tests that looked fine at first. Each note links back to the reading or experiment that made me look twice.</p></div>
      <div className="ob-notes">
        {notes.map(([title, text], i) => (
          <article key={title}>
            <small>{String(i + 1).padStart(2, "0")}</small>
            <h2>{title}</h2>
            <p>{text}<br/><a className="ob-link" href={evidence[i][0]}>{evidence[i][1]} →</a></p>
          </article>
        ))}
      </div>
      <Next />
    </Shell>
  );
}
