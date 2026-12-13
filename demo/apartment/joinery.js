import * as T from 'three';
import {book} from './catalog.js?v=rev63';
const $=id=>document.getElementById(id);
const xyz=([x,y,z])=>new T.Vector3(3.1-x*.001,z*.001,-y*.001);
const delta=([x,y,z])=>new T.Vector3(-x*.001,z*.001,-y*.001);
export function createJoinery(camera,orbit,render,planUrl){

 const scene=new T.Scene(),group=new T.Group();
 scene.background=new T.Color('#353737');scene.add(group);
 const lamp=new T.DirectionalLight('#fff0d6',2.24);lamp.position.set(3,6,-3);
 scene.add(lamp,new T.HemisphereLight('#fffef6','#b19c8b',1.93));
 const data=book.products;let id='BR',meshes=[],bounds,scope;
 const deck=new T.Group();scene.add(deck);
 fetch(planUrl).then(r=>r.json()).then(plan=>{
  for(const zone of plan.zones){
   if(['B','2'].includes(zone.id))continue;
   const poly=zone.id==='3'?[[4.72,2.88],[7.28,2.88],[7.28,4.42],[4.72,4.42]]:zone.p;
   const g=new T.ShapeGeometry(new T.Shape(poly.map(([x,y])=>new T.Vector2(3.1-x,y))));g.rotateX(-Math.PI/2);
   const tile=new T.Mesh(g,new T.MeshStandardMaterial({color:'#827f76',side:T.DoubleSide}));
   tile.position.y=-.01;deck.add(tile);
  }
  render();
 });
 function fit(){
  const p=data[id],b=bounds;
  let v=new T.Vector3(...({'+Y':[.4,.32,-1],'-Y':[-.34,.3,1],'+X':[-1,.32,-.4],'-X':[1,.24,.3]}[p.front]));
  if(id==='BED'||id==='TABLE')v.y=1.5;
  if(scope==='all')v.set(0,1.9,-1);
  if(scope==='set')v.set(...({bed:[.22,.84,-1],entry:[-.2,.95,1],hall:[-.22,.34,1],wet:[-.3,.86,-1],kitchen:[-.47,1.12,-1]})[p.room]);
  orbit.enabled=true;orbit.minDistance=.28;orbit.maxDistance=60;orbit.maxPolarAngle=Math.PI*.94;
  camera.near=.012;camera.far=80;camera.fov=36;camera.updateProjectionMatrix();
  orbit.target.copy(xyz(b.map((a,i)=>a+(b[i+3]||0)/2)));
  let d=Math.max((b[5]+.34*b[4])*.002,(b[3]+b[4]*.35)*.002/camera.aspect,Math.hypot(...b.slice(3))*.0013);
  if(scope!=='one')d=Math.hypot(...b.slice(3))*.0018/Math.min(1,camera.aspect);
  camera.position.copy(orbit.target).add(v.normalize().multiplyScalar(d));orbit.update();render();
 }
 function pose(){
  const m=book.moves[$('movement').value],t=Number($('travel').value)/100;
  const target=m?.target||$('movement').value;
  $('percent').textContent=Math.round(t*100)+'%';
  $('openPart').textContent=t?'Закрыть':'Открыть';
  for(const [q,o,start] of meshes){
   o.visible=!(q.front&&$('peel').checked||q.mat==='tech'&&!$('wires').checked);
   o.position.copy(start);o.rotation.set(0,0,0);
   if(target==='extract'&&['extract','hatch'].includes(q.move)){
    o.position.add(delta([-970*Math.min(2*t,1),970*Math.max(2*t-1,0),0]));
   }else if(m&&q.move===target){
    const pivot=xyz(m.pivot),axis=m.axis==='x'?new T.Vector3(-1,0,0):new T.Vector3(0,1,0),angle=-m.angle*t*Math.PI/180;
    o.rotateOnAxis(axis,angle);
    o.position.sub(pivot).applyAxisAngle(axis,angle).add(pivot).addScaledVector(delta(m.shift),t);
   }
  }
  $('hint6').textContent=$('peel').checked?'Фасады сняты для осмотра.':m?m.label+' · '+(m.angle?Math.round(Math.abs(m.angle*t))+'°':Math.round((target==='extract'?1940:Math.hypot(...m.shift))*t)+' мм'):'Стационарная конструкция';
  if(m?.avoid&&!$('peel').checked)$('hint6').textContent+=' · По очереди с '+m.avoid.map(key=>book.moves[key].label).join(', ');
  render();
 }
 function show(key){
  id=Object.hasOwn(data,key)?key:'BR';const p=data[id];
  for(const o of group.children){o.geometry.dispose();o.material.dispose();for(const line of o.children){line.geometry.dispose();line.material.dispose()}}
  group.clear();meshes=[];$('product').value=id;
  scope=$('scope6').value;deck.visible=scope==='all';
  const chosen=book.parts.filter(q=>scope==='all'||q.product===id||scope==='set'&&data[q.product].room===p.room);
  const a=[0,1,2].map(j=>Math.min(...chosen.map(q=>q.box[j])));
  bounds=a.concat(a.map((x,j)=>Math.max(...chosen.map(q=>q.box[j]+q.box[j+3]))-x));
  for(const q of chosen)for(const [x,y,z,w,d,h] of q.solids||[q.box]){
   const geo=new T.BoxGeometry(w/1000,h/1000,d/1000);
   const mesh=new T.Mesh(geo,new T.MeshStandardMaterial({color:q.color,roughness:.72}));
   mesh.add(new T.LineSegments(new T.EdgesGeometry(geo),new T.LineBasicMaterial({color:'#3c382f',transparent:true,opacity:.46})));
   mesh.position.copy(xyz([x+w*.5,y+d*.5,z+h*.5]));
   group.add(mesh);meshes.push([q,mesh,mesh.position.clone()]);
  }
  $('movement').replaceChildren(...p.modes.map(k=>new Option(book.moves[k].label,k)));
  $('motion6').hidden=!p.modes.length;$('peel').checked=false;$('travel').value=0;
  $('wires').parentElement.hidden=!meshes.some(([q])=>q.mat==='tech');
  $('peel').parentElement.hidden=!meshes.some(([q])=>q.front);
  $('dimensions').textContent=p.box.slice(3).join(' × ')+' мм';
  $('capacity').textContent=p.litres?p.litres.toLocaleString('ru')+' л':'Без хранения';
  $('money').textContent=Math.round(p.cash).toLocaleString('ru')+' BYN';
  $('sheet6').href='06/drawings.html#'+id;
  $('sheet6').textContent='Чертёж и деталировка';
  $('comment6').textContent=p.note;
  $('where6').textContent='Интерьер · '+({bed:'спальня',entry:'гостиная',wet:'санузел',hall:'прихожая',kitchen:'кухня'})[p.room];
  pose();fit();
 }
 $('scope6').onchange=()=>show(id);
 $('product').replaceChildren(...Object.entries(data).map(([k,p])=>new Option(p.name,k)));
 $('movement').onchange=()=>{$('peel').checked=false;$('travel').value=0;pose()};
 $('openPart').onclick=()=>{$('peel').checked=false;$('travel').value=+$('travel').value?0:100;pose()};
 $('travel').oninput=()=>{$('peel').checked=false;pose()};
 $('wires').onchange=pose;$('peel').onchange=()=>{$('travel').value=0;pose()};
 return {scene,show,fit,room:()=>data[id].room};
}
