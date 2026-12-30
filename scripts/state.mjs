import { local } from "./local.mjs";
import { service } from "../lib/service.mjs";
import assert from "node:assert/strict";
const { env, stop } = await local();
try {
  process.env.SG_MODE = "demo";
  process.env.SG_LOCAL = JSON.stringify(env);
  const { handle } = service();
  await assert.rejects(handle({ action: "quote", zec: "0.000000001" }));
  const expiring=service()
  const quote=await expiring.handle({action:"quote",zec:"0.001"})
  await expiring.work()
  assert.equal((await expiring.handle({id:quote.id,action:"status"})).state,"Quoted")
  assert.equal((await expiring.handle({action:"summary"})).total,"0")
  const old=Date.now
  try{
    Date.now=()=>quote.expiry+86400001
    await expiring.work()
    assert.equal((await expiring.handle({id:quote.id,action:"status"})).state,"Review")
  }finally{Date.now=old;expiring.close()}
  const { id } = await handle({ action: "quote", zec: "0.02" });
  assert.equal((await handle({action:"status",id})).state,"Quoted")
  const pair = await Promise.all([
    handle({ id, action: "start" }),
    handle({ id, action: "start" }),
  ]);
  assert.equal(pair[0].proof, pair[1].proof);
  const {DatabaseSync}=await import("node:sqlite")
  const db=new DatabaseSync(".local/31337-"+env.address.toLowerCase()+".sqlite")
  const saved=JSON.parse(db.prepare("SELECT data FROM jobs WHERE id=?").get(id).data)
  assert.match(saved.relay,/^0x[0-9a-f]{64}$/)
  db.prepare("UPDATE jobs SET data=? WHERE id=?").run(JSON.stringify({...saved,state:"Verified"}),id)
  db.close()
  const resumed = service()
  await resumed.work()
  assert.equal((await resumed.handle({id,action:"status"})).relay,saved.relay)
  assert.deepEqual(resumed.counts(),{Credited:1,Review:1})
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
