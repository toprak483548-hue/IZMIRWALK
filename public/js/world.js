import * as THREE from 'three';
import {cross} from './geo.js';
import {landmarks} from './landmarks.js';
const C=70,lam=o=>new THREE.MeshLambertMaterial({side:2,...o});
function facade(base,trim,arch){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  g.fillStyle=base;g.fillRect(0,0,128,128);
  for(const x of [14,78]){g.fillStyle='#eee6d5';g.fillRect(x-4,24,44,76);g.fillStyle='#34495a';g.fillRect(x,28,36,68);g.fillStyle=trim;g.fillRect(x-4,20,44,7);g.fillRect(x+17,28,2,68);if(arch){g.fillStyle=base;g.fillRect(x-4,20,44,26);g.fillStyle='#34495a';g.beginPath();g.arc(x+18,46,18,Math.PI,0);g.fill();g.strokeStyle=trim;g.lineWidth=4;g.stroke();}}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t;
}
export function createWorld(scene,map,nav){
  const walls=[['#d8b48a','#7a3b2e'],['#e8dcc0','#2f5d50'],['#c9d0cc','#35506b'],['#c97f5f','#e8dcc0']].map(a=>lam({map:facade(...a)}));
  const white=lam({color:'#e9e1cf'}),tile=lam({color:'#2e7f86'}),roof=lam({color:'#9c5a45'}),asphalt=lam({color:'#55565a'}),paving=lam({color:'#b7aa95'}),iron=lam({color:'#252a2c'});
  const chunks=new Map();
  const chunk=pts=>{const k=Math.floor(pts[0][0]/C)+','+Math.floor(pts[0][1]/C);if(!chunks.has(k))chunks.set(k,{b:[],r:[],a:[],t:[],l:[],x0:1e9,z0:1e9,x1:-1e9,z1:-1e9});
    const c=chunks.get(k);for(const [x,z] of pts){c.x0=Math.min(c.x0,x);c.x1=Math.max(c.x1,x);c.z0=Math.min(c.z0,z);c.z1=Math.max(c.z1,z);}return c;};
  map.areas.forEach(a=>chunk(a.p).a.push(a));map.trees.forEach(p=>chunk([p]).t.push(p));map.lamps.forEach(p=>chunk([p]).l.push(p));
  for(const r of map.roads)for(let i=1;i<r.p.length;i++){const s=[r.p[i-1],r.p[i]];chunk(s).r.push([...s,r]);}
  const mosque=lam({color:'#bda682'}),han=lam({map:facade('#a98f6c','#6d5740',true)});
  map.buildings.forEach((b,i)=>{if(b.k==='clock')return;chunk(b.p).b.push(b);
    b.wall={h:b.h||(b.k==='han'?8:b.k==='mosque'?6:6+(i*7%4)*1.6),m:b.k==='han'?han:b.k==='mosque'?mosque:walls[i%4]};});
  const trunk=new THREE.CylinderGeometry(.15,.22,3,6),crown=new THREE.IcosahedronGeometry(1.8,0),pole=new THREE.CylinderGeometry(.06,.1,4,6),bulb=new THREE.SphereGeometry(.22,8,6);
  const wood=lam({color:'#6b4a32'}),leaf=lam({color:'#4f7a3a'}),glow=lam({color:'#ffedb0'});
  const inst=(g,geo,mat,list,y)=>{if(!list.length)return;const m=new THREE.InstancedMesh(geo,mat,list.length),o=new THREE.Matrix4();
    list.forEach((p,i)=>m.setMatrixAt(i,o.makeTranslation(p[0],y,p[1])));m.computeBoundingSphere();m.castShadow=true;g.add(m);};
  function build(c){
    const g=new THREE.Group(),buf=new Map();
    const put=(m,pos,uv)=>{if(!buf.has(m))buf.set(m,[[],[]]);const e=buf.get(m);e[0].push(...pos);e[1].push(...uv||new Array(pos.length/3*2).fill(0));};
    const tri=(m,y,...p)=>put(m,p.flatMap(q=>[q[0],y,q[1]]));
    const flat=(o,y,m)=>{if(o.p.length<4)return;const r=[o.p,...o.holes||[]].map(q=>q.slice(0,-1)),all=r.flat(),v=r.map(q=>q.map(p=>new THREE.Vector2(...p)));
      for(const f of THREE.ShapeUtils.triangulateShape(v[0],v.slice(1)))tri(m,y,...f.map(i=>all[i]));};
    for(const b of c.b){const {h,m}=b.wall,parts=b.parts;
      for(const [a,d,y] of parts){const u=Math.hypot(d[0]-a[0],d[1]-a[1])/5,v=y/3.2,w=h/3.2;
        put(m,[a[0],y,a[1],d[0],y,d[1],d[0],h,d[1],a[0],y,a[1],d[0],h,d[1],a[0],h,a[1]],[0,v,u,v,u,w,0,v,u,w,0,w]);}
      flat(b,h,b.k==='mosque'?white:roof);}
    c.a.forEach(a=>flat(a,.02,paving));
    for(const [a,b,r] of c.r){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,w=r.w/2;
      const strip=(o,e,y,m)=>{const q=(p,s)=>[p[0]-dz/l*s,p[1]+dx/l*s],A=q(a,o),D=q(b,e);tri(m,y,A,q(b,o),D);tri(m,y,A,D,q(a,e));};
      strip(-w,w,r.foot?.05:.04,r.foot?paving:asphalt);
      for(const p of [a,b]){const q=i=>[p[0]+Math.cos(i*Math.PI/3)*w,p[1]+Math.sin(i*Math.PI/3)*w];for(let i=0;i<6;i++)tri(r.foot?paving:asphalt,r.foot?.049:.039,p,q(i),q(i+1));}
      if(!r.foot){strip(w,w+1.5,.03,paving);strip(-w-1.5,-w,.03,paving);}}
    for(const [m,[pos,uv]] of buf){const q=new THREE.BufferGeometry();
      q.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));q.computeVertexNormals();
      const o=new THREE.Mesh(q,m);o.receiveShadow=true;o.castShadow=m!==asphalt&&m!==paving;g.add(o);}
    inst(g,trunk,wood,c.t,1.5);inst(g,crown,leaf,c.t,4);inst(g,pole,iron,c.l,2);inst(g,bulb,glow,c.l,4);
    return g;
  }
  landmarks(scene,map,nav,{white,tile,iron,lam});
  // Sınırı geçen yollara görünür bariyer
  const [lo,hi]=map.bounds,sides=[[lo,[hi[0],lo[1]],0,-.5],[[hi[0],lo[1]],hi,.5,0],[hi,[lo[0],hi[1]],0,.5],[[lo[0],hi[1]],lo,-.5,0]],bars=[];
  for(const r of map.roads)for(let i=1;i<r.p.length;i++)for(const [a,b,ox,oz] of sides){const t=cross(a,b,r.p[i-1],r.p[i]);
    if(t!==null)bars.push([a[0]+(b[0]-a[0])*t+ox,a[1]+(b[1]-a[1])*t+oz,ox?Math.PI/2:0,r.w+1]);}
  if(bars.length){const m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.9,.15),lam({color:'#c4472f'}),bars.length),o=new THREE.Object3D();
    bars.forEach(([x,z,ry,w],i)=>{o.position.set(x,.45,z);o.rotation.y=ry;o.scale.set(w,1,1);o.updateMatrix();m.setMatrixAt(i,o.matrix);});
    m.computeBoundingSphere();scene.add(m);}
  const load=c=>{c.g=build(c);scene.add(c.g);};
  return {update(x,z,all){
    let best=null,bd=210,changed=!!all;
    for(const c of chunks.values()){const d=Math.hypot(Math.max(c.x0-x,0,x-c.x1),Math.max(c.z0-z,0,z-c.z1));
      if(!c.g&&d<210){if(all)load(c);else if(d<bd){best=c;bd=d;}}
      else if(c.g&&d>260){scene.remove(c.g);c.g.traverse(o=>{if(o.isInstancedMesh)o.dispose();else o.geometry?.dispose();});c.g=null;changed=true;}}
    if(best){load(best);changed=true;}
    return changed;
  }};
}
