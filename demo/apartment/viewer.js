import {} from './sections.js?v=rev70';
import {setupAir,infoAir,drawAir} from './climate.js?v=rev64';
import {book as fittings} from './catalog.js?v=rev64';
import {createJoinery} from './joinery.js?v=rev64';
let inspection='',joinery;
import {spec,studio} from './studio.js?v=rev64';
import {infrastructure} from './services.js?v=rev64';
import {data as systems} from './systems.js?v=rev64';
let engineering, layer='interior', opened=false, focusId='';
import {addContact} from './ambient.js?v=rev64';
import {finish,lit} from './finish.js?v=rev70';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {softwareRenderer} from './software.js?v=rev64';
import {twoFingerDelta} from './gesture.js?v=touch-1';
import {createFitout} from './fitout.js?v=rev64';

const $=id=>document.getElementById(id);
const stage=$('stage'),photo=$('photo'),msg=$('status'),labels=$('labels'),controls=$('rightControls');
const tabs=[...document.querySelectorAll('[data-view]')];
const v=(...a)=>new T.Vector3(...a);
const rgb=(color,lit=false)=>new (lit?T.MeshStandardMaterial:T.MeshBasicMaterial)({color,side:T.DoubleSide});
const white=rgb('#b6b3ae'),gray=rgb('#94918d'),strip=rgb('#ffe3bc'),black=rgb('#393a39');
const lacquer=rgb('#d5d2cd',true),upperLacquer=rgb('#bfc0bd',true),pencil=rgb('#676a68'),joints=rgb('#b9b6b0');
const paintHall=rgb('#c9c7c1',true),trimHall=rgb('#aaa8a1',true);
const matteFloor=(colors)=>colors.map(c=>rgb(c,true));
const warmPlanks=matteFloor(['#aeaaa0','#b7b2a8','#b4aea4','#b1ada3']);
const stoneTiles=matteFloor(['#c3c0ba','#c8c5bf','#c5c2bc']);
const glazing=rgb('#ffffff');
const sky=new Uint8Array(32*64*4);
for(let y=0;y<64;y++)for(let x=0;x<32;x++){
 const d=4*(y*32+x),t=y/63;
 sky[d]=201-67*t;sky[d+1]=214-54*t;sky[d+2]=221-33*t;sky[d+3]=255;
}
const skyMap=new T.DataTexture(sky,32,64);
skyMap.colorSpace=T.SRGBColorSpace;skyMap.magFilter=T.LinearFilter;skyMap.minFilter=T.LinearFilter;skyMap.needsUpdate=true;glazing.map=skyMap;
const SRC='graphite/';
const textures={
 whole:['Вся квартира','Поверни модель, чтобы рассмотреть план с разных сторон.','whole','all'],
 cut:['План со срезом','Вид сверху с низкими стенами и без верхних секций.','cut','all'],
 room:['Комната сверху','Гостиная и спальня разделены дымчатым стеклом.','plan','room'],
 entry:['Гостиная','Проведи пальцем или мышью, чтобы повернуть взгляд.','room','room',[.041,1.53,-5.10],[1.65,1.23,-3.8],65],
 bed:['Спальня','Отдельный ракурс за перегородкой: кровать, шкафы и подсветка у изголовья.','bedroom','room',[2.54,1.59,-2.67],[1.45,1.04,-.85],67],
 kitchen:['Кухня','Общий вид гарнитура; мойку и угол можно рассмотреть крупнее.','kitchen','kitchen',[-4.44,1.55,-5.43],[-5.80,1.14,-4.17],75],
 wet:['Санузел · 45°','Столешница над стиральной машиной, зеркало с подсветкой и душевая.','bath','bath',[-2.896,1.56,-4.407],[-2.85,.94,-3.32],96],
 hall:['Коридор','Две линии на потолке, подсветка у пола и встроенный шкаф-купе.','hall','hall',[-.32,1.52,-4.814],[-3.19,1.27,-5.286],62]
};
const closeups={
 boiler:[[-3.10,1.683,-3.31],[-1.85,1.80,-3.25],68],
 panel:[[-.87,1.51,-4.58],[-.21,1.5,-3.84],66],
 network:[[-.53,1.44,-4.41],[-1.4,1.56,-3.72],63],
 valve:[[-6.35,.64,-4.356],[-6.25,.471,-3.36],57],
 manifold:[[-2.96,.79,-3.289],[-3.82,.532,-3.228],58],
 entrance:[[-.94,1.54,-5.215],[-1.009,1.15,-3.02],59],
 window:[[-5.564,1.365,-4.41],[-6.618,1.174,-3.59],76],
 shower:[[-3.435,1.51,-3.36],[-2.17,1.02,-4.005],79],
 kitchen:[[-5.205,1.557,-4.63],[-4.835,.884,-3.879],61],
 wet:[[-2.78,1.54,-3.79],[-3.87,.887,-3.483],74],
 wc:[[-3.19,1.36,-3.994],[-2.285,.674,-3.315],66],
 hall:[[-2.855,1.26,-4.543],[-2.91,1.239,-5.60],103],
 lightroom:[[1.25,1.48,-4.84],[1.65,2.52,-3.8],58],
 lightbed:[[2.74,1.55,-2.48],[1.35,1.91,-.44],58],
 lightkitchen:[[-5.43,1.47,-4.72],[-5.28,1.57,-3.55],61],
 lightwet:[[-2.69,1.44,-3.776],[-4.04,1.77,-3.546],78],
 lighthall:[[-.65,1.48,-5.1],[-3.25,2.51,-5.06],65]
};
const extraView={whole:['reverse','С другой стороны'],kitchen:['window','Плита и окно'],hall:['entrance','Входная зона'],wet:['shower','Душевая']};
const query=new URLSearchParams(location.search);
const original=query.get('view');
const alias={entryModel:'entry',kitchenModel:'kitchen',kitchenRender:'kitchen',render:'entry',bath:'wet'};
let mode=Object.hasOwn(textures,alias[original]??original)?(alias[original]??original):'entry';
let still=false;
let r,camera,orbit,pending=false,ready=false,sequence=0,detail='',heap=null;
const items=new Map(),assets=new Map(),tags=[],pointers=new Map();
const panAnchor=v(0,0,0),panRight=v(0,0,0),panUp=v(0,0,0),panOffset=v(0,0,0);
const sc=new T.Scene();sc.background=new T.Color('#323431');
const plan=new T.Group(),floors=new T.Group(),base=new T.Group();sc.add(plan,floors,base);
const {root,slidingPanel}=createFitout();
let bath, setShowerDoor;
const hall=root.getObjectByName('Прихожая');
const raw=new T.Group();raw.add(hall);sc.add(raw);
// Blender truncates some Cyrillic object names during export. Match stable prefixes, not suffixes.
const hallMotionNames=/раздвижная створка|вертикальный профиль створки/i;
// GLTFLoader removes punctuation (shell.007 becomes shell007).
const meshName=o=>o.name.replaceAll('_',' ').replace(/([^0-9.])([0-9]{3})$/,'$1.$2');
hall.traverse(o=>{
 if(!o.isMesh)return;
 if(hallMotionNames.test(meshName(o))){
  const moving=o.parent===slidingPanel;
  o.material=rgb(meshName(o).includes('профиль')?'#393939':moving?'#646866':'#bcb9b3');
 }else o.visible=false;
});
// GLB comes from the chosen Blender layout, already in apartment coordinates.
function foldScreen(scene){
 const first=new T.Group(),second=new T.Group();
 first.position.set(-2.015,0,-3.630);
 second.position.set(-2.2365,0,-3.8515);
 scene.add(first,second);
 for(const child of [...scene.children]){
  const n=meshName(child);
  if(/^Первая стеклянная|^Стык/.test(n))first.attach(child);
  if(/^Вторая стеклянная|^Ручка/.test(n))second.attach(child);
 }
 first.attach(second);
 return open=>{first.rotation.y=-1.42*Number(open);second.rotation.y=-2*first.rotation.y};
}
finish(hall,'hall',strip);
const loader=new GLTFLoader();
function model(name){
 if(assets.has(name))return assets.get(name);
 const p=loader.loadAsync(SRC+name+'.glb?v=rev64').then(({scene})=>{
  const entry={scene,over:[],roof:new Set()};
  const ceiling=/^Ceiling|Linear ceiling guide|Graphite lighting track|Recessed ceiling light|Black magnetic track|Dark ceiling rail|Ceiling line near window|Warm ceiling/i;
  const light=/warm continuous task lighting|return task lighting|ceiling line near window|recessed ceiling light|bed head lighting|low light under|warm ceiling|vanity perimeter lighting|floating vanity glow|linear ceiling guide|recessed plinth glow/i;
  const wall=/^West wall|^East wall|^Rear wall|^Entry end wall|^Window lintel|^Door lintel|^Dining wall|^Exterior wall|^Wall at doorway|^Window underwall|^Right wall|^Left wall|^Hall surveyed shell|^Window sill wall|^Oak door jamb|^Oak door header|^Linen curtain/i;
  let meshes=0, floorIndex=0;
  scene.traverse(o=>{
   if(!o.isMesh)return;meshes++;
   const n=meshName(o);
   if(o.material?.map){o.material.toneMapped=false;o.material.userData.fullAtlas=true;o.material.map.anisotropy=4;}
   if(light.test(n))o.material=strip;
   // Seat each light in its host. No bare suspended strips.
   if(/^(Linear ceiling guide|Graphite lighting track|Recessed ceiling light|Black magnetic track|Dark ceiling rail|Ceiling line near window|Warm ceiling)/i.test(n)){
     o.geometry.computeBoundingBox();o.position.y=2.55-o.geometry.boundingBox.max.y;
   }
   if(/^Low light under/.test(n)){o.visible=false;return;}
   if(/^Bed head lighting/.test(n)) {o.visible=false;return;}
   if(/^Floating vanity glow/.test(n)){o.visible=false;return;}
   if(/^Vanity perimeter lighting/.test(n)){o.position.z=.01;o.position.x=-.01;}
   if(/^Warm continuous task lighting|^Return task lighting/.test(n))o.position.y=.001;
   if(/^Recessed plinth glow/.test(n))o.position.z=.005;
   if(/^Private smoked panels/.test(n)){
     const a=o.geometry.attributes.position;o.geometry.computeBoundingBox();
     const center=o.geometry.boundingBox.getCenter(new T.Vector3()).x;
     for(let i=0;i<a.count;i++)a.setX(i,center+(a.getX(i)-center)*.574/.568);
   }
   if(/^Partition graphite frame/.test(n)){o.scale.y=2.55/2.515;o.position.y=-.012*o.scale.y;}
   if(/^Window underwall/.test(n))o.scale.y=.751/.766;
   if(/^Цельный подоконник/.test(n)){
    const pos=o.geometry.attributes.position;
    for(let i=0;i<pos.count;i++)pos.setZ(i,-4.495+(pos.getZ(i)+4.495)*1.73/1.766);
   }
   if(/^Наружный горизонтальный профиль$/.test(n))o.position.y=.002;
   if(/^Примыкание рамы/.test(n)){o.visible=false;return;}
   if(/^Верхний шкаф|^Шкаф над мойкой/i.test(n))o.geometry.computeBoundingBox();
   if(/^Dark oak sofa foot/.test(n)){
    o.geometry.computeBoundingBox();
    const foot=o.geometry.boundingBox.min.x<2.61?.016:0;
    o.scale.y=(.115-foot)/.124;o.position.y=foot+.001*o.scale.y;
   }
   if(/^Встроенная вытяжка|^Нижняя панель вытяжки|^Решётка вытяжки/.test(n))o.position.x=.155;
   if(/^(Четырёхконфорочная панель|Конфорка |Решётка конфорки)/.test(n)){
     o.position.x=.077;
     if(n.startsWith('Четырёх')){
      const p=o.geometry.attributes.position;
      o.geometry.computeBoundingBox();
      const ctr=o.geometry.boundingBox.getCenter(new T.Vector3()),d=o.geometry.boundingBox.getSize(new T.Vector3());
      for(let j=0;j<p.count;j++){
       p.setX(j,ctr.x+(p.getX(j)-ctr.x)*.585/d.x);
       p.setZ(j,ctr.z+(p.getZ(j)-ctr.z)*.510/d.z);
      }
      o.geometry.computeBoundingBox();
     }
   }
   if(/^Встроенная вытяжка/.test(n)){o.scale.y=.012/.071;o.position.y=1.638-1.653*o.scale.y;o.position.z=.049;}
   if(/^Нижняя панель вытяжки/.test(n))o.position.y=-.013;
   if(/^Решётка вытяжки/.test(n))o.position.y=-.016;
   if(/^Керамика на столе/.test(n))o.position.y=-.002;
   if(/^Ножка стола/.test(n)){o.scale.y=.715/.703;o.position.y=-.020*o.scale.y;}
   if(/^Ножка стула/.test(n))o.position.y=-.008;
   if(/^Непрерывный цоколь|^Цоколь углового/.test(n)){o.scale.y=1.175;o.position.y=-.012925;}
   if(/^Коврик у входа/.test(n))o.position.y=-.009;
   if(/^Woven living rug/.test(n))o.position.y=-.002;
   if(/^Hall surveyed shell\.004/.test(n))o.position.z=-.18;
   if(/^Hall surveyed shell\.01[124]$/.test(n))o.position.x=.02;
   if(/^Hall surveyed shell\.011$/.test(n))o.position.x=.022;
   if(/^Hall surveyed shell\.010$/.test(n)){o.visible=false;return;}
   if(/^Partition crossbar\.002/.test(n))o.position.y=.015;
   if(/^Фасад\.002|^Врезной профиль\.002|^Тумба кухни\.002/.test(n)){o.visible=false;return;}
   if(name==='kitchen'&&/^(Духовка корпус|Ручка духовки|Стекло духовки|Дубовый корпус единого|Фасад единого|Антресоль единого|Фасад угловой|Фасад\.(001|003)|Врезной профиль\.(001|003))/.test(n)){o.visible=false;o.userData.replaced=true;return;}
   if(/^Непрерывный цоколь/.test(n))o.position.z=.04;
   if(/^Сплошная облицовка справа/.test(n)){
    o.scale.x=.048/.079;o.position.x=-4.14+4.132*o.scale.x;
   }
   if(/^Сплошная облицовка за/.test(n))o.position.z=.001;
   if(/^Зеркало над/.test(n)){o.visible=false;return;}
   if(/^Шов плитки|^Горизонтальный шов плитки/.test(n)){o.visible=false;return;}

   if(name==='kitchen'&&(/^(кухонный фартук|фартук за мойкой|верхний шкаф|нижний фасад верхнего|фасад антресоли|непрерывная верхняя|встроенная вытяжка|нижняя панель вытяжки|решётка вытяжки|шкаф над мойкой|фасад над мойкой|антресоль над мойкой|дубовый торец|примыкание шкафов|warm continuous|return task|ручка окна|нижний уплотняющий|примыкание рамы)/i.test(n)))entry.over.push(o);
   if(name==='room'&&/^(Entrance landing|Overbed|Tall cabinet|Vertical oak niche|Oak frame|Abstract|Linen art|Oak sill|Radiator)/.test(n))entry.over.push(o);
   if(name==='bath'&&/^(Сплошная облицовка|Warm ceiling)/.test(n))entry.over.push(o);
   if(name==='bath'&&/шов плитки/i.test(n)){o.visible=false;return;}
   if(/private smoked panels/i.test(n))o.material=rgb('#888782');
   if(/smoke glass upper/i.test(n)){
    o.material=rgb('#777b7a');o.material.transparent=true;o.material.opacity=.32;o.material.depthWrite=false;o.material.userData.softwareGlass=true;
   }
   if(/partition graphite frame|partition crossbar/i.test(n))o.material=black;
   if(name==='bath'){
    if(/^(Экран\.|Первая стеклянная|Вторая стеклянная)/.test(n)){
     o.material=new T.MeshBasicMaterial({color:'#96b7b6',transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide});
     o.material.userData.softwareGlass=true;
    }
    if(/^Зеркал|^Держатель|^Текстиль|^Кант|^Крепёж/.test(n))entry.over.push(o);
   }
   if(name==='hall'&&hallMotionNames.test(n)){o.visible=false;return;}
   if(name==='hall'&&/^Hall floor/i.test(n))o.material=warmPlanks[1];
   if(name==='hall'&&/^Hall surveyed shell/i.test(n)){
    if(/shell\.(00[789]|013|017)$/.test(n)){o.visible=false;return;}
    if(/shell\.002$/.test(n)){o.visible=false;return;}
   }
   if((name==='kitchen'||name==='room')&&/^Oak (floor )?board/i.test(n))o.material=warmPlanks[floorIndex++%warmPlanks.length];
   if(name==='bath'&&/^Stone floor tile/i.test(n))o.material=stoneTiles[floorIndex++%stoneTiles.length];
   if(name==='bath'&&/^Floor base$/i.test(n))o.material=joints;
   if(name==='bath'&&/шов плитки/i.test(n)){o.material=joints;}
   if(name==='bath'&&/^Rear (vertical )?grout line/i.test(n)){o.visible=false;return;}
   if(name==='bath'&&/^(загрузочный люк|стекло стиральной|профиль ящика|кнопка смыва)/i.test(n))o.material=pencil;
   if(name==='bath'&&/^(стиральная машина|панель стиральной)/i.test(n))o.material=lacquer;
   if(name==='bath'&&/^(фасад тумбы|боковина подвесной|торцевая опора|правая опора)/i.test(n))o.material=upperLacquer;
   if(name==='kitchen'&&/^(нижний фасад верхнего|фасад антресоли|фасад над мойкой|шкаф над мойкой|антресоль над мойкой|единая линия антресоли|непрерывная верхняя планка|примыкание шкафов|верхний.*шкаф|верхний.*фасад)/i.test(n))o.material=upperLacquer;
   if(name==='kitchen'&&/^(фасад|тумба кухни|добор|профиль пенала|цоколь|боковина|панель|корпус|декоративная|дубовый (корпус|торец))/i.test(n)&&o.material!==upperLacquer)o.material=lacquer;
   if(name==='kitchen'&&/шов плитки/i.test(n))o.material=joints;
   if(name==='room'&&/^(Tall cabinet face|Overbed door|Recessed drawer front)/i.test(n))o.material=lacquer;
   if(name==='bath'&&/(зеркало|vanity perimeter lighting)/i.test(n))entry.over.push(o);
   if(name==='kitchen'&&/Мойка.*открытая/i.test(n)){
    o.material=rgb('#818e8d',true);o.material.userData.smoothPreview=true;
   }
   if(name==='bath'&&/столешница/i.test(n))o.material=rgb('#c4c0b9',true);
   if(name==='bath'&&/зеркало/i.test(n))o.material=rgb('#999d9e');
   if(name==='kitchen'&&/^(наружный|профиль створки|центральная рама|уплотнитель)/i.test(n))o.material=black;
   if(name==='room'&&/^(Window mullion|Window rail)/i.test(n))o.material=black;
   if(ceiling.test(n))entry.roof.add(o);
   if(ceiling.test(n)||wall.test(n)||(name==='kitchen'&&/откос|наличник|уплотнитель|профиль (створки|окна)|наружный|центральная рама/i.test(n))||(name==='room'&&/^Window (mullion|rail)/i.test(n)))entry.over.push(o);
  });
  if(meshes<12)throw new Error('Пустая сцена '+name);
  if(name==='room')entry.over.push(windowPane(scene,[3.319,1.50,-4.765],[1.99,1.36],-Math.PI/2));
  if(name==='kitchen')entry.over.push(windowPane(scene,[-7.36,1.46,-4.495],[1.73,1.34],Math.PI/2));
  if(name==='hall')correctHall(scene,entry.over);
  if(name==='room')sectionRoom(scene,entry);
  const extra=(x,y,z,w,h,d,m,cut=false)=>{
    const mesh=cuboid(scene,x,y,z,w,h,d,m);
    if(cut)entry.over.push(mesh);return mesh;
  };
  if(name==='room'){
    extra(3.018,2.476,-4.76,.08,.148,2.36,paintHall,true);
    for(const z of [-3.724,-5.77])extra(2.917,2.478,z,.128,.145,.243,paintHall,true);
    for(const z of [-4.26,-5.13])extra(3.078,.358,z,.046,.16,.053,trimHall,true);
    extra(1.55,.043,-1.082,1.438,.086,1.853,gray);
    extra(1.55,2.020,-.267,1.574,.01,.018,strip,true);
    extra(1.55,1.185,-.062,1.554,.010,.024,strip,true);
    for(const x of [.39,1.44])extra(x,.55,-5.947,.04,.32,.046,black);
  }
  if(name==='bath'){
    bath=scene;
    setShowerDoor=foldScreen(scene);
    extra(-2.823,1.044,-4.467,.79,2.088,.032,trimHall,true);
  }
  if(name==='hall'){
    extra(-2.92,2.505,-5.75,2.54,.09,.46,upperLacquer);
    extra(-2.92,.028,-5.73,2.54,.05,.42,trimHall);
    extra(-2.92,.410,-5.766,.838,.067,.31,trimHall);
    for(const x of [-2.471,-3.36])extra(x,1.223,-5.766,.018,2.41,.335,trimHall);
    extra(-2.92,1.615,-5.774,.842,.012,.316,strip);
    extra(-2.92,.04,-5.512,2.50,.061,.027,black);
  }
  if(name==='kitchen'){

    extra(-4.66,.054,-3.935,.51,.092,.725,trimHall);
    extra(-4.658,2.54,-3.978,.606,.02,.874,upperLacquer,true);
    extra(-5.687,2.54,-3.213,2.669,.02,.606,upperLacquer,true);
    extra(-5.69,.047,-3.112,2.66,.094,.33,trimHall);
    // The accessible bays and appliance fronts come from the production draft.
    for(const q of fittings.parts){
      const drawer=q.module==='BASE-P'&&q.front;
      const gas=q.module==='BASE-G'&&q.front;
      const sink=q.module==='BASE-S'&&q.front;
      const oven=q.module==='BASE-O';
      const fridge=q.product==='FR';
      if(!(drawer||gas||sink||oven||fridge))continue;
      const [x,y,z,w,d,h]=q.box;
      const mat=['frame','glass','machine'].includes(q.mat)?black:q.mat==='metal'?gray:lacquer;
      const o=extra(3.1-(x+w/2)/1000,(z+h/2)/1000,-(y+d/2)/1000,w/1000,h/1000,d/1000,mat,z>1550);
      o.name=(fridge&&q.front?'Фасад единого ':q.name+' ')+q.id;
      if(drawer||gas||sink)o.userData.servicePanel=true;
    }
    extra(-4.275,1.044,-5.125,.032,2.088,.904,trimHall,true);

  }
  finish(scene,name,strip);

  scene.visible=false;sc.add(scene);items.set(name,entry);
  return entry;
 }).catch(e=>{assets.delete(name);throw e;});
 assets.set(name,p);return p;
}
function windowPane(scene,position,size,y){
 const p=new T.Mesh(new T.PlaneGeometry(...size),glazing);p.position.fromArray(position);p.rotation.y=y;scene.add(p);return p;
}
function cuboid(host,x,y,z,w,h,d,m){
 const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);host.add(o);return o;
}
function correctHall(scene,over){
 const add=(...args)=>{const o=cuboid(scene,...args);over.push(o);return o;};

 // Entry door at the end of the actual hall; balcony door has glazing and a solid lower leaf.
 add(-1.02,1.045,-2.91,.833,2.09,.05,rgb('#817a73'));
 add(-1.02,1.053,-2.945,.768,2.025,.018,rgb('#928a83'));
 add(-1.28,1.04,-2.979,.128,.021,.051,black);
 add(-1.33,1.04,-2.955,.045,.244,.029,black);
 add(-1.10,.40,-5.974,.67,.78,.045,trimHall);
 add(-1.10,1.43,-5.982,.61,1.26,.023,glazing);
 for(const b of [-1.43,-.77])add(b,1.045,-5.97,.044,2.07,.06,trimHall);
}
function sectionRoom(scene,entry){
 const group=new T.Group();scene.add(group);entry.section=group;
 const side=rgb('#b2afaa');const box=(...a)=>cuboid(group,...a,side);
 box(1.55,.105,.04,3.37,.21,.23);
 box(1.55,.105,-6.02,3.37,.21,.23);
 box(-.07,.105,-2.32,.15,.21,4.64);
 box(-.07,.105,-5.775,.15,.21,.39);
 box(3.21,.105,-1.88,.27,.21,3.77);
 box(3.21,.105,-5.865,.27,.21,.21);
}
async function shell(){
 if(heap)return heap;
 heap=fetch('./site-layout.json').then(r=>{if(!r.ok)throw Error('План не загрузился');return r.json();}).then(data=>{
   function shape(poly,h,m){
     const g=new T.ShapeGeometry(new T.Shape(poly.map(([x,y])=>new T.Vector2(3.1-x,y))));g.rotateX(-Math.PI/2);
     const o=new T.Mesh(g,m);o.position.y=h;floors.add(o);
   }
   // Close the underside of the open model and the balcony threshold.
   const foundation=rgb('#b5b1aa');
   const slab=(x0,x1,z0,z1)=>cuboid(base,(x0+x1)/2,-.091,(z0+z1)/2,x1-x0,.124,z1-z0,foundation);
   slab(-7.03,-.15,-6.23,-2.88);slab(-7.47,-7.03,-6.02,-2.88);
   slab(-.15,3.44,-6.31,0);
   slab(-1.69,4.38,-7.23,-6.21);
   slab(3.43,4.38,-6.21,-3.27);
   cuboid(base,-1.095,-.014,-6.14,.72,.03,.349,gray);
   const bathPoly=[[4.72,2.88],[7.28,2.88],[7.28,4.42],[4.72,4.42]];
   for(const {id,p} of data.zones){
    if(id==='2')continue;
    const poly=id==='3'?bathPoly:p;
    const h=id==='B'?.001:-.022;
    shape(poly,h,id==='B'?gray:white);
    if(id==='B')continue;
    const n={'8':'Гостиная','1':'Коридор','3':'Санузел','4':'Кухня'}[id],to={'8':'entry','1':'hall','3':'wet','4':'kitchen'}[id];
    const center={'8':[1.55,3.8],'1':[5.95,5.25],'3':[5.88,3.65],'4':[8.75,4.88]}[id];
    const el=document.createElement('button');el.className='zone-link';el.type='button';el.textContent=n;
    el.addEventListener('click',()=>select(to));
    labels.append(el);tags.push([el,v(3.1-center[0],id==='1'?.40:.92,-center[1])]);
   }
   const wetWall={id:'W-wet',p:[4.67,4.47,7.36,4.47],t:.10,type:'inner',openings:[{from:.85,to:1.66,kind:'door'}]};
   for(const w of [...data.walls,wetWall]){
    if(['W12','W14','W15','W16'].includes(w.id))continue;
    const [x0,y0,x1,y1]=w.p,dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);
    function edge(a,b,h=.30){
     if(b-a<.014)return;
     const t=(a+b)/(2*len),o=new T.Mesh(new T.BoxGeometry(b-a,h,w.t),w.type==='outer'?white:gray);
     o.position.set(3.1-(x0+dx*t),h/2,-(y0+dy*t));o.rotation.y=Math.atan2(dy,-dx);plan.add(o);
    }
    let at=0;
    for(const e of (w.openings??[])){
     edge(at,e.from);if(e.kind==='window')edge(e.from,e.to,.18);
     at=e.to;
    }
    edge(at,len);
   }
   const roomDoor=new T.Mesh(new T.BoxGeometry(.145,.31,1.64),gray);
   roomDoor.position.set(-.07,.154,-3.82);plan.add(roomDoor);
   const otherEnd=new T.Mesh(new T.BoxGeometry(.145,.31,.39),gray);
   otherEnd.position.set(-.07,.154,-5.775);plan.add(otherEnd);
 }).catch(e=>{heap=null;throw e;});
 return heap;
}
function rerender(){
 if(!r||pending||!ready||still)return;
 pending=true;requestAnimationFrame(()=>{
  pending=false;if(!r||!ready||still)return;
  if(inspection){r.render(joinery.scene,camera);return}
  r.render(sc,camera);drawSystems();
  if(mode==='whole'&&labels.offsetWidth>0)for(const [el,w] of tags){
   const q=w.clone().project(camera),visible=q.z<1&&q.z>0&&Math.abs(q.x)<.94&&Math.abs(q.y)<.91&&camera.position.distanceTo(w)>3.4;
   el.hidden=!visible;
   if(visible){el.style.left=((q.x+1)*50)+'%';el.style.top=((1-q.y)*50)+'%';}
  }
 });
}
function size(){
 if(!r)return;
 const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
 r.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();rerender();
}
function syncControls(){
 const m=textures[mode];
 stage.dataset.view=mode;
 const cycle=!detail&&!!m[4]&&scenario===2&&lit.value&&!opened&&Object.keys(levels).length===0;
 const name=cycle?stillURL(form+'-'+mode):SRC+(detail?mode+'-'+detail:m[2])+'.jpg?v=rev64';
 const other=extraView[mode];
 $('additional').hidden=!ready||still||!other;
 if(other){
  $('additional').textContent=detail===other[0]?'Общий ракурс':other[1];
  $('additional').setAttribute('aria-pressed',String(detail===other[0]));
 }
 $('power').hidden=!ready||still||r?.isSoftware||!m[4];
 $('power').setAttribute('aria-pressed',String(Boolean(lit.value)));
 $('power').textContent=lit.value?'Выключить подсветку':'Включить подсветку';
 if((!ready||still)&&photo.getAttribute('src')!==name)photo.src=name;
 photo.alt='Эскиз «Светлый графит»: '+m[0];
 $('modeTitle').textContent=detail?({boiler:'Бойлер 50 л',manifold:'Сервис ХВС',valve:'Газ · резерв',network:'Локальная сеть',panel:'Электрощит',kitchen:'Угол с мойкой',hall:'Шкаф-купе',wet:'Раковина',wc:'Унитаз',light:'Линии света'}[detail]||other?.[1]):m[0];
 $('hint').textContent=still?'Фиксированная камера Blender · вечер. Вернитесь в 3D для вращения.':(m[4]?'Один палец поворачивает, два сдвигают. Щипок меняет масштаб.':'Поверните план одним пальцем. Два пальца сдвигают план, щипок меняет масштаб.');
 for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.view===mode));
 photo.hidden=ready&&!still;
 if(r)r.domElement.hidden=!ready||still;
 controls.hidden=!ready||still;labels.hidden=layer==='air'||!ready||still||mode!=='whole';
 $('fixtureDetail').hidden=!ready||still||!['kitchen','wet','hall'].includes(mode);
 $('fixtureDetail').textContent=detail===mode?'Общий ракурс':{kitchen:'Мойка крупно',wet:'Раковина крупно',hall:'Шкаф крупно'}[mode]??'Детали';
 $('fixtureDetail').setAttribute('aria-pressed',String(detail===mode));
 $('wcDetail').hidden=!ready||still||mode!=='wet';
 $('wcDetail').textContent=detail==='wc'?'Общий ракурс':'Унитаз крупно';
 $('wcDetail').setAttribute('aria-pressed',String(detail==='wc'));
 $('lightDetail').hidden=!ready||still||!m[4];
 $('lightDetail').textContent=detail==='light'?'Общий ракурс':'Линии света';
 $('lightDetail').setAttribute('aria-pressed',String(detail==='light'));
 syncSystems();
 $('viewToggle').hidden=!ready||(!still&&(!cycle||layer!=='interior'||slidingPanel.position.x!==0||$('showerDoor').getAttribute('aria-pressed')==='true'));
 $('viewLabel').textContent=still?'Вернуться в 3D':'Рендер Blender';
 $('viewToggle').setAttribute('aria-pressed',String(still));
 $('showerDoor').hidden=!ready||still||mode!=='wet';
 $('slideDoor').hidden=!ready||still||mode!=='hall';
 msg.hidden=ready||still;
}
function setupRenderer(){
 if(r)return;
 const probe=document.createElement('canvas'),gl=probe.getContext('webgl2',{antialias:true,powerPreference:'low-power'});
 r=gl?new T.WebGLRenderer({canvas:probe,context:gl,antialias:true}):softwareRenderer();
 addContact(r);stage.dataset.engine=r.isSoftware?'software':'webgl';
 r.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
 r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.NoToneMapping;
 const c=r.domElement;c.setAttribute('aria-label','Интерактивная 3D-модель квартиры');c.setAttribute('role','img');c.tabIndex=0;c.hidden=true;stage.prepend(c);
 camera=new T.PerspectiveCamera(51,1,.028,95);
 orbit=new OrbitControls(camera,c);orbit.enableDamping=false;orbit.enablePan=true;orbit.screenSpacePanning=true;orbit.touches.TWO=T.TOUCH.DOLLY_PAN;orbit.minDistance=2;orbit.maxDistance=41;
 orbit.minPolarAngle=.001;orbit.maxPolarAngle=Math.PI*.48;orbit.addEventListener('change',rerender);
 sc.add(new T.HemisphereLight('#fff9eb','#878582',1.45),new T.AmbientLight('#fff8e6',.25));
 c.addEventListener('pointerdown',e=>{if(inspection||!ready||still||!textures[mode][4])return;pointers.set(e.pointerId,[e.clientX,e.clientY]);c.setPointerCapture(e.pointerId);});
 c.addEventListener('pointermove',e=>{
  if(inspection||!ready||still||!textures[mode][4]||!pointers.has(e.pointerId))return;
  const p=pointers.get(e.pointerId),next=[e.clientX,e.clientY];
  if(pointers.size===1)steer(-(next[0]-p[0])*.0047,(next[1]-p[1])*.0047);
  else if(pointers.size===2){
   const other=[...pointers].find(([id])=>id!==e.pointerId)[1];
   const change=twoFingerDelta(p,next,other);
   if(change.scale!==1)zoom(change.scale);
   panInside(change.x,change.y);
  }
  pointers.set(e.pointerId,next);
 });
 for(const name of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(name,e=>pointers.delete(e.pointerId));
 c.addEventListener('wheel',e=>{if(!inspection&&textures[mode][4]){e.preventDefault();zoom(e.deltaY>0?1.1:.91);}},{passive:false});
 c.addEventListener('keydown',e=>{
  if(['+','=','-'].includes(e.key)){e.preventDefault();zoom(e.key==='-'?1.18:.85);}
  if(!inspection&&textures[mode][4]&&/^Arrow/.test(e.key)){e.preventDefault();steer({ArrowLeft:-.10,ArrowRight:.10}[e.key]??0,{ArrowDown:-.10,ArrowUp:.10}[e.key]??0);}
 });
 new ResizeObserver(size).observe(stage);size();
}
function steer(left,up){
 const d=camera.getWorldDirection(v(0,0,0));
 const az=Math.atan2(d.x,-d.z)+left,pi=T.MathUtils.clamp(Math.asin(d.y)+up,-1.23,1.23);
 camera.lookAt(camera.position.clone().add(v(Math.sin(az)*Math.cos(pi),Math.sin(pi),-Math.cos(az)*Math.cos(pi))));rerender();
}
function panInside(dx,dy){
 if(!dx&&!dy)return;
 // Drag the image with the finger midpoint; leave viewing direction unchanged.
 camera.updateMatrixWorld();
 panRight.setFromMatrixColumn(camera.matrixWorld,0);
 panUp.setFromMatrixColumn(camera.matrixWorld,1);
 const metresPerPixel=3.0*Math.tan(T.MathUtils.degToRad(camera.fov*.5))/Math.max(1,r.domElement.clientHeight);
 panOffset.copy(camera.position).sub(panAnchor).addScaledVector(panRight,-dx*metresPerPixel).addScaledVector(panUp,dy*metresPerPixel);
 // A small viewpoint shift, without turning room inspection into free flight through walls.
 panOffset.clampLength(0,detail ? .16 : .26);
 const bb={entry:[-.11,3.04,-5.90,-2.86],bed:[.06,3.03,-2.74,-.08],kitchen:[-6.965,-4.37,-5.95,-2.95],wet:[-4.08,-1.69,-4.412,-2.99],hall:[-4.16,-.16,-5.84,-2.99]}[mode];
 if(bb){
  panOffset.x=T.MathUtils.clamp(panOffset.x,bb[0]-panAnchor.x,bb[1]-panAnchor.x);
  panOffset.z=T.MathUtils.clamp(panOffset.z,bb[2]-panAnchor.z,bb[3]-panAnchor.z);
 }
 camera.position.copy(panAnchor).add(panOffset);rerender();
}
function zoom(f){
 if(!r||!ready||still)return;
 if(!inspection&&textures[mode][4]){camera.fov=T.MathUtils.clamp(2*Math.atan(Math.tan(camera.fov*Math.PI/360)*f)*180/Math.PI,28,106);camera.updateProjectionMatrix();}
 else{
  const q=camera.position.clone().sub(orbit.target);
  q.setLength(T.MathUtils.clamp(q.length()*f,orbit.minDistance,orbit.maxDistance));camera.position.copy(orbit.target.clone().add(q));orbit.update();
 }
 rerender();
}
function cameraView(k=''){
 orbit.maxPolarAngle=Math.PI*.48;const spec=textures[mode],over=!spec[4];orbit.enabled=over;
 if(over){

  camera.fov=9;orbit.minDistance=9;orbit.maxDistance=190;camera.far=225;camera.near=.20;
  if(mode==='whole'){
   const reverse=k==='reverse';
   orbit.target.set(-1.43,1.11,reverse?-3.31:-4.19);
   const from=reverse?v(-6,53,24):v(5.8,54,-25);
   camera.position.copy(orbit.target).add(from.multiplyScalar(Math.max(1,1.49/camera.aspect)));
  }else if(mode==='cut'){
   orbit.target.set(-1.43,.57,-3.46);
   camera.position.copy(orbit.target).add(v(0,54,.055).multiplyScalar(Math.max(1,1.49/camera.aspect)));
  } else {
   orbit.target.set(1.55,.35,-2.99);
   camera.position.copy(orbit.target).add(v(0,44,.044).multiplyScalar(Math.max(1,.55/camera.aspect)));
  }
  camera.updateProjectionMatrix();orbit.update();
 }else{
  const key=k==='light'?'light'+({entry:'room',bed:'bed',wet:'wet',hall:'hall',kitchen:'kitchen'}[mode]):k;
  const pos=k?closeups[key]:[spec[4],spec[5],spec[6]];
  camera.near=.028;camera.far=55;camera.position.fromArray(pos[0]);panAnchor.copy(camera.position);camera.lookAt(v(...pos[1]));
  camera.fov=Math.min(99,pos[2]+(camera.aspect<1?8:0));camera.updateProjectionMatrix();
 }
 rerender();
}
function applyVisibility(){
 const section=mode==='cut'||mode==='room';
 floors.visible=mode==='whole'||mode==='cut';
 base.visible=mode==='whole';
 plan.visible=mode==='cut';
 for(const [name,item] of items){
  item.scene.visible=mode!=='room'||name==='room';
  if(!item.scene.visible)continue;
  for(const node of item.over)node.visible=!section&&!(mode==='whole'&&item.roof.has(node));
  if(item.section)item.section.visible=mode==='room';
 }

 hall.visible=mode!=='room';
 engineering.show(mode,layer,opened,focusId);applyLights();
 if(demo)for(const p of engineering.pins)p.visible&&=demo.has(p.userData.point);
}
async function select(next,update=true,wantStill=false,requested=''){
 const id=++sequence;
 mode=next;still=wantStill;ready=false;detail=requested;focusId='';pointers.clear();
 if(!update){
  const k=query.get('detail');
  if(k&&Object.hasOwn(serviceViews,k)&&serviceViews[k]===mode){detail=k;opened=query.get('open')!=='0'}
  if(k&&[extraView[mode]?.[0],...(['kitchen','wet','hall'].includes(mode)?[mode]:[]),...(mode==='wet'?['wc']:[]),...(textures[mode][4]?['light']:[])].includes(k))detail=k;
 }
 syncURL();
 msg.textContent='Загружаю 3D-модель…';syncControls();
 try{
  setupRenderer();
  await Promise.all([shell(),...['room','kitchen','bath','hall'].map(model)]);
  if(id!==sequence)return;
  engineering??=infrastructure(sc,items);lighting??=studio(sc,engineering,r.isSoftware);
  ready=true;stage.dataset.ready='true';
  applyVisibility();syncControls();size();cameraView(detail);if(!update&&interfaceOn&&query.get("item"))inspect(query.get("item"));
 }catch(e){
  if(id!==sequence)return;
  console.error('Graphite viewer:',e);
  stage.dataset.ready='false';
  msg.textContent='Модель не загрузилась; оставил рендер этого помещения.';
  msg.hidden=false;
 }
}
for(const t of tabs)t.addEventListener('click',()=>select(t.dataset.view));
$('plus').onclick=()=>zoom(.83);$('minus').onclick=()=>zoom(1.2);
function syncURL(){
 const u=new URL(location.href);if(inspection)u.searchParams.set("item",inspection);else u.searchParams.delete("item");u.searchParams.set('view',mode);
 if(detail)u.searchParams.set('detail',detail);else u.searchParams.delete('detail');
 if(layer==='interior')u.searchParams.delete('layer');else u.searchParams.set('layer',layer);
 if(opened||Object.hasOwn(serviceViews,detail))u.searchParams.set('open',opened?'1':'0');else u.searchParams.delete('open');
 u.searchParams.set('form',form);u.searchParams.set('scene',presetKeys[scenario]);
 try{history.replaceState(null,'',u.href)}catch{}
}
$('reset').onclick=()=>{if(inspection){joinery.fit();return}detail='';cameraView();syncControls();syncURL();};
$('additional').onclick=()=>detailControl(extraView[mode][0]);
$('power').onclick=()=>{lit.value=1-lit.value;applyLights();syncControls();rerender()};
function detailControl(k){if(!ready||still)return;detail=detail===k?'':k;cameraView(detail);syncControls();syncURL();}
$('fixtureDetail').onclick=()=>detailControl(mode);
$('wcDetail').onclick=()=>detailControl('wc');
$('lightDetail').onclick=()=>detailControl('light');
$('viewToggle').onclick=()=>{
 still=!still;
 if(still){
  lit.value=1;
  if($('slideDoor').getAttribute('aria-pressed')==='true')$('slideDoor').click();
  if($('showerDoor').getAttribute('aria-pressed')==='true')$('showerDoor').click();
 }
 syncControls();rerender();
};
$('showerDoor').onclick=()=>{
 const b=$('showerDoor'),is=b.getAttribute('aria-pressed')!=='true';
 if(detail!=='shower'){detail='shower';cameraView(detail);syncURL();syncControls()}
 setShowerDoor(is);$('showerDoor').querySelector('span').textContent=is?'Закрыть душ':'Открыть душ';b.setAttribute('aria-pressed',String(is));
 b.setAttribute('aria-label',is?'Закрыть дверь душа':'Открыть дверь душа');rerender();
};
$('slideDoor').onclick=()=>{
 const b=$('slideDoor'),is=b.getAttribute('aria-pressed')!=='true';
 if(detail!=='hall'){detail='hall';cameraView(detail);syncURL();syncControls()}
 slidingPanel.position.x=is?-.816:0;applyLights();
 b.setAttribute('aria-pressed',String(is));$('slideLabel').textContent=is?'Закрыть дверь':'Сдвинуть дверь';rerender();
};
const serviceViews={boiler:'wet',network:'hall',manifold:'wet',valve:'kitchen',panel:'hall'};
const interfaceOn=typeof document.createTextNode==='function';
let demo=null, tap, hitPoints=[];
function activeGroups(id){
 return Object.entries(spec.groups).filter(([k,g])=>g.ids.split(' ').includes(id)&&spec.lines.some(s=>s.g===k&&s.forms.includes(form)));
}
function lightNames(id){return activeGroups(id).map(([,g])=>g.name).join(' / ')}
function syncSystems(){
 if(!interfaceOn)return;
 const list=$('device'),active=layer!=='interior';
 infoAir(layer==='air'&&!still&&!inspection);
 $('layer').value=layer;
 $('service').value=Object.hasOwn(serviceViews,detail)?detail:'';
 $('openTech').textContent=opened?'Закрыть шкафы':'Открыть шкафы';
 $('openTech').setAttribute('aria-pressed',String(opened));
 for(const k of ['layer','service','openTech','demo'])$(k).disabled=!ready||still;
 $('info').hidden=still||!active;
 $('drawing').hidden=still||!active;
 if(!active)return;
 list.replaceChildren(new Option('Выбрать точку на модели',''));
 for(const pin of engineering?.pins??[]){
  const id=pin.userData.point,p=systems.nodes[id];
  if(pin.visible)list.add(new Option(id+' · '+(p.layer==='light'?lightNames(id):p.name),id));
 }
 list.value=focusId;
 const p=list.value&&systems.nodes[list.value];
 $('summary').textContent=p?`${p.group} · этап ${p.phase} · ${p.basis} · ${p.low}–${p.high} BYN за единицу или комплект. Отметка ≈ ${p.p[2]} м. Габарит в мм · ${p.size}. ${p.service}`:'Нажмите на цветную точку или выберите её в списке.';
 if(p?.cost==='lightE'&&p.layer!=='light')$('summary').textContent='Уже в смете C-Economy · без доплаты. '+p.service;
 if(p?.layer==='light')$('summary').textContent=activeGroups(p.id).map(([k,g])=>{
   const tape=spec.lines.filter(s=>s.g===k&&s.forms.includes(form)).reduce((n,s)=>n+s.tape,0);
   const fixtures=spec.lines.filter(s=>s.g===k&&s.forms.includes(form)&&s.fixture);
   if(fixtures.length)return 'LT-'+k+' · '+g.name+' · '+pct(k)+'% · '+fixtures.length+' шт. · '+fixtures.reduce((n,x)=>n+x.watts,0)+' Вт · '+(fixtures.reduce((n,x)=>n+({PLC:61.02,FLOWER:337.55,DESK:82.8})[x.fixture],0)).toFixed(2)+' BYN';
   return 'LT-'+k+' · '+g.name+' · '+pct(k)+'% · '+tape.toFixed(2)+' м · '+(tape*spec.catalog[g.kind][0]).toFixed(1)+' Вт · лента ≈ '+Math.round(tape*spec.catalog[g.kind][4])+' BYN. '+g.alt+'.';
 }).join(' ');

}
function drawSystems(){
 if(!interfaceOn||layer==='interior')return;
 const canvas=$('drawing'),w=stage.clientWidth,h=stage.clientHeight;
 canvas.width=w*2;canvas.height=h*2;
 const g=canvas.getContext('2d');g.scale(2,2);
 const project=p=>{const q=p.project(camera);return [(q.x+1)*w/2,(1-q.y)*h/2,q.z]};
 hitPoints=[];
 if(layer==='air'){
  drawAir(g,p=>project(v(3.1-p[0],p[2],-p[1])));
  for(const pin of engineering.pins)if(pin.visible){
   const [x,y,z]=project(pin.getWorldPosition(v()));
   if(Math.abs(z)<=1)hitPoints.push({x,y,z,id:pin.userData.point});
  }
  return;
 }
 if(!demo){
  g.setLineDash([6,4]);g.lineWidth=1.8;
  for(const [key,line] of engineering.routes)if(line.visible){
   g.strokeStyle=systems.colors[key];g.beginPath();let start=true;
   const a=line.geometry.attributes.position;
   for(let i=0;i<a.count;i++){
    const [x,y,z]=project(v().fromBufferAttribute(a,i).applyMatrix4(line.matrixWorld));
    if(Math.abs(z)>1){start=true;continue}
    if(start)g.moveTo(x,y);else g.lineTo(x,y);
    start=false;
   }
   g.stroke();
  }
  g.setLineDash([]);
  if(layer==='light'||layer==='all'){
   for(const {a,b,s,g:group,room} of lighting.sources){
    if(!s.forms.includes(form)||(!['whole','cut'].includes(mode)&&room!==({room:'room',entry:'room',bed:'room',wet:'bath',hall:'hall',kitchen:'kitchen'})[mode]))continue;
    const A=project(a.clone()),B=project(b.clone());
    if(Math.abs(A[2])>1||Math.abs(B[2])>1)continue;
    g.lineWidth=focusId&&group.ids.split(' ').includes(focusId)?5:2.4;
    g.strokeStyle='#ffcb70';g.beginPath();g.moveTo(...A.slice(0,2));g.lineTo(...B.slice(0,2));g.stroke();
   }
  }
 }
 for(const pin of engineering.pins){
  if(!pin.visible)continue;
  const [x,y,z]=project(pin.getWorldPosition(v())),id=pin.userData.point;
  if(Math.abs(z)>1||x<0||x>w||y<0||y>h)continue;
  hitPoints.push({x,y,id,z});
 }
 hitPoints.sort((a,b)=>b.z-a.z);
 for(const {x,y,id} of hitPoints){
  const active=focusId===id;
  g.fillStyle=systems.colors[systems.nodes[id].layer];
  g.strokeStyle=active?'white':'#28261f';g.lineWidth=active?3:1.3;
  g.beginPath();g.arc(x,y,active?8:w<500?3.7:5,0,Math.PI*2);g.fill();g.stroke();
 }
}
function refreshSystems(){
 if(!ready)return;
 applyVisibility();syncControls();syncURL();rerender();
}
function resetDemo(){
 demo=null;$('demo').value='';$('event').textContent='';
}
if(interfaceOn){
 setupAir(refreshSystems);
 $('airToggle').onclick=()=>{
  resetDemo();focusId='';layer=layer==='air'?'interior':'air';
  select(layer==='air'?'cut':mode);
 };
 const control=$('layer'),view=$('service');
 if([...control.options].some(o=>o.value===query.get('layer')))layer=query.get('layer');
 opened=query.get('open')==='1';
 control.onchange=()=>{resetDemo();layer=control.value;focusId='';refreshSystems()};
 view.onchange=async()=>{
  const k=view.value;
  resetDemo();opened=Boolean(k);layer='interior';focusId='';
  await select(serviceViews[k]||mode,true,false,k);
 };
 $('openTech').onclick=()=>{opened=!opened;refreshSystems()};
 $('device').onchange=()=>{focusId=$('device').value;refreshSystems()};
 systems.scenes.forEach(([name],i)=>$('demo').add(new Option(name,i)));
 $('demo').onchange=()=>{
   const scene=systems.scenes[$('demo').value];
   if(!scene){resetDemo();layer='interior';refreshSystems();return}
   demo=new Set(scene[1].split(' '));layer='all';opened=false;focusId='';
   $('event').textContent=scene.slice(2).join(' · ');
   select('cut');
 };
 stage.addEventListener('pointerdown',e=>{tap=e.isPrimary?[e.clientX,e.clientY]:null},true);
 stage.addEventListener('pointercancel',()=>tap=null,true);
 stage.addEventListener('pointerup',e=>{
   if(inspection||!tap||still||layer==='interior'||Math.hypot(e.clientX-tap[0],e.clientY-tap[1])>7)return;
   tap=null;
   const b=stage.getBoundingClientRect();
   let best=16,id='';
   for(const p of hitPoints){
    const dist=Math.hypot(e.clientX-b.left-p.x,e.clientY-b.top-p.y);
    if(dist<=best){id=p.id;best=dist}
   }
   focusId=id;refreshSystems();
 },true);
}
const stillURL=name=>'evening/'+name+'.jpg?v=rev64';
function compare(view){
 const target=$('comparison');target.replaceChildren();
 for(const button of document.querySelectorAll('[data-shot]')){
   button.setAttribute('aria-pressed',String(button.dataset.shot===view));
   if(button.dataset.shot===view)for(const [id,title] of Object.entries(spec.variants))
    figure(target,id+'-'+view,id+'  ·  '+title+'  /  '+button.textContent);
 }
}
function figure(parent,name,title){
 const el=document.createElement('figure');
 const btn=document.createElement('button'),img=new Image(),caption=document.createElement('figcaption');
 img.src=stillURL(name);img.alt=title;img.loading='lazy';caption.textContent=title;
 btn.onclick=()=>{
  const dialog=$('zoom');dialog.querySelector('img').src=img.src;
  dialog.querySelector('img').alt=title;dialog.querySelector('p').textContent=title;dialog.showModal();
 };
 btn.append(img);el.append(btn,caption);parent.append(el);
}
if(interfaceOn){
 for(const button of document.querySelectorAll('[data-shot]'))button.onclick=()=>compare(button.dataset.shot);
 compare(['entry','bed','kitchen','wet','hall'].includes(mode)?mode:'entry');
 for(const [key,label] of Object.entries({'foot':'Изножье · вечер','desk':'Рабочий стол · работа','kitchen-kitchen-2':'Угол с мойкой · вечер','shower':'Душевая · вечер','entry-0':'Гостиная · день','entry-1':'Гостиная · работа','entry-3':'Гостиная · кино','wet-4':'Санузел · ночь (+3,3 EV)','kitchen-5':'Кухня · готовка','hall-6':'Коридор · уборка'}))
   figure($('details'),'C-'+key,label);
}
function inspect(key){
 if(!ready)return;
 if(!joinery)joinery=createJoinery(camera,orbit,rerender,'./site-layout.json');
 still=false;inspection=key;
 document.body.classList.toggle('inspection',!!key);
 $('tourMode').setAttribute('aria-pressed',String(!key));$('furnMode').setAttribute('aria-pressed',String(!!key));
 for(const k of ['joinery','pick6','notice6'])$(k).hidden=!key;
 syncControls();
 if(key){joinery.show(key);inspection=$('product').value}
 else cameraView(detail);
 syncURL();rerender();
}
if(interfaceOn){
 $('furnMode').onclick=()=>inspect(({bed:'BR',kitchen:'BASE',wet:'WET',hall:'HALL',entry:'BR'})[mode]||$('product').value||'BR');
 $('product').onchange=e=>inspect(e.target.value);
 $('tourMode').onclick=()=>{if(inspection)inspect('')};
 $('where6').onclick=()=>{const v=joinery.room();inspect('');resetDemo();layer='interior';select(v)};
 for(const [k,n] of Object.entries({overview:'Вся квартира',service:'Доступ к баку',BR:'Шкафы над кроватью',BASE:'Кухонный угол',HALL:'Прихожая'}))figure($('pieces6'),['overview','service'].includes(k)?k:'P-'+k,n+' · эскиз');
 figure($('pieces6'),'diagonal','Санузел · выбранная расстановка 45°');
 for(const [k,n] of Object.entries({desk:'Рабочее место','kitchen-kitchen':'Зона подготовки'}))figure($('details'),'E-'+k,'C-Economy · '+n);
}
function pct(k){return levels[k]??(form==='E'&&spec.economy[k]||spec.groups[k].levels)[scenario]}
const presetKeys=['day','work','evening','cinema','night','cook','clean'];
let form=Object.hasOwn(spec.variants,query.get('form'))?query.get('form'):'E';
let scenario=presetKeys.indexOf(query.get('scene'));
if(scenario<0)scenario=2;
let levels={},lighting;
function applyLights(){
 lighting?.update(mode,form,scenario,levels,lit.value,slidingPanel.position.x!==0);
 if(!interfaceOn)return;
 if(lighting)for(const pin of engineering.pins){
  const id=pin.userData.point;
  if(systems.nodes[id].layer!=='light')continue;
  const a=lighting.sources.filter(({s,g})=>s.forms.includes(form)&&g.ids.split(' ').includes(id));
  if(!a.length){pin.visible=false;continue}
  const seg=(id==='L18'||id==='L5')?a.at(-1):a[0];
  pin.position.addVectors(seg.a,seg.b).multiplyScalar(.5);
  pin.position.set(3.1-pin.position.x,pin.position.y,-pin.position.z);
 }
 for(const btn of document.querySelectorAll('[data-form]'))btn.setAttribute('aria-pressed',String(btn.dataset.form===form));
 for(const btn of document.querySelectorAll('[data-scene]'))btn.setAttribute('aria-pressed',String(+btn.dataset.scene===scenario));
 $('illumination').textContent=form+' · '+spec.variants[form]+' / '+spec.presets[scenario]+(Object.keys(levels).length?' · вручную':'')+(!lit.value?' · выключено':'');
 const active=new Set(spec.lines.filter(l=>l.forms.includes(form)).map(l=>l.g));
 let w=0;
 for(const [key,g] of Object.entries(spec.groups)){
  const input=$('dim-'+key);input.parentElement.hidden=!active.has(key);
  input.step=form==='E'&&!['R','H','F','Y','J','CE'].includes(key)?100:1;input.value=pct(key);
  input.nextElementSibling.textContent=input.value+'%';
 }
 for(const s of spec.lines)if(s.forms.includes(form)&&(s.g!=='G'||s.a[1]<5.6||slidingPanel.position.x)){
  const g=spec.groups[s.g];w+=(s.watts??(spec.catalog[g.kind][0]*s.tape/(form==='E'?.85:1)))*pct(s.g)/100;
 }
 $('watts').textContent=Math.round(w*lit.value)+(form==='E'?' Вт · сеть':' Вт · ленты');
}
function switchLights(){
 still=false;lit.value=1;if(ready)applyVisibility();else applyLights();syncControls();syncURL();rerender();
}
if(interfaceOn){
 for(const [id,g] of Object.entries(spec.groups)){
  const label=document.createElement('label');
  label.innerHTML='<span>'+g.name+'</span><input id="dim-'+id+'" type="range" min="0" max="100" step="1"><output></output>';
  label.querySelector('input').oninput=e=>{levels[id]=+e.target.value;if(form==='E'&&['J','Y'].includes(id))levels.Y=levels.J=levels[id];switchLights()};
  $('groups').append(label);
 }
 for(const bt of document.querySelectorAll('[data-form]'))bt.onclick=()=>{form=bt.dataset.form;levels={};switchLights()};
 for(const bt of document.querySelectorAll('[data-scene]'))bt.onclick=()=>{scenario=+bt.dataset.scene;levels={};switchLights()};
 $('restoreLight').onclick=()=>{levels={};switchLights()};
}
select(mode,false,still);
