(()=>{'use strict';
const q=id=>document.getElementById(id),KEY='driver-hazards-v1',W=560,H=400;
const cases=[
 {id:'ball',label:'Boll vid parkerade bilar',point:[407,166],desc:'Du kör genom ett bostadsområde.',risk:'Bollen nära vägkanten',why:'Ett barn kan springa ut efter bollen, även om barnet ännu inte syns. Sänk hastigheten tidigt och var beredd att stanna.'},
 {id:'bus',label:'Buss vid hållplats',point:[413,120],desc:'Du närmar dig en busshållplats.',risk:'Bussen som stannat vid hållplatsen',why:'Passagerare kan gå ut framför eller bakom bussen och sikten är begränsad. Passera mycket försiktigt och håll beredskap.'},
 {id:'walk',label:'Obevakat övergångsställe',point:[112,143],desc:'Du närmar dig ett obevakat övergångsställe.',risk:'Personen på väg mot övergångsstället',why:'Den gående kan vara på väg ut. Anpassa hastigheten tidigt och lämna företräde för gående som gått ut eller just ska gå ut på det obevakade övergångsstället.'},
 {id:'door',label:'Parkerad bil',point:[410,168],desc:'Du passerar längs en rad parkerade bilar.',risk:'Personen i bilen precis vid körfältet',why:'En bildörr kan öppnas plötsligt. Sänk hastigheten, håll sidavstånd och vänta om det inte går att passera säkert.'},
 {id:'cycle',label:'Cyklist framför bilen',point:[367,127],desc:'Du närmar dig en cyklist på samma väg.',risk:'Cyklisten framför dig',why:'Cyklisten kan behöva väja för ojämnheter eller svänga. Håll avstånd och kör om först när det finns tillräckligt sidavstånd och fri sikt.'},
 {id:'deer',label:'Djur vid vägen',point:[107,143],desc:'Du kör på en landsväg vid skogskanten.',risk:'Djuret precis vid vägkanten',why:'Djur kan röra sig oväntat ut på vägen. Sänk farten och var beredd att bromsa. Det kan även komma fler djur.'},
 {id:'works',label:'Vägarbete',point:[349,113],desc:'Du kör mot en sträcka där arbete pågår.',risk:'Konorna och arbetaren i körfältet',why:'Vägarbetare, begränsat utrymme och oväntade hinder gör situationen känslig. Sänk hastigheten och följ anvisningarna.'},
 {id:'ice',label:'Halt väglag',point:[318,129],desc:'Det är kallt och vägbanan är delvis blank.',risk:'Det blanka, isiga partiet i körfältet',why:'Halka kan göra bromssträckan längre och styrningen osäker. Anpassa hastigheten före det hala partiet och undvik häftiga manövrer.'}
];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const read=()=>{try{let s=JSON.parse(localStorage.getItem(KEY)||'{}')||{};return {results:s.results||{},runs:Number(s.runs)||0,best:Number(s.best)||0}}catch{return {results:{},runs:0,best:0}}};
const save=s=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}};
const summary=()=>{const s=read();return {total:cases.length,right:cases.filter(c=>s.results[c.id]===true).length,wrong:cases.filter(c=>s.results[c.id]===false).length,runs:s.runs,best:s.best}};
window.driverHazardStats=summary;
let root,canvas,ctx,deck=[],idx=0,score=0,scene,choices=[],locked=false,answered=false,selected=-1,phase=0,approach=0,frame=0,token=0;
function rect(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function line(points,color,width=2){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.stroke()}
function circ(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
function txt(s,x,y,size,color='#fff'){ctx.font='800 '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(s,x,y)}
function tree(x,y,r=26){circ(x+5,y+5,r,'#25392b55');let g=ctx.createRadialGradient(x-6,y-8,3,x,y,r);g.addColorStop(0,'#93b47b');g.addColorStop(1,'#365b40');circ(x,y,r,g)}
function car(x,y,color='#2980cf',angle=0,scale=1){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);rect(-19,-29,40,62,9,'#0005');rect(-17,-29,34,58,8,color);rect(-12,-19,24,12,4,'#243b4a');rect(-12,10,24,10,3,'#243b4a');rect(-13,-3,26,10,3,color);for(const n of [-1,1]){rect(n*11-3,-26,6,5,2,'#fff4c2');rect(n*11-3,22,6,4,1,'#f64a3b');rect(n*17-2,-16,4,10,2,'#212b30');rect(n*17-2,8,4,10,2,'#212b30')}ctx.restore()}
function person(x,y,c='#f6b52c'){circ(x+3,y+4,10,'#0004');line([[x-5,y+4],[x-8,y+13]],'#263a47',4);line([[x+5,y+4],[x+8,y+13]],'#263a47',4);rect(x-7,y-6,14,15,4,c);circ(x,y-10,6,'#efc097')}
function bus(x,y){rect(x-24,y-47,48,100,8,'#0005');rect(x-23,y-49,46,99,8,'#226ba7');rect(x-19,y-40,38,18,3,'#243c48');for(let i=0;i<4;i++){rect(x-18,y-16+i*13,8,9,2,'#b1dae6');rect(x+10,y-16+i*13,8,9,2,'#b1dae6')}rect(x-17,y+32,34,10,2,'#243c48');txt('BUSS',x,y+10,11)}
function cycle(x,y){ctx.save();ctx.translate(x,y);line([[0,-15],[0,15]],'#172a32',5);circ(0,-15,6,'#192830');circ(0,15,6,'#192830');line([[-10,-7],[10,-7]],'#dce5eb',3);rect(-6,-7,12,17,5,'#eeaa30');circ(0,-10,5,'#ffefe0');ctx.restore()}
function deer(x,y){ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/2);rect(-9,-17,18,34,7,'#87633c');circ(0,-20,7,'#9b7955');line([[-3,-24],[-10,-32],[-7,-35]],'#61492e',2);line([[3,-24],[10,-32],[7,-35]],'#61492e',2);for(let dx of [-10,10])for(let dy of [-10,10])line([[dx,dy],[dx*1.5,dy+5]],'#6b492d',3);ctx.restore()}
function background(){
 ctx.fillStyle=scene.id==='ice'?'#d8e6e9':'#8ba478';ctx.fillRect(0,0,W,H);
 rect(15,35,111,76,5,'#777a6850');rect(10,28,111,74,4,'#c7b9a2');rect(17,35,97,60,3,'#82675a');line([[17,65],[114,65]],'#b69b88',2);
 tree(66,295,29);tree(483,55,26);tree(504,311,32);
 ctx.fillStyle='#c2c7bf';ctx.fillRect(130,0,300,H);ctx.fillStyle='#4b555d';ctx.fillRect(151,0,258,H);
 line([[158,0],[158,H]],'#e3e3da',2);line([[403,0],[403,H]],'#e3e3da',2);ctx.setLineDash([17,15]);line([[280,0],[280,H]],'#eadfc4',2);ctx.setLineDash([]);
 car(223,60+20*approach,'#bdc9cb',Math.PI,.85);
}
function marker(c,i){const [px,py]=c.point,x=px+21,y=py-26,isAnswer=answered&&c.correct;line([[px,py],[x,y]],isAnswer?'#a4f5b2':'#fff',2);circ(x,y,14,isAnswer?'#227447':answered&&selected===i?'#b32c22':'#193746');ctx.strokeStyle=isAnswer?'#a4f5b2':'#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,14,0,Math.PI*2);ctx.stroke();txt(String.fromCharCode(65+i),x,y+1,16)}
function draw(){
 if(!ctx)return;background();const f=phase;
 switch(scene.id){
 case 'ball':car(395,88,'#9babb0',0,.85);car(395,221,'#e1ac55',0,.85);circ(408-f*75,166,8,'#f3a32b');line([[401-f*75,162],[414-f*75,169]],'#803515',2);if(f>.2)person(438-(f-.2)*112,183,'#f5bc39');break;
 case 'bus':bus(416,121);rect(445,78,40,75,5,'#a2b9ba');rect(448,81,34,4,1,'#426273');if(f>.2)person(440-(f-.2)*110,182,'#d7e5f0');break;
 case 'walk':for(let x=162;x<405;x+=24)rect(x,120,14,35,0,'#efeee7');person(118+f*165,143,'#efb956');break;
 case 'door':car(400,165,'#a7b6c8');circ(405,156,5,'#efc097');if(f>.12){ctx.save();ctx.translate(383,160);ctx.rotate(-(f-.12)*1.45);rect(-2,-18,6,35,2,'#8dc6ef');ctx.restore();line([[382,153],[382-f*25,165]],'#c5dfed',3)}break;
 case 'cycle':cycle(367-f*28,132-f*8);break;
 case 'deer':deer(105+f*208,143);break;
 case 'works':for(let y of [81,118,155]){circ(345,y,10,'#f98524');circ(345,y,5,'#fff2e3')}person(372-f*22,104,'#f7a930');rect(369,30,30,35,4,'#e9b64d');break;
 case 'ice':ctx.fillStyle='#b8e3f5b0';ctx.beginPath();ctx.ellipse(327,127,53,51,-.16,0,Math.PI*2);ctx.fill();line([[295,112],[343,96]],'#edfaff',4);line([[303,142],[349,129]],'#cceeff',3);break;
 }
 // ego advances only a short distance and slows before the hazard
 const egoY=355-15*approach-(answered?Math.min(1,f)*46:0);car(326,egoY,'#e23b32',0,1.08);txt('DIN BIL',326,egoY+36,12,'#fff');
 choices.forEach(marker);
}
function intro(){if(matchMedia('(prefers-reduced-motion: reduce)').matches){approach=1;draw();return}const id=token,start=performance.now();function step(now){if(token!==id||answered)return;approach=Math.min(1,(now-start)/2200);draw();if(approach<1)frame=requestAnimationFrame(step)}frame=requestAnimationFrame(step)}
function animate(){const id=token,start=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?80:1500;function step(now){if(token!==id)return;phase=Math.min(1,(now-start)/duration);draw();if(phase<1)frame=requestAnimationFrame(step);else{locked=false;q('hzNext').hidden=false;}}frame=requestAnimationFrame(step)}
function shell(){
 root.innerHTML='<div class="ix-head"><div><h2>Upptäck faran</h2><p>Se riskerna innan de utvecklas.</p></div><button id="hzRestart">Ny omgång</button></div><div class="ix-layout"><div class="ix-scene"><div class="ix-scene-top"><span id="hzCounter"></span><span id="hzScore"></span></div><progress id="hzProgress" max="8" value="0" aria-label="Genomförda situationer"></progress><canvas id="hzMap" width="560" height="400" style="aspect-ratio:7/5" aria-label="Trafiksituation sedd uppifrån. Bokstäverna motsvarar svarsalternativen."></canvas><div class="ix-caption">Du kör den röda bilen. Tryck på en plats i bilden eller välj ett svar.</div></div><div class="ix-panel"><h3>Var kan nästa fara uppstå?</h3><p id="hzInfo"></p><div id="hzChoices" class="ix-choices"></div><div id="hzFeedback" class="ix-feedback" aria-live="polite"></div><button id="hzNext" class="primary" hidden>Nästa situation →</button></div></div><p class="ix-source">Förenklade risksituationer. I verklig trafik kan flera risker finnas samtidigt. <a href="https://www.transportstyrelsen.se/sv/vagtrafik/trafikregler-och-vagmarken/trafikregler/Generella-trafikregler/Hastighet/" target="_blank" rel="noopener">Transportstyrelsen: Anpassa hastigheten</a> · <a href="https://www.transportstyrelsen.se/sv/vagtrafik/trafikregler-och-vagmarken/trafikregler/Generella-trafikregler/Overgangsstalle/" target="_blank" rel="noopener">Övergångsställen</a>.</p>';
 canvas=q('hzMap');ctx=canvas.getContext('2d');q('hzRestart').onclick=newRound;q('hzNext').onclick=()=>{idx++;idx>=deck.length?result():load()};
 canvas.onclick=e=>{if(locked||answered)return;const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*W/r.width,y=(e.clientY-r.top)*H/r.height;const i=choices.findIndex(c=>Math.hypot(x-c.point[0],y-c.point[1])<28||Math.hypot(x-c.point[0]-21,y-c.point[1]+26)<23);if(i>=0)choose(i)};
}
function ui(){q('hzCounter').textContent='Situation '+(idx+1)+' av '+deck.length;q('hzScore').textContent=score+' rätt';q('hzProgress').value=idx+(answered?1:0);q('hzInfo').textContent=scene.desc+' Vad kräver störst beredskap just nu?';
 q('hzChoices').innerHTML=choices.map((c,i)=>'<button data-hz="'+i+'" '+(answered?'disabled':'')+'><span class="ix-letter" style="--car:'+(answered&&c.correct?'#26824e':answered&&i===selected?'#bf3b2b':'#355c74')+'">'+String.fromCharCode(65+i)+'</span><span>'+c.text+'</span></button>').join('');
 q('hzChoices').querySelectorAll('[data-hz]').forEach(b=>b.onclick=()=>choose(+b.dataset.hz))}
function choose(i){if(locked||answered||!choices[i])return;cancelAnimationFrame(frame);selected=i;locked=true;answered=true;const ok=choices[i].correct;if(ok)score++;const s=read();s.results[scene.id]=!!ok;save(s);ui();q('hzFeedback').className='ix-feedback '+(ok?'good':'warn');q('hzFeedback').textContent=(ok?'Rätt! ':'Titta på '+choices.find(c=>c.correct).text.toLowerCase()+'. ')+scene.why;animate()}
function load(){token++;cancelAnimationFrame(frame);scene=deck[idx];phase=0;approach=0;locked=answered=false;selected=-1;choices=shuffle([{point:scene.point,text:scene.risk,correct:true},...shuffle([{point:[64,66],text:'Huset vid sidan av vägen',correct:false},{point:[504,310],text:'Trädet utanför vägbanan',correct:false},{point:[223,70],text:'Mötande bil i sitt eget körfält',correct:false}]).slice(0,2)]);q('hzNext').hidden=true;q('hzFeedback').className='ix-feedback';q('hzFeedback').textContent='Välj den viktigaste varningssignalen innan du kör vidare.';ui();draw();intro()}
function newRound(){token++;cancelAnimationFrame(frame);deck=shuffle(cases);idx=score=0;shell();load()}
function result(){const s=read();s.runs++;s.best=Math.max(s.best,score);save(s);root.innerHTML='<div class="ix-result"><h2>Omgången klar!</h2><div class="ix-result-number">'+score+' / '+deck.length+'</div><p>Risker upptäckta på första försöket.</p><div class="ix-result-stats"><span>Bästa omgång <b>'+s.best+'/8</b></span><span>Rätt senast <b>'+summary().right+'/8</b></span></div><button class="primary" id="hzAgain">Ny omgång</button><button id="hzBack">Till interaktiva övningar</button></div>';q('hzAgain').onclick=newRound;q('hzBack').onclick=()=>q('practiceNav').click()}
window.driverHazardOpen=()=>{root=q('hazards');newRound()};window.driverHazardClose=()=>{token++;cancelAnimationFrame(frame)};
})();
