export const products=[
{id:'forest',icon:'🌲',name:'Зимний лес',flavor:'Шоколад · вишня · 1,5 кг',price:95},
{id:'mandarin',icon:'🍊',name:'Мандариновый снег',flavor:'Ваниль · мандарин · 1,4 кг',price:89},
{id:'honey',icon:'🍯',name:'Медовик с брусникой',flavor:'Мёд · брусника · 1,3 кг',price:82}];
export const dates=[{id:'29',limit:8,base:4},{id:'30',limit:12,base:11},{id:'31',limit:12,base:12}];
export const slots=['12:00','15:00','18:00'];
export const count=(d,orders)=>d.base+orders.filter(o=>o.date===d.id&&!o.cancelled).length;
export function book(orders,product,date,slot){
 const p=products.find(x=>x.id===product),d=dates.find(x=>x.id===date);
 if(!p||!d||!slots.includes(slot)||count(d,orders)>=d.limit)return null;
 return {number:1001+orders.length,product,date,slot};
}
export function cancel(orders,number){return orders.map(o=>o.number===number?{...o,cancelled:true}:o);}
