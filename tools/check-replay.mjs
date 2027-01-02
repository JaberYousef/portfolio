import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {gzipSync} from "node:zlib";
import {decodeIncident,headerNotes,two,reading as sampleView} from "../src/app/orbit/incident.ts";
const read=path=>decodeIncident(readFileSync(path,"utf8"));
const fixture=await read("out/orbit-data/incident.gz.b64");
const generated=await read(process.argv[2] ?? "tools/fixtures/public/orbit-data/incident.gz.b64");
assert.deepEqual(fixture,generated,"Bundled incident differs from fresh simulator output");
const air=t=>fixture.frames[t-1][1];
assert.equal(air(11)[5].filter(a=>a[1]>0).length,6);
assert.equal(air(11)[5][0][1],1);
assert.equal(sampleView(air(11)[5][0],11).last,10);
assert.equal(sampleView(air(11)[5][0],11).voltage,"4.00 V");
assert.equal(sampleView(air(12)[5][0],12).voltage,"3.10 V");
assert.equal(air(23)[4],1);
assert.ok(air(23)[5].every(a=>a[0]==="stale"));
assert.ok(fixture.frames[49].every(g=>g[5].every(a=>a[0]==="nominal")));
assert.equal(sampleView(air(4)[5][0],4).header[1],"C0 00");
assert.equal(sampleView(["stale",null,null,null,null,0,0,0],1).header,null);
for(const damage of [
 r=>r.version=2,r=>r.frames.pop(),r=>r.frames[0].reverse(),
 r=>r.frames[1][1][1]="unknown",r=>r.frames[0][0][5].pop(),
 r=>r.frames[10][1][5][0][3]=3.1,r=>r.frames[10][1][5][0][1]=0,
 r=>r.frames[0][0][5][0][2]=16384,r=>r.frames[1][0][5][0][6]=null,
 r=>r.frames[29][1][4]=0,r=>r.frames[10][1][5][0][0]="constructor",
 r=>r.frames[0][0][5][0][4]=NaN
]){
 const copy=structuredClone(fixture);
 damage(copy);
 await assert.rejects(decodeIncident(gzipSync(JSON.stringify(copy)).toString("base64")),/Invalid replay/);
}
await assert.rejects(decodeIncident("broken"));
await assert.rejects(decodeIncident(gzipSync(" ".repeat(2000001)).toString("base64")),/decoded size/);
console.log("7,200 observations matched simulator output. Rejected 12 invalid traces, broken input and oversized expansion.");

assert.equal(two(7), "07");
assert.equal(two(10), "10");
assert.match(headerNotes(16383)[1], /16383/);
assert.equal(sampleView(air(4)[5][0],4).received, true);
await assert.rejects(decodeIncident("a".repeat(1000001)), /encoded size/);
const encoded = data => gzipSync(JSON.stringify(data)).toString("base64");
const absent = structuredClone(fixture);
for (const t of [0,1]) {
  const a=absent.frames[t][0][5][0];
  a.splice(0,5,"stale",null,null,null,null);
}
assert.deepEqual(await decodeIncident(encoded(absent)),absent);
absent.frames[1][0][5][0][2]=0;
await assert.rejects(decodeIncident(encoded(absent)),/absent sample/);
