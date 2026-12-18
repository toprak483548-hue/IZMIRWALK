import * as THREE from 'three';
import {cross,inside,rings} from './geo.js';
import {landmarks} from './landmarks.js';
const C=70,lam=o=>new THREE.MeshLambertMaterial({side:2,...o});
function tiles(base,line,w,h){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,64,64);g.strokeStyle=line;g.lineWidth=2;
  for(let y=0,r=0;y<64;y+=h,r++)for(let x=-(r%2)*w/2;x<64;x+=w)g.strokeRect(x,y,w,h);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t;}
function shopfront(base,trim){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,128,128);
  g.fillStyle='#26343b';g.fillRect(8,36,72,84);g.fillRect(90,36,30,92);g.fillStyle=trim;g.fillRect(4,16,120,18);g.fillRect(43,36,4,84);
  g.fillStyle='#d9b877';for(let x=14;x<74;x+=16)g.fillRect(x,88,10,22);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t;}
function facade(base,trim,arch){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  g.fillStyle=base;g.fillRect(0,0,128,128);
  for(const x of [14,78]){g.fillStyle='#eee6d5';g.fillRect(x-4,24,44,76);g.fillStyle='#34495a';g.fillRect(x,28,36,68);g.fillStyle=trim;g.fillRect(x-4,20,44,7);g.fillRect(x+17,28,2,68);if(arch){g.fillStyle=base;g.fillRect(x-4,20,44,26);g.fillStyle='#34495a';g.beginPath();g.arc(x+18,46,18,Math.PI,0);g.fill();g.strokeStyle=trim;g.lineWidth=4;g.stroke();}}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;return t;
}
export function createWorld(scene,map,nav){
  const walls=[['#d8b48a','#7a3b2e'],['#e8dcc0','#2f5d50'],['#c9d0cc','#35506b'],['#c97f5f','#e8dcc0'],['#e6c98f','#6b3f2a'],['#b9c4a8','#f2ead8'],['#efe6da','#8a2f2a'],['#c9a08a','#3f5a4a']].map(a=>lam({map:facade(...a)}));
  const white=lam({color:'#e9e1cf'}),tile=lam({color:'#2e7f86'}),roof=lam({color:'#9c5a45'}),asphalt=lam({color:'#55565a'}),paving=lam({color:'#b7aa95'}),iron=lam({color:'#252a2c'});
  const shops=[['#cbb594','#7a3b2e'],['#ddd3bd','#1f5c63'],['#b99d80','#2f4d33']].map(a=>lam({map:shopfront(...a)}));
  roof.map=tiles('#c9785c','#8d4a37',10,8);roof.color.set('#ffffff');paving.map=tiles('#cfc4b0','#978b78',22,16);paving.color.set('#ffffff');
  const box=new THREE.BoxGeometry(1,1,1),trimM=lam({color:'#e6dcc8'}),rail=lam({color:'#33383b'}),awn=['#a8412f','#2f6a6d','#c08a2d'].map(color=>lam({color}));
  const chunks=new Map();
  const chunk=pts=>{const k=Math.floor(pts[0][0]/C)+','+Math.floor(pts[0][1]/C);if(!chunks.has(k))chunks.set(k,{b:[],r:[],a:[],t:[],l:[],x:[],s:[],x0:1e9,z0:1e9,x1:-1e9,z1:-1e9});
    const c=chunks.get(k);for(const [x,z] of pts){c.x0=Math.min(c.x0,x);c.x1=Math.max(c.x1,x);c.z0=Math.min(c.z0,z);c.z1=Math.max(c.z1,z);}return c;};
  map.areas.forEach(a=>chunk(a.p).a.push(a));map.trees.forEach(p=>chunk([p]).t.push(p));map.lamps.forEach(p=>chunk([p]).l.push(p));
  for(const r of map.roads)for(let i=1;i<r.p.length;i++){const s=[r.p[i-1],r.p[i]];chunk(s).r.push([...s,r]);}
  const grass=lam({color:'#6f8f4a'}),paint=lam({color:'#eeeae0'}),timber=lam({color:'#8a5a34'}),metal=lam({color:'#2c3133'});
  const extra=(x,z,m,t)=>chunk([[x,z]]).x.push([m,t]);
  // Yaya geçitleri: konum OSM'den, yalnız araç yollarında
  const cw=new Set((map.crossings||[]).map(p=>p.join()));
  for(const r of map.roads)if(!r.foot)r.p.forEach((p,i)=>{if(!cw.delete(p.join()))return;const q=r.p[i+1]||r.p[i-1];if(!q)return;
    const l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,dx=(q[0]-p[0])/l,dz=(q[1]-p[1])/l;
    for(let s=-r.w/2+.5;s<=r.w/2-.4;s+=.9)extra(p[0],p[1],paint,[p[0]-dz*s,.06,p[1]+dx*s,Math.atan2(-dz,dx),3,.02,.45]);});
  // Banklar: konum OSM'den, yön bilinmiyor
  for(const [x,z] of map.benches||[]){extra(x,z,timber,[x,.45,z,0,1.6,.08,.45]);extra(x,z,timber,[x,.8,z+.22,0,1.6,.35,.06]);
    for(const o of [-.65,.65])extra(x,z,metal,[x+o,.22,z,0,.08,.44,.4]);nav.solid([x-.8,z],[x+.8,z]);}
  const blue=lam({color:'#2f5f8f'}),shapes={signal:[[1.5,.1,3,.1,metal],[3.2,.25,.7,.25,metal]],stop:[[1.2,.08,2.4,.08,metal],[2.5,.6,.4,.06,blue]],
    bin:[[.45,.45,.9,.45,metal]],bollard:[[.45,.16,.9,.16,metal]],ad:[[1.4,1.2,1.8,.12,paint]],sign:[[1.1,.07,2.2,.07,metal],[2.3,.55,.55,.05,paint]]};
  for(const [k,x,z] of map.items||[])for(const [y,sx,sy,sz,m] of shapes[k])extra(x,z,m,[x,y,z,0,sx,sy,sz]);
  if(map.sea){const v=[];for(const [j,a,b] of map.sea.runs){const z=map.sea.z0+j*6;v.push(a,.015,z,b,.015,z,b,.015,z+6,a,.015,z,b,.015,z+6,a,.015,z+6);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.computeVertexNormals();scene.add(new THREE.Mesh(g,lam({color:'#2e6f95'})));}
  const signGeo=new THREE.PlaneGeometry(2.2,.42);for(const s of map.shops||[])chunk([[s[1],s[2]]]).s.push(s);
  const mosque=lam({color:'#bda682'}),han=lam({map:facade('#a98f6c','#6d5740',true)});
  map.buildings.forEach((b,i)=>{if(b.k==='clock')return;chunk(b.p).b.push(b);
    const tint=b.c&&!b.k&&lam({map:walls[1].map,color:b.c});b.wall={h:b.h||(b.k==='han'?8:b.k==='mosque'?6:6+(i*7%4)*1.6),m:b.k==='han'?han:b.k==='mosque'?mosque:tint||walls[i%8]};});
  const trunk=new THREE.CylinderGeometry(.15,.22,3,6),crown=new THREE.IcosahedronGeometry(1.8,0),pole=new THREE.CylinderGeometry(.06,.1,4,6),bulb=new THREE.SphereGeometry(.22,8,6);
  const wood=lam({color:'#6b4a32'}),leaf=lam({color:'#4f7a3a'}),glow=lam({color:'#ffedb0'});
  const inst=(g,geo,mat,list,y)=>{if(!list.length)return;const m=new THREE.InstancedMesh(geo,mat,list.length),o=new THREE.Matrix4();
    const k=new THREE.Vector3();list.forEach((p,i)=>{o.makeTranslation(p[0],y,p[1]);if(geo===crown)o.scale(k.setScalar(.75+Math.abs(Math.sin(p[0]*7+p[1]*13))*.5));m.setMatrixAt(i,o);});m.computeBoundingSphere();m.castShadow=true;g.add(m);};
  function build(c){
    const g=new THREE.Group(),buf=new Map(),details=new Map(),o=new THREE.Object3D();
    const deco=(m,t)=>{if(!details.has(m))details.set(m,[]);details.get(m).push(t);};
    const put=(m,pos,uv)=>{if(!buf.has(m))buf.set(m,[[],[]]);const e=buf.get(m);e[0].push(...pos);e[1].push(...uv||pos.flatMap((v,i)=>i%3===0?[v/2,pos[i+2]/2]:[]));};
    const tri=(m,y,...p)=>put(m,p.flatMap(q=>[q[0],y,q[1]]));
    const flat=(o,y,m)=>{if(o.p.length<4)return;const r=[o.p,...o.holes||[]].map(q=>q.slice(0,-1)),all=r.flat(),v=r.map(q=>q.map(p=>new THREE.Vector2(...p)));
      for(const f of THREE.ShapeUtils.triangulateShape(v[0],v.slice(1)))tri(m,y,...f.map(i=>all[i]));};
    for(const b of c.b){const {h,m}=b.wall,parts=b.parts;
      for(const [a,d,y] of parts){const u=Math.hypot(d[0]-a[0],d[1]-a[1])/5,v=y/3.2,w=h/3.2;
        const quad=(mm,y0,y1,v0,v1)=>put(mm,[a[0],y0,a[1],d[0],y0,d[1],d[0],y1,d[1],a[0],y0,a[1],d[0],y1,d[1],a[0],y1,a[1]],[0,v0,u,v0,u,v1,0,v0,u,v1,0,v1]);
        const n=b.p.length+Math.round(Math.abs(b.p[0][0])),shop=!y&&!b.k&&h>3.4;
        if(shop){quad(shops[n%3],0,3.2,0,1);quad(m,3.2,h,1,w);}else quad(m,y,h,v,w);
        const dx=d[0]-a[0],dz=d[1]-a[1],len=Math.hypot(dx,dz),ry=Math.atan2(-dz,dx),mx=(a[0]+d[0])/2,mz=(a[1]+d[1])/2;
        deco(trimM,[mx,h+.15,mz,ry,len,.3,.35]);
        if(shop&&len>2){deco(awn[n%3],[mx,2.85,mz,ry,len*.85,.08,1]);
          if(n%2&&h>6)for(let s=2;s<len-1;s+=5){const x=a[0]+dx*s/len,z=a[1]+dz*s/len;deco(trimM,[x,3.5,z,ry,1.8,.12,1.1]);for(const o of [-.52,.52])deco(rail,[x+Math.sin(ry)*o,4.05,z+Math.cos(ry)*o,ry,1.8,.9,.05]);}}}
      flat(b,h,b.k==='mosque'?white:roof);}
    c.a.forEach(a=>flat(a,a.green?.025:.02,a.green?grass:paving));c.x.forEach(([m,t])=>deco(m,t));
    for(const [a,b,r] of c.r){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1,w=r.w/2;
      const strip=(o,e,y,m)=>{const q=(p,s)=>[p[0]-dz/l*s,p[1]+dx/l*s],A=q(a,o),D=q(b,e);tri(m,y,A,q(b,o),D);tri(m,y,A,D,q(a,e));};
      strip(-w,w,r.foot?.05:.04,r.foot?paving:asphalt);
      for(const p of [a,b]){const q=i=>[p[0]+Math.cos(i*Math.PI/3)*w,p[1]+Math.sin(i*Math.PI/3)*w];for(let i=0;i<6;i++)tri(r.foot?paving:asphalt,r.foot?.049:.039,p,q(i),q(i+1));}
      if(!r.foot){strip(w,w+1.5,.03,paving);strip(-w-1.5,-w,.03,paving);}}
    for(const [m,[pos,uv]] of buf){const q=new THREE.BufferGeometry();
      q.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));q.computeVertexNormals();
      const o=new THREE.Mesh(q,m);o.receiveShadow=true;o.castShadow=m!==asphalt&&m!==paving;g.add(o);}
    c.detail=new THREE.Group();g.add(c.detail);
    for(const [m,list] of details){const im=new THREE.InstancedMesh(box,m,list.length);
      list.forEach(([x,y,z,ry,sx,sy,sz],i)=>{o.position.set(x,y,z);o.rotation.y=ry;o.scale.set(sx,sy,sz);o.updateMatrix();im.setMatrixAt(i,o.matrix);});im.computeBoundingSphere();c.detail.add(im);}
    for(const [name,x,z] of c.s){let best=4,at=null;
      for(const b of map.buildings){if(Math.abs(b.p[0][0]-x)>60||Math.abs(b.p[0][1]-z)>60)continue;
        for(const [a,d,y,ri] of b.parts){if(y||ri)continue;const dx=d[0]-a[0],dz=d[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),px=a[0]+dx*t,pz=a[1]+dz*t,m=Math.hypot(x-px,z-pz);
          if(m<best){best=m;let nx=dz,nz=-dx;if(inside((a[0]+d[0])/2+nx*.01,(a[1]+d[1])/2+nz*.01,rings(b))){nx=-nx;nz=-nz;}const l=Math.hypot(nx,nz)||1;at=[px+nx/l*.2,pz+nz/l*.2,Math.atan2(nx,nz)];}}}
      if(!at)continue;const cv=document.createElement('canvas');cv.width=256;cv.height=48;const q=cv.getContext('2d');q.fillStyle='#23343b';q.fillRect(0,0,256,48);q.fillStyle='#fff';q.font='bold 24px sans-serif';q.textAlign='center';q.fillText(name,128,32,248);
      const s=new THREE.Mesh(signGeo,new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv)}));s.position.set(at[0],2.75,at[1]);s.rotation.y=at[2];s.userData.sign=true;c.detail.add(s);}
    inst(g,trunk,wood,c.t,1.5);inst(g,crown,leaf,c.t,4);inst(g,pole,iron,c.l,2);inst(g,bulb,glow,c.l,4);
    return g;
  }
  landmarks(scene,map,nav,{white,tile,iron,lam});
  // Sınırı geçen yollara görünür bariyer
  const [lo,hi]=map.bounds,sides=[[lo,[hi[0],lo[1]],0,-.5],[[hi[0],lo[1]],hi,.5,0],[hi,[lo[0],hi[1]],0,.5],[[lo[0],hi[1]],lo,-.5,0]],bars=[];
  const edges=map.area?map.area.slice(1).map((b,i)=>[map.area[i],b,0,0,Math.atan2(b[1]-map.area[i][1],map.area[i][0]-b[0])]):sides;
  for(const r of map.roads)for(let i=1;i<r.p.length;i++)for(const [a,b,ox,oz,ea] of edges){const t=cross(a,b,r.p[i-1],r.p[i]);
    if(t!==null)bars.push([a[0]+(b[0]-a[0])*t+ox,a[1]+(b[1]-a[1])*t+oz,ea??(ox?Math.PI/2:0),r.w+1]);}
  if(bars.length){const m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.9,.15),lam({color:'#c4472f'}),bars.length),o=new THREE.Object3D();
    bars.forEach(([x,z,ry,w],i)=>{o.position.set(x,.45,z);o.rotation.y=ry;o.scale.set(w,1,1);o.updateMatrix();m.setMatrixAt(i,o.matrix);});
    m.computeBoundingSphere();scene.add(m);}
  const load=c=>{c.g=build(c);scene.add(c.g);};
  return {update(x,z,all){
    let best=null,bd=210,changed=!!all;
    for(const c of chunks.values()){const d=Math.hypot(Math.max(c.x0-x,0,x-c.x1),Math.max(c.z0-z,0,z-c.z1));
      if(!c.g&&d<210){if(all)load(c);else if(d<bd){best=c;bd=d;}}
      else if(c.g&&d>260){scene.remove(c.g);c.g.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.userData.sign){o.material.map.dispose();o.material.dispose();}else o.geometry?.dispose();});c.g=null;changed=true;}}
    for(const c of chunks.values())if(c.g)c.detail.visible=Math.hypot(Math.max(c.x0-x,0,x-c.x1),Math.max(c.z0-z,0,z-c.z1))<90;
    if(best){load(best);changed=true;}
    return changed;
  }};
}
