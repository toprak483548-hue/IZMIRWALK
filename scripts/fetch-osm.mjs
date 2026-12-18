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
const REF=[38.418861,27.128667]; // Saat Kulesi referans koordinatı (Wikipedia)
const clockNear=(marks=[])=>marks.find(m=>m.k==='clock'&&Math.hypot(...xz(...REF).map((v,i)=>v-m.p[i]))<60);
function hull(pts){const s=[...pts].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),turn=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const half=l=>{const h=[];for(const p of l){while(h.length>1&&turn(h.at(-2),h.at(-1),p)<=0)h.pop();h.push(p);}return h.slice(0,-1);};
  const r=[...half(s),...half([...s].reverse())];return [...r,r[0]];}
// Deniz: OSM kıyı çizgisinin sağ tarafı 6 m'lik ızgarada doldurulur
function seaFrom(coast,lo,hi,dry){const C=6,W=Math.ceil((hi[0]-lo[0])/C),H=Math.ceil((hi[1]-lo[1])/C),g=new Uint8Array(W*H),q=[];
  const cell=(x,z)=>{const i=Math.floor((x-lo[0])/C),j=Math.floor((z-lo[1])/C);return i>=0&&j>=0&&i<W&&j<H?j*W+i:-1;};
  const segs=coast.flatMap(l=>l.slice(1).map((b,i)=>[l[i],b]));
  for(const [a,b] of segs){const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]))||1;for(let s=0;s<=n;s++){const k=cell(a[0]+(b[0]-a[0])*s/n,a[1]+(b[1]-a[1])*s/n);if(k>=0)g[k]=1;}}
  const add=k=>{if(k>=0&&!g[k]){g[k]=2;q.push(k);}};
  for(const [a,b] of segs){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l)add(cell((a[0]+b[0])/2-dz/l*9,(a[1]+b[1])/2+dx/l*9));}
  for(let h=0;h<q.length;h++){const k=q[h],i=k%W;if(i)add(k-1);if(i<W-1)add(k+1);if(k>=W)add(k-W);if(k<W*(H-1))add(k+W);}
  if(!q.length||g[cell(...dry)]===2)return null;
  const runs=[];for(let j=0;j<H;j++)for(let i=0;i<W;i++)if(g[j*W+i]===2){const s=i;while(i+1<W&&g[j*W+i+1]===2)i++;runs.push([j,lo[0]+s*C,lo[0]+(i+1)*C]);}
  return {z0:lo[1],runs};}
export function extent(els){const hp=[];
  const a=[...BBOX],seen=new Set(),loose=[],found=[],checks={mezarlikbasi:null,konakMeydani:null};
  const ll=g=>g.map(q=>[q.lat,q.lon]),inCap=([y,x])=>y>=CAP[0]&&y<=CAP[2]&&x>=CAP[1]&&x<=CAP[3];
  const grow=p=>{if(!inCap(p))return;hp.push(p);a[0]=Math.min(a[0],p[0]-.0004);a[1]=Math.min(a[1],p[1]-.0005);a[2]=Math.max(a[2],p[0]+.0004);a[3]=Math.max(a[3],p[1]+.0005);};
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
  const full=[/fevzi/i,/eşrefpaşa|çeşmelik/i,/anafartalar/i].every(re=>[...seen].some(n=>re.test(n)));
  return {area:a,notes,checks:{hull:full?hp:null,...checks,kemeraltiAlani:zones.length}};}
export function convert(els,area=BBOX,notes=[],checks={}){
  stitch.dropped=0;const coast=[];let sidewalks=0,missing=0;const anafW=[];
  const out={buildings:[],roads:[],areas:[],trees:[],lamps:[],crossings:[],benches:[],items:[],shops:[],marks:[],bounds:[xz(area[2],area[1]),xz(area[0],area[3])]};
  let broken=0,degenerate=0,selfcut=0,open=0,foot_=0,cars=0;const anaf=[],doors=[];
  const mark=(t,p)=>{const n=t.name||'',k=t.man_made==='minaret'?'minaret':/saat kulesi/i.test(n)?'clock':/yalı.*cami|konak.*camii/i.test(n)?'mosque':/kızlar ?ağası/i.test(n)?'han':null;
    if(k)out.marks.push({k,p,s:t.building||t.historic||t.man_made||t.amenity==='place_of_worship'?2:1});return k;};
  for(const e of els){
    const t=e.tags||{};
    if(e.type==='relation'&&t.type==='route')continue;
    if(t.footway==='sidewalk')sidewalks++;
    if(e.geometry&&(t.natural==='coastline'||t.man_made==='pier')){const p=e.geometry.map(q=>xz(q.lat,q.lon));
      if(t.natural)coast.push(p);else if(same(p[0],p.at(-1)))out.areas.push({p,pier:true});else out.roads.push({p,foot:true,w:4,pier:true,name:t.name});continue;}
    if(e.type!=='node'&&!e.geometry)missing+=e.members?e.members.filter(m=>m.type==='way'&&!m.geometry).length:1;
    if(e.type==='node'){const p=xz(e.lat,e.lon);const kind=t.highway==='traffic_signals'?'signal':t.highway==='bus_stop'?'stop':t.amenity==='waste_basket'?'bin':t.barrier==='bollard'?'bollard':t.advertising?'ad':t.traffic_sign?'sign':null;
      if(kind)out.items.push([kind,...p]);if(t.shop&&t.name)out.shops.push([t.name.slice(0,24),...p]);if(t.natural==='tree')out.trees.push(p);else if(t.highway==='street_lamp')out.lamps.push(p);else if(t.highway==='crossing')out.crossings.push(p);else if(t.amenity==='bench')out.benches.push(p);else{if(t.entrance)doors.push(p);mark(t,p);}continue;}
    const line=g=>g.map(q=>xz(q.lat,q.lon)),role=r=>(e.members||[]).filter(m=>m.role===r&&m.geometry).map(m=>line(m.geometry));
    const outers=e.geometry?[line(e.geometry)]:stitch(role('outer')),inners=e.geometry?[]:stitch(role('inner'));
    if(!e.geometry&&!outers.length)broken++;
    for(const p of outers){
      const k=mark(t,mid(p)),holes=inners.filter(h=>inside(...h[0],[p]));
      if(t.building&&!same(p[0],p.at(-1))){open++;continue;}
      if(t.building&&(p.length<4||areaOf(p)<1)){degenerate++;continue;}
      if(t.building&&selfX(p))selfcut++;
      if(t.building)out.buildings.push({p,holes,k,c:t['building:colour'],h:parseFloat(t.height)||parseFloat(t['building:levels'])*3.2||null});
      else if(t.place==='square'||t.area==='yes'||/park|garden/.test(t.leisure)||t.landuse==='grass')out.areas.push({p,holes,green:/park|garden/.test(t.leisure)||t.landuse==='grass'});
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
      else warn.push('Han avlusu OSM’de çizili değil; avlu uydurulmadı.');}
    hanInfo.crossingPaths=out.roads.filter(r=>r.foot&&r.p.slice(1).some((q,i)=>edges.some(s=>cross(...s,r.p[i],q)!==null))).length;
    const path=(d,s)=>{out.roads.push({p:[[c[0]+(d[0]-c[0])*s,c[1]+(d[1]-c[1])*s],c],w:3,foot:true,pass:true});};
    const near=doors.filter(d=>edges.some(([a,b])=>Math.abs(Math.hypot(d[0]-a[0],d[1]-a[1])+Math.hypot(d[0]-b[0],d[1]-b[1])-Math.hypot(b[0]-a[0],b[1]-a[1]))<.3));
    near.forEach(d=>path(d,1.2));hanInfo.entranceNodes=near.length;
    if(!near.length&&!hanInfo.crossingPaths)warn.push('Han girişi OSM’de yok; giriş uydurulmadı.');
  }
  const clock=clockNear(out.marks);
  if(!clock)throw new Error('Saat Kulesi OSM verisinde referans koordinatın 60 m yakınında bulunamadı; harita yayınlanmadı.');
  out.marks=[clock,...out.marks.filter(m=>m.k!=='clock')];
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
  if(checks.hull)out.area=hull([...checks.hull.map(q=>xz(...q)),...coast.flat().filter(within0),clock.p]);
  else warn.push('Sınır caddelerinin tümü bulunamadı; oyun alanı dikdörtgen.');
  out.sea=coast.length?seaFrom(coast,lo.map(v=>v-250),hi.map(v=>v+250),clock.p):null;
  if(!out.sea)warn.push(coast.length?'Kıyı verisi tutarsız; deniz çizilmedi.':'Kıyı çizgisi verisi yok; deniz çizilmedi.');
  warn.push('Cepheler, balkonlar, tenteler ve simge yapı modelleri temsilîdir.');
  const n=out.buildings.length;
  out.report={clock:{osm:clock.p,metersFromReference:Math.round(Math.hypot(...xz(...REF).map((v,i)=>v-clock.p[i])))},
    sea:out.sea?'OSM kıyı çizgisinden (6 m hassasiyet)':'YOK',playArea:out.area?'sınır caddeleri + kıyı zarfı (yaklaşık)':'dikdörtgen',
    trees:out.trees.length,lamps:out.lamps.length,sidewalkWays:sidewalks,trafficSignals:out.items.filter(x=>x[0]==='signal').length,busStops:out.items.filter(x=>x[0]==='stop').length,namedShops:out.shops.length,
    yaliCamiiSource:mq?'konum OSM, model temsilî':'YOK',
    realVsApprox:{buildingHeightFromOSM:out.buildings.filter(b=>b.h).length,buildingHeightApprox:n-out.buildings.filter(b=>b.h).length,colourFromOSM:out.buildings.filter(b=>b.c).length},buildings:out.buildings.length,crossings:out.crossings.length,benches:out.benches.length,greenAreas:out.areas.filter(a=>a.green).length,buildingsInPlayArea:out.buildings.filter(b=>within(mid(b.p))).length,roads:cars,footways:foot_,bbox:{guney:area[0],bati:area[1],kuzey:area[2],dogu:area[3]},anafartalar,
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
// Yedek: depodaki cache, yereldeki son harita ya da yayındaki sitenin haritası (hepsi gerçek OSM verisi)
async function fallback(){
  const live=process.env.RENDER_EXTERNAL_URL||process.env.LIVE_URL;
  for(const src of ['public/data/map.json','data/map-cache.json',live&&live+'/data/map.json']){if(!src)continue;
    try{const d=src.startsWith('http')?await(await fetch(src,{signal:AbortSignal.timeout(90000)})).json():JSON.parse(fs.readFileSync(src,'utf8'));
      if(!(d.buildings?.length>=100&&d.roads?.length>=50&&clockNear(d.marks)))continue;
      d.marks=[clockNear(d.marks),...d.marks.filter(m=>m.k!=='clock')];
      (d.report??={}).warnings=[...new Set([...d.report.warnings||[],'Harita önbellekten yüklendi; güncel olmayabilir.'])];
      d.report.footways??=d.roads.filter(r=>r.foot).length;
      fs.mkdirSync('public/data',{recursive:true});fs.writeFileSync('public/data/map.json',JSON.stringify(d));console.log('ÖNBELLEK KULLANILDI:',src);return true;
    }catch(e){console.error(src,e.message);}
  }
  return false;
}
if(process.argv[1]?.endsWith('fetch-osm.mjs')){
  try{
    const c=CAP.join(',');
    const {area,notes,checks}=extent(await overpass(`(way[highway][name~"Fevzi ?Paşa|Eşrefpaşa|İkiçeşmelik|Anafartalar"](${c});nwr[name~"Kemeraltı|Mezarlıkbaşı|Konak.*Meydanı"](${c}););out geom;`));
    const b=[area[0]-.0025,area[1]-.003,area[2]+.0025,area[3]+.003].join(',');
    const d=convert(await overpass(`(way[building](${b});relation[building](${b});way[highway](${b});way[place=square](${b});way[leisure~"park|garden"](${b});way[landuse=grass](${b});way[natural=coastline](${b});way[man_made=pier](${b});node[highway~"traffic_signals|bus_stop"](${b});node[amenity=waste_basket](${b});node[barrier=bollard](${b});node[advertising](${b});node[traffic_sign](${b});node[shop][name](${b});node[highway=crossing](${b});node[amenity=bench](${b});node[natural=tree](${b});node[highway=street_lamp](${b});node[entrance](${b});node[man_made=minaret](${b});nwr[name~"Saat Kulesi|Yalı|Konak Camii|Kızlar ?ağası"](${b}););out geom;`),area,notes,checks);
    if(d.report.buildings<100||d.report.roads+d.report.footways<50)throw new Error(`eksik veri: ${d.report.buildings} bina`);
    const nav=createNav(structuredClone(d)),ok=nav.reach(nav.spawn(...d.marks[0].p)),{han,mezar,anaf}=d.probe;
    d.report.reachableFromClock={hanCourtyard:han?ok(...han,3):null,mezarlikbasi:mezar?ok(...mezar,15):null,anafartalarPercent:anaf.length?Math.round(100*anaf.filter(p=>ok(...p,3)).length/anaf.length):null};
    delete d.probe;
    fs.mkdirSync('public/data',{recursive:true});fs.writeFileSync('public/data/map.json',JSON.stringify(d));fs.writeFileSync('public/data/report.json',JSON.stringify(d.report,null,1));
    console.log('HARİTA RAPORU',JSON.stringify(d.report,null,1));
  }catch(e){console.error('HARİTA İNDİRİLEMEDİ:',e.message);
    if(!await fallback()){console.error('Gerçek veri içeren önbellek de yok; derleme durduruldu.');process.exit(1);}}
}
