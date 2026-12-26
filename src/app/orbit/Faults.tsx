import { useState } from "react";

function crc(bytes:Uint8Array){
  let n=0xffffffff;
  for(const byte of bytes){
    n^=byte;
    for(let bit=0;bit<8;bit++) n=(n>>>1)^((n&1)?0xedb88320:0);
  }
  return (n^0xffffffff)>>>0;
}
const faults=[
 ["Bit flip","Flip one bit after the checksum is computed. Compare the sent and received checksums before trusting the new voltage."],
 ["Clock gap","Drop nine timing probes. Count how many good exchanges it takes to trust time again."],
 ["Sensor bias","Raise one of 24 temperatures while staying below 55 °C. Compare it with the median of the other devices."],
 ["Interrupted delivery","Lose a block in a six-block transfer. Check which block is absent, then request it again."],
 ["Worker crash","Stop one worker after four domains finish. Try to advance the committed tick."],
 ["Compound outage","Recover the worker while holding the radio link down. Watch the two indicators diverge."]
];
const packet=(v:number)=>new Uint8Array([0,42,192,7,0,7,0,0,42,248,v>>8,v&255,11,184]);
const hex=(n:number)=>n.toString(16).toUpperCase().padStart(8,"0");

export default function Faults(){
  const [kind,choose]=useState(0),[phase,change]=useState(0),[bias,adjust]=useState(18);
  const damaged=phase===1;
  const sent=packet(phase?3100:4000),wire=sent.slice();
  if(kind===0&&damaged)wire[10]^=1;
  const accepted=crc(sent)===crc(wire);
  const probes=phase===0?5:phase-1;
  const readings=Array.from({length:24},(_,i)=>i===0&&damaged?28+bias:28).sort((a,b)=>a-b);
  const median=(readings[11]+readings[12])/2, temp=readings[23];
  const file=new TextEncoder().encode("ORBIT:0123456789ABCDEF!!");
  const blocks=Array.from({length:6},(_,i)=>file.slice(i*4,i*4+4)).filter((_,i)=>!damaged||i!==2);
  const complete=crc(file)===crc(new Uint8Array(blocks.flatMap(b=>Array.from(b))));
  const end=[2,6,2,2,2,3][kind];
  const fix=["Receive clean packet","Accept one fresh probe","Remove bias","Request block 3","Retry worker",phase===1?"Retry worker":"Restore link"][kind];
  const fields=[
    [["Sent CRC",hex(crc(sent))],["Received CRC",hex(crc(wire))],["Accepted voltage",accepted?((wire[10]*256+wire[11])/1000).toFixed(2)+" V":"4.00 V · stale"]],
    [["Missing seconds",phase?9:0],["Fresh probes",probes+" / 5"],["Clock",probes>=5?"Locked":"Acquiring"]],
    [["Sensor",temp+" °C"],["Peer median",median+" °C"],["Priority",temp>=55?"Protection":temp-median>12?"Disagreement":"Nominal"]],
    [["Blocks",blocks.length+" / 6"],["Missing",damaged?"3":"None"],["File checksum",complete?"Verified":"Incomplete"]],
    [["Ready workers",damaged?"4 / 5":"5 / 5"],["Retry",phase===2?1:0],["Committed tick",phase===2?23:22]],
    [["Worker",damaged?"Down":"Running"],["Radio",phase===1||phase===2?"Offline":"Online"],["Observations",phase===1||phase===2?"24 stale":"24 current"]]
  ][kind];
  return <section className="ob-panel"><small>FAULT BENCH　 /　 INDEPENDENT BROWSER MODELS</small>
    <h2>Break one thing at a time</h2>
    <p>These small models let you change one input and inspect the result. They run separately from the recorded mission and the backend protocol tests.</p>
    <div className="ob-actions">{faults.map(([title],i)=><button key={title} aria-pressed={kind===i} onClick={()=>{choose(i);change(0);adjust(18);}}>{title}</button>)}</div>
    <p>{faults[kind][1]}</p>
    {kind===2&&<label>Bias · {bias} °C<input type="range" min={0} max={36} value={bias} onChange={e=>adjust(+e.target.value)}/></label>}
    <div className="ob-kv" role="status">{fields.map(([k,v])=><div key={k}>{k}<b>{v}</b></div>)}</div>
    <div className="ob-actions"><button className="primary" disabled={phase===end} onClick={()=>change(phase+1)}>{phase===0?"Inject fault":phase===end?"Recovered":fix}</button>
    <button onClick={()=>change(0)}>Reset bench</button></div>
  </section>;
}
