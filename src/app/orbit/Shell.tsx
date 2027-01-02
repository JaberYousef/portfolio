"use client";
import { useEffect, useRef, useState } from "react";
import Guide from "./Guide";
import Mark from "./Mark";
import "./orbit.css";
import "./guidance.css";

export const routes: Record<string, string> = {
  overview: "Overview",
  tutorial: "Guided tour",
  mission: "Mission",
  fleet: "Fleet",
  signals: "Signals",
  autonomy: "Autonomy",
  experiments: "Experiments",
  architecture: "Architecture",
  engineering: "Notebook",
};
export const href = (section: string) => (section === "overview" ? "/orbit/" : "/orbit/" + section + "/");

export default function Shell({ section, children }: { section: string; children: React.ReactNode }) {
  const [offline, setOffline] = useState(false);
  const menu = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker
      .register("/orbit/worker.js", { scope: "/orbit/" })
      .then(() => navigator.serviceWorker.ready)
      .then(() => setOffline(true))
      .catch(() => setOffline(false));
  }, []);

  const [technical,setTechnical]=useState(false);
  useEffect(()=>{
    try {
      if(localStorage.getItem("orbit-mode")==="technical"){
        const id=requestAnimationFrame(()=>setTechnical(true));
        return ()=>cancelAnimationFrame(id);
      }
    } catch { /* Storage is optional in private browsing. */ }
  },[]);
  const change=(value:boolean)=>{
    setTechnical(value);
    try { localStorage.setItem("orbit-mode", value?"technical":"guided"); } catch { /* Session only */ }
  };
  const groups: [string,string[]][]=[
    ["Start here",["overview","tutorial"]],
    ["Explore",["mission","fleet","signals","autonomy"]],
    ["Engineering",["experiments","architecture","engineering"]]
  ];
  const links = (ids:string[])=>ids.map(id=>(
    <a key={id} href={href(id)} aria-current={section === id ? "page" : undefined}>{routes[id]}</a>
  ));
  const engineering = <>
    {links(["architecture","engineering"])}
    <a href="/orbit/experiments/#endurance">Verification results</a>
  </>;

  return (
    <div className="ob" data-reading={technical?"technical":"guided"}>
      <header className="ob-head">
        <a className="ob-logo" href="/orbit/" aria-label="ORBIT overview">
          <Mark />
        </a>
        <nav aria-label="ORBIT">
          {links([...groups[0][1],...groups[1][1],"experiments"])}
          <details className="ob-more" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false;}} onKeyDown={e=>{if(e.key==="Escape"){e.currentTarget.open=false;e.currentTarget.querySelector("summary")?.focus();}}}>
            <summary>Engineering</summary><div>{engineering}</div>
          </details>
        </nav>
        <Guide section={section} technical={technical} change={change}/>
        <a className="ob-home" href="/">
          Yousef Jaber
        </a>
        <button className="ob-menu-open" type="button" onClick={() => menu.current?.showModal()}>
          Menu
        </button>
      </header>
      <dialog ref={menu} className="ob-menu" aria-label="Menu" onClick={(e) => (e.target as HTMLElement).closest("a") && menu.current?.close()}>
        <div className="ob-menu-bar">
          <Mark />
          <button type="button" onClick={() => menu.current?.close()}>
            Close
          </button>
        </div>
        <nav aria-label="ORBIT pages">{groups.map(([name,ids])=><div key={name}><small>{name}</small>{links(ids)}</div>)}</nav>
        <a className="ob-menu-home" href="/">
          Yousef Jaber, portfolio
        </a>
      </dialog>
      <main id="main" className={"ob-main ob-" + section}>
        {children}
      </main>
      <footer className="ob-foot">
        <span>Synthetic telemetry. {offline ? "Offline replay ready." : "No physical devices connected."}</span>
        <a href="/orbit-credits.txt">Film, imagery and font credits</a>
        <a href="/">Yousef Jaber</a>
      </footer>
    </div>
  );
}
