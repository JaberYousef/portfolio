"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { decodeIncident, type Incident } from "./incident";
import Globe from "./Globe";
import Lab from "./Lab";
import "./orbit.css";

const routes = {overview:"Overview",tutorial:"Guided tour",mission:"Mission",fleet:"Fleet",signals:"Signals",experiments:"Experiments",architecture:"Architecture",engineering:"Notebook"};
const href=(s:string)=>s==="overview"?"/orbit/":"/orbit/"+s+"/";
const labels=["Orbit","Air","Ground","Surface","Subsea"];
const ticks=[8,11,23,30,50];
const stages=[
  ["Establish a baseline","Air 01 and Air 02 have fresh samples. Check their voltage and packet age before the incident begins.","Interrupt the link"],
  ["Would you trust 4.00 V?","Six packets just failed the integrity check. Air 01 still looks healthy if you only look at voltage. Which field tells you whether that reading is current?","Investigate the outage"],
  ["The worker is back. Is the link?","The worker completed its retry. All 24 air readings are still stale. A successful computation tells us nothing about which packets reached the receiver.","Restore contact"],
  ["Wait for clock lock","Packets are arriving again. The previous clock estimate expired during the gap. Watch the timing flag while five new probes establish trust.","Check recovery"],
  ["Read the evidence","All 120 observations have recovered. The retry and rejection counters preserve the history. A green fleet summary alone would hide what happened.","Repeat incident"]
];
const choices=["Voltage","Packet age","Position"];
const feedback=["The last accepted voltage can stay unchanged even when the battery drops. Look for a field measured in seconds.","Exactly. The receiver is holding tick 10. The voltage has already fallen in the model, but the damaged packet never passed validation.","The globe shows modeled motion. A moving vehicle can still have a broken link. Check when its last measurement arrived."];
const hex=(n:number)=>n.toString(16).toUpperCase().padStart(4,"0").match(/../g)?.join(" ");
const two=(n:number)=>String(n).padStart(2,"0");

export default function Console({section}:{section:string}) {
  const [ready,markReady]=useState(false);
  useEffect(()=>{
    if("serviceWorker" in navigator && process.env.NODE_ENV==="production"){
      navigator.serviceWorker.register("/orbit/worker.js",{scope:"/orbit/"}).then(()=>navigator.serviceWorker.ready)
        .then(()=>markReady(true)).catch(()=>markReady(false));
    }
  },[]);
  const [data,setData]=useState<Incident>();
  const [failed,setFailed]=useState(false);
  const [tick,setTick]=useState(section==="mission"?11:8);
  const [domain,setDomain]=useState(1);
  const [unit,setUnit]=useState(0);
  const [play,setPlay]=useState(false);
  const [step,setStep]=useState(0);
  const [answer,setAnswer]=useState(-1);
  const [word,setWord]=useState(0);
  const [advanced,setAdvanced]=useState(section==="mission");
  const guide=section==="tutorial";
  const home=section==="overview";
  useEffect(()=>{
    if(!["overview","mission","tutorial"].includes(section))return;
    fetch("/orbit-data/incident.gz.b64",{credentials:"omit"}).then(r=>r.text()).then(decodeIncident).then(setData).catch(()=>setFailed(true));
  },[section]);
  useEffect(()=>{
    if(!play||tick===60)return;
    const timer=setTimeout(()=>setTick(tick+1),1000);
    return ()=>clearTimeout(timer);
  },[play,tick]);
  const frames=data?.frames, frame=frames?.[tick-1], group=frame?.[domain], a=group?.[5][unit];
  const healthy=frame?.flatMap(g=>g[5]).filter(v=>v[0]==="nominal").length??0;
  function jump(t:number){setPlay(false);setTick(t);}
  function next(){const k=(step+1)%5;setStep(k);setAnswer(-1);jump(ticks[k]);setDomain(1);setUnit(0);}
  const controls=<div className="ob-actions"><a className="primary" href={href("tutorial")}>Take the guided tour ↗</a><a href={href("mission")}>Open mission control</a></div>;
  return <main id="main" className="ob">
    <header><Link prefetch={false} href="/" className="ob-logo">◉　ORBIT</Link><span>SIMULATION　/　01</span><Link prefetch={false} href="/">← Yousef Jaber</Link></header>
    <nav aria-label="ORBIT">{Object.entries(routes).map(([id,name])=><a key={id} href={href(id)} aria-current={section===id?"page":undefined}>{name}</a>)}</nav>
    {home?<><section className="ob-hero"><div><small>FIELD NOTES　 /　 MISSION OPERATIONS</small>
      <h1>Can you trust<br/>the last reading?</h1>
      <p>I started with a question about a satellite I couldn’t reach. If the battery still reads 4.00 volts, how would I know whether it was healthy or the radio had gone quiet?</p>
      <p>I built ORBIT to follow that number from a simulated sensor to the person looking at the screen. You can replay the minute when things go wrong.</p>
      {controls}</div>
      <figure><Globe assets={frame?.[0][5]??[]}/><figcaption>24 orbital models · drag to rotate · illustrative Earth</figcaption></figure></section>
      <section className="ob-stats">{[["120","Simulated vehicles"],["05","Environments"],["10.37M","Accelerated vehicle steps"],["54,000","Classifications checked"]].map(([n,l])=><a key={n} href={href("experiments")}><strong>{n}</strong>{l} ↗</a>)}</section>
      <section className="ob-note"><small>WHY I KEPT GOING</small><h2>One bad packet was enough.</h2><p>I could make a dot move on a map and still have no idea what the receiver knew. So I started breaking the link, stopping workers and watching what survived. The case I keep coming back to is an aircraft whose battery reading stayed put while its voltage dropped.</p><a href={href("engineering")}>Read the engineering notebook →</a></section>
      </>:guide||section==="mission"?<>
      {frame&&a&&group&&frames?<><div className="ob-line"><small>RECORDED SIMULATION　/　T + {two(tick)} s</small><b>{healthy} / 120 nominal</b></div>
      {guide&&<section className="ob-guide"><small>STEP {step+1} OF 5　 /　 AIR 01</small><h2>{stages[step][0]}</h2><p>{stages[step][1]}</p>
      {step===1&&<><div className="ob-actions">{choices.map((choice,i)=><button key={choice} aria-pressed={answer===i} onClick={()=>setAnswer(i)}>{choice}</button>)}</div><p role="status">{feedback[answer]}</p></>}
      <button className="primary" disabled={step===1&&answer!==1} onClick={next}>{stages[step][2]} →</button> {step===4&&<a href={href("mission")}> Free exploration ↗</a>}</section>}
      <section className="ob-grid">
        <div className="ob-panel"><div className="ob-line"><small>LAST ACCEPTED SAMPLE</small><b className={a[0]==="nominal"?"good":"warning"}>{a[0].toUpperCase()}</b></div>
        <h2>{labels[domain]} {two(unit+1)}</h2>
        <div className="ob-kv">{[["Battery",a[3]?.toFixed(2)+" V"],["Packet age",a[1]+" s"],["Temperature",a[4]+" °C"],["Sequence",a[2]],["Group clock",group[1]],["Rejected CRC",group[2]],["Worker retries",group[4]]].map(([k,v])=><div key={k}>{k}<b>{v}</b></div>)}</div>
        <div className="ob-actions"><button onClick={()=>setUnit(unit===0?1:0)}>Compare {labels[domain]} {unit===0?"02":"01"}</button><button aria-pressed={advanced} onClick={()=>setAdvanced(!advanced)}>Packet inspector</button></div>
        {advanced&&<div className="ob-packet"><small>RECONSTRUCTED HEADER · SELECT A WORD</small><div className="ob-actions">{["00 2A",hex(49152+(a[2]??0)),"00 07"].map((h,i)=><button key={h} aria-pressed={i===word} onClick={()=>setWord(i)}>{h}</button>)}</div>
          <p>{["The lower 11 bits identify application 42, the housekeeping stream.","The two high bits mark an unsegmented packet. The remaining 14 bits give sequence "+a[2]+".","Seven encodes an eight-byte data field. Add one to the stored length."][word]}</p></div>}
        </div>
        <div className="ob-panel"><div className="ob-line"><small>MODEL VIEW</small><span>Orbit · 24</span></div>
        <Globe assets={frame[0][5]} select={guide?undefined:i=>{setDomain(0);setUnit(i);}}/>
        <p>Illustrative globe. Positions follow model state, even during a telemetry outage.</p></div>
      </section>
      {!guide&&<section className="ob-panel"><div className="ob-actions">{labels.map((label,i)=><button key={label} aria-pressed={i===domain} onClick={()=>{setDomain(i);setUnit(0);}}>{label}</button>)}</div>
        <div className="ob-units">{group[5].map((v,i)=><button key={i} aria-label={labels[domain]+" "+two(i+1)+" "+v[0]} aria-pressed={unit===i} onClick={()=>setUnit(i)}>{v[0]==="nominal"?"·":"!"} {two(i+1)}</button>)}</div></section>}
      <section className="ob-panel"><small>FLAGGED VEHICLES　 /　 60 SECONDS</small>
      <div className="ob-bars">{frames.map((f,i)=>{const n=f.flatMap(g=>g[5]).filter(v=>v[0]!=="nominal").length;return <i key={i} title={n+" flagged"} style={{height:(4+n/120*96)+"%",background:i+1===tick?"white":i<4?"#73abc1":n?"#f4af79":"#659486"}}/>;})}</div>
      <p>Blue shows initial clock acquisition. Amber marks later alarms. White marks the selected second.</p>
      {!guide&&<><input aria-label="Replay second" type="range" min={1} max={60} value={tick} onChange={e=>jump(+e.target.value)}/>
      <div className="ob-actions"><button className="primary" onClick={()=>{if(tick===60){setTick(1);setPlay(true);}else setPlay(!play);}}>{play&&tick<60?"Pause":"Play"}</button>{ticks.map((t,i)=><button key={t} onClick={()=>{jump(t);setDomain(1);setUnit(0);}}>{["Baseline","First alarm","Outage","Reconnect","Recovery"][i]}</button>)}</div></>}</section>
      </>:!failed&&<p role="status">Loading 60 recorded seconds…</p>}</>:<Lab section={section}/>}
      {failed&&<p role="alert">The replay could not be decoded. Reload online in a recent browser.</p>}
      <footer>ORBIT　 /　 Synthetic telemetry · {ready?"Offline replay ready":"No physical devices connected"}　 /　 <Link prefetch={false} href="/">Back to portfolio</Link></footer>
    </main>;
}
