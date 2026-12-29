import {script} from "./transparent.mjs";
import { createPublicClient, http, parseEventLogs, erc20Abi } from "viem";
import { bsc } from "viem/chains";
import { verifyQuoteSignature } from "@defuse-protocol/one-click-sdk-typescript";
import { origin, destination, token } from "./route.mjs";
import { paymentId } from "./receipt.mjs";
const same = (a, b) =>
  typeof a === "string" &&
  typeof b === "string" &&
  a.toLowerCase() === b.toLowerCase();
const check = (condition) => {
  if (!condition) throw Error("Review required");
};
export function paymentDeadline(q, req, now) {
  const end = Math.min(Date.parse(req.deadline), Date.parse(q.deadline),
    q.timeWhenInactive ? Date.parse(q.timeWhenInactive) : Infinity);
  check(Number.isFinite(end) && end > now + 120000);
  return new Date(end).toISOString();
}
export function validateQuote(data, req, now = Date.now()) {
  const q = data.quote,
    r = data.quoteRequest;
  check(
    verifyQuoteSignature(data) &&
      r.dry === false &&
      r.originAsset === origin &&
      r.destinationAsset === destination,
  );
  check(
    Object.entries(req).every(([k, v]) =>
      k === "deadline"
        ? Date.parse(r[k]) === Date.parse(v)
        : k === "recipient"
          ? same(r[k], v)
          : r[k] === v,
    ),
  );
  check(
    r.depositMode === "SIMPLE" &&
      !r.appFees?.length &&
      !r.virtualChainRecipient &&
      !r.customRecipientMsg,
  );
  check(
    q.amountIn === req.amount &&
      BigInt(q.minAmountOut) > 0n &&
      BigInt(q.amountOut) >= BigInt(q.minAmountOut),
  );
  check(
    script(q.depositAddress) && q.depositAddress !== req.refundTo && !q.depositMemo,
  );
  // Keep the signed response intact for settlement and cap the UI deadline.
  return { ...q, deadline: paymentDeadline(q, req, now) };
}
export function settlement(s, original, verifiedOrigin) {
  if (s.status === "REFUNDED") return "Refunded";
  if (["FAILED", "INCOMPLETE_DEPOSIT"].includes(s.status)) return "Review";
  if (s.status !== "SUCCESS") return "Pending";
  const d = s.swapDetails;
  const units=value=>typeof value==="string" && /^(0|[1-9][0-9]{0,77})$/.test(value)
  check(units(d?.amountIn) && units(d?.amountOut) && units(d.refundedAmount??"0"))
  check(d.amountIn!=="0" && d.amountOut!=="0" && (d.depositedAmount===undefined || d.depositedAmount===d.amountIn))
  check(
    s.quoteResponse?.signature === original.signature && !!original.signature &&
    (s.quoteResponse?.quoteRequest?.confidentiality??"public")===(original.quoteRequest?.confidentiality??"public"),
  );
  check(Array.isArray(d?.destinationChainTxHashes) && d.destinationChainTxHashes.length===1 && d.destinationChainTxHashes[0]?.hash);
  const sources=d.originChainTxHashes??[]
  check(Array.isArray(sources) && sources.length<=1)
  if(sources.length) check(typeof sources[0]?.hash==="string" && /^[0-9a-f]{64}$/i.test(sources[0].hash))
  if (!d.originChainTxHashes?.length) {
    // Only the local worker can supply independently checked chain evidence.
    check(verifiedOrigin && /^[0-9a-f]{64}$/.test(verifiedOrigin.hash) &&
      verifiedOrigin.confirmations >= 3 &&
      verifiedOrigin.address === original.quote.depositAddress &&
      verifiedOrigin.amount === original.quote.amountIn &&
      d.depositedAmount === verifiedOrigin.amount &&
      original.quoteRequest?.originAsset === origin &&
      original.quoteRequest?.destinationAsset === destination &&
      verifiedOrigin.time * 1000 <= Date.parse(original.quoteRequest.deadline) &&
      verifiedOrigin.time * 1000 >= Date.parse(original.quoteRequest.deadline) - 1800000 &&
      verifyQuoteSignature(original));
  }
  check(
    BigInt(d.refundedAmount ?? 0) === 0n &&
      d.amountIn === original.quote.amountIn &&
      BigInt(d.amountOut) >= BigInt(original.quote.minAmountOut),
  );
  const hash = d.destinationChainTxHashes[0].hash;
  check(/^0x[a-fA-F0-9]{64}$/.test(hash));
  return { hash, amount: BigInt(d.amountOut) };
}
export function transfer(receipt, expected, recipient) {
  check(
    receipt.status === "success" &&
      same(receipt.transactionHash, expected.hash),
  );
  const logs = parseEventLogs({
    abi: erc20Abi,
    eventName: "Transfer",
    logs: receipt.logs,
  }).filter((l) => same(l.address, token) && same(l.args.to, recipient));
  check(
    logs.length === 1 &&
      logs[0].args.value === expected.amount &&
      !logs[0].removed &&
      (!logs[0].transactionHash || same(logs[0].transactionHash,expected.hash)) &&
      (!logs[0].blockHash || same(logs[0].blockHash,receipt.blockHash)) &&
      Number.isSafeInteger(logs[0].logIndex) && logs[0].logIndex>=0,
  );
  return paymentId(expected.hash, logs[0].logIndex);
}
export async function inspect(s, original, url, verifiedOrigin) {
  const expected = settlement(s, original, verifiedOrigin);
  if (typeof expected === "string") return expected;
  const c = createPublicClient({ chain: bsc, transport: http(url) });
  check((await c.getChainId()) === 56);
  const receipt = await c.getTransactionReceipt({ hash: expected.hash });
  if (
    (await c.getBlock({ blockTag: "finalized" })).number < receipt.blockNumber
  )
    return "Pending";
  const block = await c.getBlock({ blockNumber: receipt.blockNumber });
  check(block.hash === receipt.blockHash);
  return {
    paymentId: transfer(receipt, expected, original.quoteRequest.recipient),
    amount: expected.amount,
    settledAt: block.timestamp,
    hash: expected.hash,
  };
}
