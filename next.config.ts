import type { NextConfig } from "next";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import media from "./tools/media-rights.json";

// Keep the original fallback video byte-for-byte intact across source transfers.
const film = "public/film/last-contact.mp4";
const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const expected = media["last-contact.mp4"].sha256;
const video = Buffer.concat([1, 2, 3].map(i => readFileSync(`media/last-contact.mp4.part${i}`)));
if (digest(video) !== expected) throw new Error("Incomplete Last Contact source media");
if (!existsSync(film) || digest(readFileSync(film)) !== expected) writeFileSync(film, video);

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
