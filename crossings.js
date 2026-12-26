(()=>{'use strict';
const q=id=>document.getElementById(id),KEY='driver-crossings-v1',SIZE=560,C=280,LANE=30,EDGE=73;
const colors=[{name:'Röd',light:'#ff7771',body:'#d6282b',dark:'#86191e'},{name:'Blå',light:'#9bd8ff',body:'#1679cb',dark:'#113c79'},{name:'Gul',light:'#ffdc80',body:'#e9a323',dark:'#9c6213'}];
const types=[
 {id:'right',name:'Högerregeln',dirs:[0,3],turns:['straight','straight'],signs:{},deps:[[1],[]],info:'Inga skyltar eller trafiksignaler. Bilarna ska rakt fram.',why:'Högerregeln: väj för trafik från höger när färdvägarna korsas.'},
 {id:'three',name:'Tre bilar',dirs:[0,3,2],turns:['straight','straight','straight'],signs:{},deps:[[1],[2],[]],info:'Inga skyltar eller signaler. Alla bilar ska rakt fram. Välj en bil i taget.',why:'Högerregeln: varje bil måste väja för den bil från höger vars färdväg korsar den egna.'},
 {id:'yield',name:'Väjningsplikt',dirs:[0,1],turns:['straight','straight'],signs:{0:'yield'},deps:[[1],[]],info:'Läs vägmärket på tillfarten. Båda bilarna ska rakt fram.',why:'Bilen vid väjningspliktsmärket ska lämna företräde åt korsande trafik, även när den kommer från vänster.'},
 {id:'stop',name:'Stopplikt',dirs:[0,1],turns:['straight','straight'],signs:{0:'stop'},deps:[[1],[]],info:'Bilen vid stoppskylten har stannat vid stopplinjen. Båda ska rakt fram.',why:'Stopplikt innebär att du måste stanna helt och därefter väja för korsande trafik. Att ha stannat ger inte rätt att köra först.'},
 {id:'main',name:'Huvudled',dirs:[0,1],turns:['straight','straight'],signs:{0:'yield',1:'main'},deps:[[1],[]],info:'En bil kommer från en sidoväg. Läs vägmärkena och följ pilarna.',why:'Den som kör in på huvudleden har väjningsplikt mot trafik på huvudleden.'},
 {id:'left',name:'Vänstersväng',dirs:[0,2],turns:['left','straight'],signs:{},deps:[[1],[]],info:'Inga skyltar eller signaler. En bil svänger vänster och den mötande bilen kör rakt fram.',why:'Vid vänstersväng ska du undvika att hindra mötande trafik. Låt den mötande bilen passera innan svängen.'}
];
const all=types.flatMap(t=>Array.from({length:4},(_,r)=>({...t,rotation:r,key:t.id+'-'+r})));
function stats(){try{const s=JSON.parse(localStorage.getItem(KEY)||'{}')||{};return {results:s.results&&typeof s.results==='object'?s.results:{},runs:Number(s.runs)||0,best:Number(s.best)||0,last:Number.isFinite(s.last)?s.last:null}}catch{return {results:{},runs:0,best:0,last:null}}}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}}
function resultSummary(){const s=stats();return {total:all.length,right:all.filter(d=>s.results[d.key]===true).length,wrong:all.filter(d=>s.results[d.key]===false).length,runs:s.runs,best:s.best,last:s.last}}
window.driverCrossingStats=resultSummary;
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const rot=(x,y,n)=>{for(let i=0;i<n;i++)[x,y]=[SIZE-y,x];return [x,y]};
const route=(dir,turn)=>{const a=turn==='left'?[[C-LANE,0],[C-LANE,C+8],[C-10,C+LANE],[SIZE+55,C+LANE]]:[[C-LANE,-55],[C-LANE,C-20],[C-LANE,C+20],[C-LANE,SIZE+55]];return a.map(p=>rot(...p,dir))};
function position(v,t){const p=route(v.dir,v.turn),[a,b,c,d]=p; // fixed stop pose, then linear approach / gentle curved turn / exit
 const start=rot(C-LANE,C-EDGE-33,v.dir),end=rot(C-LANE,C+EDGE+28,v.dir);
 if(t<0)return rot(C-LANE,-30+(C-EDGE-3)*Math.max(0,1+t),v.dir);
 if(t<=0)return start;
 if(v.turn==='straight'){return [start[0]+(end[0]-start[0])*Math.min(1,t/0.61)+(d[0]-end[0])*Math.max(0,(t-.61)/.39),start[1]+(end[1]-start[1])*Math.min(1,t/0.61)+(d[1]-end[1])*Math.max(0,(t-.61)/.39)]}
 const x0=start[0],y0=start[1],u=1-t;
 return [u*u*u*x0+3*u*u*t*b[0]+3*u*t*t*c[0]+t*t*t*d[0],u*u*u*y0+3*u*u*t*b[1]+3*u*t*t*c[1]+t*t*t*d[1]];
}
const pose=(v,t)=>{const p=position(v,t),p2=position(v,Math.min(1,t+.005)),p1=position(v,Math.max(0,t-.005));let dx=p2[0]-p1[0],dy=p2[1]-p1[1];return {x:p[0],y:p[1],angle:Math.abs(dx)+Math.abs(dy)<.01?-v.dir*Math.PI/2+Math.PI:Math.atan2(dy,dx)+Math.PI/2}};
let root,canvas,ctx,deck=[],index=0,score=0,scenario,cars=[],remaining=[],mistake=false,locked=false,finished=false,token=0,frame=0,turnCount=0;
function roundRect(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r)}
function fillRect(x,y,w,h,r,color){ctx.fillStyle=color;roundRect(x,y,w,h,r);ctx.fill()}
function text(str,x,y,size,color='#fff',weight=800){ctx.font=weight+' '+size+'px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(str,x,y)}
function path(points,color,width=1){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke()}
function tree(x,y,r){ctx.fillStyle='#192e2355';ctx.beginPath();ctx.ellipse(x+5,y+7,r+1,r*.7,0,0,Math.PI*2);ctx.fill();let g=ctx.createRadialGradient(x-r*.35,y-r*.4,2,x,y,r);g.addColorStop(0,'#83a96e');g.addColorStop(1,'#426949');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function scenery(){
 ctx.fillStyle='#7d9a74';ctx.fillRect(0,0,SIZE,SIZE);
 for(let i=0;i<4;i++){ctx.save();ctx.translate(C,C);ctx.rotate(i*Math.PI/2);ctx.translate(-C,-C);
  fillRect(10,10,188,188,7,'#95a984');fillRect(36,34,120,75,5,'#52695e44');fillRect(29,25,120,75,4,'#c7c0ad');fillRect(37,34,104,57,3,i%2?'#7b8384':'#987a66');
  path([[42,62],[135,62]],'#b9aba1',2);tree(28,154,17);tree(73,147,19);tree(151,153,23);ctx.restore();
 }
 const edge='#c5c6b8',road='#48535b';
 ctx.fillStyle=edge;ctx.fillRect(C-EDGE-10,0,(EDGE+10)*2,SIZE);ctx.fillRect(0,C-EDGE-10,SIZE,(EDGE+10)*2);
 ctx.fillStyle=road;ctx.fillRect(C-EDGE,0,2*EDGE,SIZE);ctx.fillRect(0,C-EDGE,SIZE,2*EDGE);
 // asphalt edges and dashed road centre lines, no lines through intersection
 for(let d=0;d<4;d++){ctx.save();ctx.translate(C,C);ctx.rotate(d*Math.PI/2);ctx.translate(-C,-C);
   path([[C-EDGE+5,0],[C-EDGE+5,C-EDGE]],'#b2b9ba',1.5);path([[C+EDGE-5,0],[C+EDGE-5,C-EDGE]],'#b2b9ba',1.5);
   ctx.setLineDash([12,10]);path([[C,0],[C,C-EDGE-6]],'#e3ded0',2);ctx.setLineDash([]);ctx.restore()}
}
function sign(kind,dir){
 const [x,y]=rot(C-EDGE-21,C-EDGE-13,dir);
 ctx.save();ctx.translate(x,y);
 ctx.fillStyle='#0005';ctx.beginPath();ctx.ellipse(3,5,21,17,0,0,Math.PI*2);ctx.fill();
 if(kind==='yield'){ctx.beginPath();ctx.moveTo(-20,-17);ctx.lineTo(20,-17);ctx.lineTo(0,20);ctx.closePath();ctx.fillStyle='#c92026';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.moveTo(-12,-10);ctx.lineTo(12,-10);ctx.lineTo(0,12);ctx.closePath();ctx.fillStyle='#ffce33';ctx.fill()}
 if(kind==='stop'){ctx.beginPath();for(let i=0;i<8;i++){const a=(22.5+45*i)*Math.PI/180;const X=Math.cos(a)*21,Y=Math.sin(a)*21;i?ctx.lineTo(X,Y):ctx.moveTo(X,Y)}ctx.closePath();ctx.fillStyle='#c82027';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();text('STOP',0,1,11)}
 if(kind==='main'){ctx.rotate(Math.PI/4);fillRect(-15,-15,30,30,1,'#fff');fillRect(-11,-11,22,22,1,'#f8c421');ctx.strokeStyle='#3b3b34';ctx.lineWidth=1;roundRect(-15,-15,30,30,1);ctx.stroke()}
 ctx.restore();
 if(kind!=='main'){ctx.save();ctx.translate(C,C);ctx.rotate(dir*Math.PI/2);ctx.translate(-C,-C);if(kind==='stop')path([[C-EDGE+5,C-EDGE-3],[C-3,C-EDGE-3]],'#fff',5);else{for(let i=0;i<4;i++){const x=C-EDGE+9+i*16,y=C-EDGE-4;ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(x-6,y+4);ctx.lineTo(x+6,y+4);ctx.lineTo(x,y-7);ctx.closePath();ctx.fill()}}ctx.restore()}
}
function arrow(v){
 if(v.t!==0||v.done)return;
 ctx.save();ctx.translate(C,C);ctx.rotate(v.dir*Math.PI/2);ctx.translate(-C,-C);
 const x=C-LANE,y=C-EDGE+16,cc=v.color;
 ctx.strokeStyle='#fff';ctx.lineWidth=6;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(x,y-12);ctx.lineTo(x,y+21);
 if(v.turn==='left'){ctx.quadraticCurveTo(x,y+33,x+15,y+33);ctx.lineTo(x+36,y+33);ctx.stroke();path([[x+25,y+24],[x+36,y+33],[x+25,y+42]],'#fff',6)}
 else{ctx.stroke();path([[x-9,y+10],[x,y+21],[x+9,y+10]],'#fff',6)}
 ctx.restore()
}
function car(v){
 if(v.done)return;const {x,y,angle}=pose(v,v.t),col=v.color;
 ctx.save();ctx.translate(x,y);ctx.rotate(angle);
 fillRect(-16,-23+3,32,49,9,'#0006');
 for(let s of [-1,1])for(let f of [-1,1])fillRect(s*13-3,f*15-6,6,12,2,'#192126');
 let g=ctx.createLinearGradient(-14,-24,14,24);g.addColorStop(0,col.light);g.addColorStop(.4,col.body);g.addColorStop(1,col.dark);
 fillRect(-14,-25,28,50,8,g);ctx.strokeStyle='#ffffff70';ctx.lineWidth=1;roundRect(-13,-24,26,48,7);ctx.stroke();
 fillRect(-10,-13,20,10,3,'#213d4a');fillRect(-10,6,20,10,3,'#213d4a');fillRect(-9,-2,18,8,2,col.body);
 for(let s of [-1,1]){fillRect(s*9-3,-22,6,4,2,'#fff5cd');fillRect(s*9-3,19,6,4,2,'#f75b34')}
 ctx.restore();
 ctx.beginPath();ctx.arc(x+19,y-19,13,0,Math.PI*2);ctx.fillStyle='#152630';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();text(v.label,x+19,y-18,16);
}
function draw(){if(!ctx)return;scenery();for(const [d,kind] of Object.entries(scenario.signs))sign(kind,(+types.find(t=>t.id===scenario.id).dirs[+d]+scenario.rotation)%4);cars.forEach(arrow);cars.forEach(car)}
function renderShell(){
 root.innerHTML='<div class="ix-head"><div><h2>Vem kör först?</h2><p>Välj den bil som kan köra utan att hindra övrig trafik.</p></div><button id="ixRestart">Ny omgång</button></div><div class="ix-layout"><div class="ix-scene"><div class="ix-scene-top"><span id="ixCounter"></span><span id="ixScore"></span></div><progress id="ixProgress" max="10" value="0" aria-label="Genomförda korsningar"></progress><canvas id="ixMap" width="560" height="560" aria-label="Korsning sedd uppifrån. Bilarna har bokstäver och pilar visar deras färdväg."></canvas><div class="ix-caption">Pilarna visar bilarnas planerade färdväg.</div></div><div class="ix-panel"><h3 id="ixPrompt">Vem kör först?</h3><p id="ixInfo"></p><div id="ixChoices" class="ix-choices"></div><div id="ixFeedback" class="ix-feedback" aria-live="polite"></div><button id="ixNext" class="primary" hidden>Nästa korsning →</button></div></div><p class="ix-source">Förenklade situationer utan gående, cyklister eller trafiksignaler. Bilarna väljs en i taget för inlärning; i verkligheten måste förare alltid samspela och bedöma om de kan köra utan fara eller hinder. <a href="https://www.transportstyrelsen.se/sv/vagtrafik/trafikregler-och-vagmarken/trafikregler/Generella-trafikregler/Hogerregeln/" target="_blank" rel="noopener">Transportstyrelsen: Högerregeln</a> · <a href="https://www.riksdagen.se/sv/dokument-och-lagar/dokument/svensk-forfattningssamling/trafikforordning-19981276_sfs-1998-1276/" target="_blank" rel="noopener">Trafikförordningen 3 kap. 18–24 §§</a>.</p>';
 canvas=q('ixMap');ctx=canvas.getContext('2d');q('ixRestart').onclick=newRound;q('ixNext').onclick=()=>{index++;index>=deck.length?result():loadScenario()};
 canvas.onclick=e=>{if(locked||finished)return;const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*SIZE/rect.width,y=(e.clientY-rect.top)*SIZE/rect.height;const v=cars.find(c=>!c.done&&Math.hypot(pose(c,c.t).x-x,pose(c,c.t).y-y)<39);if(v)choose(v.id)}
}
function ui(){
 q('ixCounter').textContent='Korsning '+(index+1)+' av '+deck.length;q('ixScore').textContent=score+' rätt';q('ixProgress').value=index+(finished?1:0);q('ixPrompt').textContent=finished?'Korsningen klar':turnCount?'Vilken bil kör härnäst?':'Vem kör först?';q('ixInfo').textContent=scenario.info;
 q('ixChoices').innerHTML=remaining.map(id=>{const v=cars[id];return '<button data-ix-car="'+id+'" '+(locked||finished?'disabled':'')+'><span class="ix-letter" style="--car:'+v.color.body+'">'+v.label+'</span><span>Bil '+v.label+' · '+v.color.name.toLowerCase()+'</span><span class="ix-choice-arrow">→</span></button>'}).join('');
 q('ixChoices').querySelectorAll('[data-ix-car]').forEach(b=>b.onclick=()=>choose(+b.dataset.ixCar));
 q('ixNext').hidden=!finished;
}
function feedback(message,tone){q('ixFeedback').className='ix-feedback '+(tone||'');q('ixFeedback').textContent=message}
function animate(v,done){const local=token,begin=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?100:1250;function step(now){if(local!==token)return;v.t=Math.min(1,(now-begin)/duration);draw();if(v.t<1)frame=requestAnimationFrame(step);else{v.done=true;draw();done()}}frame=requestAnimationFrame(step)}
function complete(){
 locked=false;finished=true;const s=stats();s.results[scenario.key]=!mistake;save(s);if(!mistake)score++;
 feedback((mistake?'Korsningen är klar. Repetera: ':'Helt rätt! ')+scenario.why,mistake?'warn':'good');ui();
}
function choose(id){
 if(locked||finished||!remaining.includes(id))return;const deps=scenario.deps[id].filter(i=>remaining.includes(i));
 if(deps.length){mistake=true;feedback('Inte riktigt. Bil '+cars[id].label+' måste väja för bil '+deps.map(i=>cars[i].label).join(' och ')+'. '+scenario.why+' Försök igen.','bad');return}
 locked=true;turnCount++;feedback('Rätt! Bil '+cars[id].label+' får köra när det är säkert.','good');ui();
 animate(cars[id],()=>{remaining=remaining.filter(i=>i!==id);if(remaining.length===1){const next=remaining[0];animate(cars[next],()=>{remaining=[];complete()})}else if(!remaining.length)complete();else{locked=false;ui();feedback('Rätt! Välj nästa bil.','good')}})
}
function loadScenario(){
 token++;cancelAnimationFrame(frame);scenario=deck[index];const styles=shuffle(colors),labels=shuffle(['A','B','C']);
 cars=scenario.dirs.map((d,i)=>({id:i,dir:(d+scenario.rotation)%4,turn:scenario.turns[i],color:styles[i],label:labels[i],t:0,done:false}));remaining=cars.map(v=>v.id).sort((a,b)=>cars[a].label.localeCompare(cars[b].label));mistake=false;locked=false;finished=false;turnCount=0;ui();feedback('Välj en bil nedan eller tryck på bilen i bilden.','');draw();
}
function newRound(){
 token++;cancelAnimationFrame(frame);const first=types.map(t=>shuffle(all.filter(d=>d.id===t.id))[0]);const used=new Set(first.map(d=>d.key));deck=shuffle([...first,...shuffle(all.filter(d=>!used.has(d.key))).slice(0,4)]);index=score=0;renderShell();loadScenario();
}
function result(){
 const s=stats();s.runs++;s.last=score;s.best=Math.max(s.best,score);save(s);const p=resultSummary();
 root.innerHTML='<div class="ix-result"><h2>Omgången klar!</h2><div class="ix-result-number">'+score+' / '+deck.length+'</div><p>Rätt utan felval. '+(score===deck.length?'Snyggt jobbat!':'Träna igen för att bli säkrare.')+'</p><div class="ix-result-stats"><span>Bästa omgång <b>'+p.best+'/10</b></span><span>Korsningar rätt senast <b>'+p.right+'/'+p.total+'</b></span></div><button id="ixAgain" class="primary">Ny omgång</button><button id="ixBack">Till övningar</button></div>';q('ixAgain').onclick=newRound;q('ixBack').onclick=()=>q('practiceNav').click();
}
window.driverCrossingOpen=()=>{root=q('crossings');newRound()};
window.driverCrossingClose=()=>{token++;cancelAnimationFrame(frame)};
})();

// Load the independent Virtual Driver menu module.
(()=>{const s=document.createElement('script');s.src='virtual-driver-menu.js';document.head.appendChild(s)})();
