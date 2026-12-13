import {data} from './systems.js?v=rev64';
const {flow,points,modes}=data.climate;
const palette=['#00635d','#284887','#176429','#a86413','#71348c','#bd3829','#905d3b','#af4d12','#4e5960'];
const el=id=>document.getElementById(id);
export function setupAir(refresh){
 for(const [key,[title]] of Object.entries(modes))el('weather').add(new Option(title,key));
 el('weather').onchange=refresh;
 el('legend64').innerHTML=Object.keys(points).map((s,i)=>'<span style="color:'+palette[i]+'">● '+s+'</span>').join(' ');
}
export function infoAir(show){
 el('air64').hidden=!show;
 if(!show)return;
 const [name,r,k,a,b]=modes[el('weather').value];
 const tip={winter:'Проверить холодную струю и откосы',summer:'Тяга может исчезнуть',night:'Проверить CO₂ за стеклом',boost:'Только при подтверждённом расходе'}[el('weather').value];
 el('result64').textContent='Цель, м³/ч · комната '+r+' + кухня '+k+' → кухня '+a+' + санузел '+b+'. '+tip+'.';
}
export function drawAir(g,project){
 const key=el('weather').value;
 for(const [j,line] of flow.entries()){
  g.strokeStyle=key==='summer'?'#995100':'#00736f';
  g.lineWidth=(j===5&&key==='night'||[3,4].includes(j)&&key==='boost')?5:2.6;
  g.setLineDash(key==='summer'?[4,4]:[]);
  for(let i=1;i<line.length;i++){
   const [x,y,z]=project(line[i-1]),[u,v,t]=project(line[i]);
   if(Math.max(Math.abs(z),Math.abs(t))>1)continue;
   g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
   g.save();g.setLineDash([]);g.translate(x+.65*(u-x),y+.65*(v-y));g.rotate(Math.atan2(v-y,u-x));
   g.beginPath();g.moveTo(-7,-5);g.lineTo(0,0);g.lineTo(-7,5);g.stroke();g.restore();
  }
 }
 g.setLineDash([]);
 Object.values(points).forEach((group,i)=>{
  for(const p of group){
   const [x,y,z]=project(typeof p==='string'?data.nodes[p].p:p);
   if(Math.abs(z)>1)continue;
   g.fillStyle=palette[i];g.lineWidth=1.5;g.strokeStyle='white';g.beginPath();g.arc(x,y,i<4?7:5,0,Math.PI*2);g.fill();g.stroke();
   if(i===2||i===3){g.font='bold 11px system-ui';g.fillStyle='white';g.textAlign='center';g.fillText(i===2?'✓':'?',x,y+4)}
  }
 });
}
