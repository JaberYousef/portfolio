export type Health = "stale" | "time" | "nominal" | "disagreement" | "protection";
export type Asset = [health: Health, age: number | null, sequence: number | null, volts: number | null, celsius: number | null, x: number, y: number, z: number];
export type Group = [name: string, clock: string, invalid: number, old: number, retries: number, assets: Asset[]];
export type Incident = { version: 1; frames: Group[][] };

export const domains = ["orbit", "air", "land", "surface", "subsea"] as const;
export const labels = ["Orbit", "Air", "Ground", "Surface", "Subsea"];
/** Seconds worth looking at: baseline, first alarm, outage, reconnect, recovery. */
export const ticks = [8, 11, 23, 30, 50];
export const statuses: Record<Health, string> = {
  stale: "STALE SAMPLE",
  time: "TIMING INVALID",
  nominal: "NOMINAL",
  protection: "LIMIT EXCEEDED",
  disagreement: "SENSOR DISAGREEMENT",
};
export const two = (n: number) => String(n).padStart(2, "0");

function check(ok: unknown, where: string): asserts ok {
  if (!ok) throw new Error("Invalid replay at " + where);
}
const count = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0;

function validate(data: Incident) {
  check(data && data.version === 1 && Array.isArray(data.frames) && data.frames.length === 60, "version or duration");
  data.frames.forEach((frame, t) => {
    check(Array.isArray(frame) && frame.length === domains.length, "second " + (t + 1));
    frame.forEach((group, d) => {
      const where = domains[d] + " at second " + (t + 1);
      check(Array.isArray(group) && group.length === 6 && group[0] === domains[d] && ["locked", "unlocked", "acquiring", "holdover"].includes(group[1]) && Array.isArray(group[5]) && group[5].length === 24, where);
      for (const k of [2, 3, 4] as const) check(count(group[k]) && (!t || group[k] >= data.frames[t - 1][d][k]), where + " counter");
      group[5].forEach((asset, i) => {
        const at = where + " vehicle " + (i + 1);
        check(Array.isArray(asset) && asset.length === 8 && typeof asset[0] === "string" && Object.prototype.hasOwnProperty.call(statuses, asset[0]) && asset.slice(5).every(Number.isSafeInteger), at);
        const [health, age, sequence, volts, celsius] = asset;
        const before = t ? data.frames[t - 1][d][5][i] : undefined;
        if (age === null) {
          check(health === "stale" && sequence === null && volts === null && celsius === null && (!before || before[1] === null), at + " absent sample");
          return;
        }
        check(count(age) && age <= t && count(sequence) && sequence === (16381 + t - age) % 16384 && Number.isFinite(volts) && Number.isFinite(celsius), at + " sample");
        if (age > 0) {
          const held = before && before[1] !== null && age === before[1] + 1 && sequence === before[2] && volts === before[3] && celsius === before[4];
          check(health === "stale" && held, at + " held value");
        } else check(health !== "stale" && (group[1] === "locked" || health === "time"), at + " time quality");
      });
    });
  });
}

export async function decodeIncident(raw: string): Promise<Incident> {
  check(raw.length <= 1e6, "encoded size");
  const bytes = Uint8Array.from(atob(raw.trim()), (c) => c.charCodeAt(0));
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      check(size <= 2e6, "decoded size");
      text += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const data = JSON.parse(text + decoder.decode()) as Incident;
  validate(data);
  return data;
}

/** What the receiver would show for one vehicle at one second. */
export function reading(asset: Asset, tick: number) {
  const [health, age, sequence, volts, celsius] = asset;
  return {
    status: statuses[health],
    received: age === 0,
    last: age === null ? null : tick - age,
    voltage: volts === null ? "Unavailable" : volts.toFixed(2) + " V",
    temperature: celsius === null ? "Unavailable" : celsius + " °C",
    age: age === null ? "Never received" : age + " s",
    sequence: sequence ?? "Unavailable",
    header: sequence === null ? null : ["00 2A", (49152 | sequence).toString(16).toUpperCase().replace(/(..)(..)/, "$1 $2"), "00 07"],
  };
}

/** Words of the reconstructed header, in order. */
export const headerNotes = (sequence: number | string) => [
  "The lowest 11 bits give the application process identifier (APID). In this lab, 42 carries health measurements.",
  "The two high bits mark an unsegmented packet. The remaining 14 bits give sequence " + sequence + ".",
  "Seven encodes an eight-byte data field. Add one to the stored length.",
];
