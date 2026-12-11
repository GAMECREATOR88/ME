import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const gameEl = document.querySelector("#game");
const menu = document.querySelector("#menu");
const pauseScreen = document.querySelector("#pause");
const hud = document.querySelector("#hud");
const clockEl = document.querySelector("#clock");
const weatherEl = document.querySelector("#weather");
const modeEl = document.querySelector("#mode");
const toastEl = document.querySelector("#toast");

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91b7ca);
scene.fog = new THREE.Fog(0x91b7ca, 85, 310);

const camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 600);
camera.position.set(0, 6, 12);

const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
gameEl.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xcdeeff, 0x39424c, 1.35);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffedcf, 2.1);
sun.position.set(-65, 100, 35);
sun.castShadow = true;
sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left = -100; sun.shadow.camera.right = 100;
sun.shadow.camera.top = 100; sun.shadow.camera.bottom = -100;
scene.add(sun);

const mat = (color, roughness=0.85, metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
const asphalt = mat(0x252d35), sidewalk = mat(0x69737a), white = mat(0xe7e7df);
const buildingMats = [0x87949a,0x9caaa9,0x687985,0xb4aaa0,0x5f707c,0xc1c0b5].map(c=>mat(c));
const ground = new THREE.Mesh(new THREE.PlaneGeometry(650,650),mat(0x34483f));
ground.rotation.x=-Math.PI/2; ground.position.y=-.12; ground.receiveShadow=true; scene.add(ground);

const world = new THREE.Group(); scene.add(world);
const colliders = [];
function box(parent, x,y,z, sx,sy,sz, material, cast=true) {
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);
  mesh.position.set(x,y,z); mesh.castShadow=cast; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}
function road(x,z,w,d) {
  box(world,x,-.035,z,w,.08,d,asphalt,false);
  if(w>d){
    for(let p=-w/2+4;p<w/2-2;p+=9) box(world,x+p,.012,z,.12,.018,.65,white,false);
  } else {
    for(let p=-d/2+4;p<d/2-2;p+=9) box(world,x,.012,z+p,.65,.018,.12,white,false);
  }
}
const citySpan=180, block=30;
for(let x=-citySpan/2;x<=citySpan/2;x+=block){
  road(x,0,9,citySpan+10);
}
for(let z=-citySpan/2;z<=citySpan/2;z+=block){
  road(0,z,citySpan+10,9);
}
const windowMat= new THREE.MeshStandardMaterial({color:0x8ed5e8,emissive:0x193d4b,roughness:.35,metalness:.25});
for(let gx=-75;gx<=75;gx+=30){
  for(let gz=-75;gz<=75;gz+=30){
    for(const sx of [-8,8]){
      for(const sz of [-8,8]){
        if(Math.abs(gx)<16&&Math.abs(gz)<16) continue;
        const h=THREE.MathUtils.randFloat(10,34);
        const w=THREE.MathUtils.randFloat(7,10), d=THREE.MathUtils.randFloat(7,10);
        const b=box(world,gx+sx,h/2,gz+sz,w,h,d,buildingMats[Math.floor(Math.random()*buildingMats.length)]);
        colliders.push({x:b.position.x,z:b.position.z,w:w+1,d:d+1});
        // Roof detail
        if(Math.random()>.55) box(world,b.position.x,h+.5,b.position.z,2,.8,2,mat(0x414d55));
        // Repeated window strips on street-facing sides
        for(let yy=3;yy<h-2;yy+=3.4){
          for(let xx=-w/2+1.2;xx<w/2-0.8;xx+=2.1){
            const win=box(world,b.position.x+xx,yy,b.position.z+d/2+.015,.9,1.25,.05,windowMat,false);
            win.castShadow=false;
          }
        }
      }
    }
  }
}

// Street trees and lamps
const trunkMat=mat(0x60432d), leafMat=mat(0x326d50);
for(let x=-80;x<=80;x+=15) for(let z=-80;z<=80;z+=15){
  if(Math.abs(x%30)<7 || Math.abs(z%30)<7) continue;
  if(Math.random()>.45){
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.25,2.2,7),trunkMat);
    trunk.position.set(x,1.1,z); trunk.castShadow=true; world.add(trunk);
    const crown=new THREE.Mesh(new THREE.SphereGeometry(1.25,9,7),leafMat);
    crown.position.set(x,2.8,z); crown.castShadow=true; world.add(crown);
  }
}
const lampMat=mat(0x26333b,.45,.55);
for(let x=-75;x<=75;x+=30) for(let z=-75;z<=75;z+=30){
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,5,7),lampMat);
  pole.position.set(x+5,2.5,z+5); world.add(pole);
  box(world,x+5,5,z+5,.8,.12,.35,mat(0xf4e8bb),false);
}

// Player, deliberately simple and readable at mobile scale
const player=new THREE.Group(); scene.add(player);
const body= new THREE.Mesh(new THREE.CapsuleGeometry(.48,.85,4,8),mat(0x1d91b5));
body.position.y=1.05; body.castShadow=true; player.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(.36,12,10),mat(0xd5a27e));
head.position.y=1.92; head.castShadow=true; player.add(head);
const visor=box(player,0,1.98,.31,.43,.13,.08,mat(0x152a39));
player.position.set(0,0,3.5);

// Cars: parked and drivable
const cars=[];
function makeCar(x,z,color,rot=0){
  const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=rot;
  const paint=mat(color,.34,.55);
  box(g,0,.65,0,2.15,.72,4.1,paint);
  box(g,0,1.2,-.15,1.65,.68,2.05,mat(0x253e4a,.25,.3));
  for(const wx of [-1.08,1.08]) for(const wz of [-1.35,1.35]){
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.38,.38,.22,12),mat(0x111519));
    wheel.rotation.z=Math.PI/2; wheel.position.set(wx,.38,wz); g.add(wheel);
  }
  const light=mat(0xfff0bd,.3,0);
  box(g,-.72,.7,2.06,.35,.2,.05,light,false); box(g,.72,.7,2.06,.35,.2,.05,light,false);
  scene.add(g); cars.push({group:g,speed:0,heading:rot}); return g;
}
makeCar(5,4,0x168ab1); makeCar(-13,5,0xb94b3d,.15); makeCar(18,-12,0xc2a65d,Math.PI/2);
let activeCar=null;

// Ambient pedestrians
const npcs=[];
for(let i=0;i<13;i++){
  const n=new THREE.Group();
  const c=[0xd18b55,0x9e7eb8,0x4f9a78,0xb9b9c2][i%4];
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.28,.65,3,6),mat(c));
  torso.position.y=.78; n.add(torso);
  const face=new THREE.Mesh(new THREE.SphereGeometry(.22,8,7),mat(0xc99878)); face.position.y=1.48; n.add(face);
  n.position.set(THREE.MathUtils.randFloat(-55,55),0,THREE.MathUtils.randFloat(-55,55));
  n.userData={angle:Math.random()*Math.PI*2,turn:0.8+Math.random()*1.6};
  scene.add(n); npcs.push(n);
}

// Weather particles
const rainCount=900, rainGeo=new THREE.BufferGeometry(), rainPositions=new Float32Array(rainCount*3);
for(let i=0;i<rainCount;i++){rainPositions[i*3]=THREE.MathUtils.randFloatSpread(100);rainPositions[i*3+1]=Math.random()*45;rainPositions[i*3+2]=THREE.MathUtils.randFloatSpread(100);}
rainGeo.setAttribute("position",new THREE.BufferAttribute(rainPositions,3));
const rain=new THREE.Points(rainGeo,new THREE.PointsMaterial({color:0xb7dff2,size:.09,transparent:true,opacity:.7}));
rain.visible=false; scene.add(rain);
let weather="CLEAR", weatherTimer=0, worldTime=8*60, paused=true, started=false, inCar=false;
const keys={}; let joy={x:0,y:0};
let last=performance.now(), elapsed=0;

function notify(msg){toastEl.textContent=msg;toastEl.classList.add("show");clearTimeout(notify.timer);notify.timer=setTimeout(()=>toastEl.classList.remove("show"),1800);}
function setMode(){modeEl.textContent=inCar?"DRIVING":"ON FOOT";document.querySelector("#interactBtn").innerHTML=inCar?"EXIT<br><small>VEHICLE</small>":"ENTER<br><small>VEHICLE</small>";}
function nearestCar(){
  let best=null,dist=Infinity;
  for(const c of cars){const d=c.group.position.distanceTo(player.position);if(d<dist){dist=d;best=c;}}
  return dist<5?best:null;
}
function interact(){
  if(inCar){inCar=false;player.visible=true;player.position.copy(activeCar.group.position).add(new THREE.Vector3(2,0,0));activeCar.speed=0;activeCar=null;notify("YOU LEFT THE VEHICLE");}
  else {const c=nearestCar();if(c){activeCar=c;inCar=true;player.visible=false;notify("VEHICLE READY — DRIVE");}else notify("MOVE CLOSER TO A CAR");}
  setMode();
}
function start(){started=true;paused=false;menu.classList.add("hidden");pauseScreen.classList.add("hidden");hud.classList.remove("hidden");notify("WELCOME TO THE CITY");}
function pause(){paused=true;pauseScreen.classList.remove("hidden");}
function resume(){paused=false;pauseScreen.classList.add("hidden");last=performance.now();}
document.querySelector("#startBtn").addEventListener("click",start);
document.querySelector("#pauseBtn").addEventListener("click",pause);
document.querySelector("#resumeBtn").addEventListener("click",resume);
document.querySelector("#restartBtn").addEventListener("click",()=>{player.position.set(0,0,3.5);for(const c of cars)c.speed=0;activeCar=null;inCar=false;player.visible=true;setMode();resume();notify("WORLD RESET");});
document.querySelector("#interactBtn").addEventListener("click",interact);
document.querySelector("#jumpBtn").addEventListener("pointerdown",()=>{if(!inCar&&player.position.y<.06)player.userData.vy=6.8;});

// Keyboard support
addEventListener("keydown",e=>{keys[e.key.toLowerCase()]=true;if(e.key===" "&&!inCar&&player.position.y<.06)player.userData.vy=6.8;if(e.key.toLowerCase()==="e")interact();if(e.key==="Escape"&&started){paused?resume():pause();}});
addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);

// Thumb joystick
const joyEl=document.querySelector("#joystick"),stick=document.querySelector("#stick");
let joyPointer=null;
joyEl.addEventListener("pointerdown",e=>{joyPointer=e.pointerId;joyEl.setPointerCapture(e.pointerId);moveJoy(e);});
joyEl.addEventListener("pointermove",e=>{if(e.pointerId===joyPointer)moveJoy(e);});
function moveJoy(e){const r=joyEl.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=35,len=Math.hypot(dx,dy);if(len>max){dx=dx/len*max;dy=dy/len*max;}joy.x=dx/max;joy.y=dy/max;stick.style.transform=`translate(${dx}px,${dy}px)`;}
function releaseJoy(e){if(e.pointerId===joyPointer){joyPointer=null;joy.x=joy.y=0;stick.style.transform="translate(0,0)";}}
joyEl.addEventListener("pointerup",releaseJoy);joyEl.addEventListener("pointercancel",releaseJoy);

function blocked(x,z){
  for(const c of colliders) if(Math.abs(x-c.x)<c.w/2+.6&&Math.abs(z-c.z)<c.d/2+.6)return true;
  return false;
}
function update(dt){
  elapsed+=dt; worldTime=(worldTime+dt*1.4)%(24*60);
  const hour=Math.floor(worldTime/60),minute=Math.floor(worldTime%60);
  clockEl.textContent=`${String(hour).padStart(2,"0")}:${String(minute).padStart(2,"0")}`;
  weatherTimer+=dt;
  if(weatherTimer>42){weatherTimer=0;weather=Math.random()>.68?"RAIN":"CLEAR";rain.visible=weather==="RAIN";weatherEl.textContent=weather;notify(weather==="RAIN"?"RAIN MOVING IN":"SKIES CLEARING");}
  const daylight=Math.max(.18,Math.sin((worldTime/1440)*Math.PI*2-Math.PI/2)*.5+.5);
  sun.intensity=.35+daylight*2.1; hemi.intensity=.45+daylight*.95;
  scene.background.setHSL(.56,.25,.12+daylight*.38);
  scene.fog.color.copy(scene.background);
  sun.position.set(Math.cos(worldTime/1440*Math.PI*2)*90,40+daylight*65,Math.sin(worldTime/1440*Math.PI*2)*90);

  let forward=0,side=0;
  if(keys.w||keys.arrowup)forward+=1;if(keys.s||keys.arrowdown)forward-=1;
  if(keys.a||keys.arrowleft)side-=1;if(keys.d||keys.arrowright)side+=1;
  forward+=-joy.y;side+=joy.x;
  const mag=Math.hypot(forward,side);if(mag>1){forward/=mag;side/=mag;}
  if(inCar&&activeCar){
    const c=activeCar;
    c.speed+=(forward*17-c.speed*1.5)*dt;
    c.speed=THREE.MathUtils.clamp(c.speed,-8,24);
    c.heading+=side*dt*(.9+Math.abs(c.speed)*.035)*(c.speed<0?-1:1);
    c.group.rotation.y=c.heading;
    const nx=c.group.position.x+Math.sin(c.heading)*c.speed*dt;
    const nz=c.group.position.z+Math.cos(c.heading)*c.speed*dt;
    if(!blocked(nx,nz)){c.group.position.x=nx;c.group.position.z=nz;}else c.speed=0;
  } else {
    const speed=7.2;
    const angle=camera.rotation.y;
    const dx=(Math.sin(angle)*forward+Math.cos(angle)*side)*speed*dt;
    const dz=(Math.cos(angle)*forward-Math.sin(angle)*side)*speed*dt;
    const nx=player.position.x+dx,nz=player.position.z+dz;
    if(!blocked(nx,player.position.z))player.position.x=nx;
    if(!blocked(player.position.x,nz))player.position.z=nz;
    if(mag>.05)player.rotation.y=Math.atan2(dx,dz);
    player.userData.vy=(player.userData.vy||0)-18*dt;
    player.position.y=Math.max(0,player.position.y+player.userData.vy*dt);
    if(player.position.y===0)player.userData.vy=0;
  }
  for(const n of npcs){
    n.userData.turn-=dt;if(n.userData.turn<0){n.userData.turn=1+Math.random()*2;n.userData.angle+=THREE.MathUtils.randFloat(-1.7,1.7);}
    n.position.x+=Math.sin(n.userData.angle)*dt*1.2;n.position.z+=Math.cos(n.userData.angle)*dt*1.2;
    n.position.x=THREE.MathUtils.clamp(n.position.x,-82,82);n.position.z=THREE.MathUtils.clamp(n.position.z,-82,82);
    n.rotation.y=n.userData.angle;
  }
  if(weather==="RAIN"){
    const p=rain.geometry.attributes.position;
    for(let i=0;i<rainCount;i++){p.array[i*3+1]-=dt*28;if(p.array[i*3+1]<0){p.array[i*3+1]=45;p.array[i*3]=THREE.MathUtils.randFloatSpread(100);p.array[i*3+2]=THREE.MathUtils.randFloatSpread(100);}}
    p.needsUpdate=true;rain.position.x=(inCar?activeCar.group.position.x:player.position.x);rain.position.z=(inCar?activeCar.group.position.z:player.position.z);
  }
  const target=inCar?activeCar.group.position:player.position;
  const desired=new THREE.Vector3(target.x+Math.sin(camera.rotation.y)*-10, target.y+6.3, target.z+Math.cos(camera.rotation.y)*-10);
  camera.position.lerp(desired,1-Math.pow(.001,dt));
  camera.lookAt(target.x,target.y+1.1,target.z);
  if(!inCar&&nearestCar()){} 
}
function animate(now){
  requestAnimationFrame(animate);
  const dt=Math.min((now-last)/1000,.04);last=now;
  if(!paused&&started)update(dt);
  renderer.render(scene,camera);
}
requestAnimationFrame(animate);
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));});
setMode();
