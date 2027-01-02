"use client";
import { useEffect, useState } from "react";
import Shell from "./Shell";
import {cases, route, modes} from "./flights.json";
import styles from "./flight.module.css";

const point = ([x,y]:number[]) => x + "," + (-y);
export default function Autonomy(){
  const [index, select] = useState(1);
  const [tick, seek] = useState(0);
  const [requested, play] = useState(false);
  const f=cases[index], last=f.t.length-1;
  const playing = requested && tick < last;
  useEffect(()=>{
    if (!playing) return;
    const timer=setInterval(()=>seek(t=>Math.min(last,t+1)),50);
    return ()=>clearInterval(timer);
  },[playing,last]);
  const p=f.p[tick], e=f.e[tick], t=f.t[tick];
  const event=t>=f.off[0] && t<f.off[1];
  const xs=[...route,...f.p,...f.e].map(a=>a[0]), ys=[...route,...f.p,...f.e].map(a=>a[1]);
  const x=Math.min(...xs)-18, y=-Math.max(...ys)-18;
  const width=Math.max(...xs)+18-x, height=-Math.min(...ys)+18-y;
  return <Shell section="autonomy">
    <div className="ob-title"><small><a href="/orbit/experiments/">Experiments</a> / Recorded simulation</small>
      <h1>Flying without GPS</h1>
      <p>Can the aircraft find its way home without GPS? Watch the orange estimate drift away from the white aircraft. All six replays use the same wind and sensor seed.</p>
    </div>
    <p className="ob-brief ob-tip">Play the 25-second outage first. Then choose “GPS never comes back.” Both groups landed in all 200 trials. The worst miss went from 0.71 m to 312.32 m. The map shows one flight per scenario.</p>
    <div className={styles.grid}>
      <div>
        <small>Simulated flight / East and north in meters</small>
        <svg viewBox={[x,y,width,height].join(" ")} role="img" aria-label="Planned survey route, simulated position and navigation estimate" className={styles.map}>
          <polyline points={route.map(point).join(" ")} stroke="#858783" strokeDasharray="3 3" fill="none"/>
          {route.map(([a,b],i)=><circle key={i} cx={a} cy={-b} r={1.8} fill="#858783"/>)}
          <polyline points={f.p.slice(0,tick+1).map(point).join(" ")} stroke="#ecebe4" fill="none" strokeWidth={1.7}/>
          <polyline points={f.e.slice(0,tick+1).map(point).join(" ")} stroke="#ff722f" fill="none" strokeDasharray="2 2"/>
          <circle cx={p[0]} cy={-p[1]} r={3} fill="#ecebe4"/>
          <circle cx={e[0]} cy={-e[1]} r={5} stroke="#ff722f" fill="none"/>
          <text x="0" y="12" fontSize="6" textAnchor="middle" fill="#a7a9a2">HOME</text>
        </svg>
        <div className={styles.line}><span>● Simulated</span><span style={{color:"var(--flag)"}}>○ Estimated</span><span>┄ Planned</span></div>
        <input aria-label="Flight time" aria-valuetext={t+" seconds"} type="range" min={0} max={last} value={tick} onChange={ev=>{play(false);seek(+ev.target.value)}}/>
        <div className={styles.line}><button onClick={()=>{if(tick===last)seek(0);play(!playing)}}>{playing?"Pause":tick===last?"Replay":"Play"} / 4×</button>
        <span>{t.toFixed(1)} s · {modes[f.mode[tick]]}</span></div>
        <div className={styles.line}><span>{event?(index>=4?"GPS biased":"GPS unavailable"):"GPS nominal"}</span><span>Position error {Math.hypot(p[0]-e[0],p[1]-e[1]).toFixed(2)} m</span></div>
      </div>
      <div data-flight-options=""><small>Select a simulation</small>
        {cases.map((c,i)=><button key={c.name} aria-pressed={index===i} onClick={()=>{play(false);select(i);seek(0)}}>{c.name}</button>)}
        <div aria-live="polite">
          <div className={styles.line}>Landed <span>{f.landed} / {f.flights}</span></div>
          <div data-flight-distance="" className={styles.line}>Worst distance from home <span>{f.missWorst} m</span></div>
          <div className={styles.line}>Largest position error <span>{f.errorWorst} m</span></div>
          <div className={styles.line}>Overconfident estimates <span>{f.overconfident} flights</span></div>
          <p>A flight counts as overconfident if horizontal error ever exceeds five times the estimated uncertainty plus 0.5 m. Landing counts include landings away from home.</p>
        </div>
      </div>
    </div>
  </Shell>;
}
