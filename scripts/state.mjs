import { local } from "./local.mjs";
import { service } from "../lib/service.mjs";
import assert from "node:assert/strict";
const { env, stop } = await local();
try {
  process.env.SG_MODE = "demo";
  process.env.SG_LOCAL = JSON.stringify(env);
  const { handle } = service();
  await assert.rejects(handle({ action: "quote", zec: "0.000000001" }));
  const { id } = await handle({ action: "quote", zec: "0.02" });
  assert.equal((await handle({action:"status",id})).state,"Quoted")
  const pair = await Promise.all([
    handle({ id, action: "start" }),
    handle({ id, action: "start" }),
  ]);
  assert.equal(pair[0].proof, pair[1].proof);
  const resumed = service();
  assert.deepEqual(resumed.counts(),{Credited:1})
  const summary = await resumed.handle({ action: "summary" });
  assert.equal(summary.total, "16");
  assert(summary.paid);
  assert.equal(
    (await resumed.handle({ id, action: "status" })).state,
    "Credited",
  );
  assert((await resumed.handle({ id, action: "replay" })).rejected);
  console.log(
    "PASS: duplicate start, over-goal release, SQLite recovery, persisted signature replay rejection",
  );
} finally {
  stop();
}
