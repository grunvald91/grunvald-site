import * as T from 'three';
import {spec} from './lighting-data.js?v=rev63';
export {spec};
const keyOf={'Комната':'room','Кухня':'kitchen','Санузел':'bath','Коридор':'hall'};
const xyz=([x,y,z])=>new T.Vector3(3.1-x,z,-y);
const dirs={north:[0,0,-1],south:[0,0,1],east:[-1,0,0],west:[1,0,0],down:[0,-1,0],up:[0,1,0]};
const vector=()=>({value:Array.from({length:18},()=>new T.Vector4())});
export const uniforms=Object.fromEntries(Object.values(keyOf).map(room=>[room,{heads:vector(),tails:vector(),beam:vector(),tint:{value:new T.Vector3()},day:{value:0},qty:{value:0}}]));
export const shader=`
uniform vec4 heads[18],tails[18],beam[18];
uniform int qty;
uniform vec3 tint;
uniform float day;
vec3 localLight(vec3 p, vec3 N, vec3 base){
 float pool=0.;
 for(int i=0;i<18;i++){
  if(i>=qty)break;
  vec3 u=tails[i].xyz-heads[i].xyz,a=p-heads[i].xyz;
  vec3 d=a-u*clamp(dot(a,u)/max(dot(u,u),.001),0.,1.);
  float r=length(d);
  vec3 direction=d/max(.002,r);
  float mask=.14+.86*max(.0,dot(beam[i].xyz,direction));
  float facing=.18+.82*abs(dot(N,direction));
  float wash=exp(-r*beam[i].w);
  pool+=heads[i].w*(.27*exp(-r*6.)+mask*(.3+.9*facing)*wash+tails[i].w*exp(-r*1.6)*facing);
 }
 vec3 warm=vec3(1.,.658,.379);
 return base*tint+warm*pool*(.095+base*.9);
}
`;
export function studio(sc,eng,software){
 const retired=[];
 sc.traverse(o=>{
  if(!o.isMesh)return;
  if(/^(Graphite lighting track|Dark ceiling rail|Black magnetic track)/.test(o.name.replaceAll('_',' '))||o.material.customProgramCacheKey?.().endsWith('led')||/^L\d+ ·/.test(o.name))retired.push(o);
 });
 const sources=spec.lines.map((s,i)=>{
  const a=xyz(s.a),b=xyz(s.b),g=spec.groups[s.g],room=keyOf[g.room];
  const size=b.clone().sub(a).toArray().map((d,j)=>Math.abs(d)|| (j===1?.009:s.width));
  if(s.a[2]!==s.b[2])size[2]=.009;
  const mesh=new T.Mesh(s.fixture?new T.CylinderGeometry(s.length/2,s.length/2,s.height,32):new T.BoxGeometry(...size),new T.MeshBasicMaterial({color:0xffe6c1}));
  mesh.name='05 · '+i+' · '+g.name;mesh.position.addVectors(a,b).multiplyScalar(.5);
  sc.add(mesh);return {s,g,a,b,room,mesh};
 });
 function update(mode,form,scenario,levels,power,wardrobe){
  for(const o of retired)o.visible=false;
  const day=[0,1,6].includes(scenario);
  const energy={room:0,bath:0,hall:0,kitchen:0};
  for(const u of Object.values(uniforms)){u.qty.value=0;u.day.value=+day}
  for(const {a,b,s,g,room,mesh} of sources){
   const active=s.forms.includes(form);
   const p=power&&active&&(s.g!=='G'||s.a[1]<5.6||wardrobe)?(levels[s.g]??(form==='E'&&spec.economy[s.g]||g.levels)[scenario])/100:0;
   mesh.visible=active&&!s.hidden&&(!s.ceiling||!['whole','cut','room'].includes(mode))&&(!['cut','room'].includes(mode)||s.a[2]<=1.17)&&(mode!=='room'||room==='room');
   mesh.material.color.setRGB(.42+.94*p,.402+.78*p,.38+.56*p);
   if(!p)continue;
   energy[room]+=p*s.flux*(s.hidden?.61:1);
   const u=uniforms[room],i=u.qty.value++;
   u.heads.value[i].set(a.x,a.y,a.z,p*(s.hidden?1.54:.95)*Math.min(1,s.length*2.7));
   u.tails.value[i].set(b.x,b.y,b.z,s.ceiling?.36:.18);
   u.beam.value[i].set(...dirs[s.face],s.ceiling&&!s.hidden?1.52: s.g==='W'?1.75:3.48);
  }
  for(const [room,u] of Object.entries(uniforms)){
   const f=Math.min(1,energy[room]/({room:8500,hall:3900,kitchen:5800,bath:2700})[room]);
   const a=day?.67:scenario===4?.021:.073;
   u.tint.value.set(a+f*.79,a+f*.56,a*(day?1.03:1.35)+f*.39);
  }
  if(software)sc.traverse(o=>{
   if(!o.isMesh)return;
   const room=o.material.userData.studioRoom;
   if(room)o.material.userData.lightTint=uniforms[room].tint.value;
  });
 }
 return {update,sources,retired};
}
