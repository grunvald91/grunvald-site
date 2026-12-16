export {};
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {sections,pieces} from './sections-data.js?v=rev70';
const $=s=>document.getElementById(s);
const dlg=$('sections'),room=$('zone7'),face=$('surface7'),space=$('space7'),slot=$('canvas7');
let renderer,orbit,observer;
const scene=new T.Scene(),group=new T.Group(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,60000);
scene.background=new T.Color('#e6e9e3');
scene.add(group,new T.HemisphereLight(0xfffaf4,0xe3ede9,1.9));
const sun=new T.DirectionalLight(0xfff8eb,1.8);
sun.position.set(1,3,2);scene.add(sun);
function draw(){renderer?.render(scene,camera)}
let radius;
function resize(){
 if(!renderer||!dlg.open)return;
 const w=slot.clientWidth,h=slot.clientHeight;
 const a=w/h,r=radius/Math.min(1,a);
 Object.assign(camera,{left:-r*a,right:r*a,top:r,bottom:-r});
 camera.updateProjectionMatrix();renderer.setSize(w,h); draw();
}
function block(dim,pos,color){
 const g=new T.BoxGeometry(...dim),mesh=new T.Mesh(g,new T.MeshStandardMaterial({color}));
 mesh.position.set(...pos);
 mesh.add(new T.LineSegments(new T.EdgesGeometry(g),new T.LineBasicMaterial({color:0x344742,transparent:true,opacity:.32})));
 group.add(mesh);
}
function rebuild(){
 const k=room.value,s=sections[k],f=face.value;
 group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});group.clear();
 const fit=f==='fit',wall=f==='wall',ceiling=f==='ceiling';
 space.disabled=fit;
 let notes='';
 if(fit){
  const xs=s.poly.map(p=>p[0]),ys=s.poly.map(p=>p[1]),cx=500*(Math.max(...xs)+Math.min(...xs)),cy=500*(Math.max(...ys)+Math.min(...ys));
  const xy=s.poly.map(([x,y])=>new T.Vector2(1000*x-cx,cy-1000*y));
  const slab=new T.Mesh(new T.ShapeGeometry(new T.Shape(xy)),new T.MeshStandardMaterial({color:0xbeb9ac,side:T.DoubleSide}));
  slab.rotation.x=-Math.PI/2;slab.position.y=-s.h/2;group.add(slab);
  const ceilingLine=new T.LineLoop(new T.BufferGeometry().setFromPoints(xy.map(v=>new T.Vector3(v.x,s.h/2,-v.y))),new T.LineBasicMaterial({color:0x277562}));
  group.add(ceilingLine);
  for(const [id,[x,y,z,a,b,c]] of pieces){
   const zone=['UP','FR','BASE','TABLE'].includes(id)?'4':['WET','BOIL'].includes(id)?'W':id==='HALL'?'1':'8';
   if(zone===k)block([a,c,b],[x+a/2-cx,z+c/2-s.h/2,y+b/2-cy],['UP','FR','BR','BOIL','HALL','DIV'].includes(id)?'#90b2a7':'#dbc6a9');
  }
  radius=0.59*Math.hypot((Math.max(...xs)-Math.min(...xs))*1000,(Math.max(...ys)-Math.min(...ys))*1000,s.h);
  notes='<b>Контур потолка и детали B</b><p>Зелёным отмечены изделия с изменением высоты. Закрытое положение. Без оборудования вне мебели.</p>'+({'8':'BR · выход 30 / 38 мм<br>DIV · сверху 10 мм','4':'FR · сверху 20 мм<br>UP · добор, остаток 4 мм','1':'HALL · верх 10 мм, за шкафом 53 мм','W':'BOIL · верх 77 мм<br>WET · 1400 мм в поле 1512 мм'})[k];
 }else{
  const stack=s[f],delta=+space.value,total=stack.reduce((a,v)=>a+v[1],0);
  radius=234;const sign=ceiling?-1:1;
  let t=-(total+stack.length*delta)/2;
  const place=(w,h,color,offset)=>block(wall?[w,210,h]:[w,h,210],wall?[0,0,offset]:[0,offset*sign,0],color);
  place(300,24,'#696e69',t-12);
  for(const [name,h,c] of stack){
   t+=delta;place(300-(f==='floor'&&name===stack.at(-1)[0]?2*s.gap:0),h,c,t+h/2);t+=h;
  }
  notes='<b>От основания · '+total.toFixed(1)+' мм</b>'+stack.map(([n,h,c])=>'<div class="band7"><i style="background:'+c+'"></i>'+n+'<strong>'+h+' мм</strong></div>').join('')+
   (f==='floor'?'<p>Краевой зазор '+s.gap+' мм с каждой стороны, уточнить по системе.</p>':'')+'<small>Тёмный блок условный. Разнос слоёв только для показа. Грунт без расчётной толщины.</small>';
 }
 $('info7').innerHTML=notes;
 $('height7').textContent=s.name+' · высота '+s.h.toFixed(1)+' мм';
 camera.zoom=1;camera.position.set(...(wall?[440,240,680]:[440,ceiling?-380:380,600])).normalize().multiplyScalar(3*radius);
 camera.lookAt(0,0,0); orbit?.target.set(0,0,0);orbit?.update();resize();
}
function open7(){
 dlg.showModal();
 if(!renderer){
  try{renderer=new T.WebGLRenderer({antialias:true})}catch{slot.textContent='Для вращения образца нужен WebGL. Состав указан в списке.';rebuild();return}
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));slot.append(renderer.domElement);
  orbit=new OrbitControls(camera,renderer.domElement);orbit.enablePan=false;orbit.addEventListener('change',draw);
  observer=new ResizeObserver(resize);observer.observe(slot);
 }
 rebuild();
}
$('open7').onclick=open7;$('close7').onclick=()=>dlg.close();
room.onchange=face.onchange=space.oninput=rebuild;
const query=new URLSearchParams(location.search);
if(query.has('section')){
 if([...face.options].some(o=>o.value===query.get('section')))face.value=query.get('section');
 if(Object.hasOwn(sections,query.get('zone')))room.value=query.get('zone');
 open7();
}
