/* eslint-disable @next/next/no-html-link-for-pages */
import "./film.css";
import Player from "./Player";

export default function Film() {
  return <>
<h1 className="sr">ORBIT: Last Contact</h1>
<p className="sr" id="about">A 65-second film. An instrument on the seabed stops transmitting. A spacecraft, an aircraft, a ground vehicle, a surface vessel and an underwater vehicle carry the search from orbit to the ocean floor, where the signal is restored. The camera then rises through every environment back to orbit, where the planet, the flight path and the spacecraft form the ORBIT mark. All vehicles are concept designs and all systems are simulated.</p>
<div id="stage"><canvas id="film" aria-hidden="true"></canvas><video id="reel" hidden playsInline preload="auto"></video><canvas id="titles" aria-hidden="true"></canvas></div>
<div id="load" role="progressbar" aria-label="Loading film"><i></i></div>
<header><a className="logo" href="/orbit/" aria-label="ORBIT overview"><svg width="118" height="27" viewBox="-18 -13.5 138 27" fill="none" aria-hidden="true"><circle r="12" stroke="currentColor" strokeWidth="3"/><path d="M-17 12L17-12" stroke="currentColor" strokeWidth="2"/><circle cx="12" cy="-8.470" r="4.700" fill="#000"/><circle cx="12" cy="-8.470" r="3.300" fill="#ff722f"/><text x="27" y="7.550" fill="currentColor" fontSize="22" fontWeight="650" letterSpacing=".88" style={{fontStretch:"125%",fontKerning:"none"}}>ORBIT</text></svg></a><a className="skip" href="/orbit/"><span className="a">Skip intro</span><span className="b">Overview</span></a></header>
<nav className="next" aria-label="Continue"><a href="/orbit/tutorial/">Walk through the failure</a><a className="long" href="/intro/?film">Watch the full film</a><a className="over" href="/orbit/">Overview</a></nav>
<footer><button id="play" aria-label="Play"><svg className="a" viewBox="0 0 16 16"><path d="M3 1.5v13l11-6.500z"/></svg><svg className="b" viewBox="0 0 16 16"><path d="M3 2h3.500v12H3zM9.500 2H13v12H9.500z"/></svg></button><div id="bar"><span><i></i></span></div><button id="sound" aria-pressed="false">Turn on sound</button></footer>
<Player /></>;
}
