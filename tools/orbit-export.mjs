import {readFileSync,writeFileSync,mkdirSync,renameSync} from "node:fs";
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
  // A sibling foo.html makes Netlify redirect /foo/ to /foo, even with an index.
  renameSync("out"+path+".html","out"+path+"/index.html");
  files.add(path+"/");
  digest.update(html);
  for(const match of html.matchAll(/(?:href|src)="(\/_next\/static\/[^"?]+)"/g))files.add(match[1]);
}
for(const path of files)if(!path.endsWith("/"))digest.update(readFileSync("out"+path));
mkdirSync("out/intro",{recursive:true});
renameSync("out/intro.html","out/intro/index.html");
const assets=JSON.stringify([...files]);
const version=digest.digest("hex");
writeFileSync("out/orbit/worker.js",`
const cacheName="orbit-public-v2-${version}";
const assets=${assets};
self.addEventListener("install",event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll(assets.map(path=>new Request(path,{credentials:"omit",cache:"reload"})));
  await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if((name.startsWith("orbit-public-v1-")||name.startsWith("orbit-public-v2-"))&&name!==cacheName)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener("fetch",event=>{
  const url=new URL(event.request.url);
  const request=event.request;
  const key=request.mode==="navigate"&&!url.pathname.endsWith("/")?url.pathname+"/":url.pathname;
  if(url.origin!==location.origin||url.search||request.method!=="GET"||
     request.headers.has("Authorization")||!assets.includes(key))return;
  event.respondWith((async()=>{
    const hit=await caches.match(key,{cacheName}).catch(()=>null);
    if(!hit)return fetch(request);
    // Navigations use manual redirects. Returning a followed redirect causes ERR_FAILED.
    if(hit.redirected&&request.redirect!=="follow"){
      const final=new URL(hit.url);
      if(final.origin!==location.origin||!(final.pathname===key||final.pathname+"/"===key))return fetch(request);
      return new Response(hit.body,{status:hit.status,statusText:hit.statusText,headers:hit.headers});
    }
    return hit;
  })());
});
`);
