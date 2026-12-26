'use strict';
function validTime(time){return typeof time==="string"&&/^([01]\d|2[0-3]):[0-5]\d$/.test(time)}
function validZone(zone){if(typeof zone!=="string"||zone.length>100)return false;try{new Intl.DateTimeFormat("en-GB",{timeZone:zone});return true}catch{return false}}
function localParts(instant, zone){
  const parts=Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(instant)).map(p=>[p.type,p.value]));
  return {date:parts.year+"-"+parts.month+"-"+parts.day,time:parts.hour+":"+parts.minute};
}
function nextReminder(now, time, zone, skipDate=null){
  if(!validTime(time)||!validZone(zone))throw new Error("Invalid schedule");
  const formatter=new Intl.DateTimeFormat("en-GB",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
  const start=Math.floor(now/60000)*60000+60000;
  for(let n=0;n<49*60;n++){
    const at=start+n*60000,p=Object.fromEntries(formatter.formatToParts(new Date(at)).map(x=>[x.type,x.value]));
    const day=p.year+"-"+p.month+"-"+p.day;
    if(day!==skipDate&&p.hour+":"+p.minute===time)return at;
  }
  throw Error("No next reminder found");
}
module.exports={validTime,validZone,localParts,nextReminder};
