import { service } from "../lib/service.mjs";
import { recoverOrigin } from "../lib/zcash.mjs";
import { setTimeout as sleep } from "node:timers/promises";
if (process.env.SG_MODE !== "live")
  throw Error("Only run this worker with live configuration");
const worker = service(true, recoverOrigin);
await worker.handle({ action: "summary" });
console.log("Worker ready. Automatic Zcash deposit verification enabled.");
let previous="",delay=20000
for(;;){
 try{
  await worker.work()
  const next=JSON.stringify(worker.counts())
  if(next!==previous)console.log("Settlement queue",next)
  previous=next
  delay=20000
 }catch{
  delay=Math.min(300000,delay*2)
  console.warn("Worker cycle failed. Retry in",delay/1000,"seconds.")
 }
 await sleep(delay)
}
