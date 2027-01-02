"use client";
import { useState } from "react";
import Shell from "./Shell";

export default function Signals() {
  const [noise, setNoise] = useState(20);
  const [freq, setFreq] = useState(12);
  const wave = Array.from({ length: 128 }, (_, i) => Math.sin((i * Math.PI * freq) / 64) + (noise / 100) * (Math.sin(i * i * 17) + 0.55 * Math.sin(i * 0.81)));
  const spectrum = wave.slice(0, 64).map((_, k) => Math.hypot(...[Math.sin, Math.cos].map((fn) => wave.reduce((s, v, i) => s + v * fn((i * k * Math.PI) / 64), 0) / 64)));
  const peak = Math.max(...spectrum) < 1e-12 ? -1 : spectrum.indexOf(Math.max(...spectrum));
  return (
    <Shell section="signals">
      <div className="ob-title">
        <small>Virtual instrument / 128 samples per second</small>
        <h1>Signal analysis</h1>
        <p>How can a sensor report the wrong frequency even when every sample is correct? I generated a tone here so you can compare what went in with what the instrument sees.</p>
      </div>
      <div className="ob-brief">
        <div className="ob-actions" role="group" aria-label="Signal experiments">
          {([[12,0,"01  Clean tone"],[12,145,"02  Add interference"],[90,0,"03  Try 90 Hz"]] as const).map(([hz,n,title])=>
            <button key={title} aria-pressed={freq===hz && noise===n} onClick={()=>{setFreq(hz);setNoise(n);}}>{title}</button>)}
        </div>
        <p className="ob-tip">{freq===64?"At exactly 64 Hz, every sample lands on a zero crossing of this sine wave. Any visible peak comes from interference.":
          freq>64 ? `With 128 samples per second, the halfway point is 64 Hz. The ${freq} Hz tone appears at 128 − ${freq} = ${128-freq} Hz. That misleading peak is called an alias.` :
          noise>80 ? "The top trace looks messy. Check the tallest bar below it. A repeating tone can stand out in the spectrum even when you can barely see it in the waveform." :
          "The top trace shows one second. Count the cycles, then compare that number with the tallest bar in the spectrum below."}</p>
      </div>
      <div className="ob-bench">
        <div className="ob-knobs">
          <label>Tone<output>{freq} Hz</output><input aria-label="Tone" type="range" min={1} max={100} value={freq} onChange={(e) => setFreq(+e.target.value)} /></label>
          <label>Interference<output>{noise}%</output><input aria-label="Interference" type="range" min={0} max={150} value={noise} onChange={(e) => setNoise(+e.target.value)} /></label>
          <div className="ob-peak" role="status"><small>Strongest displayed bin</small><strong>{peak < 0 ? "—" : `${peak} Hz`}</strong></div>
          <p>The input is a generated sine wave with deterministic interference. A 64 Hz sine at this phase samples at zero.</p>
        </div>
        <div className="ob-scope">
          <small>Amplitude / 0-1 second</small>
          <svg viewBox="0 0 762 230" role="img" aria-label="Sampled waveform"><path d="M0 115H762" stroke="#3a3c39" /><polyline points={wave.map((x, i) => [6 * i, 115 - x * 32].join(",")).join(" ")} stroke="#ecebe4" fill="none" strokeWidth={2} vectorEffect="non-scaling-stroke" /></svg>
          <small>Discrete Fourier transform / 0-63 Hz</small>
          <div className="ob-bars" aria-hidden="true">{spectrum.map((v, i) => <i key={i} title={i + " Hz"} className={i === peak ? "alarm" : ""} style={{ height: Math.min(100, Math.max(0.6, v * 65)) + "%" }} />)}</div>
        </div>
      </div>
    </Shell>
  );
}
