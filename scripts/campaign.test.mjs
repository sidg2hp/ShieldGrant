import test from "node:test";
import assert from "node:assert/strict";
import { engine } from "../showcase/engine.mjs";
const project = { goal: 10, bonus: 5 };
test("each receipt reconciles with the escrow and replay leaves history alone", async () => {
  const m = await engine(project);
  const partial = await m.give(500000);
  assert.equal(partial.escrow, "5");
  const paid = await m.give(750000);
  assert.equal(paid.escrow, "0");
  assert.equal(paid.payout, "5");
  assert.equal(partial.entries.length, 1);
  assert.deepEqual(
    (await m.replay()).entries.map((x) => x.running),
    ["4", "10"],
  );
});

test("a rapid duplicate click cannot race an overfunded close", async () => {
  const m = await engine(project);
  const first = m.give(1250001);
  await assert.rejects(m.give(1), /in progress/);
  assert.equal((await first).payout, "5");
  await assert.rejects(m.give(1), /complete/);
  assert.equal((await m.state()).entries.length, 1);
});

import { remaining } from "../showcase/amount.mjs";
test("one zatoshi left stays selectable in decimal notation", () => {
  assert.equal(remaining(10, { entries: [{ zats: 1249999 }] }), "0.00000001");
  assert.equal(remaining(10, undefined, 40), "0.005");
});

import { statement } from "../showcase/accounts.mjs";
test("statement contains amounts only and releases the bonus once", async () => {
  const m = await engine(project);
  await m.give(500000);
  assert.equal(
    statement(await m.give(750000))
      .split("\r\n")
      .slice(1)
      .join("|"),
    "1,500000,4,4,0|2,750000,6,10,5|",
  );
});

import { portfolio } from "../showcase/accounts.mjs";
test("only funded escrows count toward reserves", () => {
  const list = ["open", "pending", "declined", "open"].map((status, id) => ({
    id,
    status,
  }));
  const row = { entries: [], escrow: "5", payout: "0" };
  assert.equal(portfolio(list, { 0: row, 1: row, 2: row }).escrowTUSD, 5);
});

import { initialAmount, shareLink } from "../showcase/amount.mjs";
test("shared demos carry a bounded amount and cannot override a recipient", () => {
  for (const n of [1, 500000, 125000000])
    assert.equal(Number(initialAmount(new URL(shareLink(n)).hash)), n / 1e8);
  for (const hash of [
    "#demo=1&to=bad",
    "#demo=0",
    "#demo=125000001",
    "#demo=1e3",
  ])
    assert.equal(initialAmount(hash), "0.005");
  assert.throws(() => shareLink(NaN));
});

import { checkArchive } from "../showcase/proof.mjs";
test("archived testnet signature rejects a changed digest without RPC", async () => {
  assert.equal(await checkArchive(), "151124120");
  await assert.rejects(
    checkArchive("0x" + "01".repeat(32)),
    /Evidence mismatch/,
  );
});

import { runRecovery } from "../showcase/rehearse.mjs";
test("recovered deposit checks the BSC log before one local payout", async () => {
  assert.equal(await runRecovery(0), null);
  await assert.rejects(runRecovery(1, true), /Review required/);
  const result = await runRecovery(1);
  assert.equal(result.payout, "5");
  assert.equal(result.amount, "1.166632849743495003");
});

import { compareBuilds } from "../showcase/proof.mjs";
import { encodeDeployData, zeroAddress, zeroHash } from "viem";
import matchBuild from "../artifacts/ShieldGrant.json" with { type: "json" };
import tokenBuild from "../artifacts/DemoCredit.json" with { type: "json" };
test("deployment check rejects changed sponsor terms and token bytecode", () => {
  const args = [...Array(5).fill(zeroAddress), 1n, 5n, 90n, zeroHash];
  const input = encodeDeployData({ ...matchBuild, args });
  compareBuilds(input, tokenBuild.bytecode, args);
  assert.throws(
    () => compareBuilds(input, tokenBuild.bytecode + "00", args),
    /Evidence mismatch/,
  );
  args[6] = 6n;
  assert.throws(
    () => compareBuilds(input, tokenBuild.bytecode, args),
    /Evidence mismatch/,
  );
});

import { planRound, prepareRound } from "../showcase/rounds.mjs";
test("sponsor budget cannot exceed cap or repeat a project", () => {
  const a = { id: "a", status: "open", goal: 10, bonus: 5 },
    b = { ...a, id: "b" };
  for (const pair of [
    [a, a],
    [a, { ...b, status: "pending" }],
    [a, { ...b, round: 1 }],
  ])
    assert.throws(() => planRound(pair, 10, 1));
  assert.throws(() => planRound([a, b], 9, 1));
});
test("two independently funded rounds keep bonuses isolated", async () => {
  const templates = ["a", "b"].map((id) => ({
    id,
    status: "open",
    goal: 10,
    bonus: 5,
  }));
  const machines = await Promise.all(
    [1, 2].map((n) => prepareRound(planRound(templates, 10, n), engine)),
  );
  const all = machines.flat();
  assert.equal(new Set(all.map((x) => x.item.id)).size, 4);
  assert.equal((await all[0].m.give(1250000)).payout, "5");
  await all[0].m.replay();
  for (const { m } of all.slice(1)) assert.equal((await m.state()).escrow, "5");
  assert.equal((await all[0].m.state()).escrow, "0");
});
