// Replay a paid pilot on a fresh localhost-only chain with ephemeral keys.
// No public RPC accepts signed transactions in this script.
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { erc20Abi, parseEther, formatEther } from "viem";
import { local } from "./local.mjs";
import { service } from "../lib/service.mjs";
import { recoverOrigin } from "../lib/zcash.mjs";
const p = JSON.parse(fs.readFileSync(".local/pilot-97.json"));
const file = (a) => ".local/97-" + a.toLowerCase() + ".sqlite";
const src = new DatabaseSync(file(p.match), { readOnly: true });
const paid = JSON.parse(
  src
    .prepare(
      "SELECT data FROM jobs WHERE json_extract(data,'$.state')='Credited' ORDER BY rowid DESC LIMIT 1",
    )
    .get().data,
);
src.close();
const { id, quote, expiry, zec } = paid;
const start = Math.floor(Date.parse(quote.quoteRequest.deadline) / 1000) - 3600;
const { env, c, signer, stop } = await local({
  chainId: 97,
  beneficiary: p.beneficiary,
  goal: "1",
  timestamp: start,
});
try {
  assert(env.rpc.startsWith("http://127.0.0.1:"));
  assert(!fs.existsSync(file(env.address)));
  Object.assign(process.env, {
    SG_MODE: "live",
    SG_PILOT: "1",
    TESTNET_RPC: env.rpc,
    MAINNET_RPC: "https://bsc-dataseed.bnbchain.org",
    MATCH_ADDRESS: env.address,
    BENEFICIARY: env.beneficiary,
    VERIFIER_ADDRESS: signer.address,
    VERIFIER_TEST_KEY: env.sign,
    RELAY_TEST_KEY: env.relay,
  });
  await c.pub.request({
    method: "evm_setNextBlockTimestamp",
    params: [start + 4000],
  });
  await c.pub.request({ method: "evm_mine", params: [] });
  const w = service(true, recoverOrigin);
  const db = new DatabaseSync(file(env.address));
  const read = () =>
    JSON.parse(db.prepare("SELECT data FROM jobs WHERE id=?").get(id).data);
  db.prepare("INSERT INTO jobs(id,data) VALUES (?,?)").run(
    id,
    JSON.stringify({ id, quote, expiry, zec, state: "Pending" }),
  );
  const balance = () =>
    c.pub.readContract({
      address: env.credit,
      abi: erc20Abi,
      functionName: "balanceOf",
      args: [env.payout],
    });
  assert.equal(await balance(), 0n);
  // A temporary index outage or insufficient confirmations must never sign.
  for (const fn of [
    async () => {
      throw Error("simulated outage");
    },
    async () => null,
  ]) {
    let called = false;
    await service(true, async () => {
      called = true;
      return fn();
    }).work();
    assert(called, "Expected missing source hash on original 1Click response");
    assert.equal(read().state, "Pending");
    assert(!read().sig);
    assert.equal(await balance(), 0n);
  }
  await w.work();
  const result = read();
  assert.equal(result.state, "Credited");
  assert.equal(result.originEvidence.hash, paid.originEvidence.hash);
  assert.equal(result.message.paymentId, paid.message.paymentId);
  assert.equal(result.message.amount, paid.message.amount);
  assert.equal(await balance(), parseEther("5"));
  assert(await c.read(env.address, "paid"));
  assert(await c.read(env.address, "used", [result.message.paymentId]));
  // Crash recovery after broadcast but before persisting Credited.
  const before = await c.pub.getTransactionCount({
    address: c.wallet.account.address,
  });
  db.prepare("UPDATE jobs SET data=? WHERE id=?").run(
    JSON.stringify({ ...result, state: "Verified", relay: null }),
    id,
  );
  await service(true, recoverOrigin).work();
  assert.equal(read().state, "Credited");
  assert.equal(await balance(), parseEther("5"));
  assert.equal(
    await c.pub.getTransactionCount({ address: c.wallet.account.address }),
    before,
  );
  console.log(
    "PASS localhost-only replay with real read-only evidence",
    result.originEvidence.height,
    result.originEvidence.confirmations,
    formatEther(BigInt(result.message.amount)),
    "USDT, 5 test credits once, restart without resend",
  );
  db.close();
} finally {
  stop();
}
