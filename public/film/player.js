'use strict';
// Playback, sound and the few words in the film. The picture follows the audio clock whenever sound is running.
globalThis.Player=(()=>{
 const $=q=>document.querySelector(q),{min,max}=Math,{smooth,clamp,mix}=Film;
 const stage=$('#stage'),film=$('#film'),over=$('#titles'),ink=over.getContext('2d'),bar=$('#bar i'),play=$('#play'),sound=$('#sound'),video=$('#reel'),params=new URLSearchParams(location.search),FULL=params.has('film'),Cut=FULL?Story:Short,FILE=FULL?['/film/score.m4a?v=21','/film/last-contact.mp4?v=21']:['/film/score-short.m4a?v=21','/film/last-contact-short.mp4?v=21'],END=Cut.LENGTH,LEVEL=.72;
 const calm=matchMedia('(prefers-reduced-motion: reduce)');
 let time=0,playing=false,raf=0,origin=0,audio=null,buffer=null,node=null,gain=null,started=0,muted=false,mode='live',W=0,H=0,D=1,scale=1,ended=false,slow=0,last=0,ready=false,heard=false;
 // ---------------------------------------------------------------- titles
 const FONT='Archivo, Arial, sans-serif';
 function words(c,text,x,y,size,weight,track,alpha,align='center',wide=false){if(alpha<=.002)return;c.save();c.globalAlpha=alpha;c.font=`${weight} ${size}px ${FONT}`;if('fontStretch' in c)c.fontStretch=wide?'expanded':'normal';if('fontKerning' in c)c.fontKerning=wide?'none':'auto';c.fillStyle='#eef1f1';c.textBaseline='alphabetic';let w=-track;for(const ch of text)w+=c.measureText(ch).width+track;let p=align==='center'?x-w/2:x;for(const ch of text){c.fillText(ch,p,y);p+=c.measureText(ch).width+track}c.restore();return w}
 function titles(c,w,h,t){c.clearRect(0,0,w,h);const k=min(h,w*.62);for(const [a,b,text] of Cut.TEXT){const e=smooth(a,a+.35,t)*(1-smooth(b-.3,b,t));words(c,text,w/2,h*.86,max(13,k*.040),400,k*.0040,e*.94)}
  const [s0]=Cut.SHOTS[Cut.SHOTS.length-1];if(t>=s0)mark(c,w,h,Cut.at(t).overlay)}
 // The mark: planet, path, spacecraft. Same proportions as the site's logo (ring 12, line 34 by 24, point at 12, -8.5).
 function mark(c,w,h,o){const {s,pan}=o,R=o.ring*h/2,u=R/12,x=w/2+o.shift*w/2,y=h/2,go=smooth(2.25,3.55,s),q=1-(1-go)**2.2,A=[-17,12],B=[12,-8.47],P=[mix(A[0]-26,B[0],q),mix(A[1]+18.35,B[1],q)],lit=smooth(2.25,2.45,s);
  c.save();c.translate(x,y);c.lineCap='butt';
  if(pan>0){c.globalAlpha=smooth(.35,1,pan);c.strokeStyle='#f2f4f4';c.lineWidth=3*u;c.beginPath();c.arc(0,0,12*u,0,7);c.stroke()}
  if(lit>0){const tail=[mix(P[0]-20,A[0],smooth(2.9,3.7,s)),mix(P[1]+14.1,A[1],smooth(2.9,3.7,s))],g=c.createLinearGradient(tail[0]*u,tail[1]*u,P[0]*u,P[1]*u),solid=smooth(3.4,4.5,s);g.addColorStop(0,`rgba(240,244,246,${.95*solid})`);g.addColorStop(1,'rgba(255,244,228,.98)');c.globalAlpha=lit;c.strokeStyle=g;c.lineWidth=mix(.28,2,solid)*u;c.beginPath();c.moveTo(tail[0]*u,tail[1]*u);c.lineTo(P[0]*u,P[1]*u);const ex=smooth(3.55,4.3,s);if(ex>0)c.lineTo(mix(12,17,ex)*u,mix(-8.47,-12,ex)*u);c.stroke();
   const r=mix(.55,3.3,smooth(3.5,4.4,s))*u,gl=c.createRadialGradient(P[0]*u,P[1]*u,0,P[0]*u,P[1]*u,r*mix(12,3.6,pan));gl.addColorStop(0,'rgba(255,140,80,.6)');gl.addColorStop(.12,'rgba(255,114,47,.20)');gl.addColorStop(1,'rgba(255,114,47,0)');c.globalCompositeOperation='lighter';c.fillStyle=gl;c.fillRect((P[0]-60)*u,(P[1]-60)*u,120*u,120*u);c.globalCompositeOperation='source-over';
   if(solid>0){c.globalAlpha=solid;c.fillStyle='#02040a';c.beginPath();c.arc(P[0]*u,P[1]*u,r*1.42,0,7);c.fill()}c.globalAlpha=lit;c.fillStyle='#ff722f';c.beginPath();c.arc(P[0]*u,P[1]*u,r,0,7);c.fill()}
  c.restore();
  const n=smooth(4.05,4.9,s);if(n>0){const size=22*u;c.save();c.beginPath();c.rect(x+20*u,0,w,h);c.clip();words(c,'ORBIT',x+(27-6*(1-n))*u,y+size*.343,size,650,size*.04,n,'left',true);c.restore()}
  words(c,'Know what’s still true.',w/2,y+R*2.65+max(12,R*.4),max(13,R*.56),400,R*.012,smooth(4.75,5.5,s)*.92);
  words(c,'Concept film. Simulated systems.',w/2,min(h-max(8,h*.03),y+R*2.65+max(12,R*.4)+max(20,R*.72)),max(10,R*.25),400,.4,smooth(5.2,5.9,s)*.55)}
 // ---------------------------------------------------------------- handoff
 // Inside the ORBIT page the film ends by giving its mark to the site header: centre and unit size, in page pixels.
 const mp4=video.canPlayType('video/mp4; codecs="avc1.64001F, mp4a.40.2"');
 const webm=!FULL&&video.canPlayType('video/webm; codecs="vp9, opus"');
 const sources=webm?['/film/last-contact-short.webm',FILE[1]]:[FILE[1]];
 const EMBED=params.has('embed')&&parent!==window;
 function tell(event){const box=mode==='reel'?Math.min(W,H*2.39):W,tall=mode==='reel'?box/2.39:H,aspect=box/tall,ring=2*min(.125,.076*aspect),unit=ring*tall/24;parent.postMessage({type:'orbit-intro',event,x:innerWidth/2-4.24*12*unit,y:innerHeight/2,unit},location.origin)}
 if(EMBED)addEventListener('message',e=>{if(e.origin===location.origin&&e.data==='orbit-intro:taken')document.body.classList.add('taken')});
 // ---------------------------------------------------------------- layout
 function layout(){const vw=innerWidth,vh=innerHeight,a=Story.aspect=vw/vh<1.25?max(1,min(1.25,vw/(vh*.60))):2.39;W=min(vw,vh*a);H=Math.round(W/a);W=Math.round(W);stage.style.width=W+'px';stage.style.height=H+'px';const room=(vh-H)/2;document.body.classList.toggle('full',room<70);document.body.classList.toggle('tight',vw>560&&room>=70&&room<150);D=min(devicePixelRatio||1,2);over.width=W*D;over.height=H*D;ink.setTransform(D,0,0,D,0,0);size();if(ready)draw()}
 function size(){if(mode!=='live')return;const w=max(480,min(2560,Math.round(W*D*scale/2)*2)),h=Math.round(w/Story.aspect/2)*2;if(film.width!==w||film.height!==h){film.width=w;film.height=h}}
 function draw(){const t=min(time,END-.001);if(mode==='live'){try{const [a,b]=Cut.pair(t);Film.draw(a,b,film.width,film.height);if(Film.lost())throw Error('Context lost')}catch(e){console.warn(e.message);return reel()}}
  titles(ink,W,H,mode==='reel'?-1:t);if(mode==='reel')ink.clearRect(0,0,W,H);bar.style.transform=`scaleX(${clamp(time/END)})`}
 // ---------------------------------------------------------------- clock
 const now=()=>audio&&node&&audio.state==='running'?started+(audio.currentTime-origin)-(audio.outputLatency||0)*.8:started+(performance.now()/1000-origin);
 function quiet(){if(node){try{node.onended=null;node.stop()}catch{}node.disconnect();node=null}}
 function strike(){quiet();started=time;if(audio&&buffer&&audio.state==='running'){node=audio.createBufferSource();node.buffer=buffer;node.connect(gain);origin=audio.currentTime+.02;started=time;node.start(origin,min(time,buffer.duration-.01))}else origin=performance.now()/1000}
 function step(n){raf=0;if(!playing)return;const dt=n-last;last=n;if(mode==='reel'){if(video.readyState>0)time=video.currentTime}else time=max(0,now());
  if(mode==='live'&&dt<400){slow=max(0,slow+(dt>46?1:-1));if(slow>12&&scale>.5){scale=max(.5,scale*.78);slow=0;size()}}
  if(time>=END){time=END;finish();return}draw();raf=requestAnimationFrame(step)}
 function begin(){if(!ready)return;stage.classList.remove('card');if(time>=END-.01)time=0;ended=false;document.body.classList.remove('done');playing=true;document.body.classList.add('playing');play.setAttribute('aria-label','Pause');play.dataset.on='1';if(mode==='reel'){if(time>0||video.currentTime>0)video.currentTime=time;video.muted=muted||!heard;if(video.error){videoFailure();return}
   video.play().catch(e=>{
    if(!playing||e.name==='AbortError')return;
    video.muted=true;return video.play();
   }).catch(e=>{if(playing&&e.name!=='AbortError')videoFailure()}).then(label);label()}else strike();last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(step);wake()}
 function halt(hold){playing=false;cancelAnimationFrame(raf);raf=0;if(mode==='reel'&&!hold)video.pause();quiet();document.body.classList.remove('playing');play.setAttribute('aria-label',time>=END-.01?'Replay':'Play');play.dataset.on=''}
 function finish(){if(ended)return;const tail=node;node=null;halt(true);if(tail)tail.onended=()=>tail.disconnect();time=END;ended=true;document.body.classList.add('done');play.setAttribute('aria-label','Replay');draw();if(EMBED)tell('end')}
 function seek(t){time=clamp(t,0,END-.02);document.body.classList.remove('done');if(playing)begin();else if(mode==='reel')video.currentTime=time;else draw()}
 // ---------------------------------------------------------------- sound
 const audible=()=>mode==='reel'?!video.muted:!!(audio&&audio.state==='running'&&!muted);
 function label(){const on=audible();sound.textContent=on?'Sound on':'Turn on sound';sound.setAttribute('aria-pressed',String(on));document.body.classList.toggle('silent',!on)}
 async function hear(){muted=false;heard=true;if(mode==='reel'){video.muted=false;if(audio)audio.resume().catch(()=>{});label();return}if(!audio)return;gain.gain.value=LEVEL;const early=time<(FULL?4:3)&&audio.state!=='running';try{await audio.resume()}catch{}if(playing){if(early)time=0;strike()}label()}
 function hush(){muted=true;if(mode==='reel')video.muted=true;else if(gain)gain.gain.setTargetAtTime(0,audio.currentTime,.03);label()}
 sound.onclick=e=>{e.stopPropagation();if(audible())hush();else{hear();if(!playing&&!ended)begin()}};
 play.onclick=e=>{e.stopPropagation();if(playing)halt();else{if(audio&&audio.state!=='running'&&!muted)hear();begin()}};
 stage.onclick=()=>{if(!ready)return;if(document.body.classList.contains('silent')&&!muted&&playing)hear();else play.click()};
 $('#bar').onclick=e=>{e.stopPropagation();const r=e.currentTarget.getBoundingClientRect();seek((e.clientX-r.left)/r.width*END)};
 addEventListener('click',e=>{const b=e.target.closest('button');if(b&&e.detail>0)b.blur()},true);
 addEventListener('keydown',e=>{if(e.target.closest('a,button')&&(e.key===' '||e.key==='Enter'))return;if(e.key===' '){e.preventDefault();play.click()}else if(e.key==='m')sound.click();else if(e.key==='ArrowRight')seek(time+2.5);else if(e.key==='ArrowLeft')seek(time-2.5);else if(e.key==='Escape')leave(e)});
 function leave(e){if(!EMBED){document.querySelector('header a.logo').click();return}e.preventDefault();halt();tell('skip')}
 if(EMBED)for(const a of document.querySelectorAll('header a'))a.addEventListener('click',leave);
 let idle;function wake(){document.body.classList.remove('idle');clearTimeout(idle);idle=setTimeout(()=>{if(playing)document.body.classList.add('idle')},2600)}
 for(const n of ['pointermove','pointerdown','keydown','focusin'])addEventListener(n,wake,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)halt()});
 let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(layout,120)});
 // ---------------------------------------------------------------- loading
 function videoFailure(){
  if(mode!=='reel'||ended)return;
  if(sources.length){loadVideo();return}
  halt();ended=true;
  if(EMBED)tell('skip');
  else $('#about').textContent='Video unavailable. Return to ORBIT to explore the simulation.';
 }
 async function loadVideo(){
  const src=sources.shift();
  if(!src)return videoFailure();
  video.muted=true;
  try{
   const response=await fetch(src);
   if(!response.ok)throw Error('Missing reel');
   const blob=await response.blob();
   if(!ended)video.src=URL.createObjectURL(blob);
  }catch{video.src=src}
 }
 function reel(){
  if(mode==='reel')return;
  const was=playing;halt();mode='reel';film.hidden=true;video.hidden=false;
  video.onloadedmetadata=()=>{if(time>0)video.currentTime=min(time,END-.05)};
  if(was)playing=true;
  video.onloadeddata=()=>{if(ready&&!ended&&playing&&video.paused)begin()};
  video.addEventListener('error',videoFailure);
  video.addEventListener('ended',()=>{if(playing)finish()});
  loadVideo();label();
 }
 function softwareOnly(){
  const probe=document.createElement('canvas');
  const gl=probe.getContext('webgl2',{failIfMajorPerformanceCaveat:true});
  if(!gl)return true;
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  const name=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'';
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /swiftshader|llvmpipe|software rasterizer|softpipe/i.test(name);
 }
 const progress=v=>$('#load i').style.transform=`scaleX(${v})`;
 async function load(){document.body.classList.toggle('embed',EMBED);document.body.classList.toggle('film',FULL);document.title=FULL?'ORBIT / Last Contact':'ORBIT';$('#about').textContent=FULL?$('#about').textContent:'A 10-second film. From orbit to the ocean floor past a spacecraft, an aircraft, a ground vehicle, a surface vessel and an underwater vehicle, whose lamp becomes the ring of the ORBIT mark. All vehicles are concept designs and all systems are simulated.';layout();
  try{audio=new (window.AudioContext||window.webkitAudioContext)();gain=audio.createGain();gain.gain.value=LEVEL;gain.connect(audio.destination);audio.onstatechange=label}catch{audio=null}
  const song=audio?fetch(FILE[0],{credentials:location.port==='4193'?'same-origin':'omit'}).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>audio.decodeAudioData(b)).then(b=>buffer=b).catch(()=>{}):null;
  // The replay archive stays the source of truth for the rest of ORBIT; the film only checks that it is reachable.
  try{if(params.has('reel')||(!params.has('live')&&(mp4||webm)&&softwareOnly()))throw Error('Rendered reel requested');
   const small=min(screen.width,screen.height)<700;await Film.init(film,{skies:Story.skies,rocks:Story.rocks,pano:small?1024:2048,volume:128},progress);
   const gl=Film.gl,px=new Uint8Array(4),cost=(t,w)=>{const a=performance.now(),[x,y]=Cut.pair(t),h=Math.round(w/2.39/2)*2;film.width=w;film.height=h;Film.draw(x,y,w,h);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);return performance.now()-a};
   if(!params.has('live')){const probe=FULL?17.9:2.5;cost(probe,960);const c=min(cost(probe,960),cost(probe+.05,960));if(c>95&&(mp4||webm))throw Error('Software renderer');scale=c>95?min(.5,480/innerWidth):c<14?1:c<24?.85:c<40?.66:.5}
   for(const [a,d] of Cut.SHOTS){cost(a+d*.5,320);await new Promise(r=>setTimeout(r,0))}
  }catch(e){console.info('Film: '+e.message+'. Using the rendered reel.');reel();await new Promise(r=>{video.oncanplay=r;setTimeout(r,9000)})}
  if(ended)return;
  await Promise.race([song,new Promise(r=>setTimeout(r,6000))]);await Promise.race([Promise.all(['400 20px Archivo','650 20px Archivo'].map(f=>document.fonts.load(f,'ORBIT'))),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});if(ended)return;ready=true;layout();document.body.classList.add('ready');label();
  if(calm.matches&&EMBED){tell('skip');return}
  if(calm.matches){time=END-.01;if(mode==='reel')stage.classList.add('card');ended=true;document.body.classList.add('done');draw();return}
  if(document.hidden){draw();document.addEventListener('visibilitychange',function go(){if(!document.hidden){document.removeEventListener('visibilitychange',go);begin()}});return}
  begin()}
 load().catch(e=>{console.error(e);document.body.classList.add('ready','done')});
 return {titles,get time(){return time},get playing(){return playing},get mode(){return mode},get scale(){return scale},get audible(){return audible()},seek}
})();
