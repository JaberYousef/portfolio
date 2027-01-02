// Check evidence against the exported bytes, including the baked-in film.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const records = JSON.parse(readFileSync(new URL("./media-rights.json", import.meta.url), "utf8"));
const exported = new URL("../out/", import.meta.url);
const required = [
  "earth-day.jpg", "earth-night.jpg", "earth-clouds.jpg",
  "last-contact.mp4", "last-contact-short.mp4", "last-contact-short.webm",
  "chapters/orbit.mp4", "chapters/orbit.webp", "chapters/orbit-tall.webp",
];
function content(path) {
  const data = readFileSync(new URL(path, exported));
  if (!data.length) throw Error("Empty export: " + path);
  return data;
}
function valid(record, digest) {
  return record?.sha256 === digest &&
    ["owner", "source", "permission", "reviewedBy"].every(
      key => typeof record[key] === "string" && record[key].trim().length > 0
    );
}
const errors = [];
try {
  const credits = content("orbit-credits.txt");
  const source = readFileSync(new URL("../public/orbit-credits.txt", import.meta.url));
  if (!credits.equals(source) || !credits.includes("Solar System Scope") ||
      !credits.includes("https://creativecommons.org/licenses/by/4.0/")) {
    errors.push("Missing or stale Earth image credits");
  }
} catch (err) {
  errors.push(err.message);
}
// The publisher accepted these exact two credited adaptations for this site.
// Keep that decision separate from the underlying image license.
function creditedMap(file, record, digest) {
  if (!["earth-day.jpg", "earth-night.jpg"].includes(file)) return false;
  const approval = record?.publisherApproval;
  if (!approval || record.sha256 !== digest || approval.assetSha256 !== digest ||
      approval.scope !== "Yousef Jaber portfolio and included ORBIT film only" ||
      approval.date !== "2027-01-02" || !record.reviewedBy ||
      !/^[a-f0-9]{64}$/.test(record.sourceSha256) ||
      !/^https:\/\/raw\.githubusercontent\.com\/vasturiano\/three-globe\/[a-f0-9]{40}\/example\/img\/earth-(blue-marble|night)\.jpg$/.test(record.source)) return false;
  const link = record.source.replace("raw.githubusercontent.com/vasturiano/three-globe/", "github.com/vasturiano/three-globe/blob/");
  const credits = content("orbit-credits.txt").toString();
  if (link !== approval.creditUrl || !credits.includes(link) || !credits.includes("Vasco Asturiano") ||
      !credits.includes("MIT License") || !credits.includes("reuse terms for these two particular files remain unconfirmed")) return false;
  console.warn(file + " has publisher approval with attribution. Third-party rights remain unverified.");
  return true;
}
const approved = new Set();
for (const file of required) {
  try {
    const digest = createHash("sha256").update(content(file.startsWith("chapters/") ? file : "film/" + file)).digest("hex");
    console.log(digest, file);
    const missing = (records[file]?.dependencies ?? []).filter(dep => !approved.has(dep));
    if (missing.length) errors.push(file + " requires " + missing.join(", "));
    else if (!valid(records[file], digest) && !creditedMap(file, records[file], digest)) errors.push("Review missing or outdated: " + file);
    else approved.add(file);
  } catch (err) {
    errors.push(err.message);
  }
}
for (const family of ["Archivo", "JetBrainsMono"]) {
  try {
    const name = family + "-OFL.txt";
    const original = readFileSync(new URL("../src/app/fonts/" + name, import.meta.url));
    if (!content("font-licenses/" + name).equals(original) ||
        !original.toString().includes("SIL OPEN FONT LICENSE")) errors.push("Check notice: " + name);
  } catch (err) {
    errors.push(err.message);
  }
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log("Recorded reviews match the exported files. This check does not determine legal rights.");
}
