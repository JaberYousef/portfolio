import Faults from "./Faults";
import Link from "next/link";
import { useEffect, useState } from "react";
import { measurements } from "./measurements";

type Row={id:string;fleet:number;mv:number;temp:number;maintenance:boolean};
function Fleet(){
 const [org,setOrg]=useState("NORTH"),[query,search]=useState(""),[sector,setSector]=useState("all"),[filter,setFilter]=useState("all");
 const [offset,page]=useState(0),[tick,setTick]=useState(1);
 const [changes,edit]=useState<Record<string,boolean>>({});
 const [selection,select]=useState<string[]>([]);
 const [history,log]=useState<string[]>([]);
 const [viewer,setViewer]=useState(true);
 const [result,set]=useState<{rows:Row[];total:number;low:number;maintained:number}>();
 useEffect(()=>{
   const worker=new Worker("/orbit-data/fleet.js");
   worker.onmessage=e=>set(e.data);
   worker.postMessage({org,query,sector,filter,offset,changes,tick});
   return ()=>worker.terminate();
 },[org,query,sector,filter,offset,changes,tick]);
 function clear(){page(0);select([]);}
 function change(value:boolean){
   if(viewer||!selection.length)return;
   edit({...changes,...Object.fromEntries(selection.map(id=>[id,value]))});
   log([org+" · "+(value?"Scheduled":"Released")+" · "+selection.join(", "),...history].slice(0,30));
   clear();
 }
 return <><small>INVENTORY SANDBOX　 /　 10,000 VIRTUAL DEVICES PER ORGANIZATION</small>
 <h1>Fleet desk</h1><p>Try filtering for low voltage. Switch to operator, select a device and schedule service. All changes disappear on reload. Roles here illustrate the workflow. The private API enforces permissions separately.</p>
 <div className="ob-actions">
 <select aria-label="Organization" value={org} onChange={e=>{setOrg(e.target.value);clear();search("");setViewer(true);}}><option>NORTH</option><option>SOUTH</option></select>
 <select aria-label="Role" value={viewer?"reader":"operator"} onChange={e=>{setViewer(e.target.value==="reader");clear();}}><option value="reader">Viewer</option><option value="operator">Operator</option></select>
 <input placeholder="Search device ID" aria-label="Search device ID" value={query} onChange={e=>{search(e.target.value);clear();}}/>
 <select aria-label="Sector" value={sector} onChange={e=>{setSector(e.target.value);clear();}}><option value="all">All sectors</option>{Array.from({length:8},(_,i)=><option key={i} value={i}>Sector {i}</option>)}</select>
 <select aria-label="Condition" value={filter} onChange={e=>{setFilter(e.target.value);clear();}}><option value="all">All conditions</option><option value="low">Low voltage</option><option value="service">Maintenance</option></select>
 <button onClick={()=>{setTick(tick+1);clear();}}>Advance · {tick}</button></div>
 {result&&<><div className="ob-line"><b>{result.total.toLocaleString("en-US")} matches</b><span>{result.low} low · {result.maintained} scheduled</span></div>
 {!viewer&&<div className="ob-actions"><button disabled={!selection.length} onClick={()=>change(true)}>Schedule service</button><button disabled={!selection.length} onClick={()=>change(false)}>Release</button></div>}
 <div className="ob-table">{result.rows.filter(r=>r.id.startsWith(org)).map(r=><label key={r.id}>
 <input type="checkbox" disabled={viewer} checked={selection.includes(r.id)} onChange={e=>select(e.target.checked?[...selection,r.id]:selection.filter(x=>x!==r.id))}/>
 <b>{r.id}</b><span>Sector {r.fleet}</span><span className={r.mv<3400?"warning":""}>{(r.mv/1000).toFixed(3)} V</span><span>{r.temp.toFixed(1)} °C</span><span>{r.maintenance?"Scheduled":r.mv<3400?"Low":"Nominal"}</span></label>)}</div>
 <div className="ob-actions"><button disabled={!offset} onClick={()=>page(offset-20)}>Previous</button><span>Page {offset/20+1}</span><button disabled={offset+20>=result.total} onClick={()=>page(offset+20)}>Next</button></div></>}
 <h2>Session history</h2>{history.filter(s=>s.startsWith(org)).map((s,i)=><p key={i}>{s}</p>)}</>;
}

function Signals(){
 const [noise,setNoise]=useState(20),[freq,setFreq]=useState(12);
 const wave=Array.from({length:128},(_,i)=>Math.sin(i*Math.PI*freq/64)+noise/100*(Math.sin(i*i*17)+.55*Math.sin(i*.81)));
 const spectrum=wave.slice(0,64).map((_,k)=>Math.hypot(...[Math.sin,Math.cos].map(fn=>wave.reduce((s,v,i)=>s+v*fn(i*k*Math.PI/64),0)/64)));
 return <><small>VIRTUAL INSTRUMENT　 /　 128 SAMPLES PER SECOND</small><h1>Find the tone</h1>
 <p>Turn up the interference until the signal becomes hard to recognize. Then look for the highest bar in the spectrum. Push the tone past 64 Hz to see it fold back.</p>
 <label>Tone · {freq} Hz<input aria-label="Tone" type="range" min={1} max={100} value={freq} onChange={e=>setFreq(+e.target.value)}/></label>
 <label>Interference · {noise}%<input aria-label="Interference" type="range" min={0} max={150} value={noise} onChange={e=>setNoise(+e.target.value)}/></label>
 <section className="ob-panel"><small>AMPLITUDE　 /　 0–1 SECOND</small>
 <svg viewBox="0 0 762 230" width="100%" aria-label="Sampled waveform"><path d="M0 115H762" stroke="#40504e"/><polyline points={wave.map((x,i)=>[6*i,115-x*32].join(",")).join(" ")} stroke="#99dfbf" fill="none" strokeWidth={2}/></svg>
 <small>DISCRETE FOURIER TRANSFORM　 /　 0–63 Hz</small>
 <div className="ob-bars">{spectrum.map((v,i)=><i key={i} title={i+" Hz"} style={{background:"#ffb988",height:Math.max(.6,v*65)+"%"}}/>)}</div>
 <p>Strongest displayed bin · {spectrum.indexOf(Math.max(...spectrum))} Hz. The input is a generated sine wave with deterministic interference. A 64 Hz sine at this phase samples at zero.</p></section></>;
}

const layers=[
 ["01　Vehicle model","Five processes advance 24 bodies each. Orbit uses a gravity model with a correction for Earth’s shape. Air, ground, surface and subsea models use local coordinates. Battery and temperature come from a separate synthetic model."],
 ["02　Telemetry","Each observation carries time, voltage and temperature in a housekeeping packet. A lab envelope adds an asset ID, timestamp and CRC. A damaged packet is discarded before its voltage can reach the screen."],
 ["03　Clock and health","Four timestamps estimate clock offset. After a long gap the receiver needs five fresh probes to lock again. Missing observations, invalid timing, protection limits and disagreement have different priorities."],
 ["04　Commit","One coordinator writes a whole fleet step and its history in one SQLite transaction. A worker can retry. A stopped coordinator must be relaunched. There is no leader election."],
 ["05　Observer","The private observer reads the latest committed checkpoint. This public site plays a compressed, synthetic minute locally. No request reaches the simulator."],
 ["06　Scale experiment","A separate Rust program produces binary batches. The API validates them and publishes to a durable queue. A worker updates the device inventory, alarms and receipt together in PostgreSQL. Acknowledgment follows commit. This path uses a smaller record than the space packet."]
];
const notes=[
 ["One battery, two different answers","At second 11 the model says 3.10 V. The receiver still has 4.00 V from second 10. Showing the newest model value would be an easy way to make the dashboard look right and the experiment wrong. I keep the accepted value beside its age."],
 ["Five good probes","A clock used to regain trust on its first reply after a long gap. It was getting credit for old measurements. Now the estimator discards a fit after more than eight seconds without a probe. Tests compare a jump in time with a series of missed seconds."],
 ["A test for the wrong reason","Adding 25 °C to a sensor near 32 °C crossed the protection limit of 55 °C. I wanted to isolate peer disagreement. An 18 °C bias keeps that case separate from the hotter protection test."],
 ["The right total can hide a mistake","Swap the labels on one healthy vehicle and one failed vehicle. The fleet total stays right. A separate calculation checks each identity at each step, including the decay of a thermal pulse after the fault ends."],
 ["The retry that fixed nothing on the radio","At second 23 the air worker restarts and finishes its computation. No air samples reach the ground. I wanted the retry counter and the age of each measurement to tell those two stories separately."],
 ["What the numbers leave out","A simulated day can be accelerated. That checks state progression and restart behavior. It cannot establish a full day of wall-clock uptime. The hosted experiments use software and synthetic inputs."],
];
function Experiments(){
 const [index,pick]=useState(4);
 const row=measurements[index];
 const [swap,toggle]=useState(false);
 const [rate,setRate]=useState(1);
 const [delay,setDelay]=useState(0);
 return <><small>MEASURED RUN　 /　 SINGLE HOST · SERIAL BATCHES</small><h1>Where does it slow down?</h1><a href="#faults">Jump to the fault bench ↓</a>
 <p>In this hosted run the generator submits one batch per fleet update, then waits for a database receipt. A slow batch delays the next start. Select a measured workload.</p>
 <div className="ob-actions">{measurements.map((m,i)=><button key={i} aria-pressed={index===i} onClick={()=>pick(i)}>{m.devices.toLocaleString("en-US")} × {m.hz} Hz</button>)}</div>
 <div className="ob-stats">{[[row.recordsPerSecond,"Stored / s"],[row.p50ms+" ms","Median batch"],[row.p95ms+" ms","P95 batch"],[row.lateStarts+" / "+row.rounds,"Starts >1 period late"]].map(([n,l])=><div key={l}><strong>{n}</strong>{l}</div>)}</div>
 <p>{row.stored.toLocaleString("en-US")} updated rows. Target {row.devices*row.hz}/s. Times include reading the generator pipe, HTTP, queue delivery, storage and receipt polling. A separate connection test uses a loopback collector. These short runs count virtual identities on a shared connection. They cannot predict performance with independent radio links.</p>
 <section className="ob-panel"><small>SEPARATE TEST　 /　 10,000 OPEN TCP SESSIONS</small>
 <h2>What if every device connects?</h2><p>It took 2.759 seconds to connect 10,000 clients to one collector. Each sent a record, then waited until the database confirmed the complete batch. All 30,000 updates across three rounds were stored.</p>
 <div className="ob-kv">{[810.66,945.99,797.48].map((ms,i)=><div key={ms}>Round {i+1}<b>{ms} ms</b></div>)}</div>
 <p>The clients and collector shared one machine. This measures local socket handling and storage acknowledgment. A wide-area test would need separate hosts.</p></section>
 <section className="ob-panel"><small>WHAT IF　 /　 ESTIMATE ONLY</small><h2>Try a slower database</h2>
 <label>Added delay · {delay} ms<input type="range" min={0} max={1000} value={delay} onChange={e=>setDelay(+e.target.value)}/></label>
 <label>Requested rate · {rate} Hz<input type="range" min={1} max={10} value={rate} onChange={e=>setRate(+e.target.value)}/></label>
 <p>At a fixed {row.p50ms+delay} ms per batch, this serial client could process about {Math.floor(row.devices*Math.min(rate,1000/(row.p50ms+delay)))} records/s. This calculation ignores jitter.</p></section>
 <div id="faults"><Faults/></div>
 <section className="ob-panel"><small>IDENTITY CHECK</small><h2>One alarm. Which vehicle?</h2>
 <p>Air 01 · {swap?"Nominal":"Stale"}　 Air 02 · {swap?"Stale":"Nominal"}</p><button onClick={()=>toggle(!swap)}>Swap labels</button>
 <p role="status">Count check passes. Identity check {swap?"fails":"passes"}. The full campaign checked 54,000 classifications and caught 96 deliberate swaps.</p></section>
 <section className="ob-panel"><h2>Separate fleet experiments</h2><p>120 models × 86,400 accelerated seconds gave 10,368,000 vehicle steps. Five restored receiver states matched uninterrupted runs. A separate 441-step timing run measured 6.202 ms at p95 and a 246.758 ms maximum. That timer excludes database writes, pacing, rendering and initial steps.</p></section></>;
}

export default function Lab({section}:{section:string}){
 if(section==="fleet")return <Fleet/>;
 if(section==="signals")return <Signals/>;
 if(section==="experiments")return <Experiments/>;
 const architecture=section==="architecture";
 return <><small>{architecture?"SYSTEM WALKTHROUGH":"ENGINEERING NOTEBOOK"}</small><h1>{architecture?"Follow the data":"Decisions I keep coming back to"}</h1>
 {(architecture?layers:notes).map(([title,body],i)=><details className="ob-panel" key={title} open={i===0}><summary>{title}</summary><p>{body}</p></details>)}
 <div className="ob-actions"><Link prefetch={false} href="/orbit/tutorial/">Investigate the incident →</Link><Link prefetch={false} href="/orbit/experiments/">Inspect the measurements →</Link></div></>;
}
