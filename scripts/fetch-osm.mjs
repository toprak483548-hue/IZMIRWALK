import fs from 'node:fs';
import {inside,rings,cross,createNav} from '../public/js/geo.js';
export const BBOX=[38.4125,27.125,38.428,27.146],CAP=[38.41,27.123,38.43,27.149],O=[38.41892,27.12872];
const xz=(a,o)=>[+((o-O[1])*87220).toFixed(2),+((O[0]-a)*110950).toFixed(2)];
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
function stitch(ways){const left=ways.map(w=>[...w]),out=[];
  while(left.length){const r=left.shift();
    while(!same(r[0],r.at(-1))){const i=left.findIndex(w=>same(w[0],r.at(-1))||same(w.at(-1),r.at(-1)));if(i<0)break;const [w]=left.splice(i,1);if(!same(w[0],r.at(-1)))w.reverse();r.push(...w.slice(1));}
    if(same(r[0],r.at(-1))&&r.length>3)out.push(r);else stitch.dropped=(stitch.dropped||0)+1;}
  return out;}
const mid=p=>[0,1].map(i=>p.slice(1).reduce((s,q)=>s+q[i],0)/(p.length-1));
const areaOf=p=>Math.abs(p.slice(1).reduce((s,q,i)=>s+p[i][0]*q[1]-q[0]*p[i][1],0))/2;
const selfX=p=>{for(let i=0;i<p.length-1;i++)for(let j=i+2;j<p.length-1;j++)if(!(i===0&&j===p.length-2)&&cross(p[i],p[i+1],p[j],p[j+1])!==null)return true;return false;};
// Sınır caddeleri ve varsa Kemeraltı alanı ile oyun alanını genişletir (CAP içinde)
export function extent(els){
  const a=[...BBOX],seen=new Set(),loose=[],found=[],checks={mezarlikbasi:null,konakMeydani:null};
  const ll=g=>g.map(q=>[q.lat,q.lon]),inCap=([y,x])=>y>=CAP[0]&&y<=CAP[2]&&x>=CAP[1]&&x<=CAP[3];
  const grow=p=>{if(!inCap(p))return;a[0]=Math.min(a[0],p[0]-.0004);a[1]=Math.min(a[1],p[1]-.0005);a[2]=Math.max(a[2],p[0]+.0004);a[3]=Math.max(a[3],p[1]+.0005);};
  for(const e of els){const t=e.tags||{},n=t.name||'',ms=e.members||[];
    const pts=e.type==='node'?[[e.lat,e.lon]]:e.geometry?ll(e.geometry):ms.flatMap(m=>m.geometry?ll(m.geometry):[]);
    if(t.highway&&/fevzi ?paşa|eşrefpaşa|ikiçeşmelik|İkiçeşmelik|anafartalar/i.test(n)){seen.add(n);pts.forEach(grow);}
    const k=/mezarlıkbaşı/i.test(n)?'mezarlikbasi':/konak.*meydan/i.test(n)?'konakMeydani':null;
    if(k&&pts.length&&!checks[k]&&inCap(pts[0])){checks[k]=pts[0];grow(pts[0]);}
    if(/kemeraltı/i.test(n)&&!(t.highway||t.building||t.amenity||t.shop||t.public_transport)){
      if(e.type==='relation'&&/boundary|multipolygon/.test(t.type))found.push(...stitch(ms.filter(m=>m.role!=='inner'&&m.geometry).map(m=>ll(m.geometry))));
      else if(e.type==='way'&&(t.place||t.boundary||t.landuse||t.area==='yes'))loose.push(ll(e.geometry));}
  }
  const zones=[...found,...stitch(loose)].filter(r=>areaOf(r)*111000*87000>30000);
  zones.flat().forEach(grow);
  const notes=[seen.size?`Sınır hesabında kullanılan caddeler: ${[...seen].join(', ')}.`:'Sınır caddeleri bulunamadı; varsayılan sınır kullanıldı.',
    !zones.length?'Kemeraltı alanı OSM’de BULUNAMADI; çarşının tamamının kapsandığı doğrulanamaz.':zones.flat().every(inCap)?'OSM’deki Kemeraltı alanı sınıra dahil edildi.':'Kemeraltı alanı azami sınırı aşıyor; bir kısmı kapsam dışında.'];
  return {area:a,notes,checks:{...checks,kemeraltiAlani:zones.length}};}
export function convert(els,area=BBOX,notes=[],checks={}){
  stitch.dropped=0;let missing=0;const anafW=[];
  const out={buildings:[],roads:[],areas:[],trees:[],lamps:[],marks:[],bounds:[xz(area[2],area[1]),xz(area[0],area[3])]};
  let broken=0,degenerate=0,selfcut=0,open=0,foot_=0,cars=0;const anaf=[],doors=[];
  const mark=(t,p)=>{const n=t.name||'',k=t.man_made==='minaret'?'minaret':/saat kulesi/i.test(n)?'clock':/yalı.*cami|konak.*camii/i.test(n)?'mosque':/kızlar ?ağası/i.test(n)?'han':null;
    if(k)out.marks.push({k,p,s:t.building||t.historic||t.man_made||t.amenity==='place_of_worship'?2:1});return k;};
  for(const e of els){
    const t=e.tags||{};
    if(e.type==='relation'&&t.type==='route')continue;
    if(e.type!=='node'&&!e.geometry)missing+=e.members?e.members.filter(m=>m.type==='way'&&!m.geometry).length:1;
    if(e.type==='node'){const p=xz(e.lat,e.lon);if(t.natural==='tree')out.trees.push(p);else if(t.highway==='street_lamp')out.lamps.push(p);else{if(t.entrance)doors.push(p);mark(t,p);}continue;}
    const line=g=>g.map(q=>xz(q.lat,q.lon)),role=r=>(e.members||[]).filter(m=>m.role===r&&m.geometry).map(m=>line(m.geometry));
    const outers=e.geometry?[line(e.geometry)]:stitch(role('outer')),inners=e.geometry?[]:stitch(role('inner'));
    if(!e.geometry&&!outers.length)broken++;
    for(const p of outers){
      const k=mark(t,mid(p)),holes=inners.filter(h=>inside(...h[0],[p]));
      if(t.building&&!same(p[0],p.at(-1))){open++;continue;}
      if(t.building&&(p.length<4||areaOf(p)<1)){degenerate++;continue;}
      if(t.building&&selfX(p))selfcut++;
      if(t.building)out.buildings.push({p,holes,k,h:parseFloat(t.height)||parseFloat(t['building:levels'])*3.2||null});
      else if(t.place==='square'||t.area==='yes'||t.leisure==='garden')out.areas.push({p,holes});
      else if(t.highway&&t.tunnel!=='yes'&&!/proposed|construction/.test(t.highway)){const foot=/pedestrian|footway|path|steps|living/.test(t.highway);
        if(/anafartalar/i.test(t.name||'')){anaf.push(...p);anafW.push(p);}
        foot?foot_++:cars++;out.roads.push({p,foot,name:t.name,w:parseFloat(t.width)||(foot?3.5:/primary|secondary/.test(t.highway)?10:6),pass:t.tunnel==='building_passage'||t.covered==='yes'||t.indoor==='yes'});}
    }
  }
  out.marks.sort((a,b)=>b.s-a.s);
  const find=k=>out.marks.find(m=>m.k===k),warn=[];
  const mq=find('mosque');
  if(mq&&!out.buildings.some(b=>b.k==='mosque')){
    const host=out.buildings.find(b=>inside(...mq.p,rings(b)));
    if(host)host.k='mosque';else out.buildings.push({k:'mosque',h:null,holes:[],p:Array.from({length:9},(_,i)=>[mq.p[0]+Math.sin(i%8*Math.PI/4)*5,mq.p[1]+Math.cos(i%8*Math.PI/4)*5])});}
  let han=out.buildings.filter(b=>b.k==='han').sort((a,b)=>areaOf(b.p)-areaOf(a.p))[0];
  if(!han&&find('han')){han=out.buildings.find(b=>inside(...find('han').p,rings(b)));if(han)han.k='han';}
  const hanInfo={footprint:!!han,courtyard:'yok',entranceNodes:0,crossingPaths:0,approxEntrance:false};
  if(!han)warn.push('Kızlarağası Hanı verisi bulunamadı.');
  else{
    const c=mid(han.p),edges=han.p.slice(1).map((q,i)=>[han.p[i],q]);
    if(han.holes.length)hanInfo.courtyard='OSM iç halka';
    else{const yard=out.areas.filter(a=>a.p.every(q=>inside(...q,[han.p])));
      if(yard.length){han.holes=yard.map(a=>a.p);hanInfo.courtyard='OSM avlu alanı';}
      else{const h=[.55,.4,.25].map(s=>han.p.map(q=>[c[0]+(q[0]-c[0])*s,c[1]+(q[1]-c[1])*s])).find(h=>h.every(q=>inside(...q,[han.p])));
        if(h){han.holes=[h];hanInfo.courtyard='YAKLAŞIK';warn.push('Han avlusu yaklaşık: OSM’de iç boşluk yok.');}
        else warn.push('Han avlusu oluşturulamadı.');}}
    hanInfo.crossingPaths=out.roads.filter(r=>r.foot&&r.p.slice(1).some((q,i)=>edges.some(s=>cross(...s,r.p[i],q)!==null))).length;
    const path=(d,s)=>{out.roads.push({p:[[c[0]+(d[0]-c[0])*s,c[1]+(d[1]-c[1])*s],c],w:3,foot:true,pass:true});};
    const near=doors.filter(d=>edges.some(([a,b])=>Math.abs(Math.hypot(d[0]-a[0],d[1]-a[1])+Math.hypot(d[0]-b[0],d[1]-b[1])-Math.hypot(b[0]-a[0],b[1]-a[1]))<.3));
    near.forEach(d=>path(d,1.2));hanInfo.entranceNodes=near.length;
    if(!near.length&&!hanInfo.crossingPaths){const [a,b]=edges.sort((m,n)=>Math.hypot(n[1][0]-n[0][0],n[1][1]-n[0][1])-Math.hypot(m[1][0]-m[0][0],m[1][1]-m[0][1]))[0],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      path(m,1.25);path([2*c[0]-m[0],2*c[1]-m[1]],1.25);hanInfo.approxEntrance=true;warn.push('Han girişleri yaklaşık olarak eklendi.');}
  }
  if(!find('clock'))warn.push('Saat Kulesi OSM’de bulunamadı; konumu yaklaşık.');
  if(!mq)warn.push('Yalı Camii OSM’de bulunamadı.');
  const [lo,hi]=out.bounds,off=anaf.filter(p=>p[0]<lo[0]||p[0]>hi[0]||p[1]<lo[1]||p[1]>hi[1]).length;
  if(!anaf.length)warn.push('Anafartalar Caddesi veride yok.');
  else if(off)warn.push(`Anafartalar Caddesi noktalarının %${Math.round(off/anaf.length*100)}’i harita sınırı dışında.`);
  const cells=new Set(out.buildings.map(b=>{const c=mid(b.p);return [0,1].map(i=>Math.floor((c[i]-lo[i])/(hi[i]-lo[i])*3)).join();}));
  const empty=[0,1,2].flatMap(i=>[0,1,2].map(j=>i+','+j)).filter(k=>!cells.has(k)).length;
  if(empty)warn.push(`Harita 9 parçaya bölündü; ${empty} parçada bina yok (deniz ya da eksik veri olabilir).`);
  if(broken)warn.push(`${broken} alanın sınırı kapanmadığı için atlandı.`);
  warn.push(...notes);
  const within=p=>p[0]>=lo[0]&&p[0]<=hi[0]&&p[1]>=lo[1]&&p[1]<=hi[1];
  const key=q=>q.join(),rest=anafW.map(w=>new Set(w.map(key)));let pieces=0;
  while(rest.length){const c=rest.pop();pieces++;for(let i=0;i<rest.length;i++)if([...rest[i]].some(k=>c.has(k))){rest[i].forEach(k=>c.add(k));rest.splice(i,1);i=-1;}}
  const ak=new Set(anaf.map(key));
  const anafartalar={found:anaf.length>0,ways:anafW.length,disconnectedPieces:pieces,insidePercent:anaf.length?Math.round(100*(1-off/anaf.length)):0,
    meters:Math.round(anafW.reduce((s,w)=>s+w.slice(1).reduce((t,q,i)=>t+Math.hypot(q[0]-w[i][0],q[1]-w[i][1]),0),0)),
    sideStreets:out.roads.filter(r=>!/anafartalar/i.test(r.name||'')&&r.p.some(q=>ak.has(key(q)))).length};
  const han0=han?.holes[0],mz=checks.mezarlikbasi;
  out.probe={han:han0?mid(han0):null,mezar:mz?xz(...mz):null,anaf:anaf.filter(within0)};
  function within0(p){return p[0]>=lo[0]&&p[0]<=hi[0]&&p[1]>=lo[1]&&p[1]<=hi[1];}
  if(!mz)warn.push('Mezarlıkbaşı OSM’de bulunamadı; o uca kadar kapsam doğrulanamadı.');
  if(!checks.konakMeydani)warn.push('Konak Meydanı adı OSM’de bulunamadı.');
  if(pieces>1)warn.push(`Anafartalar Caddesi ${pieces} kopuk parça halinde.`);
  out.report={buildings:out.buildings.length,buildingsInPlayArea:out.buildings.filter(b=>within(mid(b.p))).length,roads:cars,footways:foot_,bbox:{guney:area[0],bati:area[1],kuzey:area[2],dogu:area[3]},anafartalar,
    found:{saatKulesi:!!find('clock'),kizlaragasi:!!han,konakMeydani:!!checks.konakMeydani,mezarlikbasi:!!mz,kemeraltiArea:!!checks.kemeraltiAlani},
    roadsCutByBoundary:[...new Set(out.roads.filter(r=>r.p.some(within0)&&!r.p.every(within0)).map(r=>r.name||'adsız'))].slice(0,20),
    landmarks:{saatKulesi:!!find('clock'),yaliCamii:!!mq,kizlaragasi:!!han},han:hanInfo,
    streetsCrossingBoundary:out.roads.filter(r=>r.p.some(within)&&!r.p.every(within)).length,
    geometry:{unclosedRelations:broken,droppedRings:stitch.dropped,missingGeometry:missing,unclosedBuildingWays:open,degenerate,selfIntersecting:selfcut},warnings:warn};
  return out;
}
async function overpass(q){
  for(const url of ['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://overpass.private.coffee/api/interpreter']){
    try{const r=await fetch(url,{method:'POST',headers:{'User-Agent':'KonakWalk/0.3'},body:new URLSearchParams({data:'[out:json][timeout:120];'+q}),signal:AbortSignal.timeout(150000)});
      if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();
      if(j.remark)throw new Error('kısmi yanıt: '+j.remark);return j.elements;
    }catch(e){console.error(url,e.message);}
  }
  throw new Error('Overpass sunucularının hiçbiri tam yanıt vermedi.');
}
if(process.argv[1]?.endsWith('fetch-osm.mjs')){
  fs.rmSync('public/data',{recursive:true,force:true});
  try{
    const c=CAP.join(',');
    const {area,notes,checks}=extent(await overpass(`(way[highway][name~"Fevzi ?Paşa|Eşrefpaşa|İkiçeşmelik|Anafartalar"](${c});nwr[name~"Kemeraltı|Mezarlıkbaşı|Konak.*Meydanı"](${c}););out geom;`));
    const b=[area[0]-.0025,area[1]-.003,area[2]+.0025,area[3]+.003].join(',');
    const d=convert(await overpass(`(way[building](${b});relation[building](${b});way[highway](${b});way[place=square](${b});way[leisure=garden](${b});node[natural=tree](${b});node[highway=street_lamp](${b});node[entrance](${b});node[man_made=minaret](${b});nwr[name~"Saat Kulesi|Yalı|Konak Camii|Kızlar ?ağası"](${b}););out geom;`),area,notes,checks);
    if(d.report.buildings<100||d.report.roads+d.report.footways<50)throw new Error(`eksik veri: ${d.report.buildings} bina`);
    const nav=createNav(structuredClone(d)),ok=nav.reach(nav.spawn(...d.marks.find(m=>m.k==='clock')?.p||[0,0])),{han,mezar,anaf}=d.probe;
    d.report.reachableFromClock={hanCourtyard:han?ok(...han,3):null,mezarlikbasi:mezar?ok(...mezar,15):null,anafartalarPercent:anaf.length?Math.round(100*anaf.filter(p=>ok(...p,3)).length/anaf.length):null};
    delete d.probe;
    fs.mkdirSync('public/data',{recursive:true});fs.writeFileSync('public/data/map.json',JSON.stringify(d));fs.writeFileSync('public/data/report.json',JSON.stringify(d.report,null,1));
    console.log('HARİTA RAPORU',JSON.stringify(d.report,null,1));
  }catch(e){console.error('HARİTA İNDİRİLEMEDİ, derleme durduruldu:',e.message,'Birkaç dakika sonra yeniden deploy edin.');process.exit(1);}
}
