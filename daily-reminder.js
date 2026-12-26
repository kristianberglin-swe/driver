(()=>{'use strict';
const key='driver-local-reminder-v1',defaults={enabled:true,mode:'open',time:'18:00',calendarTime:'18:00',dismissed:''};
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
function calendarText(now,time,uid){
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error('Välj en giltig tid.');
 const [h,m]=time.split(':').map(Number),start=new Date(now);start.setHours(h,m,0,0);if(start<=now)start.setDate(start.getDate()+1);
 const end=new Date(start.getTime()+10*60000),pad=n=>String(n).padStart(2,'0');
 const local=d=>d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'T'+pad(d.getHours())+pad(d.getMinutes())+pad(d.getSeconds());
 const utc=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//DRIVER//Daglig körkortsträning//SV','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT','UID:'+uid+'@driver','DTSTAMP:'+utc,'DTSTART:'+local(start),'DTEND:'+local(end),'RRULE:FREQ=DAILY','SUMMARY:Dags att öva med DRIVER!','DESCRIPTION:Öva körkortsteori i 10 minuter.\\nhttps://kristianberglin-swe.github.io/driver/','URL:https://kristianberglin-swe.github.io/driver/','BEGIN:VALARM','TRIGGER:-PT0M','ACTION:DISPLAY','DESCRIPTION:Dags att öva med DRIVER!','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
function exportCalendar(){
 const time=q('daily-calendar-time').value||'18:00',status=q('daily-calendar-status');
 try{
  settings.calendarTime=time;settings.calendarUid=settings.calendarUid||(crypto.randomUUID?.()||String(Date.now()));save();
  const file=new Blob([calendarText(new Date(),time,settings.calendarUid)],{type:'text/calendar;charset=utf-8'}),url=URL.createObjectURL(file),link=document.createElement('a');
  link.href=url;link.download='DRIVER-daglig-paminnelse.ics';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  status.textContent='Öppna kalenderfilen, lägg till den dagliga händelsen och kontrollera att kalenderns notis är aktiverad. Om din kalender inte kan importera filen, lägg in händelsen manuellt.';
 }catch(e){status.textContent=e.message||'Kunde inte skapa kalenderpåminnelsen.'}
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
 panel.innerHTML='<summary><span>Daglig påminnelse</span><b id="daily-reminder-label"></b></summary><div class="local-reminder-body"><label class="local-switch"><input id="daily-reminder-enabled" type="checkbox">Aktivera påminnelser i DRIVER</label><div class="local-reminder-fields"><label>När ska notisen visas?<select id="daily-reminder-mode"><option value="open">När jag öppnar appen</option><option value="time">Efter en vald tid</option></select></label><label id="daily-reminder-time-label">Välj tid<input type="time" id="daily-reminder-time" value="18:00"></label></div><p id="daily-reminder-note" role="status"></p><small>Påminnelsen visas inne i appen, inte när DRIVER är stängd. Inställningarna sparas på den här enheten.</small><div class="local-calendar"><h3>Påminnelse även när appen är stängd</h3><p>Skapa en daglig kalenderhändelse. Telefonens kalender skickar notisen, om kalendernotiser är tillåtna.</p><label for="daily-calendar-time">Kalenderpåminnelse kl.</label><div class="local-calendar-actions"><input id="daily-calendar-time" type="time"><button id="daily-calendar-create">Lägg till i kalender</button></div><p id="daily-calendar-status" role="status"></p><small>Ändra eller ta bort återkommande kalenderpåminnelser i kalenderappen. DRIVER kan inte ändra en importerad händelse automatiskt.</small></div></div>';
 container.append(panel);
 const enabled=q('daily-reminder-enabled'),mode=q('daily-reminder-mode'),time=q('daily-reminder-time'),timeLabel=q('daily-reminder-time-label');
 enabled.checked=!!settings.enabled;mode.value=settings.mode==='time'?'time':'open';time.value=settings.time||'18:00';
 function fields(){mode.disabled=!enabled.checked;time.disabled=!enabled.checked;timeLabel.hidden=mode.value!=='time'}
 function change(){settings={...settings,enabled:enabled.checked,mode:mode.value,time:time.value||'18:00',dismissed:''};save();fields();update()}
 enabled.onchange=mode.onchange=time.onchange=change;q('daily-calendar-time').value=settings.calendarTime||'18:00';q('daily-calendar-create').onclick=exportCalendar;fields();update();
}
window.driverReminderRender=render;window.driverLocalReminderRefresh=update;
const root=q('dashboard');if(root&&!root.hidden)render(root);
setInterval(update,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});
})();
