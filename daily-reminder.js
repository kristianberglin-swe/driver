(()=>{'use strict';
const key='driver-local-reminder-v1',defaults={calendarTime:'18:00'};
const read=()=>{try{return {...defaults,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{return {...defaults}}};
let settings=read();
const save=()=>{try{localStorage.setItem(key,JSON.stringify(settings))}catch{}};
const q=id=>document.getElementById(id);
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
 container.querySelector('#daily-reminder-settings')?.remove();
 const panel=document.createElement('details');panel.id='daily-reminder-settings';panel.className='dash-panel local-reminder-panel';
 panel.innerHTML='<summary><span>Kalenderpåminnelse</span></summary><div class="local-reminder-body"><p>Välj tid för en daglig träningspåminnelse. Telefonens kalender kan skicka en notis även när DRIVER är stängd.</p><label for="daily-calendar-time">Påminnelse kl.</label><div class="local-calendar-actions"><input id="daily-calendar-time" type="time"><button id="daily-calendar-create">Lägg till i kalender</button></div><p id="daily-calendar-status" role="status"></p><small>Godkänn kalenderhändelsen och kontrollera att kalendernotiser är tillåtna. Ändra eller ta bort återkommande påminnelser i kalenderappen.</small></div>';
 container.append(panel);
 q('daily-calendar-time').value=settings.calendarTime||'18:00';q('daily-calendar-create').onclick=exportCalendar;
}
window.driverReminderRender=render;
const root=q('dashboard');if(root&&!root.hidden)render(root);
})();
