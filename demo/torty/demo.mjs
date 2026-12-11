import {products,dates,count,book,cancel} from './model.mjs';
const $=id=>document.getElementById(id);
const key='sugar-snow-demo-v1';
let orders=[], product=products[0].id, date='30';
function load(){try{const data=JSON.parse(localStorage.getItem(key));if(Array.isArray(data))orders=data;}catch{}}
function save(){try{localStorage.setItem(key,JSON.stringify(orders));}catch{}}
function say(s){$('notice').textContent=s;$('notice').hidden=!s;}
function make(tag,text,className){const el=document.createElement(tag);el.textContent=text;if(className)el.className=className;return el;}
function btn(text,fn,c){const b=make('button',text,c);b.type='button';b.addEventListener('click',fn);return b;}
function update(focus){
 const p=products.find(x=>x.id===product);
 $('total').textContent=p.price+' BYN';
 $('choice-name').textContent=p.name;
 $('choice-photo').src=p.id+'.webp';
 $('quick-name').textContent=p.name;
 $('quick-price').textContent=p.price+' BYN';

 $('products').replaceChildren(...products.map(x=>{
  const b=btn('',()=>{product=x.id;$('confirmation').hidden=true;say('');update('product-'+x.id);},'cake-card');b.id='product-'+x.id;b.dataset.cake=x.id;b.setAttribute('aria-pressed',String(x.id===product));
  const figure=make('span','','cake-figure');const img=make('img','','cake-photo');img.src=x.id+'.webp';img.alt='';img.loading='lazy';img.decoding='async';figure.append(img,make('span',x.id===product?'✓ Выбран':'Выбрать','card-pick'));
  const copy=make('span','','card-copy');copy.append(make('strong',x.name),make('span',x.flavor,'flavor'),make('span',x.price+' BYN','price'));
  b.append(figure,copy);return b;
 }));
 $('dates').replaceChildren(...dates.map(d=>{
  const left=d.limit-count(d,orders);
  const b=btn('',()=>{date=d.id;$('confirmation').hidden=true;say('');update('date-'+d.id);});b.id='date-'+d.id;b.disabled=left<=0;b.setAttribute('aria-pressed',String(d.id===date));
  b.append(make('span',d.id+' декабря'),make('span',left===1?'Последнее место':left>0?'Свободно: '+left:'Мест нет',left>0?'open':'closed'));return b;
 }));
 const selected=dates.find(d=>d.id===date);$('submit').disabled=!selected||count(selected,orders)>=selected.limit;
 $('submit').textContent=$('submit').disabled?'Выберите свободную дату':'Оформить тестовую заявку';
 $('capacity').replaceChildren(...dates.map(d=>{
   const div=make('div','','cap');div.append(make('strong',d.id+' дек.'),make('div',count(d,orders)+' из '+d.limit));return div;
 }));
 $('journal').replaceChildren(...(orders.length?orders.map(o=>{
  const el=make('div','','entry'),p=products.find(x=>x.id===o.product);
  el.append(make('span','#'+o.number+' · '+(p?.name??'Торт')+' · '+o.date+' декабря, '+o.slot));
  if(o.cancelled)el.append(make('span','Отменён','muted'));
  else el.append(btn('Отменить',()=>{orders=cancel(orders,o.number);$('confirmation').hidden=true;save();update();say('Заявка №'+o.number+' отменена. Доступность обновлена.');},'light'));
  return el;
 }):[make('p','Пока нет заявок из этого браузера.','muted')]));
 if(focus)$(focus)?.focus({preventScroll:true});
}
let heroVisible=true,pickVisible=false;
function refreshQuick(){$('quick-order').hidden=heroVisible||pickVisible||$('client').hidden;}
if('IntersectionObserver' in window){
 const io=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.target.id==='dates')pickVisible=entry.isIntersecting;else heroVisible=entry.isIntersecting;}refreshQuick();});
 io.observe($('dates'));io.observe(document.querySelector('.hero'));
}
function tab(owner){$('owner').hidden=!owner;$('client').hidden=owner;$('owner-tab').setAttribute('aria-pressed',String(owner));$('client-tab').setAttribute('aria-pressed',String(!owner));say('');refreshQuick();}
function jump(id){$(id).focus({preventScroll:true});$(id).scrollIntoView({block:'start'});}
$('owner-tab').onclick=()=>tab(true);$('client-tab').onclick=()=>tab(false);
$('show-menu').onclick=e=>{e.preventDefault();tab(false);jump('menu');};
$('go-pickup').onclick=()=>jump('pickup');
$('order').onsubmit=e=>{
 e.preventDefault();load();const o=book(orders,product,date,$('slot').value);update();
 if(!o){say('Дата заполнена. Выберите другую.');return;}
 orders.push(o);save();update();
 const p=products.find(x=>x.id===o.product);
 $('ticket-title').textContent='Заявка №'+o.number+' принята';
 $('ticket-description').textContent=p.name+' · '+o.date+' декабря, '+o.slot;
 $('confirmation').hidden=false;
 say('Заявка №'+o.number+' появилась в разделе «Заказы кондитера».');
 $('confirmation').scrollIntoView?.({block:'nearest'});

};
$('reset').onclick=()=>{orders=[];$('confirmation').hidden=true;product=products[0].id;date='30';$('slot').value='12:00';save();update();say('Демо сброшено. На 30 декабря снова есть одно место.');};
addEventListener('storage',e=>{if(e.key===key){orders=[];load();update();}});
load();update();
