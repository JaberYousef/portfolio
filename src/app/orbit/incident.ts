export type Health = "stale" | "time" | "nominal" | "disagreement" | "protection";
export type Asset = [health:Health,age:number|null,sequence:number|null,volts:number|null,celsius:number|null,x:number,y:number,z:number];
export type Group = [name:string,clock:string,invalid:number,old:number,retries:number,assets:Asset[]];
export type Incident = {version:1;frames:Group[][]};

export async function decodeIncident(raw:string):Promise<Incident> {
  const bytes = Uint8Array.from(atob(raw.trim()), c => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const data:Incident = await new Response(stream).json();
  if (data.version !== 1 || data.frames.length !== 60 ||
      !data.frames.every(frame => frame.length === 5 && frame.every(group =>
        group[5].length === 24 && group[5].every(a => a.length === 8 &&
          ["stale","time","nominal","disagreement","protection"].includes(a[0]) &&
          a.slice(1).every(v => v === null || Number.isFinite(v)))))) {
    throw new Error("Unexpected replay format");
  }
  return data;
}
