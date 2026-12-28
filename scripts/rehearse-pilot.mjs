// Ephemeral loopback chain only. The receipt and source transaction are synthetic.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { isAddress, parseEther, keccak256, stringToHex } from "viem";
import { campaign, typed, paymentId } from "../lib/receipt.mjs";
import { token } from "../lib/route.mjs";
import { local } from "./local.mjs";
import { artifact } from "../lib/evm.mjs";

const draft = JSON.parse(readFileSync(".local/pilot-draft.json", "utf8"));
assert.equal(draft.matchingChainId, 97);
assert.equal(draft.settlementChainId, 56);
assert.equal(draft.asset, token);
assert.equal(draft.goalUSDT, "1");
assert(isAddress(draft.beneficiary));
const { c, signer, env, stop } = await local({
  chainId: 97, beneficiary: draft.beneficiary, goal: draft.goalUSDT, bonus: "5",
});
try {
  const { address, credit, payout, beneficiary } = env;
  assert.equal(await c.read(address, "beneficiary"), beneficiary);
  assert.equal(await c.read(address, "sourceChain"), 56n);
  const now = (await c.pub.getBlock()).timestamp;
  const message = {
    campaign, token, beneficiary, sourceChain: 56n, amount: parseEther("1"),
    paymentId: paymentId(keccak256(stringToHex("local-only")), 0),
    settledAt: now, expiry: now + 3600n,
  };
  const sig = await signer.signTypedData(typed(97, address, message));
  const args = { address, abi: c.abi, functionName: "submit", args: [message, sig] };
  await c.send(args);
  assert.equal(await c.read(address, "paid"), true);
  assert.equal(await c.pub.readContract({
    address: credit, abi: artifact("DemoCredit").abi, functionName: "balanceOf", args: [payout],
  }), parseEther("5"));
  await assert.rejects(c.pub.simulateContract(args), /already credited/);
  console.log("LOCAL ONLY: draft beneficiary, chain 56 receipt, 1 USDT threshold, 5 test credits, replay rejected.");
} finally {
  stop();
}
