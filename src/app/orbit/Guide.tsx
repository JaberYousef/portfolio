"use client";
import Script from "next/script";
import "./training.css";
declare global {interface Window { orbitTrainer?: {launch:(mode:string, surface:string, from:HTMLElement|null)=>void} }}
import { useRef, useState } from "react";

const terms = {
  Telemetry: "Measurements sent from a vehicle to a receiver. Here they come from a simulation.",
  Nominal: "No alarm is active for this vehicle at the selected second.",
  Stale: "The receiver is still showing an older reading. The vehicle may have changed since then.",
  "Packet age": "Seconds since the last accepted update. Zero means it arrived this second.",
  CRC: "A checksum. If it doesn’t match, the receiver discards the damaged message.",
  "Sequence count": "A running packet number. Gaps can expose missed messages. This counter wraps after 16,383.",
  "Clock lock": "The receiver has enough recent timing information to compare timestamps.",
  Worker: "A process that calculates updates for one group of vehicles. Restarting it can restore calculations while the link stays down.",
  "Flight estimate": "Where the onboard navigation software thinks the aircraft is, based on imperfect sensor readings.",
  Alias: "A frequency that looks like a different frequency when you take too few samples.",
  Spectrum: "A breakdown of the sampled waveform by frequency. Taller bars mean a stronger contribution.",
  Batch: "A group of readings sent together. The benchmark waits for confirmation that the database saved the group.",
  Median: "The middle observation after sorting all measured values.",
  "p95": "The time at or below which 95% of the measured batches finished.",
  Commit: "The point when the database accepts a transaction as a complete unit.",
  Mutation: "A deliberate change to the code. If a test fails because of the change, it caught the mutation.",
};
type Entry = [string,string,string,string,(keyof typeof terms)[]];
const pages: Record<string,Entry> = {
  overview: ["Where should I start?", "A battery reading gets stuck at 4.00 volts. The aircraft keeps moving. Is the battery still healthy?", "Start the guided investigation. You’ll compare two aircraft at the same second.", "The age beside a reading can change its meaning completely.", ["Telemetry","Packet age","Stale"]],
  tutorial: ["Work the case", "This is a recording of a simulated failure. Use Next and Back to move through the highlights at your own pace.", "Compare Air 01 with Air 02, then pick the field that tells you when a reading arrived.", "The receiver can reject a bad message and still show the previous number.", ["Nominal","Packet age","CRC","Clock lock","Worker"]],
  mission: ["Read the replay", "Each column in the history represents one second. Each row belongs to one vehicle.", "Select First alarm. Compare Air 01 and Air 02. Use Last accepted to find the source of a held value.", "A gap means no valid update arrived. The packet inspector reconstructs the header of the last accepted sample.", ["Stale","Nominal","CRC","Sequence count","Worker","Clock lock"]],
  fleet: ["Find a device", "This inventory is a separate browser exercise. Each organization has 10,000 virtual devices.", "Filter by low voltage. Switch to Operator, select a device and schedule service.", "Switch organizations and check which devices are still selected. Reloading clears your changes.", ["Telemetry","Batch","Commit"]],
  signals: ["Read the two plots", "The line shows one second of samples. The bars separate those samples into frequencies.", "Compare a clean tone with a noisy one, then try 90 Hz.", "Sampling 128 times per second makes the 90 Hz tone look like 38 Hz. You can’t recover the original frequency from the bars alone.", ["Spectrum","Alias"]],
  autonomy: ["Read the flight path", "White tracks the simulated aircraft. Orange tracks the navigation estimate. The dashed route is the plan.", "Play the 25-second outage. Then try GPS never comes back.", "Watch the distance between the markers. Landing and returning home are separate outcomes.", ["Flight estimate","Median"]],
  experiments: ["Read the evidence", "Each section asks a different question. The measured runs happened before you opened the page.", "Select 10,000 devices at 5 Hz. Compare the time to save a batch with the 200 ms between updates.", "The delay control is a what-if calculation. It leaves the measured result intact.", ["Batch","Median","p95","Commit","Mutation"]],
  architecture: ["Follow a reading", "The mission and the scale test use different data paths.", "Select a stage to inspect its input, output and failure case. Switch paths to follow a batch instead.", "The receiver can only display data it has accepted. A newer value may still exist in the simulator.", ["Telemetry","CRC","Clock lock","Commit","Batch"]],
  engineering: ["Read the notebook", "These are decisions I made while testing ORBIT, including cases where a test gave me the wrong impression.", "Start with the battery entry and open the linked sample.", "Compare what the test proved with what the operator could actually know.", ["Stale","Worker","Clock lock","Mutation"]],
};
export default function Guide({section,technical,change}:{section:string;technical:boolean;change:(v:boolean)=>void}) {
  const [ready,setReady]=useState(false);
  const trigger=useRef<HTMLButtonElement>(null);
  function launch(mode:string){
    panel.current?.close();
    window.orbitTrainer?.launch(mode,section,trigger.current);
  }
  const panel=useRef<HTMLDialogElement>(null);
  const [title,what,action,notice,words]=pages[section];
  return <>
    <Script src="/orbit-data/training.js" onReady={()=>setReady(true)} />
    <button ref={trigger} data-training-page={section} className="ob-guide-trigger" aria-haspopup="dialog" onClick={()=>{panel.current?.showModal();}}>View guide</button>
    <dialog className="ob-help" ref={panel} aria-labelledby="help-heading">
      <div className="ob-help-top"><small>ORBIT / Field guide</small><button onClick={()=>panel.current?.close()}>Close</button></div>
      <h2 id="help-heading">{title}</h2>
      <p>{what}</p>
      <div className="ot-picks">
        <button disabled={!ready} className="primary" onClick={()=>launch("tour")}>Show me around</button>
        <button disabled={!ready} onClick={()=>launch("engineering")}>Engineering walkthrough</button>
        <button disabled={!ready} onClick={()=>launch("practice")}>Practical exercise</button>
      </div>
      <h3>Try this</h3><p>{action}</p>
      <h3>What to notice</h3><p>{notice}</p>
      <h3>Terms in this view</h3>
      {words.map(w=><details key={w}><summary>{w}</summary><p>{terms[w]}</p></details>)}
      <h3>Reading mode</h3>
      <div className="ob-actions">
        <button aria-pressed={!technical} onClick={()=>change(false)}>Guided</button>
        <button aria-pressed={technical} onClick={()=>change(true)}>Technical</button>
      </div>
      <p>{technical?"Technical mode hides extra tips and keeps the instruments visible.":"Guided mode adds short explanations beside the controls."}</p>
      {section!=="tutorial" && <a className="ob-link" href="/orbit/tutorial/">Start the guided investigation →</a>}
    </dialog>

  </>;
}
