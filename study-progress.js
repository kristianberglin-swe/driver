(()=>{'use strict';
const KEY='driver-study-time-v1', IDLE=120000, TICK=5000, GOAL=15*60000;
const q=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const dayKey=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const dateFrom=k=>new Date(...k.split('-').map((n,i)=>+n-(i===1?1:0)),12);
const shift=(d,n)=>{const a=new Date(d);a.setDate(a.getDate()+n);return a};
const read=()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'{}');return Object.fromEntries(Object.entries(v||{}).filter(([k,n])=>/^\d{4}-\d{2}-\d{2}$/.test(k)&&Number.isFinite(n)&&n>0))}catch{return {}}};
let data=read(), last=Date.now(), lastInput=last, running=false;
function record(from,to){
 if(to<=from)return;
 data=read();
 while(from<to){const d=new Date(from), midnight=new Date(d);midnight.setHours(24,0,0,0);const end=Math.min(to,+midnight),k=dayKey(d);data[k]=(data[k]||0)+(end-from);from=end}
 try{localStorage.setItem(KEY,JSON.stringify(data))}catch{}
}
const shown=id=>!!q(id)&&!q(id).hidden;
const inside=(id,sel)=>shown(id)&&!!q(id).querySelector(sel);
const playing=()=>shown('films')&&!!window.driverFilmPlaying?.();
function eligible(){return !document.hidden&&document.hasFocus()&&((shown('films')&&(playing()||!!window.driverFilmQuizActive?.()))||shown('learn')||shown('roundabout')||shown('crossings')||shown('hazards')||inside('reader','.re-article')||inside('quiz','.answers,.match-board,.match-grid,.match-layout')||inside('theory','.th-question,.th-result-card')||inside('driverLabs','.lab-case'))}
function settle(now=Date.now()){
 if(running&&now>=last&&now-last<=TICK*2)record(last,Math.min(now,lastInput+IDLE));
 last=now;running=eligible()&&now<lastInput+IDLE;
}
function input(){const now=Date.now();settle(now);lastInput=now;running=eligible()}
function status(now=new Date()){
 data=read();const today=dayKey(now), dates=Object.keys(data).filter(k=>k<=today&&data[k]>=60000).sort();
 let longest=0,streak=0,prev=null;
 for(const k of dates){streak=prev&&dayKey(shift(dateFrom(prev),1))===k?streak+1:1;longest=Math.max(longest,streak);prev=k}
 const present=new Set(dates);let a=new Date(now),current=0;if(!present.has(today))a=shift(a,-1);while(present.has(dayKey(a))){current++;a=shift(a,-1)}
 return {today, dates, current, longest, total:Object.entries(data).filter(([k])=>k<=today).reduce((s,[,n])=>s+n,0),todayMs:data[today]||0};
}
function time(ms){if(!ms)return '0 min';if(ms<60000)return '&lt;1 min';const m=Math.floor(ms/60000);return m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')}
const dateLabel=d=>d.toLocaleDateString('sv-SE',{day:'numeric',month:'short'});
const weekDay=d=>d.toLocaleDateString('sv-SE',{weekday:'short'}).replace('.','');
function render(){
 const host=q('study-overview');if(!host||!shown('dashboard'))return;
 const s=status(),now=new Date(), days=Array.from({length:7},(_,i)=>shift(now,i-6)), max=Math.max(GOAL,...days.map(d=>data[dayKey(d)]||0)),week=days.reduce((a,d)=>a+(data[dayKey(d)]||0),0);
 const old=host.querySelector('details'),opened=old?.open||false;
 const metric=(label,value,extra='')=>'<div class="study-metric"><span>'+label+'</span><strong>'+value+'</strong>'+(extra?'<small>'+extra+'</small>':'')+'</div>';
 const past=Object.keys(data).filter(k=>k<=s.today).sort().reverse();
 const bars=days.map(d=>{const k=dayKey(d),ms=data[k]||0,h=ms?Math.max(3,ms/max*100):0;return '<div class="study-day '+(k===s.today?'today':'')+'" aria-label="'+dateLabel(d)+': '+time(ms).replace('&lt;','under ')+'"><b>'+time(ms)+'</b><div class="study-track"><i style="height:'+h+'%" class="'+(ms>=GOAL?'goal-hit':'')+'"></i></div><span>'+weekDay(d)+'</span><small>'+d.getDate()+'/'+(d.getMonth()+1)+'</small></div>'}).join('');
 host.innerHTML='<div class="study-top"><h3>Min träning</h3><span class="study-record">Rekord: '+s.longest+' dagar i följd</span></div><div class="study-metrics">'+metric('Övat idag',time(s.todayMs))+metric('Träningsdagar',s.dates.length)+metric('Dagar i sträck',s.current,s.current?'Håll igång!':'')+metric('Total övningstid',time(s.total))+'</div><div class="study-goal"><div><b>Dagens mål</b><span>'+Math.min(100,Math.floor(s.todayMs/GOAL*100))+'% · 15 min</span></div><div class="study-goal-bar"><i style="width:'+Math.min(100,s.todayMs/GOAL*100)+'%"></i></div></div><div class="study-chart-head"><h4>Senaste 7 dagarna</h4><b>'+time(week)+' totalt</b></div><div class="study-days" role="group" aria-label="Övningstid per dag">'+bars+'</div><details class="study-history" '+(opened?'open':'')+'><summary>All träningshistorik <span>'+past.length+' dagar med tid</span></summary>'+(past.length?'<div class="study-history-list">'+past.map(k=>'<div><span>'+dateFrom(k).toLocaleDateString('sv-SE',{weekday:'long',day:'numeric',month:'long',year:'numeric'})+'</span><b>'+time(data[k])+'</b></div>').join('')+'</div>':'<p>Ingen övningstid registrerad ännu.</p>')+'</details><p class="study-explain">Tid räknas vid aktiv träning och filmvisning, inte på startsidan eller i bakgrunden. Efter två minuter utan aktivitet pausas mätningen. Minst en minut räknas som en träningsdag.</p>';
}
window.driverStudyRender=()=>{settle();render()};
window.driverStudyFilmChange=()=>{settle();lastInput=Date.now();running=eligible()};
const check=()=>{if(playing()&&!document.hidden&&document.hasFocus())lastInput=Date.now();settle();if(shown('dashboard')&&q('study-overview')?.dataset.date!==dayKey(new Date())){const host=q('study-overview');if(host){host.dataset.date=dayKey(new Date());render()}}};
for(const event of ['pointerdown','keydown','scroll','input','touchstart'])document.addEventListener(event,input,{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{settle();if(!document.hidden){lastInput=Date.now();running=eligible();render()}});
window.addEventListener('focus',()=>{input();render()});window.addEventListener('blur',()=>{settle();running=false});
window.addEventListener('pagehide',()=>{settle();running=false});
window.addEventListener('pageshow',()=>{last=lastInput=Date.now();running=eligible();render()});
window.addEventListener('storage',e=>{if(e.key===KEY)render()});
const observer=new MutationObserver(()=>{settle();if(eligible()&&!running&&Date.now()-lastInput<IDLE)running=true});
for(const id of ['dashboard','hub','reader','learn','quiz','roundabout','theory','crossings','hazards','films','driverLabs']){const el=q(id);if(el)observer.observe(el,{attributes:true,attributeFilter:['hidden'],childList:true,subtree:false})}
// Retire only DRIVER's old push worker, if an earlier version registered it.
if(navigator.serviceWorker)navigator.serviceWorker.getRegistrations().then(regs=>{
 const oldURL=new URL('firebase-messaging-sw.js',location.href).href;
 for(const reg of regs)if([reg.active,reg.waiting,reg.installing].some(w=>w?.scriptURL===oldURL)){
  reg.pushManager?.getSubscription().then(s=>s?.unsubscribe()).catch(()=>{});
  reg.unregister().catch(()=>{});
 }
}).catch(()=>{});
setInterval(check,TICK);running=eligible();render();
})();
