import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const materials={
 pale:['#e8e1d5',.84], tile:['#e5ded2',.69], grout:['#c4b8aa',.82],
 oak:['#cbaa83',.52], darkOak:['#a78463',.61], sage:['#939d87',.65],
 cream:['#f0ebe1',.76], stone:['#e7ded0',.56], black:['#373b35',.45],
 oven:['#28302f',.27], steel:['#5c6664',.36], porcelain:['#f9f6ec',.26],
 glass:['#b4d7d2',.18], mirror:['#a4b7b9',.17], plant:['#668354',.67],
 fabric:['#d5bb9b',.86], basin:['#717976',.37], water:['#b0c5bf',.4]
};
export const KITCHEN_DATUM=.79; // Top of the owner's measured sill, metres above floor.
export const F=(x,y,z)=>new T.Vector3(3.1-x,z,-y);
export function createFitout(){
 const root=new T.Group(); root.name='Предварительная мебель кухни, санузла и коридора';
 const ms={};
 for(const [key,[color,roughness]] of Object.entries(materials))ms[key]=new T.MeshStandardMaterial({color,roughness,metalness:key==='steel'?.52:key==='mirror'?.16:0,transparent:key==='glass',opacity:key==='glass'?.19:1,depthWrite:key!=='glass',side:key==='glass'?T.DoubleSide:T.FrontSide});
 const geom=new Map();
 function add(g,name,x,y,z,geo,key){
   const o=new T.Mesh(geo,ms[key]);o.name=name;o.position.copy(F(x,y,z));o.castShadow=key!=='glass';o.receiveShadow=true;g.add(o);return o;
 }
 function box(g,name,x,y,z,w,d,h,key,rad=0){
  const k=[w,d,h,rad].join('/');if(!geom.has(k))geom.set(k,rad?new RoundedBoxGeometry(w,h,d,2,Math.min(rad,w*.42,d*.42,h*.42)):new T.BoxGeometry(w,h,d));
  return add(g,name,x+w/2,y+d/2,z+h/2,geom.get(k),key);
 }
 function tube(g,name,pts,r,key){return add(g,name,0,0,0,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x,y,z])=>new T.Vector3(-x,z,-y))),18,r,7,false),key);}
 function disk(g,name,x,y,z,r,h,key){return add(g,name,x,y,z,new T.CylinderGeometry(r,r,h,18),key);}
 function rail(g,name,x,y,z,r,key){
  const o=add(g,name,x,y,z,new T.TorusGeometry(r,.004,6,24),key);o.rotation.x=-Math.PI/2;return o;
 }
 // Build physical contours, not stacked solid ellipsoids. Rings share vertices and smooth normals.
 function contour(x,y,w,d,rBack,rFront=rBack){
  const stops=[[x+w/2,y+d/2,rFront,0],[x-w/2,y+d/2,rBack,Math.PI/2],
    [x-w/2,y-d/2,rBack,Math.PI],[x+w/2,y-d/2,rFront,Math.PI*1.5]];
  const pts=[];
  for(const [u,v,r,angle] of stops){
   const rr=Math.min(r,w*.48,d*.48);
   const cx=u-Math.sign(u-x)*rr,cy=v-Math.sign(v-y)*rr;
   for(let j=0;j<=12;j++){const t=angle+Math.PI*.5*j/12;pts.push([cx+rr*Math.cos(t),cy+rr*Math.sin(t)]);}
  }
  return pts;
 }
 function loft(g,name,rings,key){
  const pos=[],indices=[];
  for(const [z,x,y,w,d,r0,r1] of rings){
   for(const [u,v] of contour(x,y,w,d,r0,r1))pos.push(3.1-u,z,-v);
  }
  const stride=52;
  for(let k=0;k<rings.length-1;k++)for(let j=0;j<stride;j++){
   const a=k*stride+j,b=k*stride+(j+1)%stride,c=b+stride,d=a+stride;
   indices.push(a,d,b,b,d,c);
  }
  const mesh=new T.BufferGeometry();mesh.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  mesh.setIndex(indices);mesh.computeVertexNormals();
  // Vertices are supplied in shared world coordinates.
  const part=add(g,name,3.1,0,0,mesh,key);
  part.material=part.material.clone();part.material.userData.smoothPreview=true;return part;
 }
 const K=new T.Group(); K.name='Кухня';root.add(K);
 const front='oak';
 // One cabinet envelope on both legs. Keep the worktop slightly proud of flat fronts.
 const depth=.630, backY=2.910, planeY=backY+depth, door=.024, bodyY=planeY-door;
 const backX=7.455, planeX=backX+depth, bodyX=planeX-door;
 const columnX=9.518, endX=10.128, crownZ=2.530, splitZ=2.145;
 const work=KITCHEN_DATUM; const drop=work-.898; const workZ=z=>z+drop;
 const upperBottom=1.65,baseBottom=.103,baseTop=work-.081;
 const counterX=7.450,counterY=2.900,cornerY=planeY+.014,returnEnd=4.430,returnFront=planeX+.014;
 // L: return ends before the doorway. Actual wet point shown at the entry-side end.
 for(const x of [7.46,8.05,8.66,9.20]){
  const w=x===9.20?.30:.58;
  box(K,'Тумба кухни',x,backY,.094,w,bodyY-backY,work-.046-.094,'cream',.007);
  box(K,'Фасад',x+.006,bodyY,baseBottom,w-.012,door,baseTop-baseBottom,front,.008);
  box(K,'Врезной профиль',x+.045,planeY-.004,work-.108,w-.09,.006,.011,'darkOak',.006);
 }
 // One solid L-shaped slab: no coincident faces or break in its height through the turn.
 function slabLoop(shape,points){shape.moveTo(counterX-points[0][0],points[0][1]-counterY);for(const [x,y] of points.slice(1))shape.lineTo(counterX-x,y-counterY);shape.closePath();}
 const slab=new T.Shape();
 slabLoop(slab,[[counterX,counterY],[columnX,counterY],[columnX,cornerY],[returnFront,cornerY],[returnFront,returnEnd],[counterX,returnEnd]]);
 const kitchenSinkX=7.760,kitchenSinkY=3.998;
 const inlet=new T.Path();slabLoop(inlet,contour(kitchenSinkX,kitchenSinkY,.432,.440,.053).reverse());slab.holes.push(inlet);
 const solid=new T.ExtrudeGeometry(slab,{depth:.046,bevelEnabled:false});solid.rotateX(-Math.PI/2);
 add(K,'Общая Г-образная столешница',counterX,counterY,work-.046,solid,'stone');
 box(K,'Кухонный фартук',7.46,2.904,work,2.04,.024,upperBottom-work,'tile');
 for(let i=0;i<13;i++)box(K,'Шов плитки',7.48+i*.153,2.929,work+.002,.004,.004,upperBottom-work-.005,'grout');
 for(let i=0;i<7;i++)box(K,'Шов плитки',7.46,2.929,work+.002+i*.126,2.04,.004,.004,'grout');
 for(const [x,end] of [[backX,8.05],[8.05,8.66],[8.66,9.089],[9.089,columnX]]){
  const w=end-x;
  box(K,'Верхний шкаф до потолка',x,backY,upperBottom,w,bodyY-backY,crownZ-upperBottom,'cream',.004);
  box(K,'Нижний фасад верхнего шкафа',x+.0025,bodyY,upperBottom+.005,w-.005,door,splitZ-upperBottom-.007,front,.003);
  box(K,'Фасад антресоли',x+.0025,bodyY,splitZ+.003,w-.005,door,crownZ-splitZ-.006,front,.003);
 }
 // An inset extractor; only the thin grille is under the common cabinet datum.
 box(K,'Встроенная вытяжка',8.774,3.120,upperBottom+.003,.592,.374,.071,'steel',.007);
 box(K,'Нижняя панель вытяжки',8.806,3.205,upperBottom-.010,.531,.226,.011,'black',.005);
 for(let i=0;i<9;i++)box(K,'Решётка вытяжки',8.831+i*.049,3.221,upperBottom-.012,.019,.185,.005,'steel');
 box(K,'Линия подсветки',8.11,3.185,upperBottom-.008,.49,.018,.006,'porcelain');
 // Return leg ends before the doorway. Its base front shares both horizontal datums.
 // The cabinet needs an actual open bay so the sink cannot intersect a solid block.
 const bayD=.89,bayY=3.53,bayH=work-.146;
 box(K,'Кухонный угол · нижняя полка',backX,bayY,.10,bodyX-backX,bayD,.023,'cream',.004);
 box(K,'Кухонный угол · задняя стенка',backX,bayY,.123,.021,bayD,bayH-.023,'cream',.003);
 for(const y of [bayY,bayY+bayD-.022])box(K,'Кухонный угол · боковина',backX+.021,y,.123,bodyX-backX-.021,.022,bayH-.023,'cream',.003);
 box(K,'Фасад угловой',bodyX,3.553,baseBottom,door,.839,baseTop-baseBottom,front,.008);
 const sx=kitchenSinkX,sy=kitchenSinkY;
 // Undermount lip, tapered inside, strainer below the rim; no plane that covers the opening.
 loft(K,'Мойка · открытая чаша с закруглениями',[
   [work-.020,sx,sy,.448,.456,.059],[work-.009,sx,sy,.446,.454,.058],
   [work-.008,sx,sy,.430,.438,.052],[work-.014,sx,sy,.417,.425,.048],
   [work-.043,sx,sy,.406,.414,.048],[work-.109,sx,sy,.382,.390,.048],
   [work-.145,sx,sy,.354,.362,.057],[work-.171,sx,sy,.312,.320,.064],
   [work-.178,sx+.004,sy-.018,.091,.092,.032],[work-.182,sx+.004,sy-.018,.067,.067,.030]],'basin');
 disk(K,'Слив мойки · обод',sx+.004,sy-.018,work-.177,.049,.008,'steel');
 disk(K,'Слив мойки · решётка',sx+.004,sy-.018,work-.171,.037,.005,'basin');
 for(let i=0;i<6;i++){const a=i*Math.PI/3;disk(K,'Слив мойки · отверстие',sx+.004+.021*Math.cos(a),sy-.018+.021*Math.sin(a),work-.167,.005,.002,'black');}
 disk(K,'Основание смесителя',7.509,4.025,work+.008,.026,.015,'steel');
 tube(K,'Смеситель кухни',[[7.509,4.025,work+.008],[7.509,4.025,work+.238],[7.557,4.025,work+.267],[7.708,4.025,work+.221]],.012,'steel');
 tube(K,'Рычаг смесителя',[[7.509,4.043,work+.082],[7.52,4.105,work+.090],[7.535,4.132,work+.087]],.0055,'steel');
 box(K,'Четырёхконфорочная панель',8.738,2.957,work,.507,.488,.018,'oven',.011);
 for(const [x,y,r] of [[8.843,3.087,.058],[9.132,3.087,.066],[8.843,3.322,.070],[9.132,3.322,.052]]){
  disk(K,'Конфорка: основание',x,y,workZ(.922),r,.013,'steel');
  disk(K,'Конфорка: крышка',x,y,workZ(.933),r*.74,.011,'black');
  for(const sign of [-1,1]){
   box(K,'Решётка конфорки',x+sign*.076-.009,y-.012,workZ(.926),.018,.025,.02,'black',.004);
   box(K,'Решётка конфорки',x-.012,y+sign*.076-.009,workZ(.926),.025,.018,.02,'black',.004);
  }
 }
 box(K,'Духовка корпус',8.68,3.281,workZ(.17),.51,.248,.62,'black',.009);
 box(K,'Стекло духовки',8.714,planeY-.011,workZ(.285),.443,.019,.405,'oven',.011);
 box(K,'Ручка духовки',8.73,planeY+.001,workZ(.701),.402,.036,.03,'steel',.010);
 // Integrated column shares the same depth and finished face as all adjoining modules.
 box(K,'Дубовый корпус единого гарнитура с холодильником',columnX,backY,.094,endX-columnX,bodyY-backY,crownZ-.094,front,.004);
 for(const [z,top] of [[.103,work-.004],[work+.003,splitZ-.002]]){
  box(K,'Фасад единого гарнитура',columnX+.0025,bodyY,z,endX-columnX-.005,door,top-z,front,.003);
 }
 box(K,'Единая линия антресоли над пеналом',columnX+.0025,bodyY,splitZ+.003,endX-columnX-.005,door,crownZ-splitZ-.066,front,.003);
 for(const z of [.02,crownZ-.066]){
  box(K,'FR · теневая решётка',9.54,planeY-.002,z,.56,.003,.06,'darkOak');
  for(let i=0;i<5;i++)box(K,'FR · ламель',9.54,planeY+.002,z+.005+i*.012,.56,.003,.003,front);
 }
 box(K,'Непрерывная верхняя планка',backX,bodyY,crownZ,endX-backX,door,.020,front);
 box(K,'Непрерывный цоколь',backX,planeY-.075,.011,endX-backX,.035,.080,'darkOak',.004);
 box(K,'Цоколь углового модуля',planeX-.075,planeY,.011,.035,.88,.080,'darkOak',.004);
 // The sink side uses exactly the same underside and fascia datum as the straight run.
 for(const [y,end] of [[planeY,3.99],[3.99,4.427]]){
   const d=end-y;
   box(K,'Шкаф над мойкой до потолка',backX,y,upperBottom,bodyX-backX,d-(end===4.427?.013:0),crownZ-upperBottom,'cream',.004);
   box(K,'Фасад над мойкой',bodyX,y+.0025,upperBottom+.005,door,d-.005,splitZ-upperBottom-.007,front,.003);
   box(K,'Антресоль над мойкой',bodyX,y+.0025,splitZ+.003,door,d-.005,crownZ-splitZ-.006,front,.003);
 }
 box(K,'Дубовый торец у дверного проёма',backX,4.414,upperBottom,bodyX-backX,.013,2.55-upperBottom,front,.002);
 box(K,'Примыкание шкафов над мойкой к потолку',bodyX,planeY,crownZ,door,4.427-planeY,.020,front);
 box(K,'Фартук за мойкой от уровня столешницы',7.453,3.535,work,.023,.88,upperBottom-work,'tile');
 for(let i=0;i<6;i++)box(K,'Шов плитки над мойкой',7.478,3.548+i*.152,work+.002,.004,.004,upperBottom-work-.004,'grout');
 for(let j=1;j<7;j++)box(K,'Горизонтальный шов плитки над мойкой',7.478,3.536,work+j*.126,.004,.877,.005,'grout');
 // Separate dining table and a pair of chairs on the right when walking in.
 box(K,'Обеденный стол',8.93,5.18,.715,1.03,.59,.049,'oak',.023);
 for(const x of [8.98,9.86])for(const y of [5.22,5.68])box(K,'Ножка стола',x,y,.02,.047,.047,.703,'darkOak',.006);
 for(const x of [8.994,9.510]){
  box(K,'Мягкое сиденье стула',x,4.767,.427,.394,.364,.051,'fabric',.028);
  box(K,'Спинка стула',x+.012,4.744,.58,.371,.038,.277,'oak',.017);
  for(const u of [x+.023,x+.33])for(const y of [4.78,5.06])box(K,'Ножка стула',u,y,.008,.031,.031,.449,'oak',.008);
  for(const u of [x+.023,x+.33])box(K,'Держатель спинки',u,4.754,.425,.025,.025,.391,'oak',.007);
 }
 disk(K,'Керамика на столе',9.48,5.48,.778,.078,.024,'porcelain');
 disk(K,'Небольшая ваза',9.48,5.48,.853,.041,.135,'sage');
 const H=new T.Group();H.name='Прихожая';root.add(H);
 box(H,'Задняя стенка шкафа',4.75,5.951,0,2.54,.027,2.46,'oak',.009);
 for(const x of [4.75,7.26])box(H,'Боковина шкафа',x,5.553,0,.03,.426,2.46,'oak',.007);
 box(H,'Крышка шкафа',4.75,5.553,2.428,2.54,.426,.032,'oak',.006);
 box(H,'Ниша за раздвижной дверью',5.577,5.914,.49,.875,.026,1.106,'darkOak',.006);
 box(H,'Сиденье внутри шкафа',5.583,5.597,.443,.858,.332,.074,'fabric',.023);
 box(H,'Обувница под нишей',5.587,5.617,.074,.842,.315,.321,'sage',.007);
 box(H,'Антресоль над нишей',5.586,5.602,1.621,.86,.325,.742,'cream',.012);
 for(let i=0;i<3;i++)tube(H,'Крючок',[[5.77+i*.19,5.884,1.27],[5.77+i*.19,5.846,1.265],[5.77+i*.19,5.835,1.295]],.010,'steel');
 for(const y of [5.521,5.568])for(const z of [.049,2.412])box(H,'Направляющая дверей-купе',4.757,y,z,2.53,.022,.021,'steel',.003);
 const slidingPanel=new T.Group();slidingPanel.name='Подвижная дверь-купе';H.add(slidingPanel);
 for(const [i,x,y,w,key] of [[0,4.765,5.548,.865,'cream'],[1,5.595,5.507,.865,'oak'],[2,6.418,5.548,.858,'cream']]){
  const parent=i===1?slidingPanel:H;
  box(parent,'Раздвижная створка',x,y,.071,w,.024,2.34,key,.008);
  for(const ax of [x,x+w-.015])box(parent,'Вертикальный профиль створки',ax,y-.004,.077,.011,.006,2.329,'steel',.003);
 }
 box(H,'Коврик у входа',3.76,3.00,.012,.67,.91,.016,'fabric',.015);
 return {root,ms,slidingPanel};
}
