import { readFileSync } from "node:fs";
import type { Metadata, Viewport } from "next";
import Experiments from "../Experiments";
import Autonomy from "../Autonomy";
import Fleet from "../Fleet";
import { Architecture, Notebook } from "../Reading";
import Replay from "../Replay";
import Signals from "../Signals";

const titles: Record<string, string> = {
  mission: "Mission replay",
  tutorial: "Guided investigation",
  architecture: "Follow the data",
  experiments: "Experiments",
  engineering: "Engineering notebook",
  fleet: "Fleet desk",
  autonomy: "Flight autonomy",
  signals: "Find the tone",
};
type Props = { params: Promise<{ section: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(titles).map((section) => ({ section }));
export const viewport: Viewport = { themeColor: "#0a0b0b" };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: titles[(await params).section] + " · ORBIT" };
}

export default async function Page({ params }: Props) {
  const { section } = await params;
  switch (section) {
    case "mission":
    case "tutorial":
      return <Replay section={section} />;
    case "autonomy":
      return <Autonomy />;
    case "fleet":
      return <Fleet workerSource={readFileSync("public/orbit-data/fleet.js", "utf8")} />;
    case "signals":
      return <Signals />;
    case "experiments":
      return <Experiments />;
    case "architecture":
      return <Architecture />;
    default:
      return <Notebook />;
  }
}
