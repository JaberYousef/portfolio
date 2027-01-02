import { useState } from "react";

function crc(bytes: Uint8Array) {
  let n = 0xffffffff;
  for (const byte of bytes) {
    n ^= byte;
    for (let bit = 0; bit < 8; bit++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
  }
  return (n ^ 0xffffffff) >>> 0;
}
/** Name, explanation, and the second in the recorded incident where the same fault shows up. */
const faults: [string, string, number | null][] = [
  ["Bit flip", "Flip one bit after the checksum is computed. Compare the sent and received checksums before trusting the new voltage.", 11],
  ["Clock gap", "Drop nine timing probes. Count how many good exchanges it takes to trust time again.", 30],
  ["Sensor bias", "Raise one of 24 temperatures. Try crossing the 55 °C protection threshold. Compare it with the median of the other devices.", null],
  ["Interrupted delivery", "Lose a block in a six-block transfer. Check which block is absent, then request it again.", null],
  ["Worker crash", "Stop one worker after four domains finish. See why the saved fleet state cannot advance.", 23],
  ["Compound outage", "Recover the worker while holding the radio link down. Watch the two indicators diverge.", 23],
];
const packet = (v: number) => new Uint8Array([0, 42, 192, 7, 0, 7, 0, 0, 42, 248, v >> 8, v & 255, 11, 184]);
const hex = (n: number) => n.toString(16).toUpperCase().padStart(8, "0");

export default function Faults() {
  const [kind, setKind] = useState(0);
  const [phase, setPhase] = useState(0);
  const [bias, setBias] = useState(18);
  const damaged = phase === 1;
  const sent = packet(phase ? 3100 : 4000);
  const wire = sent.slice();
  if (kind === 0 && damaged) wire[10] ^= 1;
  const accepted = crc(sent) === crc(wire);
  const probes = phase === 0 ? 5 : phase - 1;
  const readings = Array.from({ length: 24 }, (_, i) => (i === 0 && damaged ? 28 + bias : 28)).sort((a, b) => a - b);
  const median = (readings[11] + readings[12]) / 2;
  const temp = readings[23];
  const file = new TextEncoder().encode("ORBIT:0123456789ABCDEF!!");
  const blocks = Array.from({ length: 6 }, (_, i) => file.slice(i * 4, i * 4 + 4)).filter((_, i) => !damaged || i !== 2);
  const complete = crc(file) === crc(new Uint8Array(blocks.flatMap((b) => Array.from(b))));
  const end = [2, 6, 2, 2, 2, 3][kind];
  const fix = ["Receive clean packet", "Accept one fresh probe", "Remove bias", "Request block 3", "Retry worker", phase === 1 ? "Retry worker" : "Restore link"][kind];
  const quiet = phase === 1 || phase === 2;
  const fields: [string, string | number, boolean?][] = [
    [["Sent CRC", hex(crc(sent))], ["Received CRC", hex(crc(wire)), !accepted], ["Accepted voltage", accepted ? ((wire[10] * 256 + wire[11]) / 1000).toFixed(2) + " V" : "4.00 V · stale", !accepted]],
    [["Missing seconds", phase ? 9 : 0, probes < 5], ["Fresh probes", probes + " / 5"], ["Clock", probes >= 5 ? "Locked" : "Acquiring", probes < 5]],
    [["Sensor", temp + " °C"], ["Peer median", median + " °C"], ["Priority", temp >= 55 ? "Protection" : temp - median > 12 ? "Disagreement" : "Nominal", temp - median > 12]],
    [["Blocks", blocks.length + " / 6"], ["Missing", damaged ? "3" : "None", damaged], ["File checksum", complete ? "Verified" : "Incomplete", !complete]],
    [["Ready workers", damaged ? "4 / 5" : "5 / 5", damaged], ["Retry", phase === 2 ? 1 : 0], ["Committed tick", phase === 2 ? 23 : 22]],
    [["Worker", damaged ? "Stopped" : "Running", damaged], ["Radio", quiet ? "Offline" : "Online", quiet], ["Observations", quiet ? "24 stale" : "24 current", quiet]],
  ][kind] as [string, string | number, boolean?][];
  const [, text, second] = faults[kind];

  return (
    <div className="ob-faults">
      <div className="ob-options" role="group" aria-label="Fault">
        {faults.map(([name], i) => <button type="button" key={name} aria-pressed={kind === i} onClick={() => { setKind(i); setPhase(0); setBias(18); }}>{name}</button>)}
      </div>
      <div>
        <p>{text}</p>
        {second !== null && <a className="ob-link" href={"/orbit/mission/#air/1/" + second}>Compare with the recorded incident at {second} s</a>}
        {kind === 2 && <label>Bias<output>{bias} °C</output><input type="range" aria-label="Bias" min={0} max={36} value={bias} onChange={(e) => setBias(+e.target.value)} /></label>}
        <dl className="ob-kv" role="status">{fields.map(([k, v, bad]) => <div key={k} data-flag={bad ? "" : undefined}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <div className="ob-actions">
          <button type="button" className="primary" disabled={phase === end} onClick={() => setPhase(phase + 1)}>{phase === 0 ? "Inject fault" : phase === end ? "Recovered" : fix}</button>
          <button type="button" onClick={() => setPhase(0)}>Reset bench</button>
        </div>
      </div>
    </div>
  );
}
