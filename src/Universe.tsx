import {useEffect,useRef} from 'react';
import * as THREE from 'three';
import {Galaxy,palettes} from './model';
import {launchVelocity,crossesTarget} from './slingshot';
import {blastVertex,blastFragment} from './blastShader';
import {fieldVertex,fieldFragment} from './cosmicShaders';

type Props={galaxies:Galaxy[];selected:string;onChange:(g:Galaxy)=>void;onSelect:(id:string)=>void;onImpact:(x:number,y:number)=>void;editableId?:string;mergeAt:number|null;paused:boolean;reduced:boolean;onReady:(canvas:HTMLCanvasElement)=>void;onError:(message:string)=>void};
const vertex=`
attribute vec4 aData;
uniform float uShape,uFlight,uTime,uSeed,uSpin,uSize,uArms,uMerge,uReduced,uPixel,uKind,uIndex,uCount,uHighlight;
uniform vec2 uCenter,uOrigin;
uniform vec3 uInner,uMid,uOuter;
varying vec3 vColor;
varying float vAlpha;
void main(){
 float r=pow(aData.x,1.35)*3.05;
 float arm=floor(aData.y*uArms)/uArms*6.283185;
 float angle=arm+log(r+.12)*2.3+aData.z*(.18+r*.24)+uTime*uSpin*.035+uSeed;
 if(aData.w<-.35)angle=aData.y*6.283185+uTime*uSpin*.035;
 float spread=aData.w;
 vec3 p=vec3(cos(angle)*r,sin(angle)*r,spread*(0.055+r*0.07));
 p.xy+=vec2(sin(aData.y*453.0),cos(aData.x*777.0))*pow(aData.x,1.3)*0.16;
 if(uKind<.5){
 if(uShape>.5&&uShape<1.5){p.x+=cos(uSeed)*exp(-r*r)*1.3;p.y*=.8;}
 if(uShape>1.5&&uShape<2.5){float a=aData.y*6.283185;p=vec3(cos(a)*r,sin(a)*r*.8,spread*r*.25);}
 if(uShape>2.5&&uShape<3.5){float a=aData.y*6.283185,rr=1.8+aData.x*.5;p=vec3(cos(a)*rr,sin(a)*rr,spread*.15);}
 if(uShape>3.5){p.xy+=vec2(sin(r*3.+uSeed),cos(angle*2.+uSeed))*.7;}
 }
 p*=uSize;
 float tilt=0.5+sin(uSeed)*0.22;
 p.y=p.y*tilt-p.z*0.7;
 p.z+=sin(angle)*r*0.18;
 if(uKind>0.5&&uKind<1.5){p.xy=vec2(cos(aData.y*6.283)*r,sin(aData.y*6.283)*r*.65);p.xy+=vec2(sin(r*2.+uTime*.12),cos(r*3.+uSeed))*.6;p.z=spread*r*.2;}
 if(uKind>1.5&&uKind<3.5){float phi=aData.y*6.283;float s=sqrt(1.-spread*spread);p=vec3(cos(phi)*s,sin(phi)*s,spread)*(.35+aData.x*.2)*uSize;if(uKind>2.5&&aData.x>.55){float beam=(aData.x-.55)*7.;p=vec3(sin(uTime*.8+uSeed)*beam,cos(uTime*.8+uSeed)*beam,0.);p.xy+=vec2(spread*.09,aData.z*.09);}}
 if(uKind>3.5){float radius=(.65+aData.x*2.1)*uSize;p=vec3(cos(angle)*radius,sin(angle)*radius*.29,spread*.04);}
 float travel=smoothstep(0.,0.29,uMerge);
 float burst=sin(clamp((uMerge-0.26)/0.55,0.,1.)*3.14159);
 vec2 center=mix(uCenter,uOrigin,travel);
 p.xy*=1.+burst*1.1*(1.-uReduced*0.7);
 float twist=travel*(2.4+r*0.3)+burst*(aData.x*2.5);
 p.xy=mat2(cos(twist),-sin(twist),sin(twist),cos(twist))*p.xy;
 float settle=smoothstep(.7,1.,uMerge);
 float slot=uIndex*2.399963;
 float orbit=sqrt((uIndex+.5)/max(uCount,1.))*.45;
 vec2 destination=vec2(cos(slot)*orbit,sin(slot)*orbit*.7);
 p.xy*=mix(1.,clamp(1.8/sqrt(uCount),.15,.9),settle);
 p.xy=mat2(cos(uFlight),-sin(uFlight),sin(uFlight),cos(uFlight))*p.xy;
 p.xy+=center+destination*settle;
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 float core=1.-smoothstep(0.,0.36,aData.x);
 gl_PointSize=clamp((1.1+pow(abs(spread),8.)*3.5+core*1.5)*uPixel*(13./-mv.z),1.,11.);
 vColor=mix(uInner,uMid,smoothstep(0.,0.35,aData.x));
 vColor=mix(vColor,uOuter,smoothstep(0.3,1.,aData.x));
 vAlpha=(0.12+core*0.1)*uHighlight;
 if(uKind>0.5&&uKind<1.5)vAlpha*=.12;
 if(uKind>3.5)vAlpha=0.;
}`;
const fragment=`varying vec3 vColor; varying float vAlpha; void main(){float d=length(gl_PointCoord-0.5)*2.;if(d>1.)discard;float a=exp(-d*d*4.5)*vAlpha;gl_FragColor=vec4(vColor,a);
#include <colorspace_fragment>
}`;
function random(seed:number){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}

export default function Universe(props:Props){
 const host=useRef<HTMLDivElement>(null),current=useRef(props);current.current=props;
 useEffect(()=>{
  const el=host.current!;let renderer:any;
  try{renderer=new THREE.WebGLRenderer({antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});}catch{current.current.onError('This browser could not start WebGL. Try a recent browser with hardware acceleration enabled.');return}
  renderer.setClearColor('#040408');renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));el.appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-label','Interactive galaxy canvas');
  current.current.onReady(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(48,1,.1,100);camera.position.z=13;
  const blastScene=new THREE.Scene(),blastCamera=new THREE.Camera();
  const blastMaterial=new THREE.ShaderMaterial({vertexShader:blastVertex,fragmentShader:blastFragment,transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,uniforms:{uProgress:{value:0},uAspect:{value:1},uReduced:{value:0},uA:{value:new THREE.Color()},uB:{value:new THREE.Color()},uC:{value:new THREE.Color()}}});
  const blast=new THREE.Mesh(new THREE.PlaneGeometry(2,2),blastMaterial);blast.frustumCulled=false;blastScene.add(blast);
  const groups=new Map<string,{points:any,halo:any,field:any,center:any}>();
  const textureCanvas=document.createElement('canvas');textureCanvas.width=128;textureCanvas.height=128;
  const ctx=textureCanvas.getContext('2d')!;const grad=ctx.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'rgba(255,255,255,1)');grad.addColorStop(.05,'rgba(255,255,255,.85)');grad.addColorStop(.17,'rgba(255,255,255,.18)');grad.addColorStop(.45,'rgba(255,255,255,.035)');grad.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);const glow=new THREE.CanvasTexture(textureCanvas);
  const starGeometry=new THREE.BufferGeometry(),starPositions=new Float32Array(1500*3),starColors=new Float32Array(1500*3),rng=random(201);
  for(let i=0;i<1500;i++){starPositions[i*3]=(rng()-.5)*45;starPositions[i*3+1]=(rng()-.5)*28;starPositions[i*3+2]=-rng()*12;let c=.2+rng()*.55;starColors.set([c*.85,c*.88,c],i*3)}
  starGeometry.setAttribute('position',new THREE.BufferAttribute(starPositions,3));starGeometry.setAttribute('color',new THREE.BufferAttribute(starColors,3));const stars=new THREE.Points(starGeometry,new THREE.PointsMaterial({size:.018,vertexColors:true,transparent:true,opacity:.7}));scene.add(stars);
  const flash=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:'#ffffff',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0}));flash.position.z=1;scene.add(flash);
  const ring=new THREE.Mesh(new THREE.RingGeometry(1,1.012,160),new THREE.MeshBasicMaterial({color:'#bfa3ff',transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}));scene.add(ring);
  let width=0,height=0,viewW=0,viewH=0;
  function resize(){width=el.clientWidth;height=el.clientHeight;renderer.setSize(width,height);camera.aspect=width/height;camera.position.z=width<650?17:13;camera.updateProjectionMatrix();viewH=2*Math.tan(48*Math.PI/360)*camera.position.z;viewW=viewH*camera.aspect}
  const observer=new ResizeObserver(resize);observer.observe(el);resize();
  function addGalaxy(g:Galaxy){
   const count=Math.max(600,Math.min(width<650?10000:20000,Math.floor((width<650?60000:120000)/current.current.galaxies.length))),rng=random(Math.round(g.seed*1000)+1),data=new Float32Array(count*4);
   for(let i=0;i<count;i++)data.set([rng(),rng(),(rng()-.5)*2,(rng()-.5)*2],i*4);
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*3),3));geo.setAttribute('aData',new THREE.BufferAttribute(data,4));
   const material=new THREE.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uShape:{value:0},uOrigin:{value:new THREE.Vector2()},uFlight:{value:0},uTime:{value:0},uSeed:{value:g.seed},uSpin:{value:g.spin},uSize:{value:g.size},uArms:{value:g.arms},uCenter:{value:new THREE.Vector2()},uInner:{value:new THREE.Color()},uMid:{value:new THREE.Color()},uOuter:{value:new THREE.Color()},uMerge:{value:0},uReduced:{value:0},uPixel:{value:renderer.getPixelRatio()},uKind:{value:g.kind},uIndex:{value:0},uCount:{value:1},uHighlight:{value:1}}});
   const points=new THREE.Points(geo,material);points.frustumCulled=false;scene.add(points);
   const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,color:palettes[g.palette].colors[0],transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.8}));scene.add(halo);
   const field=new THREE.Mesh(new THREE.PlaneGeometry(7,7),new THREE.ShaderMaterial({vertexShader:fieldVertex,fragmentShader:fieldFragment,transparent:true,depthWrite:false,uniforms:{uShape:{value:0},uTime:{value:0},uSeed:{value:g.seed},uKind:{value:g.kind},uSpin:{value:g.spin},uArms:{value:g.arms},uInner:{value:new THREE.Color()},uMid:{value:new THREE.Color()},uOuter:{value:new THREE.Color()},uIntensity:{value:1}}}));scene.add(field);
   groups.set(g.id,{points,halo,field,center:new THREE.Vector2(g.x*viewW,g.y*viewH)});
  }
  const aim=new THREE.Line(new THREE.BufferGeometry(),new THREE.LineDashedMaterial({color:'#e2c6ff',dashSize:.15,gapSize:.1,transparent:true,opacity:.8,depthTest:false}));aim.renderOrder=10;aim.visible=false;scene.add(aim);
  const powerLabel=document.createElement('div');powerLabel.className='launch-power';powerLabel.hidden=true;el.appendChild(powerLabel);
  let pull:{id:string,startX:number,startY:number,originX:number,originY:number,dx:number,dy:number}|null=null;
  let glide:{id:string,vx:number,vy:number,x:number,y:number,age:number,rotation:number}|null=null;let animation=0,last=performance.now(),time=0,frames=0,frameTotal=0;
  function frame(now:number){animation=requestAnimationFrame(frame);const delta=Math.max(0,Math.min((now-last)/1000,.05));last=now;const p=current.current;if(!p.paused)time+=delta*(p.reduced?.2:1);
   if(glide&&!p.paused&&p.mergeAt===null){const flight=glide,g=p.galaxies.find(g=>g.id===flight.id);if(g){const nx=flight.x+flight.vx*delta,ny=flight.y+flight.vy*delta;flight.age+=delta;flight.rotation+=delta*(3+Math.hypot(flight.vx,flight.vy)*7)*(g.spin<0?-1:1);
    const hit=flight.age>.08&&p.galaxies.some(other=>other.id!==g.id&&crossesTarget(flight.x,flight.y,nx,ny,other.x,other.y,.045*(g.size+other.size)));
    flight.x=nx;flight.y=ny;p.onChange({...g,x:Math.max(-.45,Math.min(.45,nx)),y:Math.max(-.4,Math.min(.4,ny))});
    if(hit){glide=null;p.onImpact(nx,ny)}else if(Math.abs(nx)>.46||Math.abs(ny)>.41||flight.age>3){glide=null;current.current.onError('Missed! Pull back opposite your target and try again.');}
   }}
   for(const [id,item] of groups)if(!p.galaxies.some(g=>g.id===id)){scene.remove(item.points,item.halo,item.field);item.points.geometry.dispose();item.points.material.dispose();item.halo.material.dispose();item.field.geometry.dispose();item.field.material.dispose();groups.delete(id)}
   const origin=new THREE.Vector2(p.galaxies.reduce((sum,g)=>sum+g.x,0)/p.galaxies.length*viewW*.75,p.galaxies.reduce((sum,g)=>sum+g.y,0)/p.galaxies.length*viewH*.75);
   const phase=p.mergeAt===null?0:Math.min(1,Math.max(0,(Date.now()-p.mergeAt)/14000));
   groups.forEach(item=>item.points.geometry.setDrawRange(0,Math.min(item.points.geometry.attributes.aData.count,Math.max(600,Math.floor((width<650?60000:120000)/p.galaxies.length)))));
   for(const [index,g] of p.galaxies.entries()){if(!groups.has(g.id))addGalaxy(g);const item=groups.get(g.id)!;const visual=pull?.id===g.id?{x:pull.originX+pull.dx,y:pull.originY+pull.dy}:glide?.id===g.id?glide:g;item.center.lerp(new THREE.Vector2(visual.x*viewW*.75,visual.y*viewH*.75),pull||glide?1:.15);const u=item.points.material.uniforms;u.uShape.value=g.shape??0;u.uOrigin.value.copy(origin);u.uFlight.value=glide?.id===g.id?glide.rotation:0;u.uTime.value=time;u.uSpin.value=g.spin;u.uSize.value=g.size*(width<650?.64:1);u.uArms.value=g.arms;u.uKind.value=g.kind;u.uIndex.value=index;u.uCount.value=p.galaxies.length;u.uHighlight.value=phase===1&&g.id!==p.selected?.65:1;u.uCenter.value.copy(item.center);u.uMerge.value=phase;u.uReduced.value=p.reduced?1:0;palettes[g.palette].colors.forEach((c,i)=>u[['uInner','uMid','uOuter'][i]].value.set(c));
    const travel=THREE.MathUtils.smoothstep(phase,0,.29),settle=THREE.MathUtils.smoothstep(phase,.7,1),slot=index*2.399963,orbit=Math.sqrt((index+.5)/p.galaxies.length)*.45;item.halo.position.set(item.center.x*(1-travel)+origin.x*travel+Math.cos(slot)*orbit*settle,item.center.y*(1-travel)+origin.y*travel+Math.sin(slot)*orbit*.7*settle,.4);item.halo.material.color.set(palettes[g.palette].colors[0]);item.halo.scale.setScalar((width<650?2.3:3.4)*g.size*(1-settle*.5));item.halo.material.opacity=g.kind===4?0:(.6/p.galaxies.length+.25);
    const fu=item.field.material.uniforms;fu.uShape.value=g.shape??0;item.field.material.blending=g.kind===4?THREE.NormalBlending:THREE.AdditiveBlending;fu.uTime.value=time;fu.uKind.value=g.kind;fu.uSpin.value=g.spin;fu.uArms.value=g.arms;fu.uIntensity.value=u.uHighlight.value;palettes[g.palette].colors.forEach((c,i)=>fu[['uInner','uMid','uOuter'][i]].value.set(c));item.field.position.copy(item.halo.position);item.field.position.z=.1;item.field.rotation.z=u.uFlight.value;item.field.scale.setScalar(g.size*(width<650?.64:1)*(1-settle+settle*Math.max(.15,Math.min(.9,1.8/Math.sqrt(p.galaxies.length)))));item.halo.material.opacity=g.kind===0?.2:0;
   }
   ring.position.set(origin.x,origin.y,.2);flash.position.set(origin.x,origin.y,1);
   const burst=phase>.27&&phase<.8?(phase-.27)/.53:0;ring.scale.setScalar(1+burst*12);ring.material.opacity=p.reduced?.08:Math.sin(burst*Math.PI)*.75;ring.material.color.set(palettes[Math.floor(time*2)%palettes.length].colors[1]);
   const impact=Math.max(0,1-Math.abs(phase-.31)/.07);flash.material.opacity=impact*(p.reduced?.12:.85);flash.scale.setScalar(3+impact*13);flash.material.color.set(palettes[p.galaxies[Math.floor(time)%p.galaxies.length]?.palette||0].colors[1]);stars.rotation.z=time*.0015;renderer.render(scene,camera);
   if(phase>.285&&phase<.72){const bu=blastMaterial.uniforms;bu.uProgress.value=(phase-.285)/.435;bu.uAspect.value=width/Math.max(1,height);bu.uReduced.value=p.reduced?1:0;['uA','uB','uC'].forEach((key,i)=>{const g=p.galaxies[i%p.galaxies.length];bu[key].value.set(palettes[g?.palette??0].colors[1])});renderer.autoClear=false;renderer.render(blastScene,blastCamera);renderer.autoClear=true;}
   frameTotal+=delta;frames++;if(frames===180){if(frameTotal/frames>.027&&renderer.getPixelRatio()>1){renderer.setPixelRatio(1);resize();groups.forEach(x=>x.points.material.uniforms.uPixel.value=1)}frames=0;frameTotal=0}
  }animation=requestAnimationFrame(frame);
  function down(e:PointerEvent){
   const p=current.current;if(p.mergeAt!==null||p.paused||e.button!==0)return;
   const rect=renderer.domElement.getBoundingClientRect(),x=(e.clientX-rect.left-width/2)/width/.75,y=-(e.clientY-rect.top-height/2)/height/.75;
   const candidates=p.galaxies.filter(g=>!p.editableId||(g.ownerId??g.id)===p.editableId);
   const nearest=candidates.reduce<Galaxy|undefined>((best,g)=>!best||Math.hypot(g.x-x,g.y-y)<Math.hypot(best.x-x,best.y-y)?g:best,undefined);
   const g=nearest&&Math.hypot(nearest.x-x,nearest.y-y)<.16?nearest:candidates.find(g=>g.id===p.selected);if(!g)return;
   p.onSelect(g.id);glide=null;pull={id:g.id,startX:e.clientX,startY:e.clientY,originX:g.x,originY:g.y,dx:0,dy:0};renderer.domElement.setPointerCapture(e.pointerId);
  }
  function move(e:PointerEvent){if(!pull)return;
   let dx=(e.clientX-pull.startX)/width/.75,dy=-(e.clientY-pull.startY)/height/.75;const length=Math.hypot(dx,dy);if(length>.28){dx*=.28/length;dy*=.28/length}pull.dx=dx;pull.dy=dy;
   const v=launchVelocity(dx,dy),x=pull.originX+dx,y=pull.originY+dy;
   aim.geometry.dispose();aim.geometry=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x*viewW*.75,y*viewH*.75,1),new THREE.Vector3((x+v.vx*.5)*viewW*.75,(y+v.vy*.5)*viewH*.75,1)]);aim.computeLineDistances();aim.visible=true;
   powerLabel.hidden=false;powerLabel.textContent=`${Math.round(v.power*100)}% POWER · RELEASE TO FIRE`;powerLabel.style.left=`${Math.min(width-240,Math.max(20,e.clientX+20))}px`;powerLabel.style.top=`${Math.max(90,e.clientY-50)}px`;
  }
  function up(e:PointerEvent){if(!pull)return;const shot=pull;pull=null;aim.visible=false;powerLabel.hidden=true;
   if(e.type==='pointerup'&&Math.hypot(shot.dx,shot.dy)>.012){const v=launchVelocity(shot.dx,shot.dy);glide={id:shot.id,vx:v.vx,vy:v.vy,x:shot.originX+shot.dx,y:shot.originY+shot.dy,age:0,rotation:0};}
  }
  function wheel(e:WheelEvent){e.preventDefault();const p=current.current,g=p.galaxies.find(g=>g.id===p.selected);if(g&&p.mergeAt===null)p.onChange({...g,size:Math.max(.5,Math.min(1.7,g.size-e.deltaY*.001))})}
  const canvas=renderer.domElement;canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);canvas.addEventListener('wheel',wheel,{passive:false});
  function contextLost(e:Event){e.preventDefault();current.current.onError('Graphics paused. Reload to restore your universe.')}canvas.addEventListener('webglcontextlost',contextLost);
  return()=>{cancelAnimationFrame(animation);observer.disconnect();canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointermove',move);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('pointercancel',up);canvas.removeEventListener('wheel',wheel);canvas.removeEventListener('webglcontextlost',contextLost);groups.forEach(x=>{x.points.geometry.dispose();x.points.material.dispose();x.halo.material.dispose();x.field.geometry.dispose();x.field.material.dispose()});starGeometry.dispose();stars.material.dispose();ring.geometry.dispose();ring.material.dispose();flash.material.dispose();blast.geometry.dispose();blastMaterial.dispose();glow.dispose();aim.geometry.dispose();aim.material.dispose();powerLabel.remove();renderer.dispose();canvas.remove()};
 },[]);
 return <div className="universe" ref={host}/>;
}
