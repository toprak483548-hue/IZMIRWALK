import * as THREE from 'three';
export function createPlayer(camera,canvas,nav,start,face,scene){
  const pos=new THREE.Vector2(...start),vel=new THREE.Vector2(),keys={},stick={x:0,y:0};
  let yaw=Math.atan2(start[0]-face[0],start[1]-face[1]),pitch=.08,phase=0,amp=0,sid=null,lid=null,lx=0,ly=0,run=false,speed=0;
  const btn=document.getElementById('run');btn.onclick=()=>{run=!run;btn.classList.toggle('on',run);};
  const look=(dx,dy,s)=>{yaw-=dx*s;pitch=THREE.MathUtils.clamp(pitch-dy*s,-1.3,1.3);};
  addEventListener('keydown',e=>keys[e.code]=true);addEventListener('keyup',e=>keys[e.code]=false);
  addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
  addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas)look(e.movementX,e.movementY,.0022);});
  canvas.addEventListener('click',e=>{if(e.pointerType!=='touch')canvas.requestPointerLock?.();});
  const el=document.getElementById('stick'),knob=el.firstChild;
  const move=e=>{const r=el.getBoundingClientRect(),R=r.width*.38,x=(e.clientX-r.left-r.width/2)/R,y=(e.clientY-r.top-r.height/2)/R,l=Math.max(1,Math.hypot(x,y));stick.x=x/l;stick.y=y/l;knob.style.transform=`translate(${stick.x*R*.8}px,${stick.y*R*.8}px)`;};
  el.onpointerdown=e=>{sid=e.pointerId;el.setPointerCapture(sid);move(e);};
  el.onpointermove=e=>{if(e.pointerId===sid)move(e);};
  el.onpointerup=el.onpointercancel=()=>{sid=null;stick.x=stick.y=0;knob.style.transform='';};
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&e.clientX>innerWidth/2&&lid===null){lid=e.pointerId;lx=e.clientX;ly=e.clientY;}});
  addEventListener('pointermove',e=>{if(e.pointerId===lid){look(e.clientX-lx,e.clientY-ly,.005);lx=e.clientX;ly=e.clientY;}});
  const end=e=>{if(e.pointerId===lid)lid=null;};addEventListener('pointerup',end);addEventListener('pointercancel',end);
  const skin=new THREE.MeshLambertMaterial({color:'#c68e6d'}),shirt=new THREE.MeshLambertMaterial({color:'#2d4654'});
  const cap=(g,m,r,l,x,y,z)=>{const o=new THREE.Mesh(new THREE.CapsuleGeometry(r,l,4,8),m);o.position.set(x,y,z);o.rotation.x=Math.PI/2;g.add(o);return o;};
  const arms=[-1,1].map(s=>{const g=new THREE.Group();
    cap(g,shirt,.06,.22,0,0,.05);cap(g,skin,.042,.22,0,0,-.22);cap(g,skin,.035,.05,0,0,-.41).scale.x=1.4;
    for(let i=0;i<4;i++)cap(g,skin,.011,.07,(i-1.5)*.026,-.008,-.49);
    cap(g,skin,.014,.05,-s*.06,0,-.44);
    g.position.set(s*.3,-.38,-.35);camera.add(g);return [g,s];});
  // Aşağı bakınca görünen bacaklar ve ayaklar
  const pants=new THREE.MeshLambertMaterial({color:'#2b3040'}),shoe=new THREE.MeshLambertMaterial({color:'#3a261b'}),body=new THREE.Group();
  const legs=[-1,1].map(s=>{const hip=new THREE.Group(),knee=new THREE.Group();hip.position.set(s*.13,.95,.12);knee.position.y=-.45;
    const part=(g,geo,m,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(0,y,z);o.castShadow=true;g.add(o);};
    part(hip,new THREE.CapsuleGeometry(.085,.32,4,8),pants,-.22,0);part(knee,new THREE.CapsuleGeometry(.068,.32,4,8),pants,-.21,0);part(knee,new THREE.BoxGeometry(.13,.09,.28),shoe,-.45,-.07);
    hip.add(knee);body.add(hip);return [hip,knee,s];});
  scene.add(body);
  return {pos,get yaw(){return yaw;},get phase(){return phase;},get speed(){return speed;},get run(){return run||!!keys.ShiftLeft;},update(dt){
    const f=(keys.KeyW?1:0)-(keys.KeyS?1:0)-stick.y,r=(keys.KeyD?1:0)-(keys.KeyA?1:0)+stick.x;
    const sp=(run||keys.ShiftLeft?3.2:1.45)/Math.max(1,Math.hypot(f,r)),s=Math.sin(yaw),c=Math.cos(yaw),k=1-Math.exp(-dt*7);
    vel.x+=((-s*f+c*r)*sp-vel.x)*k;vel.y+=((-c*f-s*r)*sp-vel.y)*k;
    const ox=pos.x,oz=pos.y;
    nav.step(pos,vel.x*dt,vel.y*dt);
    const v=Math.min(3,Math.hypot(pos.x-ox,pos.y-oz)/dt);speed=v;amp+=(v/1.5-amp)*k;const fast=THREE.MathUtils.clamp(amp-1,0,1);phase+=v*dt*(4.2-1.5*fast);
    camera.position.set(pos.x,1.68+Math.sin(phase*2)*(.022*Math.min(amp,1)+.02*fast),pos.y);camera.rotation.set(pitch,yaw,0,'YXZ');body.position.set(pos.x,0,pos.y);body.rotation.y=yaw;
    for(const [hip,knee,side] of legs){const w=Math.sin(phase)*side;hip.rotation.x=w*(.38+.3*fast)*Math.min(amp,1);knee.rotation.x=-Math.max(0,Math.cos(phase)*side)*(.6+.6*fast)*Math.min(amp,1);}
    for(const [a,side] of arms){const w=Math.sin(phase)*side*amp;a.position.z=-.35+w*.09;a.position.y=-.38+Math.abs(w)*.025;a.rotation.x=w*.12+fast*.35;a.position.y+=fast*.07;}
  }};
}
