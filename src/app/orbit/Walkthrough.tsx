"use client";
import { useEffect, useRef } from "react";

const views: Record<string, [string,string,string][]> = {
  overview: [
    [".ob-hero .ob-actions .primary","Start with a frozen reading","Open this investigation to compare two aircraft. Or choose Next to look around the overview first."],
    [".ob-facts","Read the scale","The 120 vehicles share one replay. The flight trials and endurance packets come from separate tests."],
    [".ob-bytes","Decode a header","Select a pair of bytes. Each pair tells the receiver something different about the message."],
    ["#tested .ob-link","Check the evidence","Open the session totals to see which seconds counted toward the 24 hours."]],
  mission: [
    ['[aria-label="Replay second"]',"Choose a second","Drag the timeline. Each position selects one recorded second for all five groups."],
    [".ob-split .ob-kv div:nth-child(2)","Check packet age","Zero means a fresh update. If the age climbs, the display is holding an older value."],
    [".ob-trace h3","Find the source","Check when this vehicle last reported. The dots below show the history up to your selected second."]],
  fleet: [
    ['[aria-label="Condition"]',"Find low batteries","Choose Low voltage to narrow the inventory."],
    ['[aria-label="Role"]',"Try Operator","Switch roles to select devices and schedule simulated service."],
    [".ob-history h2","Check your changes","Service actions appear here. Reloading clears this browser exercise."]],
  signals: [
    [".ob-brief button:first-child","Start clean","Choose the first preset. The tone repeats 12 times per second."],
    [".ob-brief button:nth-child(2)","Add interference","Choose the second preset. The waveform gets harder to read. Check whether the strongest frequency changes."],
    [".ob-brief button:last-child","Try 90 Hz","Select this preset to exceed half the sample rate."],
    [".ob-peak","Read the result","With 90 Hz selected, the peak appears at 38 Hz. The instrument samples too slowly to tell them apart."]],
  autonomy: [
    ['[data-flight-options] button:nth-of-type(2)',"Choose a GPS outage","Select the 25-second outage. The flight starts at home."],
    ['[aria-label="Flight time"]',"Move through the flight","Drag the slider. Watch the orange estimate and white aircraft separate when GPS drops out."],
    ['[data-flight-distance]',"Check where it landed","This is the worst landing across 200 trials. Compare it with the permanent outage."]],
  experiments: [
    [".ob-load-chart button:nth-of-type(6)","Compare batch times","Select 10,000 devices at 5 Hz. Each batch has 200 ms before the next one is due."],
    ["#evidence h2","Follow a missed packet","Open a second in the receiver log to see which aircraft stopped reporting."],
    ["#navigation h2","Question a successful landing","All trials ended in a landing. Look at the distance from home to see how outcomes differed."],
    ["#endurance h2","Count the cycles","The audit adds three sessions and leaves out the gaps between them."]],
  architecture: [
    [".ob-flow .ob-actions button:first-child","Choose a path","Choose Mission replay to follow the battery reading."],
    [".ob-track button:nth-child(3)","Inspect a stage","Select the highlighted stage. Its input, output and failure case appear below."],
    [".ob-explain > div:last-child","See how it can fail","Read the failure case here. Switch paths above to compare the separate database experiment."]],
  engineering: [
    [".ob-notes article:first-child .ob-link","Reproduce the discrepancy","Follow this link to the instant the receiver kept the previous battery voltage."],
    [".ob-notes article:nth-child(4) .ob-link","Test the alarm labels","Open the swap experiment. A correct total can still identify the wrong vehicle."],
    [".ob-notes article:last-child .ob-link","Audit the total","Check why the simulated day was kept separate from the recorded sessions."]],
};

export default function Walkthrough({section,step,move}:{section:string;step:number;move:(step:number)=>void}){
  const dock=useRef<HTMLElement>(null);
  const items=views[section];
  const [selector,title,hint]=items[step];
  useEffect(()=>{
    const box=dock.current!;
    const main=document.querySelector<HTMLElement>(".ob-main")!;
    const head=document.querySelector<HTMLElement>(".ob-head")!;
    const locate=()=>main.querySelector<HTMLElement>(selector);
    const place=()=>{
      const target=locate();
      if(!target)return;
      target.setAttribute("data-highlight","true");
      const top=head.getBoundingClientRect().bottom;
      const height=box.getBoundingClientRect().height;
      main.style.marginBottom=height+36+"px";
      const rect=target.getBoundingClientRect();
      const space=window.innerHeight-height-top;
      window.scrollBy({top:rect.top-top-Math.max(14,(space-rect.height)/2),behavior:"instant"});
    };
    const observer=new MutationObserver(()=>{if(locate()){observer.disconnect();place();}});
    if(!locate())observer.observe(main,{subtree:true,childList:true});
    const key=(e:KeyboardEvent)=>{if(e.key==="Escape")move(-1);};
    const resize=new ResizeObserver(place);
    resize.observe(box);
    box.focus({preventScroll:true});
    place();
    window.addEventListener("resize",place);
    window.addEventListener("keydown",key);
    return ()=>{
      observer.disconnect();
      resize.disconnect();
      main.querySelector("[data-highlight]")?.removeAttribute("data-highlight");
      main.style.marginBottom="";
      window.removeEventListener("resize",place);
      window.removeEventListener("keydown",key);
    };
  },[selector,move]);
  return <aside className="ob-coach" ref={dock} tabIndex={-1} aria-label="Page walkthrough">
    <div aria-live="polite"><small>Step {step+1} of {items.length}</small><strong>{title}</strong><p>{hint}</p></div>
    <div className="ob-actions">
      {step>0 && <button onClick={()=>move(step-1)}>Back</button>}
      {step+1<items.length && <button className="primary" onClick={()=>move(step+1)}>Next →</button>}
      <button className={step+1===items.length?"primary":""} onClick={()=>move(-1)}>{step+1===items.length?"Done":"Exit"}</button>
    </div>
  </aside>;
}
