import test from "node:test";
import assert from "node:assert/strict";
import { NoirZcashWalletAdapter } from "@rhea-finance/zcash-wallet-adapter/noir-wallet";
import { capacity } from "../lib/capacity.mjs";
import { params, addr } from "./compact-fixture.mjs";
const job = { deposit: params.address, refund: addr("1cbd"), zec: "0.0015" };
function fixture({
  synced = true,
  maxAmount = "0.0015",
  changed = false,
} = {}) {
  const calls = [];
  let reads = 0;
  const provider = {
    on() {},
    async request({ method, params }) {
      calls.push(method);
      if (method === "zcash_getAccounts") {
        const addresses = {
          transparent: changed && reads++ ? job.deposit : job.refund,
          shielded: "u1fixture",
        };
        return { ...addresses, accounts: [{ id: "test:1", addresses }] };
      }
      if (method === "zcash_getBalance")
        return { accounts: [{ id: "test:1", synced }] };
      if (method === "zcash_getMaxTransfer") {
        assert.deepEqual(params, [
          { to: job.deposit, fundingSource: "shielded", feeTier: "standard" },
        ]);
        return { maxAmount, fee: "0.000036" };
      }
      throw Error("Unexpected provider call");
    },
  };
  return { wallet: new NoirZcashWalletAdapter({ provider }), calls };
}
test("real adapter checks spendable max without requesting a signature", async () => {
  const { wallet, calls } = fixture();
  assert.equal(await capacity(wallet, job), "0.000036");
  assert.deepEqual(calls, [
    "zcash_getAccounts",
    "zcash_getBalance",
    "zcash_getMaxTransfer",
    "zcash_getAccounts",
  ]);
});
test("reject sync lag, account changes, malformed or insufficient max", async () => {
  for (const [opts, reason] of [
    [{ synced: false }, /syncing/],
    [{ changed: true }, /changed/],
    [{ maxAmount: "0.00149999" }, /cover/],
    [{ maxAmount: "1e-3" }, /Invalid/],
  ])
    await assert.rejects(capacity(fixture(opts).wallet, job), reason);
});
