import React,{useEffect,useRef} from 'react';
/** Original isometric illustration: scenario data, not live network statistics. */
export default function Voxel({compact=false}:{compact?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current!,ctx=canvas.getContext('2d')!; let frame=0,ro:ResizeObserver,rotation=.76,target=.76,drag=false,start=0,disposed=false;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const points=Array.from({length:18*10},(_,i)=>{const x=i%18,y=Math.floor(i/18);const f=(Math.sin(x*1.8+y*3.2)+Math.cos(x*.68-y*1.1)+2)/4;return {x:x-8.5,y:y-4.5,h:0.25+Math.pow(f,3)*4.6};});
  let t0=performance.now(),w=0,h=0;
  function resize(){const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio,2);if(!r.width||!r.height)return;w=r.width;h=r.height;canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);schedule();}
  const poly=(p:number[][],fill:string,stroke='#071d11')=>{ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=.65;ctx.stroke();};
  function schedule(){if(!frame&&!disposed)frame=requestAnimationFrame(draw)}
  function draw(now:number){frame=0;if(!w||!h)return;ctx.clearRect(0,0,w,h);rotation+=(target-rotation)*.1;
   const s=Math.min(w/28,h/16)*(compact?1:.96),c=Math.cos(rotation),v=Math.sin(rotation),cx=w*.5,cy=h*.57;
   const p=(x:number,y:number,z:number)=>[cx+(x*c-y*v)*s,cy+(x*v+y*c)*s*.47-z*s*.77];
   const cells=[...points].sort((a,b)=>(a.x*v+a.y*c)-(b.x*v+b.y*c));
   const f=reduced?1:Math.min(1,(now-t0)/1300);const ease=1-Math.pow(1-f,3);
   for(const a of cells){const x=a.x,y=a.y,z=a.h*ease,ha=.43;const col=a.h>2.3?['#459e67','#226044','#91dba0']:a.h>1.1?['#246d47','#174a34','#4d9b66']:['#103a25','#0a281a','#22563a'];
    poly([p(x-ha,y+ha,0),p(x+ha,y+ha,0),p(x+ha,y+ha,z),p(x-ha,y+ha,z)],col[0]);
    poly([p(x+ha,y-ha,0),p(x+ha,y+ha,0),p(x+ha,y+ha,z),p(x+ha,y-ha,z)],col[1]);
    poly([p(x-ha,y-ha,z),p(x+ha,y-ha,z),p(x+ha,y+ha,z),p(x-ha,y+ha,z)],col[2]);
   }
   if(f<1||Math.abs(target-rotation)>.002)schedule();
  }
  ro=new ResizeObserver(resize);ro.observe(canvas);resize();schedule();
  const down=(e:PointerEvent)=>{drag=true;start=e.clientX;canvas.setPointerCapture(e.pointerId);};
  const move=(e:PointerEvent)=>{if(drag){target+=(e.clientX-start)*.007;target=Math.max(.18,Math.min(1.38,target));start=e.clientX;schedule();}};
  const up=()=>{drag=false};const reset=()=>{target=.76;schedule()};
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('dblclick',reset);
  return()=>{disposed=true;cancelAnimationFrame(frame);ro.disconnect();canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('dblclick',reset);};
 },[compact]);
 return <canvas className="voxel" ref={ref} aria-label="Interactive conceptual 3D activity grid. Drag to rotate, double click to reset." />;
}
