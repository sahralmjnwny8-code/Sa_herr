import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { firebaseConfig, firebaseReady } from "./firebase-config.js";

const canvas=document.querySelector("#game");
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();
scene.background=new THREE.Color(0x07101e);
scene.fog=new THREE.Fog(0x07101e,18,58);
const camera=new THREE.PerspectiveCamera(75,innerWidth/innerHeight,.1,100);
const player={x:0,z:5,yaw:0,pitch:0,speed:5,role:"crew",tasks:0};
const clock=new THREE.Clock();
const keys={};
let active=false,room="LOCAL",bots=[],nearTask=null;
const mat=(color,roughness=.8)=>new THREE.MeshStandardMaterial({color,roughness});
scene.add(new THREE.HemisphereLight(0x9fc8ff,0x1a2434,2));
const light=new THREE.DirectionalLight(0xffffff,2.2);light.position.set(-8,15,8);light.castShadow=true;scene.add(light);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(42,42),mat(0x26384b));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const grid=new THREE.GridHelper(42,42,0x53718d,0x30465d);grid.position.y=.012;scene.add(grid);
function box(x,y,z,sx,sy,sz,color){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m}
function wall(x,z,sx,sz){box(x,1.5,z,sx,3,sz,0x526a7d)}
wall(0,-12,24,1);wall(0,12,24,1);wall(-12,0,1,24);wall(12,0,1,24);
wall(-5,-5,1,8);wall(5,4,1,8);wall(0,1,6,1);
for(let i=0;i<7;i++){const x=-8+(i%4)*5,z=-8+Math.floor(i/4)*13;box(x,.55,z,2,1,1.5,0x334f68);box(x,.9,z-.77,1.3,.35,.08,0x20a5bb)}
const taskSpots=[[-8,7],[8,7],[-8,-8],[8,-7],[0,9]];
const taskMeshes=[];
for(const [x,z] of taskSpots){const o=new THREE.Mesh(new THREE.BoxGeometry(.8,.8,.8),new THREE.MeshStandardMaterial({color:0x20d6d0,emissive:0x075d62}));o.position.set(x,.8,z);o.userData.task=true;scene.add(o);taskMeshes.push(o)}
function makeCrew(color,x,z,isBot=false){const g=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.85,5,10),mat(color));body.position.y=1;body.castShadow=true;g.add(body);const visor=new THREE.Mesh(new THREE.SphereGeometry(.28,16,12),new THREE.MeshStandardMaterial({color:0x9eeaff,metalness:.25,roughness:.15}));visor.scale.set(1,.65,.25);visor.position.set(0,1.45,-.35);g.add(visor);g.position.set(x,0,z);scene.add(g);return {mesh:g,isBot,goal:new THREE.Vector3((Math.random()-.5)*16,0,(Math.random()-.5)*16),timer:0}}
const colors=[0xff5b65,0x55c7ff,0xffd34e,0xa47bff,0x55df9a,0xff9d48,0xff82cf,0xd2e2ee,0x8aab54,0x55b5a9,0xb9a0ff];
for(let i=0;i<7;i++)bots.push(makeCrew(colors[i+1],-8+i*2.5,-2+(i%2)*3,true));
const playerModel=makeCrew(colors[0],0,5,false);
const ray=new THREE.Raycaster();const center=new THREE.Vector2(0,0);
function say(t){document.querySelector("#notice").textContent=t}
function updateHUD(){document.querySelector("#taskLabel").textContent=`المهام: ${player.tasks}/3`;document.querySelector("#roleLabel").textContent=`الدور: ${player.role==="impostor"?"المخرّب":"عضو طاقم"}`;document.querySelector("#roomLabel").textContent=`الغرفة: ${room}`}
function start(role="crew"){player.role=role;player.tasks=0;active=true;document.querySelector("#menu").hidden=true;document.querySelector("#hud").hidden=false;updateHUD();say(role==="impostor"?"أنت المخرّب! تحرّك بحذر.":"أنجز المهام وتعاون مع الطاقم.");}
document.querySelector("#soloStart").onclick=()=>{room="LOCAL";start(Math.random()<.22?"impostor":"crew")};
document.querySelector("#createRoom").onclick=()=>{room=Math.random().toString(36).slice(2,8).toUpperCase();document.querySelector("#roomCode").value=room;document.querySelector("#roomInfo").textContent=firebaseReady?"تم إنشاء رمز الغرفة. أكمل إعداد قاعدة البيانات لتفعيل اللعب الشبكي.":"تم إنشاء رمز محلي للعرض فقط. أضف إعدادات Firebase لتفعيل اللعب عبر الإنترنت.";say("الغرفة جاهزة محلياً؛ الاتصال الشبكي يحتاج إعداد Firebase.")};
document.querySelector("#joinRoom").onclick=()=>{const c=document.querySelector("#roomCode").value.trim().toUpperCase();if(c.length<4){document.querySelector("#roomInfo").textContent="اكتب رمز غرفة صحيحاً.";return}room=c;document.querySelector("#roomInfo").textContent="تم قبول الرمز في وضع العرض المحلي. اللعب بين الأجهزة يحتاج إعداد Firebase.";start("crew")};
function interact(){if(!active)return;ray.setFromCamera(center,camera);const hits=ray.intersectObjects(taskMeshes);if(hits.length&&hits[0].distance<4){const obj=hits[0].object;if(!obj.userData.done){obj.userData.done=true;obj.material.color.set(0x4c6678);obj.material.emissive.set(0x000000);player.tasks=Math.min(3,player.tasks+1);updateHUD();say("أحسنت! أنجزت مهمة.");}else say("هذه المهمة منجزة بالفعل.");}else say("اقترب من جهاز المهمة وانظر إليه ثم اضغط استخدم.")};
document.querySelector("#useBtn").onclick=interact;
document.querySelector("#reportBtn").onclick=()=>say("اجتماع تجريبي: راجع اللاعبين وتحدث معهم. التصويت الشبكي قيد الإعداد.");
document.querySelectorAll("[data-move]").forEach(b=>{const k=b.dataset.move;b.addEventListener("pointerdown",e=>{e.preventDefault();keys["touch_"+k]=true});["pointerup","pointerleave","pointercancel"].forEach(ev=>b.addEventListener(ev,()=>keys["touch_"+k]=false))});
addEventListener("keydown",e=>{keys[e.key.toLowerCase()]=true;if(e.key==="e"||e.key===" " )interact()});
addEventListener("keyup",e=>keys[e.key.toLowerCase()]=false);
let dragging=false,lastX=0,lastY=0;
canvas.addEventListener("click",()=>{if(active&&innerWidth>700)canvas.requestPointerLock?.()});
document.addEventListener("pointerlockchange",()=>{dragging=document.pointerLockElement===canvas});
document.addEventListener("mousemove",e=>{if(dragging){player.yaw-=e.movementX*.002;player.pitch=Math.max(-1.1,Math.min(1.1,player.pitch-e.movementY*.002))}});
canvas.addEventListener("touchstart",e=>{if(!active)return;const t=e.touches[0];lastX=t.clientX;lastY=t.clientY},{passive:true});
canvas.addEventListener("touchmove",e=>{if(!active||e.touches.length!==1)return;const t=e.touches[0],dx=t.clientX-lastX,dy=t.clientY-lastY;lastX=t.clientX;lastY=t.clientY;player.yaw-=dx*.006;player.pitch=Math.max(-1,Math.min(1,player.pitch-dy*.006))},{passive:true});
function tick(dt){if(!active)return;let f=0,s=0;if(keys.w||keys.arrowup||keys.touch_forward)f++;if(keys.s||keys.arrowdown||keys.touch_back)f--;if(keys.a||keys.arrowleft||keys.touch_left)s--;if(keys.d||keys.arrowright||keys.touch_right)s++;const speed=player.speed*dt;player.x+=(-Math.sin(player.yaw)*f+Math.cos(player.yaw)*s)*speed;player.z+=(-Math.cos(player.yaw)*f-Math.sin(player.yaw)*s)*speed;player.x=THREE.MathUtils.clamp(player.x,-10.5,10.5);player.z=THREE.MathUtils.clamp(player.z,-10.5,10.5);playerModel.mesh.position.set(player.x,0,player.z);camera.position.set(player.x,1.55,player.z);camera.rotation.order="YXZ";camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;
for(const b of bots){b.timer-=dt;if(b.timer<=0){b.goal.set((Math.random()-.5)*18,0,(Math.random()-.5)*18);b.timer=3+Math.random()*4}const d=b.goal.clone().sub(b.mesh.position);if(d.length()>.2){d.normalize();b.mesh.position.addScaledVector(d,dt*1.25);b.mesh.rotation.y=Math.atan2(d.x,d.z)}}
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);tick(dt);for(const t of taskMeshes)if(!t.userData.done)t.rotation.y+=dt*.5;renderer.render(scene,camera)}
animate();
addEventListener("resize",()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
