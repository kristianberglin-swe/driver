const test=require("node:test");
const assert=require("node:assert/strict");
const {nextReminder,validTime,validZone,localParts}=require("./schedule.cjs");
test("daily reminders at local time and summer time",()=>{
 const z="Europe/Stockholm";
 assert.equal(new Date(nextReminder(Date.parse("2026-12-26T14:00:00Z"),"18:00",z)).toISOString(),"2026-12-26T17:00:00.000Z");
 assert.equal(new Date(nextReminder(Date.parse("2026-07-26T14:00:00Z"),"18:00",z)).toISOString(),"2026-07-26T16:00:00.000Z");
 assert.equal(new Date(nextReminder(Date.parse("2026-12-26T18:00:00Z"),"18:00",z)).toISOString(),"2026-12-27T17:00:00.000Z");
 assert.equal(localParts(Date.parse("2026-12-26T17:00:00Z"),z).time,"18:00");
 assert.equal(new Date(nextReminder(Date.parse("2026-10-25T00:31:00Z"),"02:30",z,"2026-10-25")).toISOString(),"2026-10-26T01:30:00.000Z");
 assert.equal(new Date(nextReminder(Date.parse("2026-03-29T00:00:00Z"),"02:30",z)).toISOString(),"2026-03-30T00:30:00.000Z");
 assert(!validTime("25:10"));assert(!validZone("invalid_zone"));
});
