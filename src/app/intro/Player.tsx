"use client";
import { useEffect } from "react";

export default function Player() {
  useEffect(() => {
    let stopped = false;
    document.body.classList.add("silent");
    const sources = ["shaders.js?v=10","engine.js?v=11","story.js?v=10","short.js?v=11","player.js?v=23"];
    const load = () => {
      const file = sources.shift();
      if (!file || stopped) return;
      const script = document.createElement("script");
      script.src = "/film/" + file;
      script.onload = load;
      script.onerror = () => {
        if (parent !== window) parent.postMessage({type:"orbit-intro",event:"skip"}, location.origin);
        else location.replace("/orbit/");
      };
      document.body.appendChild(script);
    };
    load();
    return () => { stopped = true; };
  }, []);
  return null;
}
