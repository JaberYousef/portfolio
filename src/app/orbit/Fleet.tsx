"use client";
import { useEffect, useRef, useState } from "react";
import Shell from "./Shell";

type Row = { id: string; fleet: number; mv: number; temp: number; maintenance: boolean };
type Result = { rows: Row[]; total: number; low: number; maintained: number };

export default function Fleet({ workerSource }: { workerSource: string }) {
  const [org, setOrg] = useState("NORTH");
  const [query, setQuery] = useState("");
  const [sector, setSector] = useState("all");
  const [filter, setFilter] = useState("all");
  const [offset, setOffset] = useState(0);
  const [tick, setTick] = useState(1);
  const [changes, setChanges] = useState<Record<string, boolean>>({});
  const [selection, select] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [viewer, setViewer] = useState(true);
  const active = useRef<Worker | null>(null);
  const pending = useRef(0);
  const [result, setResult] = useState<Result>();

  useEffect(() => {
    // WebKit may fetch worker scripts outside the offline service worker.
    // Use the same trusted build-time script for both online and offline sessions.
    const url = URL.createObjectURL(new Blob([workerSource], { type: "text/javascript" }));
    const worker = new Worker(url);
    active.current = worker;
    pending.current = 0;
    worker.onmessage = (e) => {
      // One reply per request in FIFO order. Drop superseded filter results.
      if (active.current === worker && --pending.current === 0) setResult(e.data);
    };
    return () => { active.current = null; worker.terminate(); URL.revokeObjectURL(url); };
  }, [workerSource]);

  useEffect(() => {
    if (!active.current) return;
    pending.current++;
    active.current.postMessage({ org, query, sector, filter, offset, changes, tick });
  }, [org, query, sector, filter, offset, changes, tick, workerSource]);

  const reset = () => {
    setOffset(0);
    select([]);
  };
  const apply = (value: boolean) => {
    if (viewer || !selection.length) return;
    setChanges({ ...changes, ...Object.fromEntries(selection.map((id) => [id, value])) });
    setHistory([org + " · " + (value ? "Scheduled" : "Released") + " · " + selection.join(", "), ...history].slice(0, 30));
    reset();
  };
  const past = history.filter((s) => s.startsWith(org));

  return (
    <Shell section="fleet">
      <div className="ob-title">
        <small>Inventory sandbox / 10,000 virtual devices per organization</small>
        <h1>Fleet desk</h1>
        <p>Mission tracks 120 vehicles. Here I wanted to see whether I could find one low battery among 10,000 devices. Each organization has its own simulated inventory. Reload to reset it.</p>
      </div>
      <div className="ob-brief">
        <p className="ob-tip">Filter by low voltage. Switch to Operator, select a device and schedule service. These roles demonstrate the workflow. The private API checks permissions separately.</p>
        <a className="ob-link" href="/orbit/experiments/#performance">How fast can the database keep up? →</a>
      </div>
      <div className="ob-filters">
        <select aria-label="Organization" value={org} onChange={(e) => { setOrg(e.target.value); reset(); setQuery(""); setViewer(true); }}><option>NORTH</option><option>SOUTH</option></select>
        <select aria-label="Role" value={viewer ? "reader" : "operator"} onChange={(e) => { setViewer(e.target.value === "reader"); reset(); }}><option value="reader">Viewer</option><option value="operator">Operator</option></select>
        <input placeholder="Search device ID" aria-label="Search device ID" value={query} onChange={(e) => { setQuery(e.target.value); reset(); }} />
        <select aria-label="Sector" value={sector} onChange={(e) => { setSector(e.target.value); reset(); }}><option value="all">All sectors</option>{Array.from({ length: 8 }, (_, i) => <option key={i} value={i}>Sector {i}</option>)}</select>
        <select aria-label="Condition" value={filter} onChange={(e) => { setFilter(e.target.value); reset(); }}><option value="all">All conditions</option><option value="low">Low voltage</option><option value="service">Maintenance</option></select>
        <button type="button" onClick={() => { setTick(tick + 1); reset(); }}>Advance · {tick}</button>
      </div>
      {result && (
        <>
          <div className="ob-line"><b>{result.total.toLocaleString("en-US")} matches</b><span>{result.low} low · {result.maintained} scheduled</span></div>
          {!viewer && (
            <div className="ob-actions">
              <button type="button" className="primary" disabled={!selection.length} onClick={() => apply(true)}>Schedule service</button>
              <button type="button" disabled={!selection.length} onClick={() => apply(false)}>Release</button>
            </div>
          )}
          <div className="ob-table">
            {result.rows.filter((r) => r.id.startsWith(org)).map((r) => {
              const low = r.mv < 3400;
              return (
                <label key={r.id} data-flag={low ? "" : undefined}>
                  <input type="checkbox" disabled={viewer} checked={selection.includes(r.id)} onChange={(e) => select(e.target.checked ? [...selection, r.id] : selection.filter((x) => x !== r.id))} />
                  <b>{r.id}</b>
                  <span className="sector">Sector {r.fleet}</span>
                  <span className="volts">{(r.mv / 1000).toFixed(3)} V</span>
                  <span className="temp">{r.temp.toFixed(1)} °C</span>
                  <span className="state">{r.maintenance ? "Scheduled" : low ? "Low" : "Nominal"}</span>
                </label>
              );
            })}
          </div>
          <div className="ob-actions ob-pager">
            <button type="button" disabled={!offset} onClick={() => setOffset(offset - 20)}>Previous</button>
            <span>Page {offset / 20 + 1}</span>
            <button type="button" disabled={offset + 20 >= result.total} onClick={() => setOffset(offset + 20)}>Next</button>
          </div>
        </>
      )}
      <section className="ob-history">
        <h2>Session history</h2>
        {past.length ? past.map((s, i) => <p key={i}>{s}</p>) : <p>Nothing scheduled yet.</p>}
      </section>
    </Shell>
  );
}
