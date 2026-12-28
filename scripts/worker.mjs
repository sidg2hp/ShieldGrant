import { service } from "../lib/service.mjs";
import { recoverOrigin } from "../lib/zcash.mjs";
import { setTimeout as sleep } from "node:timers/promises";
if (process.env.SG_MODE !== "live")
  throw Error("Only run this worker with live configuration");
const worker = service(true, recoverOrigin);
await worker.handle({ action: "summary" });
console.log("Worker ready. Automatic Zcash deposit verification enabled.");
for (;;) {
  try {
    await worker.work();
  } catch {
    console.warn("Worker cycle failed. Retrying in 20 seconds.");
  }
  await sleep(20000);
}
