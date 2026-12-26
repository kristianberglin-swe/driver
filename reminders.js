const config = self.DRIVER_REMINDERS;
const KEY = "driver-reminder-local-v1";
const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Stockholm";
let initialization, busy = false, client, notice = "";
function read(){try{return JSON.parse(localStorage.getItem(KEY))||{active:false,time:"18:00"}}catch{return {active:false,time:"18:00"}}}
function save(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch{}}
function supported(){
  return window.isSecureContext && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}
function stateLabel(state){return state.active ? "Aktiverad · "+state.time : "Avstängd"}
function standalone(){return window.matchMedia("(display-mode: standalone)").matches||navigator.standalone===true}
function status(s){notice=s;const el=document.querySelector("#reminder-status");if(el)el.textContent=s}
function refresh(){const dash=document.getElementById("dashboard");if(dash&&!dash.hidden)render(dash)}
async function connect(){
  if(initialization)return initialization;
  initialization=(async()=>{
    if(!config?.enabled||!config.firebase||!config.vapidKey)throw Error("Påminnelsetjänsten är inte aktiverad.");
    const root="https://www.gstatic.com/firebasejs/"+config.sdk+"/";
    const [app,auth,msg,func]=await Promise.all([import(root+"firebase-app.js"),import(root+"firebase-auth.js"),import(root+"firebase-messaging.js"),import(root+"firebase-functions.js")]);
    if(!await msg.isSupported())throw Error("Den här webbläsaren kan inte ta emot pushnotiser.");
    const fb=app.initializeApp(config.firebase,"driver-reminders");
    const a=auth.getAuth(fb);await a.authStateReady();
    if(!a.currentUser)await auth.signInAnonymously(a);
    const messaging=msg.getMessaging(fb);
    const functions=func.getFunctions(fb,config.region);
    const base= new URL(".",location.href);
    const serviceWorkerRegistration=await navigator.serviceWorker.register(new URL("firebase-messaging-sw.js",base),{scope:base.pathname});
    await navigator.serviceWorker.ready;
    msg.onMessage(messaging,p=>{status(p.notification?.body||"Dags att öva med DRIVER!");serviceWorkerRegistration.showNotification("DRIVER – dags att öva!",{body:p.notification?.body||"Ta 10 minuter med körkortsteorin.",icon:new URL("assets/driver-192.png",base).href,tag:"driver-study",data:{driverLink:true}}).catch(()=>{})});
    client={msg,messaging,serviceWorkerRegistration,call:func.httpsCallable(functions,"driverReminder")};
    return client;
  })().catch(e=>{initialization=null;throw e});
  return initialization;
}
async function activate(time){
  if(!supported())throw Error("Pushnotiser stöds inte här. På iPhone: lägg DRIVER på hemskärmen i Safari och öppna appen där.");
  if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))throw Error("Välj en giltig tid.");
  const permission=await Notification.requestPermission();
  if(permission!=="granted")throw Error("Du måste tillåta notiser i telefonens inställningar.");
  const {msg,messaging,serviceWorkerRegistration,call}=await connect();
  const token=await msg.getToken(messaging,{vapidKey:config.vapidKey,serviceWorkerRegistration});
  if(!token)throw Error("Kunde inte registrera enheten. Försök igen.");
  await call({action:"enable",token,time,timeZone});
  save({active:true,time,timeZone});status("Påminnelse aktiverad. Första notisen kommer vid nästa valda tid.");
}
async function disable(){
  const {msg,messaging,call}=await connect();
  await call({action:"disable"});
  save({active:false,time:read().time});status("Daglig påminnelse avstängd.");
  try{await msg.deleteToken(messaging)}catch{}
}
async function action(kind,panel){
  if(busy)return;busy=true;panel.querySelectorAll("button,input,select").forEach(x=>x.disabled=true);
  try{
    if(kind==="enable")await activate(panel.querySelector("#reminder-time").value);
    else if(kind==="disable")await disable();
    else if(kind==="test"){const c=await connect();await c.call({action:"test"});status("Testnotisen skickades. Kontrollera telefonens notiser.")}
  }catch(e){status(e.message||"Det gick inte att ändra påminnelsen. Försök igen.")}
  finally{busy=false;refresh();const p=document.querySelector("#driver-reminder");if(p)p.open=true}
}
function render(container){
  if(!config?.enabled||!config.firebase||!config.vapidKey)return;
  container.querySelector("#driver-reminder")?.remove();
  const state=read(),panel=document.createElement("details");panel.id="driver-reminder";panel.className="dash-panel driver-reminder";
  panel.innerHTML='<summary><span>Daglig påminnelse</span><b id="reminder-state"></b></summary><div class="driver-reminder-body"><p>Välj när DRIVER ska påminna dig om att öva. Du kan stänga av notiser när som helst.</p><label for="reminder-time">Tid för påminnelse</label><input id="reminder-time" type="time" step="300"><p class="reminder-zone"></p><div class="reminder-actions"><button class="primary" data-reminder="enable"></button><button data-reminder="disable">Stäng av</button><button data-reminder="test">Skicka testnotis</button></div><p id="reminder-status" role="status" aria-live="polite"></p><small>Ingen elevinloggning behövs. För att skicka notiser sparas ett anonymt enhets-ID, en pushadress, tid och tidszon i Firebase. Dina studieframsteg och provresultat stannar på enheten.</small></div>';
  panel.querySelector("#reminder-state").textContent=stateLabel(state);
  panel.querySelector("#reminder-time").value=state.time||"18:00";
  panel.querySelector(".reminder-zone").textContent="Tidszon: "+timeZone;
  panel.querySelector('[data-reminder="enable"]').textContent=state.active?"Spara ny tid":"Aktivera notiser";
  panel.querySelector('[data-reminder="disable"]').hidden=!state.active;
  panel.querySelector('[data-reminder="test"]').hidden=!state.active;
  panel.querySelector("#reminder-status").textContent=notice||(!supported()?"På iPhone behöver DRIVER vara installerad på hemskärmen.":state.active&&Notification.permission!=="granted"?"Notiser är blockerade av enheten. Kontrollera behörigheten.":"");
  panel.querySelectorAll("[data-reminder]").forEach(b=>b.onclick=()=>action(b.dataset.reminder,panel));
  container.append(panel);
}
if(config?.enabled&&config.firebase&&config.vapidKey){
  window.driverReminderRender=render;refresh();
  const state=read();
  if(state.active&&supported()&&Notification.permission==="granted"){
    // Refresh a rotated FCM token on later app visits, only for previously opted-in devices.
    connect().then(async c=>{const token=await c.msg.getToken(c.messaging,{vapidKey:config.vapidKey,serviceWorkerRegistration:c.serviceWorkerRegistration});if(token){const updated=await c.call({action:"refresh",token,time:state.time,timeZone});if(updated.data?.active===false){save({active:false,time:state.time});status("Påminnelsetjänsten behöver aktiveras igen.");refresh()}}}).catch(()=>{});
  }
}
