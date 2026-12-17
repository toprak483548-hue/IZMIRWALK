import * as THREE from 'three';
import {createWorld} from './world.js';
import {createNav} from './geo.js';
import {createPlayer} from './player.js';
const $=id=>document.getElementById(id);
try{
  const res=await fetch('data/map.json');
  if(!res.ok)throw new Error('Harita verisi yok. Sunucuda "npm run build" çalıştırın.');
  $('bar').value=.4;const map=await res.json().catch(()=>({})),mobile=matchMedia('(pointer:coarse)').matches;$('bar').value=.7;
  if(!(map.buildings?.length>=100&&map.roads?.length>=50))throw new Error('HARİTA YÜKLENEMEDİ: veri eksik ya da bozuk. Oyun başlatılmadı.');
  const renderer=new THREE.WebGLRenderer({antialias:!mobile,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.25:2));renderer.shadowMap.enabled=true;document.body.prepend(renderer.domElement);
  const scene=new THREE.Scene();scene.background=new THREE.Color('#a9cbe8');scene.fog=new THREE.Fog('#c4d8e8',90,220);
  const camera=new THREE.PerspectiveCamera(70,1,.05,500);scene.add(camera,new THREE.HemisphereLight('#dcecff','#8a765c',1.8));
  const sun=new THREE.DirectionalLight('#fff0d5',2.2);sun.castShadow=true;sun.shadow.mapSize.setScalar(mobile?512:1024);
  Object.assign(sun.shadow.camera,{left:-35,right:35,top:35,bottom:-35,far:250});sun.shadow.bias=-.0005;sun.shadow.normalBias=.05;scene.add(sun,sun.target);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(5000,5000),new THREE.MeshLambertMaterial({color:'#aaa08e'}));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
  const nav=createNav(map),world=createWorld(scene,map,nav),clock=map.marks.find(m=>m.k==='clock')?.p||[0,0];
  const start=nav.spawn(...clock),player=createPlayer(camera,renderer.domElement,nav,start,clock);
  world.update(...start,true);renderer.shadowMap.autoUpdate=false;let sx=1e9,sy=0;
  const resize=()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();};
  addEventListener('resize',resize);resize();
  let started=false,last=performance.now();
  renderer.setAnimationLoop(now=>{
    const dt=Math.max(.001,Math.min(.05,(now-last)/1000));last=now;
    player.update(started?dt:.001);const {x,y}=player.pos;const changed=world.update(x,y),[lo,hi]=map.bounds;$('edge').hidden=!(started&&Math.min(x-lo[0],hi[0]-x,y-lo[1],hi[1]-y)<3);
    if(changed||Math.hypot(x-sx,y-sy)>5){sx=x;sy=y;sun.position.set(x+60,100,y+40);sun.target.position.set(x,0,y);renderer.shadowMap.needsUpdate=true;}renderer.render(scene,camera);
  });
  $('bar').value=1;$('msg').style.whiteSpace='pre-line';$('msg').textContent=['Konak Meydanı hazır',`${map.report.buildings} bina, ${map.report.roads} yol, ${map.report.footways} yaya yolu`,...map.report?.warnings||[]].join('\n');$('start').hidden=false;
  $('start').onclick=()=>{started=true;$('intro').hidden=true;$('full').hidden=false;if(mobile)$('stick').hidden=false;else renderer.domElement.requestPointerLock?.();};
  $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();
}catch(e){$('bar').hidden=true;$('msg').className='err';$('msg').textContent=e.message;}
