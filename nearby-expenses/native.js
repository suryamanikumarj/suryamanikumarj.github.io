// Does in a browser what the Android app does in Java: storage, location, shops and alerts.
{
const KEY='nearby-expenses',get=(k,d)=>{try{return JSON.parse(localStorage.getItem(KEY+k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(KEY+k,JSON.stringify(v))}catch{}};
const SERVERS=['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter'];
const set=s=>new Set(s.split(' ')),KIND=[
 ['Groceries',set('supermarket convenience greengrocer butcher deli beverages alcohol farm seafood cheese health_food spices tea coffee frozen_food grocery food dairy wine kiosk')],
 ['Household',set('chemist department_store doityourself hardware furniture houseware household_linen variety_store electronics garden_centre interior_decoration kitchen lighting bed paint general')],
 ['Eating out',set('bakery pastry confectionery ice_cream restaurant cafe fast_food bar pub food_court biergarten')],
 ['Health',set('pharmacy optician medical_supply hearing_aids')]];
const metres=(a,b,c,d)=>{const r=Math.PI/180,h=Math.sin((c-a)*r/2)**2+Math.cos(a*r)*Math.cos(c*r)*Math.sin((d-b)*r/2)**2;return 12742000*Math.asin(Math.sqrt(Math.min(1,h)))};
const day=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const words=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ';
const sameShop=(a,b)=>{a=words(a);b=words(b);return a.length>2&&b.length>2&&(a.startsWith(b)||b.startsWith(a))};
const money=(f,c)=>{const n=String(f.decimals===0?Math.round(c/100):Math.trunc(c/100)),t=f.indian?n.replace(/(\d)(?=(\d\d)+\d$)/g,'$1,'):n.replace(/(\d)(?=(\d{3})+$)/g,'$1,');return (f.prefix??'€')+t+(f.decimals===0?'':'.'+String(c%100).padStart(2,'0'))};
function message(s,f,month){
 const cur=month===f.month,cat=s.cat.toLowerCase(),t=[],b=f.budgets?.[s.cat]||0,used=cur?f.spent?.[s.cat]||0:0;
 if(f.on.budget)t.push(!b?`${money(f,used)} spent on ${cat} this month.`:used<=b?`${money(f,b-used)} left of your ${money(f,b)} ${cat} budget.`:`You are ${money(f,used-b)} over your ${cat} budget.`);
 if(f.on.past&&cur){const p=Object.entries(f.shops||{}).filter(([n])=>sameShop(n,s.n)).reduce((x,[,v])=>x+v,0);if(p>0)t.push(`You spent ${money(f,p)} here this month.`)}
 if(f.on.list&&f.list?.[s.cat])t.push(`On your list: ${f.list[s.cat]}.`);
 return t.join(' ')}
// The same rules as Engine.java.
class Engine{
 constructor(done={},last=-1e15){this.done=done;this.last=last;this.anchor=null}
 update(now,lat,lon,acc,speed,shops,f){
  const out=[],today=day(now),muted=new Set(f.muted||[]);if(acc>150)return out;
  for(const k in this.done)if(this.done[k]!==today)delete this.done[k];
  const near=(a,o)=>shops.map(s=>({s,d:metres(a,o,s.lat,s.lon)})).sort((x,y)=>x.d-y.d),A=this.anchor;
  if(!A)this.anchor={lat,lon,t:now};
  else if(metres(A.lat,A.lon,lat,lon)>60){
   const stay=now-A.t,v=near(A.lat,A.lon)[0];
   if(f.on.bill&&stay>=180000&&stay<=5400000&&v&&v.d<=50&&!muted.has(v.s.cat)&&!this.done['b:'+v.s.id]){this.done['b:'+v.s.id]=today;out.push({s:v.s,m:'Did you buy something? Add the bill now.',bill:true,d:Math.round(metres(lat,lon,v.s.lat,v.s.lon))})}
   this.anchor={lat,lon,t:now}}
  if(speed<=7&&now-this.last>=(f.gap??10)*60000){
   let first=null,more=0;
   for(const {s,d} of near(lat,lon)){if(d>(f.radius||200))break;if(muted.has(s.cat)||this.done['a:'+s.id])continue;
    if(!first){const m=message(s,f,today.slice(0,7));if(m)first={s,m,d}}else more++}
   if(first){this.done['a:'+first.s.id]=today;this.last=now;out.push({s:first.s,m:first.m+(more?` ${more} more shop${more>1?'s':''} nearby.`:''),bill:false,d:Math.round(first.d)})}}
  return out}}

let cfg=get('.summary',{on:{}}),shops=[],area=get('.shops',null),state='',denied=false,running=false,id=null,last=null,loading=false,nextTry=0,failures=0;
if(area)shops=area.list;
const engine=new Engine(get('.done',{}),get('.last',-1e15)),tell=()=>window.refresh?.();
const notes=()=>!('Notification' in window)||Notification.permission==='granted';
function show(shop,cat,m,bill,d){
 put('.log',[{shop,cat,m,bill,d,t:Date.now()},...get('.log',[])].slice(0,50));
 if('Notification' in window&&Notification.permission==='granted')try{const n=new Notification(bill?shop:`${shop}, ${d} m away`,{body:m,tag:shop+bill});n.onclick=()=>{window.focus();if(bill)window.openBill(shop);n.close()}}catch{/* phones' browsers only allow this from installed apps */}
 window.message?.(`${shop}: ${m}`)}
function check(){if(!last||!shops.length||!cfg.on)return;
 const a=engine.update(Date.now(),last.lat,last.lon,last.acc,last.speed,shops,{...cfg,on:{budget:true,past:true,list:true,bill:true,...cfg.on}});
 for(const x of a)show(x.s.n,x.s.cat,x.m,x.bill,x.d);if(a.length){put('.done',engine.done);put('.last',engine.last)}}
const query=(la,lo)=>{const a=`(around:1000,${la.toFixed(3)},${lo.toFixed(3)})`;return `[out:json][timeout:25];(nwr${a}[shop][name];nwr${a}[amenity~"^(restaurant|cafe|fast_food|bar|pub|ice_cream|food_court|biergarten|pharmacy)$"][name];);out center 1500;`};
const parse=j=>j.elements.flatMap(e=>{const t=e.tags||{},p=e.lat!=null?e:e.center,k=t.shop||t.amenity,n=(t.name||'').trim();return !p||!n||!k||k==='vacant'||k==='no'?[]:[{id:e.type+e.id,n,cat:KIND.find(x=>x[1].has(k))?.[0]||'Other',lat:p.lat,lon:p.lon}]});
async function load(){
 const now=Date.now(),l=last;if(!l||loading||now<nextTry||l.acc>5000||area&&now-area.t<7*864e5&&metres(area.lat,area.lon,l.lat,l.lon)<500)return;
 loading=true;if(!area||metres(area.lat,area.lon,l.lat,l.lon)>2000)state='Looking for shops around you...';tell();let why='no connection',list=null;
 for(const u of SERVERS)try{const r=await fetch(u,{method:'POST',body:new URLSearchParams({data:query(l.lat,l.lon)}),signal:AbortSignal.timeout(40000)});if(!r.ok){why='error '+r.status;continue}list=parse(await r.json());break}catch{}
 loading=false;
 if(list){shops=list;area={list,lat:l.lat,lon:l.lon,t:Date.now()};put('.shops',area);failures=0;state=list.length?'':'No shops found within 1 km.';check()}
 else{const m=[1,2,5,10][Math.min(failures++,3)];nextTry=Date.now()+m*60000;state=`The shop list could not be loaded (${why}). Trying again in ${m} min.`;setTimeout(load,m*60000+500)}
 tell()}
function moved(p){const c=p.coords,t=Date.now();let speed=c.speed;if(speed==null)speed=last&&t-last.t>1000?Math.max(0,metres(last.lat,last.lon,c.latitude,c.longitude)-c.accuracy-last.acc)/((t-last.t)/1000):0;
 last={lat:c.latitude,lon:c.longitude,acc:c.accuracy,speed,t};denied=false;load();check();tell()}
function start(){if(id!=null||!navigator.geolocation)return;running=true;
 id=navigator.geolocation.watchPosition(moved,e=>{if(e.code===1){denied=true;end()}tell()},{enableHighAccuracy:true,maximumAge:15000})}
function end(){if(id!=null)navigator.geolocation.clearWatch(id);id=null;running=false}
window.Native={
 load:()=>localStorage.getItem(KEY)||'',
 save(s,sm){try{localStorage.setItem(KEY,s)}catch{}cfg=JSON.parse(sm);put('.summary',cfg)},
 status:()=>JSON.stringify({watch:get('.watch',false),running,location:!denied,always:true,notify:notes(),gps:!!navigator.geolocation,state,log:get('.log',[]),...(last&&running?{lat:last.lat,lon:last.lon,accuracy:Math.round(last.acc)}:{}),
  shops:last&&running?shops.map(s=>({n:s.n,cat:s.cat,lat:s.lat,lon:s.lon,d:Math.round(metres(last.lat,last.lon,s.lat,s.lon))})).sort((a,b)=>a.d-b.d).slice(0,60):[]}),
 watch(on){put('.watch',on);if(on){denied=false;start();if('Notification' in window&&Notification.permission==='default')Notification.requestPermission().then(tell)}else end();tell()},
 settings(){if('Notification' in window&&!denied&&Notification.permission==='default')Notification.requestPermission().then(tell);else window.message('Click the icon left of the web address, allow location and notifications for this site, then reload the page.')},
 always(){},test(){show('Test shop','Groceries','Alerts work in this browser.',false,200)},clearLog(){put('.log',[])},
 desktop(){},desktopUnlink(){},desktopStatus:()=>'{}'};
window.addEventListener('load',()=>{if(get('.watch',false))start()});
window.NearbyEngine=Engine;
}
