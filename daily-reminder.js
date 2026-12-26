(()=>{'use strict';
const key='driver-local-reminder-v1',defaults={enabled:true,mode:'open',time:'18:00',dismissed:''};
const read=()=>{try{return {...defaults,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{return {...defaults}}};
let settings=read();
const save=()=>{try{localStorage.setItem(key,JSON.stringify(settings))}catch{}};
const q=id=>document.getElementById(id);
function today(now=new Date()){return now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0')}
function due(now,s,practiced){const day=today(now);if(!s.enabled||s.dismissed===day||practiced===day)return false;const time=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');return s.mode!=='time'||time>=s.time}
function update(now=new Date()){
 const dash=q('dashboard');if(!dash||dash.hidden)return;
 const practiced=driverProgress.p.lastPractice===today(now),show=due(now,settings,driverProgress.p.lastPractice);
 let banner=q('daily-reminder-message');
 if(banner)banner.hidden=!show;
 const status=q('daily-reminder-label');if(status)status.textContent=practiced?'✓ Tränat idag':!settings.enabled?'Avstängd':settings.mode==='time'?'Kl. '+settings.time:'Vid appbesök';
 const note=q('daily-reminder-note');if(note)note.textContent=practiced?'Bra jobbat! Du har redan tränat idag.':!settings.enabled?'Påminnelsen är avstängd.':settings.dismissed===today(now)?'Påminnelsen är stängd fram till imorgon.':settings.mode==='time'?'Visas inne i DRIVER från kl. '+settings.time+' om du inte tränat.':'Visas när du öppnar DRIVER om du inte tränat idag.';
}
function render(container){
 container.querySelector('#daily-reminder-message')?.remove();
 container.querySelector('#daily-reminder-settings')?.remove();
 const banner=document.createElement('div');banner.id='daily-reminder-message';banner.className='local-reminder-banner';banner.hidden=true;
 banner.innerHTML='<span class="local-reminder-icon" aria-hidden="true">🔔</span><div role="status"><strong>Dags att öva idag!</strong><p>Ta en kort stund med körkortsteorin. Varje övning räknas.</p></div><button id="daily-reminder-dismiss" aria-label="Stäng dagens påminnelse">×</button>';
 const anchor=container.querySelector('.dash-next');
 if(anchor)container.insertBefore(banner,anchor);else container.prepend(banner);
 banner.querySelector('button').onclick=()=>{settings.dismissed=today();save();update()};
 const panel=document.createElement('details');panel.id='daily-reminder-settings';panel.className='dash-panel local-reminder-panel';
 panel.innerHTML='<summary><span>Daglig påminnelse</span><b id="daily-reminder-label"></b></summary><div class="local-reminder-body"><label class="local-switch"><input id="daily-reminder-enabled" type="checkbox">Aktivera påminnelser i DRIVER</label><div class="local-reminder-fields"><label>När ska notisen visas?<select id="daily-reminder-mode"><option value="open">När jag öppnar appen</option><option value="time">Efter en vald tid</option></select></label><label id="daily-reminder-time-label">Välj tid<input type="time" id="daily-reminder-time" value="18:00"></label></div><p id="daily-reminder-note" role="status"></p><small>Påminnelsen visas inne i appen, inte när DRIVER är stängd. Inställningarna sparas på den här enheten.</small></div>';
 container.append(panel);
 const enabled=q('daily-reminder-enabled'),mode=q('daily-reminder-mode'),time=q('daily-reminder-time'),timeLabel=q('daily-reminder-time-label');
 enabled.checked=!!settings.enabled;mode.value=settings.mode==='time'?'time':'open';time.value=settings.time||'18:00';
 function fields(){mode.disabled=!enabled.checked;time.disabled=!enabled.checked;timeLabel.hidden=mode.value!=='time'}
 function change(){settings={...settings,enabled:enabled.checked,mode:mode.value,time:time.value||'18:00',dismissed:''};save();fields();update()}
 enabled.onchange=mode.onchange=time.onchange=change;fields();update();
}
window.driverReminderRender=render;window.driverLocalReminderRefresh=update;
const root=q('dashboard');if(root&&!root.hidden)render(root);
setInterval(update,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});
})();
