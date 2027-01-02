'use strict';
// The ten-second intro: five moves and a mark, one vehicle each. 153.6 BPM, so a beat is 0.390625 s and every join sits on a half beat.
// The camera only ever travels forward and down. Each move ends inside something real (cloud, cloud, the rover's belly, spray, lamp light)
// and the next one starts inside the same thing, so nothing is cross-faded.
globalThis.Short=(()=>{
 const {V,clamp,mix,smooth,ground,seaHeight,point}=Film,{key,ease,shake,aim,blend,globe,rover,vessel,shipInfo,plane,dustFor,sprayFor,FLAT,EDGE,SUN,sunH,ORB,BUS,DECK,DECK2,DAY,DEEP,NIGHT}=Story.kit;
 const {sin,cos,PI,exp,pow,sqrt,max,atan2}=Math,LENGTH=10,B=.390625,BAR=4*B,TEXT=[];
 const dirOf=y=>[[cos(y),0,sin(y)],[-sin(y),0,cos(y)]],off=(p,f,r,o)=>V.add(p,V.add(V.mul(f,o[0]),V.add([0,o[1],0],V.mul(r,o[2]))));
 const MOVES=[
  [4,function drop(s,d,t){ // over the spacecraft and down
   const q=ease((s-.1)/1.2),v={name:'spacecraft',pos:ORB,scale:BUS,basis:blend(aim([0,0,1],[0,1,0],[-.80,-.45,.40],[-.30,.85,.42]),aim([0,0,1],[0,1,0],[-.62,-.74,.26],[-.55,.62,.55]),q),joints:()=>.1-.2*q,nav:4,env:3};
   const c=key([[0,[-8.6,1.0,-3.4]],[.5,[-6.2,2.0,-2.5]],[.95,[-3.2,3.0,-1.7]],[1.25,[2.4,3.6,-.6]],[d,[9,3.6,0]]],s),fall=420000*(1-exp(-3.75*pow(clamp((s-.90)/(d-.90)),1.9)));
   const l=key([[0,[.8,-.15,-.96]],[.5,[1,-.32,.18]],[1.0,[1,-.66,.16]],[1.25,[1,-.58,.05]],[d,[1,-.40,.02]]],s);
   const at=V.unit(V.mix(V.unit(V.sub([.3,-.3,.2],c)),V.unit(l),ease((s-.50)/.62))),P=V.add(ORB,[c[0]+fall*.35,c[1]-fall,c[2]]),km=P[1]/1000;
   return {sky:'air',sun:V.unit([-.42,.50,-.70]),planet:{km,geo:globe(-44,-118,80,.02+s*.012+fall*1.8e-7),night:1,stars:0,relief:1.3,limb:1.5},cam:{pos:V.add(P,shake(t,.012,1)),look:V.add(P,V.mul(at,1000)),roll:key([[0,.10],[.8,-.04],[d,-.22]],s),fov:key([[0,40],[.8,50],[d,66]],s),near:.08},vehicles:fall<900?[v]:[],fill:[[-.6,-.5,-.6],[.10,.14,.20]],shadow:{at:ORB,r:7},grade:{...NIGHT,exposure:.40,bloomK:.06,streakK:.06,fade:smooth(0,.16,s)}}}],
  [3.5,function escort(s,d,t){ // out of the cloud beside the aircraft, round behind it, and back down
   const yaw=.62,[f,r]=dirOf(yaw),go=215*s,y=key([[0,2500],[.40,2600],[.80,2612],[1.10,2545],[d,2330]],s),P=[go*f[0],y,go*f[2]],pt=key([[0,.36],[.42,.16],[.85,-.12],[1.1,-.42],[d,-.62]],s),ro=key([[0,.12],[.45,-.30],[.9,-.62],[d,-.18]],s);
   const c=off(P,f,r,key([[0,[13,-.4,9.2]],[.45,[5.4,.9,8.4]],[.85,[-6.5,2.6,7.0]],[1.12,[-12.5,3.9,3.4]],[d,[-12.5,5.4,1.2]]],s)),l=off(P,f,r,key([[0,[1.0,0,0]],[.8,[1.2,0,0]],[1.1,[7,-2.2,0]],[d,[10,-6,0]]],s));
   return {sky:'air',cloud:DECK,cloud2:DECK2,steps:80,cam:{pos:V.add(c,shake(t,.09,1.5)),look:l,roll:key([[0,.18],[.5,.04],[1.0,-.20],[d,-.10]],s),fov:key([[0,44],[.6,46],[d,56]],s),near:.4},vehicles:[plane(P,yaw,pt,ro,t)],shadow:{at:P,r:10},grade:{...DAY,exposure:.50}}}],
  [4,function strike(s,d,t){ // out of the base behind its shadow, onto the rover, and under it
   const yaw=.355,[f]=dirOf(yaw),ry=PI+.455,[rf,rr]=dirOf(ry),X=.66,g0=ground(...FLAT),h=key([[0,120],[.6,40],[d,34]],s),v=175,o=V.mul(sunH,h*sqrt(1-SUN[1]**2)/SUN[1]),sh=[FLAT[0]+f[0]*v*(s-X),0,FLAT[1]+f[2]*v*(s-X)],A=[sh[0]+o[0],g0+h,sh[2]+o[2]];sh[1]=ground(sh[0],sh[2]);
   const sp=14,x=FLAT[0]+rf[0]*sp*(s-X),z=FLAT[1]+rf[2]*sp*(s-X),R=rover(x,z,ry,sp*s,t,sp,{lamp:3});
   const k=key([[0,[128,96,-34]],[.35,[84,46,-17]],[.70,[37,10.5,-5.0]],[1.0,[14.5,1.35,-1.0]],[1.25,[6.6,.50,-.20]],[1.42,[2.6,.33,0]],[d,[.2,.30,0]]],s),cx=x+rf[0]*k[0]+rr[0]*k[2],cz=z+rf[2]*k[0]+rr[2]*k[2],c=[cx,ground(cx,cz)+k[1],cz];
   const l=V.add(R.pos,V.add(V.mul(rf,key([[0,34],[.5,10],[.9,0],[1.3,0],[d,-3]],s)),[0,key([[0,0],[.8,.9],[1.25,.95],[d,.62]],s),0]));
   return {sky:'land',land:1,rocks:'flats',cam:{pos:V.add(c,shake(t,s<.9?.10:.012,1.8)),look:l,roll:key([[0,-.16],[.6,.10],[1.1,0],[d,0]],s),fov:key([[0,52],[.8,40],[1.2,44],[d,62]],s),near:.05},vehicles:[plane(A,yaw,-.04,key([[0,-.3],[.7,.05],[d,.2]],s),t),R],shadow:s<1.0?{at:s<.55?sh:R.pos,r:15,depth:900,soft:.0040}:{at:R.pos,r:8},track:[x,z,rf[0],rf[2]],blob:[x,z,ry,1],parts:dustFor(R,t,360,.9),fill:[[-.8,.35,-.45],[.6,.48,.36]],grade:{...DAY,exposure:.58}}}],
  [5,function leap(s,d,t){ // the rover clears the lens; past it, off the cliff, down to the ship
   const x=key([[0,1220.35],[.35,1226.9],[.7,1232.4],[1.0,EDGE-8.7],[3,EDGE-8.7]],s),z=-12*sin(x*.008),yw=atan2(-12*.008*cos(x*.008),1),sp=20*(1-smooth(.2,1,s)),R=rover(x,z,yw,x,t,sp,{pan:key([[0,-.1],[.8,.4]],s)}),T=36.25-d+s;
   const ship=vessel(1501.5-15*(s-d),77-8.9*(s-d),PI+.537,T),c=key([[0,[1219.5,.30,0]],[.16,[1219.8,.42,0]],[.36,[1221.6,1.9,1.1]],[.62,[1231.5,4.6,2.6]]],s),z0=-12*sin(c[0]*.008);let C=[c[0],ground(c[0],z0+c[2])+c[1],z0+c[2]];if(s<.30){const a=[R.pos[0]+(c[0]-x)*cos(yw),0,R.pos[2]+(c[0]-x)*sin(yw)];a[1]=ground(a[0],a[2])+c[1];C=V.mix(a,C,ease(s/.30))}
   if(s>.62){const g=[1231.5,0,-12*sin(1231.5*.008)+2.6];g[1]=ground(g[0],g[2])+4.6;C=key([[.36,[1221.6,ground(1221.6,1.1)+1.9,-1.0]],[.62,g],[.80,[1256,94,9]],[.95,[1328,42,30]],[1.09,[1424,7.0,54]],[1.25,[1464,2.7,63.5]],[1.66,[1483,2.1,68]],[d,[1500.5,1.9,71.2]]],s);if(C[0]>1262)C[1]=max(C[1],seaHeight(C[0],C[2],T)+.9)}
   const fw=V.add(R.pos,[6*cos(yw),.62,6*sin(yw)]),l=s<.62?V.mix(fw,[1400,86,40],ease((s-.18)/.5)):key([[.5,[1398,87,39]],[.62,[1400,84,41]],[.85,[1480,24,76]],[1.05,[1524,4,90]],[1.4,[1514,3.4,83]],[d,[1506,4.2,77]]],s);
   return {sky:s<.9?'land':'sea',land:1,landLod:s>.8?1:0,sea:1,rocks:s<.8?'ridge':null,cam:{pos:V.add(C,shake(T,key([[0,.01],[.6,.03],[.9,.14],[d,.10]],s),1.6)),look:l,roll:key([[0,0],[.6,.02],[.95,-.20],[1.3,.05],[d,.05]],s),fov:key([[0,62],[.4,50],[.95,64],[1.25,44],[1.62,41],[d,54]],s),near:.05},vehicles:s<.82?[R]:[ship],shadow:s<.82?{at:R.pos,r:8}:{at:ship.pos,r:14},track:s<.82?[x,z,cos(yw),sin(yw)]:null,blob:[x,z,yw,1],ship:shipInfo(ship),parts:s<.8?dustFor(R,t,240,.45*sp/20):sprayFor(ship,T,460,1.1),grade:{...DAY,exposure:key([[0,.60],[.8,.54],[d,.52]],s)},wave:T}}],
  [4,function sink(s,d,t){ // under the bow wave; along the flank to the lamps
   const T=43+s,yaw=PI+.537,[f]=dirOf(yaw),S=vessel(1408+f[0]*7*s,37+f[2]*7*s,yaw,T,.8,.01),U=V.add([1398,0,26],V.add(V.mul(f,3.4*s),[0,key([[0,-4.6],[.5,-7.6],[1.1,-15],[d,-23]],s),0])),v={name:'auv',pos:U,yaw,pitch:key([[0,-.30],[.6,-.42],[1.2,-.30],[d,-.22]],s),roll:.12*sin(s*2.2+.4),joints:()=>-t*28,lampGain:mix(1,14,smooth(.42,.52,s)),nav:5};
   const c=point(v,key([[0,[-5.6,.4,-4.2]],[.4,[-3.6,.7,-3.5]],[.8,[.4,.75,-3.0]],[1.12,[4.0,.45,-2.35]],[1.36,[5.7,.10,-.85]],[d,[4.6,0,0]]],s)),l=point(v,key([[0,[-.6,1.0,0]],[.4,[-.2,.1,0]],[.8,[.9,0,0]],[1.15,[2.0,0,0]],[d,[2.35,0,0]]],s)),dir=V.unit(V.sub(point(v,[10,-.2,0]),point(v,[0,0,0])));
   return {sky:'deep',under:1,waterCol:[.006,.054,.104],shafts:3.0,cam:{pos:V.add(c,shake(t,.012,.8)),look:l,roll:key([[0,.20],[.6,.06],[d,0]],s),fov:key([[0,62],[.6,50],[d,46]],s),near:.06},vehicles:[S,v],shadow:{at:V.add(U,[0,3,0]),r:16,depth:60},ship:{...shipInfo(S),speed:7},lamps:{a:point(v,[2.35,-.05,.28]),b:point(v,[2.35,-.05,-.28]),dir,power:150*smooth(.42,.52,s)},parts:[{kind:2,n:2600,spread:11,size:.009,alpha:.65,vel:[.1,.5,0]},{kind:4,n:900,src:V.add(c,V.mul(V.sub(l,c),.9)),vel:[0,2.5,0],spread:5,size:.04,alpha:.85*(1-smooth(.12,.8,s)),tint:[2,2.3,2.3],seed:70}],fill:[[.1,.8,-.6],[.95,.76,.46]],grade:{...DEEP,exposure:key([[0,1.12],[d,1.12]],s)}}}],
  [5.1,function mark(s,d){const u=s/d,k=key([[0,1.75],[.09,2.25],[.34,3.45],[.62,4.85],[.86,5.9],[1,6.24]],u),M=Story.SHOTS[Story.SHOTS.length-1];return M[2](k,M[1],M[0]+k)}]];
 // Joins: [seconds before, seconds after, kind, light, shade]. 1 cloud, 2 spray, 3/4 lamp light closing and opening.
 const CLOUD=[[.80,.83,.87],[.40,.46,.56]],SPRAY=[[.86,.93,.95],[.16,.34,.38]],JOIN=[[.30,.30,1,...CLOUD],[.24,.28,1,...CLOUD],null,[.17,.32,2,...SPRAY],[.30,.50,3,[.92,.97,1],[0,0,0]]];
 let from=0;const SHOTS=MOVES.map(([n,f],i)=>{const a=from,d=i===MOVES.length-1?LENGTH-a:n*B;from+=d;return [a,d,f]});
 function dress(r,i,t){const g=r.grade,a=SHOTS[i][0],b=a+SHOTS[i][1],J=JOIN[i],I=JOIN[i-1];let k=0,j=null,cut=0;if(J&&t>b-J[0]){j=J;cut=b;k=clamp((t-(b-J[0]))/(J[0]-.03));k=j[2]===3?k*k:k}else if(I&&t<a+I[1]){j=I;cut=a;k=1-clamp((t-a-.03)/(I[1]-.03));k=j[2]===3?pow(k,1.6):k}
  if(j){const x=t-cut,late=x>=0;g.wipe=[k,j[2]===2?2.2*x-.9*exp(-max(0,x)*6):2.6*x,j[2]===3&&late?4:j[2],r.overlay?r.overlay.ring*.5:0];g.wipeLit=j[3];g.wipeDark=j[4]}return r}
 const find=t=>{let i=SHOTS.length-1;while(SHOTS[i][0]>t+1e-9)i--;return i};
 function make(i,t){const [a,d,f]=SHOTS[i],r=dress(f(t-a,d,t),i,t);r.t=t;r.shot=i;r.name=f.name;if(r.wave!==undefined)r.seaT=r.wave;return r}
 const at=t=>{t=clamp(t,0,LENGTH-1e-4);return make(find(t),t)};
 function pair(t,dt=1/48){t=clamp(t,0,LENGTH-1e-4);const i=find(t);return t-SHOTS[i][0]>=dt?[make(i,t),make(i,t-dt)]:[make(i,t),make(i,t)]}
 return {LENGTH,BAR,SHOTS,TEXT,at,pair}
})();
