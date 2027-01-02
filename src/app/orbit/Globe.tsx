import { useEffect, useRef } from "react";
import type { Asset } from "./incident";

// Coarse illustrative coastlines. The orbital axes are inertial, not geographic.
const continents = [
  [-166,65,-140,70,-95,74,-58,52,-75,44,-82,25,-95,28,-80,10,-96,16,-117,30,-126,49,-144,60],
  [-80,10,-65,12,-35,-7,-43,-24,-54,-34,-68,-55,-76,-40,-70,-20,-82,-4],
  [-17,15,-5,36,14,37,33,30,44,12,51,11,40,-9,32,-29,18,-35,10,-17,9,3,-9,5],
  [-9,36,-5,48,8,55,17,70,36,68,50,57,75,73,126,72,166,66,179,56,146,52,137,36,117,22,106,3,96,17,78,7,68,24,54,28,45,14,32,34,18,40,8,44],
  [113,-22,129,-13,140,-17,146,-11,154,-27,151,-36,135,-35,118,-34],
  [-53,59,-73,78,-42,84,-20,78,-30,67],[46,-14,50,-16,46,-26,43,-23],
  [95,4,122,0,137,-6,115,-9,100,-5],[130,32,142,45,145,39,138,32]
];
function land(x:number,y:number) {
  return continents.some(p=>{
    let inside=false;
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
      if((p[i+1]>y)!==(p[j+1]>y) && x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i]) inside=!inside;
    }
    return inside;
  });
}
const dots:number[][]=[];
for(let lat=-78;lat<81;lat+=2) for(let lon=-180;lon<180;lon+=2) {
  if(land(lon,lat)) dots.push([lon*Math.PI/180,lat*Math.PI/180]);
}

export default function Globe({assets,select}:{assets:Asset[];select?:(index:number)=>void}) {
  const canvas=useRef<HTMLCanvasElement>(null);
  const angle=useRef(-.35);
  const points=useRef<number[][]>([]);
  const drag=useRef<number|null>(null);
  useEffect(()=>{
    const ctx=canvas.current!.getContext("2d")!;
    const motion=matchMedia("(prefers-reduced-motion: reduce)");
    let id=0, last=0;
    function draw(now:number){
      id=requestAnimationFrame(draw);
      if(now-last<42) return;
      if(!motion.matches && drag.current===null) angle.current+=Math.min(now-last,70)*.000065;
      last=now;
      const yaw=angle.current, cs=Math.cos(yaw),sn=Math.sin(yaw);
      ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,900,720);
      ctx.save();ctx.translate(450,360);
      const glow=ctx.createRadialGradient(-100,-112,10,0,0,256);
      glow.addColorStop(0,"#2b2d2b");glow.addColorStop(.93,"#0d0e0e");glow.addColorStop(1,"#3a3c39");
      ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,255,0,Math.PI*2);ctx.fill();
      function project(x:number,y:number,z:number) {
        const u=x*cs-y*sn, v=x*sn+y*cs;
        return [v,.35*u-.937*z,.937*u+.35*z];
      }
      function surface(lon:number,lat:number) {
        const r=Math.cos(lat)*255;
        return project(r*Math.cos(lon),r*Math.sin(lon),255*Math.sin(lat));
      }
      ctx.lineWidth=1.15;
      for(let k=0;k<28;k++){
        ctx.beginPath();let pen=false;
        for(let j=0;j<=120;j++){
          const a=j*Math.PI/60;
          const [x,y,z]=k<16?surface(k*Math.PI/8,a/2-Math.PI/2):surface(a,(k-22)*Math.PI/12);
          if(z>0){if(pen)ctx.lineTo(x,y);else ctx.moveTo(x,y);}
          pen=z>0;
        }
        ctx.strokeStyle="#ecebe422";ctx.stroke();
      }
      for(const [lon,lat] of dots){
        const [x,y,z]=surface(lon,lat);
        if(z>0){ctx.fillStyle="rgba(226,225,217,"+(.14+z/420)+")";ctx.fillRect(x,y,3.2,3.2);}
      }
      for(let i=0;i<3;i++){
        ctx.beginPath();ctx.ellipse(0,0,339,75+i*58,-.69+i*.74,0,Math.PI*2);
        ctx.strokeStyle="#ecebe44a";ctx.stroke();
      }
      points.current=[];
      assets.forEach((a,i)=>{
        const [x,y,z]=project(a[5]/24500,a[6]/24500,a[7]/24500);
        if(z<0&&Math.hypot(x,y)<255)return;
        points.current.push([x+450,y+360,i]);
        ctx.fillStyle=a[0]==="nominal"?"#ffffff":"#ff722f";
        ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();
        ctx.strokeStyle=a[0]==="nominal"?"#ecebe466":"#ff722f";ctx.strokeRect(x-10,y-10,20,20);
      });
      ctx.restore();
    }
    id=requestAnimationFrame(draw);
    return ()=>cancelAnimationFrame(id);
  },[assets]);
  return <canvas width={1800} height={1440} ref={canvas} aria-label="Illustrative Earth with simulated orbital positions. Drag to rotate." style={{width:"100%",touchAction:"pan-y",cursor:"grab"}}
    onPointerDown={e=>{drag.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId);}}
    onPointerMove={e=>{if(drag.current!==null){angle.current+=(e.clientX-drag.current)*.009;drag.current=e.clientX;}}}
    onPointerCancel={()=>drag.current=null}
    onPointerUp={e=>{drag.current=null;const r=e.currentTarget.getBoundingClientRect();
      const hit=points.current.find(([x,y])=>Math.hypot((e.clientX-r.left)*900/r.width-x,(e.clientY-r.top)*720/r.height-y)<23);
      if(hit&&select)select(hit[2]);
    }}/>;
}
