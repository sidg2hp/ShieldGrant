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
