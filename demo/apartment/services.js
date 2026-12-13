import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {data} from './systems.js?v=rev64';
// Геометрия P4 в координатах обмера. В локальной системе Three ось Y направлена вверх.
export function infrastructure(scene,items){
 const base=new T.Group(); base.name='Инженерия • эскиз';base.position.x=3.1;base.rotation.y=Math.PI;scene.add(base);
 const ivory='#eeeae4',edge='#a9a49c',grey='#c6c2ba',ink='#303635',led='#ffe5bc',steel='#858985',brass='#a68a56',blue='#427e9c',red='#b85846';
 const palette={},geo=new Map(),moving=[],panels=[],routes=[],pins=[],parts=[];
 const mat=color=>palette[color]??=new T.MeshStandardMaterial({color,roughness:.65,metalness:color===steel?.33:.05,emissive:color===led?'#ffc884':'#000000',emissiveIntensity:.75});
 const vec=([x,y,z])=>new T.Vector3(x,z,y);
 function part(id,name,p,g,col){
  const o=new T.Mesh(g,mat(col));o.name=id+' · '+name;o.userData.point=id;o.position.copy(vec(p));base.add(o);parts.push(o);return o;
 }
 function box(id,n,x,y,z,w,d,h,c,r=0){
  const k=[w,d,h,r].join('/');
  if(!geo.has(k))geo.set(k,r?new RoundedBoxGeometry(w,h,d,2,Math.min(w/2,d/2,h/2,r)):new T.BoxGeometry(w,h,d));
  return part(id,n,[x,y,z],geo.get(k),c);
 }
 function pipe(id,n,a,b,r,c){
  const A=vec(a),B=vec(b),d=B.clone().sub(A);
  const o=part(id,n,a,new T.CylinderGeometry(r,r,d.length(),16),c);
  o.position.addScaledVector(d,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;
 }
 function run(id,n,path,r,c){path.slice(1).forEach((p,i)=>pipe(id,n,path[i],p,r,c))}
 function hinge(o,x,y,sign){
  const pivot=new T.Group();pivot.position.set(x,0,y);base.add(pivot);o.position.sub(pivot.position);pivot.add(o);moving.push([pivot,sign]);
 }
 function cover(o){panels.push(o);return o}
 function recess(id,x,y,z,w,d,h,col=grey){
  box(id,'спинка',x,y-d/2+.009,z,w,.018,h,col);
  for(const s of [-1,1]){
   box(id,'боковина',x+s*(w/2-.009),y+.009,z,.018,d-.018,h,col);
   box(id,'перемычка',x,y+.009,z+s*(h/2-.009),w-.036,d-.018,.018,col);
  }
 }
 // Заменяем только глухие условные корпуса и съёмные панели.
 const cutouts=/^Тумба кухни\.(001|003)$|^Верхний шкаф до потолка\.001$/;
 for(const [room,o] of items){
   const removed=[];
   o.scene.traverse(m=>{
    if(!m.isMesh)return;
    const n=m.name.replaceAll('_',' ').replace(/([^0-9.])([0-9]{3})$/,'$1.$2');
    if(cutouts.test(n)||m.userData.replaced){removed.push(m);return;}
    if(m.userData.servicePanel)panels.push(m);
    if(/^Матовые фасады|^Под фасадом|^Фасад угловой$|^Фасад тумбы$|^Профиль ящика тумбы|^(Фасад|Врезной профиль)\.(003|001)$|^(Нижний фасад верхнего шкафа|Фасад антресоли)\.001$/.test(n)){
     m.userData.original=m.visible;panels.push(m)
    }
   });
   for(const m of removed){m.removeFromParent();o.over=o.over.filter(q=>q!==m)}
 }
 recess('E7',8.3575,3.213,.419,.515,.606,.65,ivory);
 recess('E14',8.355,3.213,2.09,.61,.606,.88);
 box('E14','блок питания',8.34,3.004,2.296,.26,.124,.082,steel,.01);
 box('E14','полка',8.35,3.19,2.245,.55,.49,.02,grey);
 // Газовая секция открыта спереди после снятия экрана. Нет трассы к вымышленному стояку.
 recess('GAS',9.3665,3.213,.419,.303,.606,.65,ivory);
 for(const z of [.16,.57])for(let i=0;i<4;i++)cover(box('GAS','условная перфорация',9.35,3.541,z+i*.011,.186,.002,.004,steel));
 for(const z of [.24,.58])pipe('GAS','опора',[9.35,2.928,z],[9.35,3.29,z],.007,steel);
 pipe('GAS','образец доступного участка',[9.35,3.29,.21],[9.35,3.29,.614],.013,steel);
 pipe('GAS','кран · условная отметка',[9.35,3.29,.40],[9.35,3.29,.48],.027,brass);
 box('GAS','рукоять',9.35,3.332,.446,.113,.025,.023,'#dfac44',.006);
 // Техшкаф на стене WC. Нижняя и верхняя плоскость открыты для обслуживания.
 for(const s of [-1,1]){
  const y=3.25+s*.313;
  box('B1','боковина',4.883,y,1.828,.326,.018,1.254,grey,.003);
  const door=box('B1','створка',5.057,3.2495+s*.1555,1.829,.018,.304,1.246,ivory,.004);
  hinge(door,5.066,3.2495+s*.3075,s<0?1:-1);
 }
 box('B1','верхний добор',4.883,3.25,2.464,.326,.644,.018,grey,.003);
 box('B1','монтажная плоскость',4.729,3.25,1.955,.018,.36,.67,steel);
 box('B1','ID 50 V · 433×853×257',4.8665,3.25,1.9565,.257,.433,.853,'#edece8',.068);
 box('B1','панель',4.995,3.25,1.787,.011,.133,.178,ink,.005);
 for(let i=0;i<3;i++)box('B1','индикатор',5.001,3.21+i*.04,1.752,.003,.017,.007,led);
 box('B1','дисплей',5.002,3.25,1.821,.003,.069,.023,blue);
 for(const s of [-1,1]){
  const y=3.25+.05*s;
  pipe('B1','патрубок',[4.835,y,1.54],[4.835,y,1.449],.012,steel);
  pipe('B1','маркировка',[4.835,y,1.477],[4.835,y,1.508],.015,s<0?blue:red);
  run('B1','демонтируемая подводка',[[4.835,y,1.45],[4.835,y,1.39],[4.72,y,1.39]],.011,steel);
 }
 box('B1','группа безопасности · резерв',4.838,3.18,1.434,.048,.083,.05,brass,.009);
 // Никакой счётчик или ввод не объявляется существующим по координате модели.
 // Removable vanity front, cold water manifold at the far side of the basin.
 box('W1','основание',7.205,3.085,.519,.03,.175,.458,grey);
 for(const z of [.32,.71])pipe('W1','кронштейн',[7.188,3.085,z],[6.955,3.085,z],.009,steel);
 pipe('W1','условная сборка',[6.955,3.085,.305],[6.955,3.085,.735],.012,steel);
 for(const [z,c,r] of [[.356,brass,.023],[.46,steel,.046],[.576,brass,.033],[.694,brass,.027]])
   pipe('W1','арматура',[6.955,3.085,z-.035],[6.955,3.085,z+.035],r,c);
 box('W1','ручной кран',6.92,3.085,.356,.025,.102,.018,blue);
 box('H3','привод ХВС',6.885,3.085,.694,.11,.129,.095,ivory,.011);
 pipe('W1','фильтр',[6.955,3.085,.576],[6.955,3.155,.521],.023,brass);
 pipe('W1','резерв учёта ХВС',[6.955,3.085,.46],[6.886,3.085,.46],.049,steel);
 pipe('W1','циферблат',[6.886,3.085,.46],[6.881,3.085,.46],.04,ivory);
 run('W3','сифон',[[6.9425,3.30,.775],[6.9425,3.30,.57],[7.035,3.30,.57],[7.035,3.30,.666],[7.23,3.30,.666]],.021,steel);
 for(const [dy,c] of [[.096,blue],[.174,red]])pipe('W3','сервисный вентиль',[7.23,3.3+dy,.5],[7.08,3.3+dy,.5],.018,c);
 for(const [id,x,y,z,back] of [['W6',7.764,3.98,.61,3.65]]){
  const wall=id==='W3'?2.969:3.552;
  run(id,'сифон',[[x,y,z],[x,y,z-.19],[x,y-.091,z-.19],[x,y-.091,z-.1],[x,wall,z-.1]],.021,steel);
  for(const s of [-1,1])pipe(id,'сервисный вентиль',[x+s*.131,wall,z-.28],[x+s*.131,back+.096,z-.28],.018,s>0?blue:red);
 }
 for(const [id,wall,y,z,side] of [['E1',3.228,3.81,1.52,1],['N1',4.62,3.76,1.55,-1]]){
  const x=wall+.085*side;
  for(const s of [-1,1]){
   box(id,'стойка',x,y+s*.253,z,.17,.014,.70,grey);
   box(id,'полка',x,y,z+s*.343,.17,.49,.014,grey);
  }
  box(id,'основание',wall+side*.008,y,z,.016,.49,.67,grey);
  const front=box(id,'технический фасад',wall+.181*side,y,z,.019,.517,.681,ivory,.004);
  hinge(front,wall+.191*side,y-.259,side);
  if(id==='E1'){
   for(let j=0;j<3;j++)box(id,'рейка',wall+.026,y,z-.193+j*.19,.024,.475,.034,steel);
   for(let j=0;j<3;j++)for(let i=0;i<9;i++){
    box(id,'модуль · условный',x,y-.188+i*.047,z-.193+j*.19,.095,.044,.116,ivory,.003);
    box(id,'рычаг',x+.054,y-.188+i*.047,z-.181+j*.19,.02,.031,.048,ink);
   }
  }else{
   for(let j=0;j<3;j++){
    box('N1','полка',x,y,z-.242+j*.194,.154,.47,.014,grey);
    box(j===1?'H1':'N1',['коммутатор','локальный сервер','маршрутизатор'][j],x,y,z-.195+j*.194,.126,.31-j*.04,.078,ink,.012);
    for(let i=0;i<5;i++)box('N1','индикатор',x-.065,y-.065+i*.031,z-.193+j*.194,.008,.01,.006,'#9bdebc');
   }
  }
 }
 // Координаты центра корпуса, глубина пластины 14 мм. Все отступы требуют сверки с изделиями.
 for(const [id,p] of Object.entries(data.nodes)){
  if(!p.face)continue;
  const [x,y,z]=p.p, [a,b]=p.face;
  const sensor=id.startsWith('S')||['CH4','CO','H2','H4'].includes(id),socket=p.pair,lan=id.startsWith('N'),vent=id.startsWith('V');
  const w=vent?.27:socket?.157:id==='H4'?.16:.083,h=vent?.15:id==='H4'?.11:.083,d=sensor?.031:.014;
  function face(title,u,v,f,l,height,depth,color,rad=.002){
   return box(id,title,x+a*f+b*u,y+b*f-a*u,z+v,a?depth:l,a?l:depth,height,color,rad);
  }
  face(p.name,0,0,0,w,h,d,ivory,.006);
  if(vent){for(let j=-4;j<=4;j++)face('щель',0,j*.014,.008,.236,.006,.003,steel);continue}
  if(sensor){face('индикатор',0,0,d*.5,.014,.007,.003,ink);continue}
  if(socket||lan){
   for(const u of socket?[-.036,.036]:[0]){
    face('вставка',u,0,.008,.057,.058,.004,grey);
    for(const sign of [-1,1])face('контакт',u+sign*.011,0,.011,lan?.016:.006,lan?.014:.006,.003,ink);
   }
  }else face('клавиша',0,0,.009,.058,.061,.006,grey);
 }
 for(const id of ['S1','S2','S3','S4','S13']){
  const [x,y,z]=data.nodes[id].p;box(id,'контакт',x,y,z,.055,id==='S2'?.020:.042,.016,ivory,.004);
 }
 for(const x of [.36,2.735])box(x<1?'L9':'L10','свет ниши',x,.31,1.114,.35,.041,.012,led);
 box('L13','ночной свет',.714,1.719,.136,.012,.65,.025,led);
 box('L18','поворот',.006,2.99,.16,.012,.18,.036,led);
 box('L2','линия над проходом',1.55,1.55,2.5415,1.69,.041,.017,led);
 box('L4','прихожая',4.04,3.84,2.5415,.04,1.6,.017,led);
 box('L3','свет над рабочей зоной',8.738,4.03,2.5415,1.56,.04,.017,led);
 box('L16','линия медиа',3.074,3.86,1.854,.027,1.22,.012,led);
 box('E3','розетка проектора',.791,3.96,2.533,.106,.106,.034,ivory,.005);
 for(const id of ['E6','E7','E12']){const [x,y,z]=data.nodes[id].p;box(id,'сервисный блок',x,2.965,z,.115,.074,.091,ivory,.006);box(id,'вставка',x,3.004,z,.068,.006,.062,steel)}
 // Разрывы показывают, что связь не назначает маршрут монтажа.
 for(const [type,points] of data.paths){
   if(type==='light'||(type==='waste'&&points.at(-1)[2]<0))continue;
   const g=new T.BufferGeometry().setFromPoints(points.map(vec));
   const obj=new T.Line(g,new T.LineDashedMaterial({color:data.colors[type],dashSize:.07,gapSize:.038,depthTest:false,depthWrite:false,transparent:true,opacity:.93}));
   obj.computeLineDistances();obj.renderOrder=500;obj.name=type+' • гипотеза';obj.layers.set(1);base.add(obj);routes.push([type,obj]);
 }
 for(const [id,p] of Object.entries(data.nodes)){
  const ball=new T.Mesh(new T.SphereGeometry(.044,10,8),new T.MeshBasicMaterial({color:data.colors[p.layer],transparent:true,depthTest:false,depthWrite:false}));
  ball.position.copy(vec(p.p));ball.userData.point=id;ball.renderOrder=501;ball.layers.set(1);base.add(ball);pins.push(ball)
 }
 // Indicative EMM envelope at each intake, quantity subject to window survey.
 for(const [id,x,y] of [["V1",.024,4.76],["V6",10.106,4.51]]){
  box(id,"EMM · примерка",x,y,2.13,.046,.402,.027,ivory,.005);
  box(id,"Щель",x+(id==="V1"?1:-1)*.022,y,2.137,.004,.36,.004,ink);
 }
 let layer='interior',opened=false;
 function show(mode,k=layer,open=opened,choose=''){
   layer=k;opened=open;
   const section=mode==='cut'||mode==='room',full=mode==='whole';
   for(const o of parts){
    const ceiling=o.position.y>2.51;
    const room=o.position.x<3.12;
    o.visible=(!ceiling||!(section||full))&&(!section||o.position.y<1.17)&& (mode!=='room'||room);
    if(o.parent!==base&&section)o.visible=false;
   }
   for(const o of panels)o.visible=!open&&(!section||o.userData.point==='W1'||o.userData.point==='GAS'||!(o.name.includes('шкафа')||o.name.includes('антресоли')));
   for(const [p,s] of moving)p.rotation.y=s*1.55334*(+open);
   for(const [key,obj] of routes)obj.visible=(k===key||k==='all'||k==='water'&&key==='hot')&&mode!=='room';
   for(const o of pins){
     const n=data.nodes[o.userData.point];o.visible=(k==='all'||k===n.layer)&&(['whole','cut'].includes(mode)||n.room===({entry:'r',room:'r',bed:'r',wet:'b',kitchen:'k',hall:'h'})[mode]);
     o.scale.setScalar(o.userData.point===choose?1.75:1)
   }
 }
 return {show,parts,moving,panels,base,pins,routes};
}
