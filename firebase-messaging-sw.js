/* DRIVER background push, no caching or fetching of study data */
self.addEventListener("notificationclick", event => {
  if(!event.notification.data?.driverLink) return;
  event.stopImmediatePropagation();event.notification.close();
  event.waitUntil((async()=>{const url=new URL("./",self.location.href).href;const openClients=await self.clients.matchAll({type:"window",includeUncontrolled:true});for(const c of openClients)if(c.url.startsWith(url)){await c.focus();return}await self.clients.openWindow(url)})());
});
importScripts("./firebase-reminders-config.js");
const cfg = self.DRIVER_REMINDERS;
if (cfg?.enabled && cfg.firebase) {
  importScripts("https://www.gstatic.com/firebasejs/" + cfg.sdk + "/firebase-app-compat.js",
                "https://www.gstatic.com/firebasejs/" + cfg.sdk + "/firebase-messaging-compat.js");
  firebase.initializeApp(cfg.firebase);
  firebase.messaging(); // FCM displays notification payloads and handles the HTTPS click link.
}
