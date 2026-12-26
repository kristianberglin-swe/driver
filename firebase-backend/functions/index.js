'use strict';
const {initializeApp}=require('firebase-admin/app');
const {getFirestore,Timestamp,FieldValue}=require('firebase-admin/firestore');
const {getMessaging}=require('firebase-admin/messaging');
const {onCall,HttpsError}=require('firebase-functions/v2/https');
const {onSchedule}=require('firebase-functions/v2/scheduler');
const {validTime,validZone,nextReminder,localParts}=require('./schedule.cjs');
initializeApp();
const db=getFirestore(), coll=db.collection('driver_reminders'), region='europe-west1';
const url='https://kristianberglin-swe.github.io/driver/';
function payload(token,test=false){
  return {token,notification:{title:test?'DRIVER – testnotis':'Dags att öva med DRIVER!',body:test?'Din dagliga påminnelse är redo.':'Ta 10 minuter med körkortsteorin idag.'},webpush:{headers:{TTL:'3600'},notification:{icon:url+'assets/driver-192.png',tag:'driver-study'},fcmOptions:{link:url}}};
}
function validToken(token){return typeof token==='string'&&token.length>=20&&token.length<=4096&&!/\s/.test(token)}
exports.driverReminder=onCall({region,cors:['https://kristianberglin-swe.github.io'],maxInstances:3,timeoutSeconds:30},async req=>{
  if(!req.auth)throw new HttpsError('unauthenticated','Anonym appinloggning krävs.');
  const ref=coll.doc(req.auth.uid), d=req.data||{}, now=Date.now();
  if(d.action==='disable'){await ref.delete();return {active:false}}
  if(d.action==='test'){
    const token=await db.runTransaction(async tx=>{const snap=await tx.get(ref),v=snap.data();if(!v)throw new HttpsError('failed-precondition','Aktivera först påminnelsen.');if(now-(v.lastTestAt?.toMillis()||0)<60000)throw new HttpsError('resource-exhausted','Vänta minst en minut mellan testnotiser.');tx.update(ref,{lastTestAt:Timestamp.fromMillis(now)});return v.token});
    await getMessaging().send(payload(token,true));return {sent:true};
  }
  if(!['enable','refresh'].includes(d.action)||!validToken(d.token)||!validTime(d.time)||!validZone(d.timeZone))throw new HttpsError('invalid-argument','Kontrollera tid och enhet.');
  return await db.runTransaction(async tx=>{
    const snap=await tx.get(ref),old=snap.data();
    if(d.action==='refresh'&&!old)return {active:false};
    if(old&&old.token===d.token&&old.time===d.time&&old.timeZone===d.timeZone)return {active:true};
    if(d.action==='enable'&&old&&(now-(old.updatedAt?.toMillis()||0)<3000))throw new HttpsError('resource-exhausted','Vänta en stund och försök igen.');
    let nextAt;
    if(d.action==='refresh'&&old&&old.time===d.time&&old.timeZone===d.timeZone)nextAt=old.nextAt;
    else nextAt=Timestamp.fromMillis(nextReminder(now,d.time,d.timeZone));
    tx.set(ref,{token:d.token,time:d.time,timeZone:d.timeZone,nextAt,updatedAt:Timestamp.fromMillis(now),lastTestAt:old?.lastTestAt||null});
    return {active:true};
  });
});
exports.driverSendDailyReminders=onSchedule({schedule:'every 5 minutes',timeZone:'UTC',region,maxInstances:1,timeoutSeconds:540,memory:'256MiB'},async()=>{
  const now=Date.now();
  const due=await coll.where('nextAt','<=',Timestamp.fromMillis(now)).orderBy('nextAt').limit(200).get();
  for(const doc of due.docs){
    // Claim and advance before sending; prevents repeated sends on scheduler overlap.
    const claimed=await db.runTransaction(async tx=>{
      const snap=await tx.get(doc.ref), d=snap.data();
      if(!d||d.nextAt.toMillis()>now)return null;
      const dueDate=localParts(d.nextAt.toMillis(),d.timeZone).date;
      const nextAt=Timestamp.fromMillis(nextReminder(now,d.time,d.timeZone,dueDate));
      tx.update(doc.ref,{nextAt});return {token:d.token,updatedAt:d.updatedAt,deliver:now-d.nextAt.toMillis()<3600000};
    });
    if(!claimed?.deliver)continue;
    const latest=(await doc.ref.get()).data();
    if(!latest||latest.token!==claimed.token||latest.updatedAt.toMillis()!==claimed.updatedAt.toMillis())continue;
    try{await getMessaging().send(payload(claimed.token))}
    catch(e){
      if(['messaging/registration-token-not-registered','messaging/invalid-registration-token'].includes(e.code)){
        await db.runTransaction(async tx=>{const current=(await tx.get(doc.ref)).data();if(current?.token===claimed.token&&current.updatedAt.toMillis()===claimed.updatedAt.toMillis())tx.delete(doc.ref)});
      }else console.error('Reminder send failed:',e.code||'unknown');
    }
  }
});
