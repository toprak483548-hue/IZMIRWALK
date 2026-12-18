const $=id=>document.getElementById(id);
const store={get(k,d){try{return JSON.parse(localStorage.getItem('izw-'+k))??d;}catch{return d;}},set(k,v){try{localStorage.setItem('izw-'+k,JSON.stringify(v));}catch{}}};
// Yeni keşif noktası: buraya bir satır ekleyin (p: haritadaki [x,z])
function places(map){
  const mark=k=>map.marks.find(m=>m.k===k)?.p,road=re=>map.roads.find(r=>re.test(r.name||''))?.p[0];
  return [['clock','İzmir Saat Kulesi','1901’de tamamlanan, yaklaşık 25 m yüksekliğindeki kule Konak Meydanı’nın simgesidir.',mark('clock')],
    ['mosque','Yalı (Konak) Camii','18. yüzyıldan kalma sekizgen planlı, tek minareli, çini süslemeli küçük cami.',mark('mosque')],
    ['han','Kızlarağası Hanı','18. yüzyılda yapılan, avlulu Osmanlı hanı. Bugün çarşı olarak kullanılıyor.',mark('han')],
    ['anafartalar','Anafartalar Caddesi','Kemeraltı Çarşısı’nın kıvrılarak uzanan ana aksı.',road(/anafartalar/i)]]
    .filter(x=>x[3]).map(([id,name,info,p])=>({id,name,info,p}));
}
export function createUI(map,{onPause,onResume,onQuality}){
  const list=places(map),found=new Set(store.get('found',[])),set=store.get('set',{vol:.5,low:false});
  const [lo,hi]=map.bounds,S=.8,base=document.createElement('canvas');base.width=(hi[0]-lo[0])*S;base.height=(hi[1]-lo[1])*S;
  const b=base.getContext('2d');b.fillStyle='#d9d0bd';b.fillRect(0,0,base.width,base.height);
  const path=p=>{b.beginPath();p.forEach(q=>b.lineTo((q[0]-lo[0])*S,(q[1]-lo[1])*S));};
  b.fillStyle='#9b8a78';for(const x of map.buildings){path(x.p);for(const h of x.holes||[])h.forEach((q,i)=>b[i?'lineTo':'moveTo']((q[0]-lo[0])*S,(q[1]-lo[1])*S));b.fill('evenodd');}
  b.strokeStyle='#fff';for(const r of map.roads){b.lineWidth=r.w*S;path(r.p);b.stroke();}
  const mini=$('mini'),m=mini.getContext('2d');
  let ctx,gain,noise,near=null,step=0,paused=false;
  function audio(){if(ctx)return ctx.resume();const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=new A();gain=ctx.createGain();gain.gain.value=set.vol;gain.connect(ctx.destination);
    noise=ctx.createBuffer(1,ctx.sampleRate*.09,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**3;}
  function foot(run){if(!ctx)return;const s=ctx.createBufferSource(),f=ctx.createBiquadFilter();s.buffer=noise;s.playbackRate.value=.9+Math.random()*.2;f.type='lowpass';f.frequency.value=run?1100:750;s.connect(f).connect(gain);s.start();}
  const pause=v=>{paused=v;$('menu').hidden=!v;v?onPause():onResume();};
  $('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false);
  addEventListener('keydown',e=>{if(e.code==='Escape'&&!$('hud').hidden)!paused&&pause(true);if(e.code==='KeyE')$('info').click();if(e.code==='KeyM')mini.hidden=!mini.hidden;});
  document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!paused&&!$('hud').hidden)pause(true);});
  $('mapbtn').onclick=()=>mini.hidden=!mini.hidden;
  $('vol').value=set.vol;$('vol').oninput=e=>{set.vol=+e.target.value;if(gain)gain.gain.value=set.vol;store.set('set',set);};
  $('low').checked=set.low;$('low').onchange=e=>{set.low=e.target.checked;store.set('set',set);onQuality(set.low);};
  onQuality(set.low);
  $('info').onclick=()=>{if(near)$('text').hidden=!$('text').hidden;};
  return {start(){audio();$('hud').hidden=false;},get paused(){return paused;},
    update({pos,yaw,phase,speed,run}){
      const n=Math.floor((phase+Math.PI/4)/Math.PI);if(n!==step&&speed>.3)foot(run);step=n;
      const deg=((-yaw*180/Math.PI)%360+360)%360;$('compass').textContent=['K','KD','D','GD','G','GB','B','KB'][Math.round(deg/45)%8]+' '+Math.round(deg)+'°';
      const p=list.find(x=>Math.hypot(x.p[0]-pos.x,x.p[1]-pos.y)<25)||null;
      if(p!==near){near=p;$('info').hidden=!p;$('text').hidden=true;
        if(p){const fresh=!found.has(p.id);found.add(p.id);store.set('found',[...found]);$('info').textContent=(fresh?'Keşfedildi: ':'')+p.name+' ⓘ';$('text').textContent=p.info+' (3B model temsilîdir.)';}}
      if(mini.hidden)return;
      m.fillStyle='#8aa';m.fillRect(0,0,160,160);m.save();m.translate(80,80);
      m.drawImage(base,-(pos.x-lo[0])*S,-(pos.y-lo[1])*S);
      m.fillStyle='#d18b00';for(const x of list)if(found.has(x.id)){m.beginPath();m.arc((x.p[0]-pos.x)*S,(x.p[1]-pos.y)*S,5,0,7);m.fill();}
      m.rotate(-yaw);m.fillStyle='#c22';m.beginPath();m.moveTo(0,-8);m.lineTo(5,6);m.lineTo(-5,6);m.fill();m.restore();
    }};
}
