import test from "node:test";
import assert from "node:assert/strict";
import { addr, params, chain, output, hash, txid } from "./compact-fixture.mjs";
import { scanDeposit } from "../lib/zcash.mjs";
test("transparent scan recovers txid from script and exact amount on third confirmation", async () => {
  assert.equal(await scanDeposit(chain(102), params), null);
  const p = await scanDeposit(chain(103), params);
  assert.equal(p.confirmations, 3);
  assert.equal(p.hash, Buffer.from(txid).reverse().toString("hex"));
  assert.equal(p.height, 101);
  const t3 = {
    ...output(),
    scriptPubKey: Buffer.from("a914" + "11".repeat(20) + "87", "hex"),
  };
  assert.equal(
    (await scanDeposit(chain(110, [t3]), { ...params, address: addr("1cbd") }))
      .height,
    101,
  );
});
test("wrong address, absent and out-of-window payments stay pending", async () => {
  for (const c of [
    chain(110, []),
    chain(110, [{ ...output(), scriptPubKey: Buffer.alloc(25) }]),
    chain(110, [output()], 99),
    chain(150, [output()], 137),
  ])
    assert.equal(await scanDeposit(c, params), null);
});
test("duplicate or mismatched payment and invalid checksum fail closed", async () => {
  for (const c of [
    chain(110, [output(), output()]),
    chain(110, [{ ...output(), value: 149999 }]),
  ])
    await assert.rejects(scanDeposit(c, params), /Review required/);
  await assert.rejects(
    scanDeposit(chain(), {
      ...params,
      address: params.address.slice(0, -1) + "1",
    }),
    /Review required/,
  );
});
test("retry on index outage, truncated response, discontinuity or changed block", async () => {
  const c = chain();
  await assert.rejects(
    scanDeposit(
      {
        ...c,
        tip: async () => {
          throw Error("timeout");
        },
      },
      params,
    ),
    /timeout/,
  );
  await assert.rejects(
    scanDeposit({ ...c, range: async () => [] }, params),
    /Incomplete/,
  );
  await assert.rejects(
    scanDeposit(
      {
        ...c,
        range: async (a, b) => {
          const blocks = await c.range(a, b);
          blocks[1].prevHash = hash(0);
          return blocks;
        },
      },
      params,
    ),
    /Unstable/,
  );
  await assert.rejects(
    scanDeposit(
      { ...c, block: async (h) => ({ ...(await c.block(h)), hash: hash(-1) }) },
      params,
    ),
    /reorg/,
  );
});

import { script } from "../lib/transparent.mjs";
test("only checksummed mainnet t1 and t3 refund destinations qualify", () => {
  for (const prefix of ["1cb8", "1cbd"])
    assert(script(addr(prefix)).length > 0);
  for (const value of [
    addr("1d25"),
    null,
    [],
    params.address + " ",
    "t1" + "a".repeat(33),
  ])
    assert.throws(() => script(value), /Review required/);
});

test("invalid scan terms never contact the indexer", async () => {
  for (const patch of [
    { amount: "0" },
    { amount: "1e5" },
    { start: 0 },
    { end: 6801 },
    { end: NaN },
  ]) {
    await assert.rejects(
      scanDeposit({}, { ...params, ...patch }),
      /Review required/,
    );
  }
});

test("malformed indexer metadata cannot masquerade as absence", async () => {
  for (const patch of [{ time: "5000" }, { hash: "0".repeat(32) }]) {
    const c = chain();
    await assert.rejects(
      scanDeposit(
        {
          ...c,
          range: async (a, b) =>
            (await c.range(a, b)).map((x) => ({ ...x, ...patch })),
        },
        params,
      ),
      /Unstable/,
    );
  }
});

test("both quote endpoints are inclusive", async () => {
  for (const height of [100, 136]) {
    const found = await scanDeposit(chain(160, [output()], height), params);
    assert.equal(found.height, height);
  }
});

test("another matching transaction in a later block requires review", async () => {
  const c = chain(180);
  const range = async (a, b) =>
    (await c.range(a, b)).map((x) =>
      x.height === 134
        ? { ...x, vtx: [{ txid: hash(1), vout: [output()] }] }
        : x,
    );
  await assert.rejects(scanDeposit({ ...c, range }, params), /Review required/);
});

import { recoveringChain } from "./compact-fixture.mjs";
test("one order can resume after outage and confirmation delay", async () => {
  const next = recoveringChain();
  await assert.rejects(scanDeposit(next(), params), /offline/);
  assert.equal(await scanDeposit(next(), params), null);
  const payment = await scanDeposit(next(), params);
  assert.equal(payment.confirmations, 3);
  assert.deepEqual(await scanDeposit(next(), params), payment);
});

test("historical lookup finds the same deposit without scanning to tip", async () => {
  const c = chain(100000);
  let fetched = 0;
  const proof = await scanDeposit(
    {
      ...c,
      range: async (a, b) => {
        fetched += b - a + 1;
        return c.range(a, b);
      },
    },
    params,
  );
  assert.equal(proof.height, 101);
  assert(fetched < 240);
});

test("text masquerading as a binary transaction id cannot be credited", async () => {
  const c = chain();
  await assert.rejects(
    scanDeposit(
      {
        ...c,
        range: async (a, b) =>
          (await c.range(a, b)).map((x) => ({
            ...x,
            vtx: x.vtx.map((t) => ({ ...t, txid: "1".repeat(32) })),
          })),
      },
      params,
    ),
    /Review required/,
  );
});

import { rehearse } from "../showcase/rehearse.mjs";
test("browser recovery exercises use the worker decisions", async () => {
  assert.equal(await rehearse(0), null);
  assert.equal((await rehearse(1)).height, 101);
  await assert.rejects(rehearse(2), /Review required/);
  await assert.rejects(rehearse(3), /reorg/);
});
