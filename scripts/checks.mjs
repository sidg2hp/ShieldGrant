import assert from "node:assert/strict";
import test from "node:test";
import {
  encodeEventTopics,
  erc20Abi,
  encodeAbiParameters,
  zeroAddress,
} from "viem";
import { settlement, transfer, validateQuote, paymentDeadline } from "../lib/verify.mjs";
test("payment window uses earliest requested, provider or inactivity limit", () => {
  const at = minutes => new Date(minutes * 60000).toISOString();
  const req = { deadline: at(30) };
  assert.equal(paymentDeadline({deadline: at(4350)},req,0), at(30));
  assert.equal(paymentDeadline({deadline: at(10)},req,0),at(10));
  assert.equal(paymentDeadline({deadline: at(35),timeWhenInactive: at(5)},req,0),at(5));
  for (const deadline of [undefined,"bad",at(1)]) assert.throws(()=>paymentDeadline({deadline},req,0));
});
import { token, request, assertLiveClock } from "../lib/route.mjs";
import { call } from "../lib/route.mjs";
test("live quotes fail before sending without verified network time", async () => {
  await assert.rejects(call("quote", { dry: false }), /verified network time/);
  assert.throws(() => assertLiveClock(1234, NaN));
  assert.throws(() => assertLiveClock(19800000, 0));
});
test("live quotes require a recent provider timestamp", () => {
  assertLiveClock(100000, 99000);
  for (const time of [NaN, undefined, 0, 200000])
    assert.throws(() => assertLiveClock(time, 100000), /clock/);
});
import { paymentId } from "../lib/receipt.mjs";
const hash = "0x" + "01".repeat(32);
const original = {
  signature: "abc",
  quote: { amountIn: "100", minAmountOut: "88" },
};
const swapDetails = {
  amountIn: "100",
  amountOut: "89",
  originChainTxHashes: [{ hash: "ab".repeat(32) }],
  destinationChainTxHashes: [{ hash }],
};
const success = { quoteResponse: original, status: "SUCCESS", swapDetails };
test("Only final, complete swaps can proceed", () => {
  for (const [status, expected] of Object.entries({
    REFUNDED: "Refunded",
    PENDING_DEPOSIT: "Pending",
    PROCESSING: "Pending",
    FAILED: "Review",
    INCOMPLETE_DEPOSIT: "Review",
  }))
    assert.equal(settlement({ status }, original), expected);
  for (const changes of [
    { amountIn: "10" },
    { originChainTxHashes: [{hash:"bad"}] },
    { originChainTxHashes: [...swapDetails.originChainTxHashes,...swapDetails.originChainTxHashes] },
    { destinationChainTxHashes: [null] },
    { amountOut: "70" },
    { amountOut: "0x59" },
    { amountOut: 89 },
    { depositedAmount: "101" },
    { refundedAmount: "" },
    { refundedAmount: "1" },
    { originChainTxHashes: [] },
    { destinationChainTxHashes: [{ hash }, { hash }] },
  ])
    assert.throws(() =>
      settlement(
        { ...success, swapDetails: { ...swapDetails, ...changes } },
        original,
      ),
    );
  assert.throws(() => settlement(success, { ...original, signature: "def" }));
  assert.deepEqual(settlement(success, original), { hash, amount: 89n });
});
test("Transfer must be unique, finalized separately and match the exact USDT amount and beneficiary", () => {
  const log = {
    address: token,
    topics: encodeEventTopics({
      abi: erc20Abi,
      eventName: "Transfer",
      args: { from: token, to: zeroAddress },
    }),
    data: encodeAbiParameters([{ type: "uint256" }], [89n]),
    logIndex: 2,
  };
  const tx = { status: "success", logs: [log], transactionHash: hash },
    expected = { hash, amount: 89n };
  assert.equal(transfer(tx, expected, zeroAddress), paymentId(hash, 2));
  for (const other of [
    { status: "reverted" },
    { logs: [] },
    { logs: [{...log,removed:true}] },
    { logs: [{...log,transactionHash:"0x"+"00".repeat(32)}] },
    { logs: [{...log,logIndex:-1}] },
    { logs: [log, log] },
    { logs: [{ ...log, address: zeroAddress }] },
  ])
    assert.throws(() => transfer({ ...tx, ...other }, expected, zeroAddress));
  assert.throws(() => transfer(tx, expected, token));
  assert.throws(() => transfer(tx, { hash, amount: 90n }, zeroAddress));
});
test("Dry by default, reject forged quote", () => {
  const req = request("100", "t1example", zeroAddress);
  assert(req.dry);
  assert.throws(() => validateQuote(original, req));
});

import {routeMode} from "../lib/route.mjs"
import estimates from "../showcase/estimates.json" with {type:"json"}
import {inspectPreview} from "../showcase/market.mjs"
test("confidential requests never degrade to public without credentials",async()=>{
 assert.equal(routeMode(undefined),"public")
 assert.throws(()=>routeMode("auto","test"))
 for(const mode of ["basic","advanced"]){
 assert.throws(()=>routeMode(mode," "))
 assert.equal(routeMode(mode,"test"),mode)
 }
})
test("recorded quotes verify offline and reject changed terms or wrong modes",()=>{
 for(const mode of ["basic","advanced"]){
 const sample=estimates[mode]
 assert(inspectPreview(sample,estimates.time,mode).covers)
 assert.throws(()=>inspectPreview(sample,estimates.time,"public"))
 const copy=structuredClone(sample)
 copy.quote.amountOut="2000000000000000000"
 assert.throws(()=>inspectPreview(copy,estimates.time,mode))
 }
})
test("conflicting route at settlement requires review",()=>{
 assert.throws(()=>settlement(success,{...original,quoteRequest:{confidentiality:"advanced"}}),/Review required/)
})
