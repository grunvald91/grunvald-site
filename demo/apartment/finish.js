import {shader,uniforms} from './studio.js?v=rev64';
import * as T from 'three';
export const lit={value:1};
const matte=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
const types=new Map();
function shade(color){
 if(!types.has(color))types.set(color,matte(color));
 return types.get(color);
}
// Local illumination is evaluated at the surface, in metres. The GLB atlas
// already contains daylight. Only the LED contribution is switched here.
const code=`
varying vec3 sitePoint,siteNormal;
uniform float lamps;
float lineFalloff(vec3 p,vec3 a,vec3 b,float radius){
 vec3 l=b-a;
 vec3 d=(p-a)-l*clamp(dot(p-a,l)/dot(l,l),0.,1.);
 return exp(-length(d)/radius);
}
float grain(vec2 p){
 vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float noise2(vec2 p){
 vec2 a=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(grain(a),grain(a+vec2(1.,0.)),f.x),mix(grain(a+vec2(0.,1.)),grain(a+1.),f.x),f.y);
}
float boxShadow(vec2 p,vec2 c,vec2 size,float r){
 return exp(-length(max(abs(p-c)-size,0.))/r);
}
`;
const contact={
 room:'if(p.y<.03)base*=1.-.49*boxShadow(p.xz,vec2(2.405,-4.345),vec2(.433,.80),.16)-.47*boxShadow(p.xz,vec2(1.55,-1.08),vec2(.83,1.03),.12);',
 kitchen:'if(p.y<.03)base*=1.-.42*max(boxShadow(p.xz,vec2(-5.69,-3.226),vec2(1.34,.31),.12),boxShadow(p.xz,vec2(-4.65,-4.),vec2(.32,.43),.12))-.25*boxShadow(p.xz,vec2(-6.35,-5.48),vec2(.5,.32),.25);',
 bath:'if(p.y<.03)base*=1.-.42*boxShadow(p.xz,vec2(-3.87,-3.65),vec2(.30,.70),.11);',
 hall:'if(p.y<.03)base*=1.-.34*boxShadow(p.xz,vec2(-2.92,-5.72),vec2(1.27,.21),.09);'
};
function install(m,room,kind){
 m.userData.studioRoom=room;
 m.customProgramCacheKey=()=>room+kind;
 m.onBeforeCompile=s=>{
  s.uniforms.lamps=lit;Object.assign(s.uniforms,uniforms[room]);
  s.vertexShader='varying vec3 sitePoint,siteNormal;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  sitePoint=(modelMatrix*vec4(position,1.)).xyz;
  siteNormal=mat3(modelMatrix)*normal;`);
  s.fragmentShader=code+shader+s.fragmentShader.replace('#include <opaque_fragment>',`
  vec3 p=sitePoint,N=normalize(siteNormal),base=outgoingLight;
  float g=0.;
  vec2 uvSite=abs(N.y)>.65?p.xz:(abs(N.x)>.65?p.zy:p.xy);
  ${kind==='stone'?`
    float t=.57*noise2(uvSite*4.)+.27*noise2(uvSite*16.)+.16*noise2(uvSite*77.);
    base*=.91+.18*t;
    vec2 grid=uvSite/vec2(.6,.3);
    vec2 gap=abs(fract(grid+.5)-.5)/max(fwidth(grid),vec2(.0001));
    base*=1.-.155*(1.-smoothstep(.0,.85,min(gap.x,gap.y)));`:''}
  ${kind==='frost'?`
    base*=.70+.18*p.y+.09*cos(4.*p.x+p.y*.7)+.042*grain(floor(p.xy*580.));
    base+=.058*pow(1.-abs(dot(N,normalize(cameraPosition-p))),2.);
  `:''}
  ${kind==='sink'?`
    float depth=clamp((${room==='bath'?'.92':'.79'}-p.y)/${room==='bath'?'.145':'.182'},0.,1.);
    base*= (.99-.45*depth)*(.76+.33*dot(N,normalize(vec3(.7,.74,-.45))));
    base+=.05*pow(abs(N.y),5.);
  `:''}
  ${kind==='matte'||kind==='stone'?`
    base*=.85+.14*N.y+.07*N.x-.035*N.z;
    base*=1.-.20*exp(-abs(p.y-2.55)/.12)-.22*exp(-abs(p.y)/.09)*(1.-abs(N.y));
    base*=.98+.04*grain(floor(uvSite*690.));`:''}
  ${contact[room]}
  outgoingLight=localLight(p,N,base);
  ${kind==='sky'?'outgoingLight=mix(vec3(.038,.063,.12)+base*.066,base,day);':''}
  ${kind==='mirror'?'outgoingLight*=.73+.22*abs(dot(N,normalize(cameraPosition-p)));':''}
  #include <opaque_fragment>`);
 };
}
export function finish(scene,room,led){
 const cache=new Map();
 scene.traverse(o=>{
  if(!o.isMesh||!o.visible)return;
  const n=o.name.replaceAll('_',' ');
  let kind='matte',m=o.material;
  if(m===led)kind='led';
  else if(m.map?.image?.width===32)kind='sky';
  else if(room==='hall'&&n==='Раздвижная створка'&&3.1-o.position.x<5.55){kind='mirror';m=shade(0x9a9a94);}
  else if(/Private smoked/.test(n)){m=shade(0x958f88);kind='frost';}
  else if(/Мойка · открытая|Встроенная симметричная чаша/i.test(n)){kind='sink';m=shade(room==='bath'?0xfaf8f1:0x9c9b96);m.userData.smoothPreview=true;}
  else if((room==='kitchen'&&/^Oak (floor )?board/i.test(n))||/^Hall floor/i.test(n)){kind='stone';m=shade(0xc8c5bd);}
  else if(/^(Сплошная облицовка|Кухонный фартук|Фартук за мойкой|Stone floor tile)/i.test(n)||room==='bath'&&/^(Rear|Left|Right) wall/.test(n)){kind='stone';m=shade(0xd7d3cc);}
  else if(/^(Шов плитки|Горизонтальный шов плитки|Вертикальный шов плитки|Линия подсветки)/i.test(n)){o.visible=false;return;}
  else if(/^(Ceiling|Rear wall|West wall|East wall|Entry end wall|Wall at doorway|Dining wall|Exterior wall|Window lintel|Window sill wall|Window underwall|Door lintel|Hall surveyed shell)/.test(n))m=shade(0xe4e1db);
  else if(/^(Ниша за раздвижной|Обувница под нишей|Антресоль над нишей|Сиденье внутри шкафа)/.test(n))m=shade(/Сиденье/.test(n)?0xd8cec1:0xa99e91);
  else if(/^(Крючок|Вертикальный профиль|Ручка душевой|Ручка выбора)/.test(n))m=shade(0x454441);
  else if(/^Нижняя панель вытяжки|^Решётка вытяжки/.test(n))m=shade(/Решётка/.test(n)?0x454444:0x848582);
  else if(/^(Врезной профиль|Духовка корпус|Ручка духовки|Смеситель|Основание смесителя|Нижняя панель вытяжки|Четырёхконфорочная|Душевая стойка|Верхняя лейка|Слив мойки · обод)/i.test(n))m=shade(0x555656);
  else if(/^(Слив мойки · отверстие|Решётка конфорки|Конфорка: крышка|Стекло духовки|Стекло стиральной|Матте|Загрузочный люк)/i.test(n))m=shade(/Загрузочный/.test(n)?0x646565:0x2d3031);
  else if(/^(Фасад антресоли|Нижний фасад верхнего|Фасад над мойкой|Шкаф над мойкой|Антресоль над мойкой|Единая линия антресоли|Верхний шкаф|Непрерывная верхняя|Дубовый торец|Примыкание шкафов|Боковина шкафа|Крышка шкафа)/i.test(n))m=shade(0xc9c5be);
  else if(/^(Фасад|Тумба кухни|Tall cabinet|Overbed|Recessed drawer|Дубовый корпус|Стиральная машина|Панель стиральной|Боковина подвесной|Торцевая опора|Правая опора)/i.test(n))m=shade(0xefede9);
  else if(/столешница|подоконник/i.test(n))m=shade(0xe3ded5);
  else if(m.map)kind='atlas';
  else if(m.isMeshStandardMaterial&&!m.transparent)m=shade(m.color.getHex());
  if(m.transparent)return;
  const k=m.uuid+kind;
  if(!cache.has(k)){const copy=m.clone();install(copy,room,kind);cache.set(k,copy);}
  o.material=cache.get(k);
 });
}
