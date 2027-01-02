import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {createHash} from "node:crypto";

const digest=createHash("sha256");
const files=new Set(["/orbit-data/incident.gz.b64","/orbit-data/fleet.js","/orbit-data/training.js","/orbit-credits.txt"]);
mkdirSync("out/font-licenses",{recursive:true});
for(const font of ["Archivo","JetBrainsMono"]){
  const file=font+"-OFL.txt";
  writeFileSync("out/font-licenses/"+file,readFileSync("src/app/fonts/"+file));
  files.add("/font-licenses/"+file);
}
for(const name of ["orbit","air","ground","surface","subsea"])for(const cut of ["","-tall"])files.add("/chapters/"+name+cut+".webp");
for(const section of ["","tutorial","mission","fleet","signals","architecture","experiments","engineering","autonomy"]){
  const path="/orbit"+(section?"/"+section:"");
  const html=readFileSync("out"+path+".html","utf8");
  mkdirSync("out"+path,{recursive:true});
  writeFileSync("out"+path+"/index.html",html);
  files.add(path+"/");
  digest.update(html);
  for(const match of html.matchAll(/(?:href|src)="(\/_next\/static\/[^"?]+)"/g))files.add(match[1]);
}
for(const path of files)if(!path.endsWith("/"))digest.update(readFileSync("out"+path));
mkdirSync("out/intro",{recursive:true});
writeFileSync("out/intro/index.html",readFileSync("out/intro.html"));
const assets=JSON.stringify([...files]);
const version=digest.digest("hex");
writeFileSync("out/orbit/worker.js",`
const cacheName="orbit-public-v1-${version}";
const assets=${assets};
self.addEventListener("install",event=>event.waitUntil(caches.open(cacheName).then(cache=>
  cache.addAll(assets.map(path=>new Request(path,{credentials:"omit",cache:"reload"}))))));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith("orbit-public-v1-")&&name!==cacheName)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
  const url=new URL(event.request.url);
  if(url.origin!==location.origin||url.search||event.request.method!=="GET"||
     event.request.headers.has("Authorization")||!assets.includes(url.pathname))return;
  event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(url.pathname))||fetch(event.request)));
});
`);
