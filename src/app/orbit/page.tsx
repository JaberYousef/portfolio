import type { Metadata, Viewport } from "next";
import Overview from "./Overview";

export const metadata: Metadata = { title: "ORBIT · Yousef Jaber", description: "Follow one lost packet through a simulated fleet." };
export const viewport: Viewport = { themeColor: "#0a0b0b" };

// Covers the page before hydration when a visitor arrives to watch the film, so the overview does not flash first.
const cover = `if(new URLSearchParams(location.search).has("intro")&&(new URLSearchParams(location.search).get("intro")==="play"||!matchMedia("(prefers-reduced-motion: reduce)").matches)){document.documentElement.dataset.intro="wait";setTimeout(function(){if(!document.documentElement.dataset.film)delete document.documentElement.dataset.intro},6000)}`;

export default function Page() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: cover }} />
      <Overview />
    </>
  );
}
