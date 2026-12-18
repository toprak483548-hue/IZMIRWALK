export const inside=(x,z,rings)=>{let c=false;for(const p of rings)for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
export const rings=b=>[b.p,...b.holes||[]];
export const cross=(a,b,c,d)=>{const x=b[0]-a[0],y=b[1]-a[1],u=d[0]-c[0],v=d[1]-c[1],q=x*v-y*u;if(!q)return null;const t=((c[0]-a[0])*v-(c[1]-a[1])*u)/q,s=((c[0]-a[0])*y-(c[1]-a[1])*x)/q;return t>=0&&t<=1&&s>=0&&s<=1?t:null;};
const near=(x,z,[a,b])=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),ox=x-a[0]-dx*t,oz=z-a[1]-dz*t;return [Math.hypot(ox,oz),ox,oz];};
function grid(){
  const m=new Map();
  const cells=(pts,pad,f)=>{const X=pts.map(p=>p[0]),Z=pts.map(p=>p[1]),n=v=>Math.floor(v/10);
    for(let i=n(Math.min(...X)-pad);i<=n(Math.max(...X)+pad);i++)for(let j=n(Math.min(...Z)-pad);j<=n(Math.max(...Z)+pad);j++)f(i+','+j);};
  return {add(pts,pad,v){cells(pts,pad,k=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v);});},
    box(pts){const s=new Set();cells(pts,0,k=>m.get(k)?.forEach(v=>s.add(v)));return [...s];},
    at:(x,z)=>m.get(Math.floor(x/10)+','+Math.floor(z/10))||[]};
}
export function createNav(map){
  const walls=grid(),paths=grid(),blocks=grid(),[lo,hi]=map.bounds;
  for(const r of map.roads)for(let i=1;i<r.p.length;i++){const s=[r.p[i-1],r.p[i]];paths.add(s,2,s);}
  const solid=(a,b)=>walls.add([a,b],1,[a,b]);
  for(const b of map.buildings){
    b.parts=[];if(b.k==='clock')continue;
    blocks.add(b.p,0,rings(b));
    rings(b).forEach((ring,ri)=>{for(let j=1;j<ring.length;j++){
      const a=ring[j-1],c=ring[j],len=Math.hypot(c[0]-a[0],c[1]-a[1]);if(!len)continue;
      const at=t=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t],wall=(m,n,y)=>{b.parts.push([m,n,y,ri]);if(!y)solid(m,n);};
      let from=0;
      for(const t of paths.box([a,c]).map(s=>cross(a,c,...s)).filter(t=>t!==null).sort((m,n)=>m-n)){
        const l=Math.max(from,t-1.6/len),r=Math.min(1,t+1.6/len);
        if(l>from)wall(at(from),at(l),0);if(r>l)wall(at(l),at(r),3);from=Math.max(from,r);}
      if(from<1)wall(at(from),c,0);
    }});
  }
  const sea=new Map();for(const [j,a,b] of map.sea?.runs||[]){if(!sea.has(j))sea.set(j,[]);sea.get(j).push([a,b]);}
  const wet=(x,z)=>sea.get(Math.floor((z-map.sea?.z0)/6))?.some(([a,b])=>x>=a&&x<b),piers=map.areas.filter(a=>a.pier);
  const indoors=(x,z)=>blocks.at(x,z).some(r=>inside(x,z,r));
  const free=(x,z)=>x>=lo[0]&&x<=hi[0]&&z>=lo[1]&&z<=hi[1]&&(!map.area||inside(x,z,[map.area]))&&(!wet(x,z)||paths.at(x,z).some(s=>near(x,z,s)[0]<3)||piers.some(a=>inside(x,z,[a.p])))&&(!indoors(x,z)||paths.at(x,z).some(s=>near(x,z,s)[0]<1.6));
  function push(p){for(let n=0;n<2;n++)for(const s of walls.at(p.x,p.y)){const [d,ox,oz]=near(p.x,p.y,s);if(d<.35&&d>1e-4){p.x+=ox/d*(.35-d);p.y+=oz/d*(.35-d);}}}
  // Başlangıçtan 1 m'lik ızgarada erişilebilen yerler (yaklaşık kontrol)
  function reach(start){const W=Math.floor(hi[0]-lo[0])+1,H=Math.floor(hi[1]-lo[1])+1,seen=new Uint8Array(W*H),q=[Math.round(start[1]-lo[1])*W+Math.round(start[0]-lo[0])];seen[q[0]]=1;
    for(let h=0;h<q.length;h++){const i=q[h]%W,j=q[h]/W|0,a=[lo[0]+i,lo[1]+j];
      for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){const I=i+u,J=j+v,k=J*W+I;if(I<0||J<0||I>=W||J>=H||seen[k])continue;
        const b=[lo[0]+I,lo[1]+J];if(free(...b)&&!walls.at(...a).some(s=>cross(a,b,...s)!==null)){seen[k]=1;q.push(k);}}}
    return (x,z,r)=>{const i=Math.round(x-lo[0]),j=Math.round(z-lo[1]);for(let v=-r;v<=r;v++)for(let u=-r;u<=r;u++)if(i+u>=0&&i+u<W&&seen[(j+v)*W+i+u])return true;return false;};}
  return {onPath:(x,z)=>paths.at(x,z).some(s=>near(x,z,s)[0]<2),reach,solid,free,indoors,
    ring(x,z,r){const q=i=>[x+Math.sin(i*Math.PI/4)*r,z+Math.cos(i*Math.PI/4)*r];for(let i=0;i<8;i++)solid(q(i),q(i+1));},
    step(p,dx,dz){const n=Math.ceil(Math.hypot(dx,dz)/.15);
      for(let i=0;i<n;i++){const x=p.x,z=p.y;
        for(const [u,v] of [[dx,dz],[dx,0],[0,dz]]){p.x=x+u/n;p.y=z+v/n;push(p);if(free(p.x,p.y))break;p.x=x;p.y=z;}}},
    spawn(cx,cz){for(let r=8;r<80;r+=2)for(let k=0;k<16;k++){const x=cx+Math.cos(k*Math.PI/8)*r,z=cz+Math.sin(k*Math.PI/8)*r;
        if(free(x,z)&&!indoors(x,z)&&walls.at(x,z).every(s=>near(x,z,s)[0]>.8))return [x,z];}
      throw new Error('Saat Kulesi yakınında güvenli başlangıç noktası bulunamadı.');}};
}
