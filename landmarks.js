import * as THREE from 'three';
import {inside,rings} from './geo.js';
// Yaklaşık (temsili) modeller; konum ve ayak izi OSM'den
export function landmarks(scene,map,nav,{white,tile,iron,lam}){
  const dark=lam({color:'#2b3438'}),lead=lam({color:'#7d8790'}),sand=lam({color:'#c8ad84'});
  const add=(g,m,x,y,z,ry=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=true;scene.add(o);return o;};
  const cyl=(t,b,h,n=8)=>new THREE.CylinderGeometry(t,b,h,n,1,false,Math.PI/8),dome=r=>new THREE.SphereGeometry(r,14,7,0,Math.PI*2,0,Math.PI/2);
  const [cx,cz]=map.marks.find(m=>m.k==='clock')?.p||[0,0];
  const gold=lam({color:'#b59a55'}),V=(x,y)=>new THREE.Vector2(x,y);
  const prism=(h,c,d)=>{const s=new THREE.Shape(),k=h-c;[[k,h],[-k,h],[-h,k],[-h,-k],[-k,-h],[k,-h],[h,-k],[h,k]].forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));
    const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.rotateX(-Math.PI/2);return g;};
  // Kemer biçimi: at nalı (horse) ya da sivri
  const trace=(s,r,base,spring,horse)=>{const e=horse?.81*r:r;s.moveTo(-e,base);s.lineTo(e,base);
    if(horse){s.lineTo(e,spring-.59*r);s.absarc(0,spring,r,-.2*Math.PI,1.2*Math.PI,false);}
    else{s.lineTo(r,spring);s.quadraticCurveTo(r,spring+r*.9,0,spring+r*1.35);s.quadraticCurveTo(-r,spring+r*.9,-r,spring);}
    s.lineTo(-e,base);return s;};
  const ex=(s,d)=>new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:6});
  const panel=(w,h,r,spring,horse,base=.1)=>{const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(w/2,h);s.lineTo(-w/2,h);s.lineTo(-w/2,0);s.holes.push(trace(new THREE.Path(),r,base,spring,horse));return ex(s,.22);};
  const lathe=(p,n=14)=>new THREE.LatheGeometry(p.map(q=>V(...q)),n);
  const onion=r=>lathe([[r*.92,0],[r*1.05,r*.3],[r*.95,r*.65],[r*.6,r*.98],[r*.2,r*1.18],[0,r*1.3]]);
  const around=(x,z,dist,y,g,m,n=4)=>{for(let i=0;i<n;i++){const a=i*2*Math.PI/n;add(g,m,x+Math.sin(a)*dist,y,z+Math.cos(a)*dist,a);}};
  const alem=(x,y,z)=>{add(cyl(.04,.06,1),gold,x,y+.5,z);for(const [r,h] of [[.18,.25],[.12,.65],[.08,.95]])add(new THREE.SphereGeometry(r,8,6),gold,x,y+h,z);};
  // Saat Kulesi: 4 basamak, sekizgen 4 kat, 4 sebil, yaklaşık 25 m
  for(let i=0;i<4;i++)add(cyl(6.2-i*.3,6.2-i*.3,.22),white,cx,.11+i*.22,cz);
  add(prism(2.1,.7,6.2),sand,cx,.88,cz);
  around(cx,cz,2.12,.9,new THREE.ShapeGeometry(trace(new THREE.Shape(),1,.1,3.4,true),6),dark);
  around(cx,cz,2.1,.88,panel(2.8,6.2,1,3.4,true),white);
  add(prism(2.45,.85,.35),white,cx,7.08,cz);
  const col=cyl(.1,.12,2),sub=panel(1.6,1.5,.55,.65,true),bowl=lathe([[.1,0],[.18,.45],[.42,.65],[.36,.7]],10);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4,x=cx+Math.sin(a)*4,z=cz+Math.cos(a)*4;
    for(const [u,v] of [[1,1],[1,-1],[-1,1],[-1,-1]])add(col,white,x+u*.72,1.88,z+v*.72);
    around(x,z,.62,2.88,sub,white);add(prism(.95,.3,.2),white,x,4.38,z);add(onion(.85),lead,x,4.58,z);alem(x,5.6,z);
    for(const t of [-1.57,0,1.57])add(bowl,white,x+Math.sin(a+t)*1.05,.88,z+Math.cos(a+t)*1.05);}
  add(prism(1.35,.5,4.6),sand,cx,7.43,cz);
  around(cx,cz,1.62,7.43,panel(2,4,.72,2.4,true),white);
  for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;add(cyl(.11,.13,2.4),white,cx+Math.sin(a)*2,8.63,cz+Math.cos(a)*2);}
  add(prism(2,.8,.35),white,cx,12,cz);
  for(let i=0;i<16;i++){const a=i*Math.PI/8;add(new THREE.ConeGeometry(.16,.4,6),white,cx+Math.sin(a)*1.9,12.55,cz+Math.cos(a)*1.9);}
  const cv=document.createElement('canvas');cv.width=cv.height=64;const g=cv.getContext('2d');g.fillStyle='#cdb38a';g.fillRect(0,0,64,64);g.strokeStyle='#8d7350';g.lineWidth=3;g.beginPath();[[32,2],[62,32],[32,62],[2,32],[32,2]].forEach(p=>g.lineTo(...p));g.stroke();
  const tex=new THREE.CanvasTexture(cv);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.colorSpace=THREE.SRGBColorSpace;tex.repeat.set(1.4,1.4);
  add(prism(1.2,.4,6.2),lam({map:tex}),cx,12.35,cz);
  around(cx,cz,1.2,13,panel(1.2,2.2,.4,1.4,true),white);
  [1.3,1.45,1.6].forEach((h,i)=>add(prism(h,h*.35,.22),white,cx,18.55+i*.22,cz));
  add(prism(1.4,.45,2.4),sand,cx,19.21,cz);
  around(cx,cz,1.42,20.4,new THREE.CircleGeometry(.375,20),white);around(cx,cz,1.44,20.4,new THREE.TorusGeometry(.43,.06,6,20),gold);
  around(cx,cz,1.46,20.54,new THREE.BoxGeometry(.04,.3,.02),iron);around(cx,cz,1.47,20.4,new THREE.BoxGeometry(.24,.04,.02),iron);
  add(prism(1.7,.6,.3),white,cx,21.61,cz);add(cyl(1.05,1.15,1),sand,cx,22.4,cz);add(onion(1.1),lead,cx,22.9,cz);alem(cx,24.25,cz);
  nav.ring(cx,cz,6.2);
  // Yalı Camii: OSM ayak izinin her kenarına sivri kemerli, çini çerçeveli pencere
  const mq=map.buildings.find(b=>b.k==='mosque');
  if(mq){const q=mq.p.slice(1),x=q.reduce((s,p)=>s+p[0],0)/q.length,z=q.reduce((s,p)=>s+p[1],0)/q.length,h=mq.wall.h;
    q.forEach((b,i)=>{const a=mq.p[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<1.5)return;
      let nx=dz/len,nz=-dx/len;if(nx*((a[0]+b[0])/2-x)+nz*((a[1]+b[1])/2-z)<0){nx=-nx;nz=-nz;}
      const ry=Math.atan2(nx,nz),n=Math.max(1,Math.round(len/3.2)),w=len/n,r=Math.min(.65,w*.28),sp=h*.52;
      const frame=trace(new THREE.Shape(),r+.22,.95,sp,false);frame.holes.push(trace(new THREE.Path(),r,1.2,sp,false));
      const P=panel(w,h,r,sp,false,1.2),F=ex(frame,.08),G=new THREE.ShapeGeometry(trace(new THREE.Shape(),r,1.2,sp,false),6);
      for(let j=0;j<n;j++){const t=(j+.5)/n,px=a[0]+dx*t,pz=a[1]+dz*t;
        add(G,dark,px+nx*.02,0,pz+nz*.02,ry);add(P,white,px+nx*.03,0,pz+nz*.03,ry);add(F,tile,px+nx*.24,0,pz+nz*.24,ry);}
      add(new THREE.BoxGeometry(len+.3,.4,.6),tile,(a[0]+b[0])/2,h,(a[1]+b[1])/2,ry);});
    const R=Math.max(2.5,Math.min(5,...[0,1].map(k=>(Math.max(...q.map(p=>p[k]))-Math.min(...q.map(p=>p[k])))*.38)));
    add(cyl(R,R,1.6),white,x,h+.8,z);around(x,z,R*.93,h+.8,new THREE.CircleGeometry(.4,10),dark,8);add(cyl(R*1.05,R*1.05,.25),tile,x,h+1.7,z);
    add(onion(R*.95),lead,x,h+1.8,z);alem(x,h+1.8+R*1.2,z);
    const osm=map.marks.find(m=>m.k==='minaret'&&Math.hypot(m.p[0]-x,m.p[1]-z)<25);
    const [mx,mz]=osm?.p||q.reduce((a,p)=>p[0]+p[1]>a[0]+a[1]?p:a);
    add(lathe([[.8,0],[.8,3],[.52,4.2],[.45,11.6],[.6,12],[.95,12.7],[.95,13.5],[.85,13.5],[.85,12.8],[.38,12.8],[.36,16]]),white,mx,0,mz);
    add(cyl(.48,.48,.3),tile,mx,11.4,mz);add(new THREE.ConeGeometry(.48,3,12),lead,mx,17.5,mz);alem(mx,18.8,mz);
    nav.ring(mx,mz,.85);}
  const han=map.buildings.find(b=>b.k==='han'&&b.holes?.length);
  if(han){const cols=[],arches=[],domes=[],o=new THREE.Object3D();
    for(const [a,b,y,ri] of han.parts){if(y||!ri)continue;
      const h=han.holes[ri-1],c=[0,1].map(i=>h.reduce((s,p)=>s+p[i],0)/h.length),dx=b[0]-a[0],dz=b[1]-a[1],n=Math.floor(Math.hypot(dx,dz)/2.8);
      for(let i=0;i<n;i++){const p=[a[0]+dx*(i+.5)/n,a[1]+dz*(i+.5)/n],l=Math.hypot(c[0]-p[0],c[1]-p[1])||1,ux=(c[0]-p[0])/l,uz=(c[1]-p[1])/l,w=Math.hypot(dx,dz)/n,ry=Math.atan2(-dz,dx);
        cols.push([p[0]-dx/n/2+ux*.12,1.5,p[1]-dz/n/2+uz*.12,0,1]);arches.push([p[0]+ux*.1,2.6,p[1]+uz*.1,ry,w/2]);
        const q=[p[0]-ux*2,p[1]-uz*2];if(inside(...q,rings(han)))domes.push([q[0],han.wall.h,q[1],0,1]);}}
    for(const [g,m,list] of [[cyl(.17,.2,3),white,cols],[new THREE.TorusGeometry(1,.1,5,10,Math.PI),sand,arches],[dome(1.1),lead,domes]]){
      if(!list.length)continue;const im=new THREE.InstancedMesh(g,m,list.length);
      list.forEach(([x,y,z,ry,s],i)=>{o.position.set(x,y,z);o.rotation.y=ry;o.scale.set(s,s,1);o.updateMatrix();im.setMatrixAt(i,o.matrix);});
      im.computeBoundingSphere();scene.add(im);}
  }
}
