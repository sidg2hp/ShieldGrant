import grpc from "@grpc/grpc-js";
import loader from "@grpc/proto-loader";
import bs58 from "bs58";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { verifyQuoteSignature } from "@defuse-protocol/one-click-sdk-typescript";
import { origin, destination } from "./route.mjs";

const defs = loader.loadSync(
  fileURLToPath(new URL("./zcash.proto", import.meta.url)),
  { longs: Number },
);
const Client =
  grpc.loadPackageDefinition(defs).cash.z.wallet.sdk.rpc.CompactTxStreamer;
const check = (v) => {
  if (!v) throw Error("Review required");
};
const sha = (b) => createHash("sha256").update(b).digest();
function script(address) {
  const b = Buffer.from(bs58.decode(address));
  check(
    b.length === 26 &&
      sha(sha(b.subarray(0, 22)))
        .subarray(0, 4)
        .equals(b.subarray(22)),
  );
  const prefix = b.readUInt16BE();
  check(prefix === 0x1cb8 || prefix === 0x1cbd);
  const hash = b.subarray(2, 22).toString("hex");
  return Buffer.from(
    prefix === 0x1cb8 ? "76a914" + hash + "88ac" : "a914" + hash + "87",
    "hex",
  );
}

// A single TLS indexer is trusted for chain data. Only public heights leave this process.
export async function scanDeposit(chain, { address, amount, start, end }) {
  const expected = script(address);
  const tip = await chain.tip();
  check(
    Number.isSafeInteger(tip) && tip > 0 && end > start && end - start <= 1800,
  );
  // Bound the search for delayed workers. Start before the quote to allow for miner timestamp variation.
  let low = Math.max(1, tip - 8192),
    high = tip;
  // Historical read-only replays can be older than the worker retry window.
  if ((await chain.block(low)).time >= start - 600) {
    high = low;
    low = 1;
  }
  while (high - low > 32) {
    const mid = Math.floor((low + high) / 2);
    if ((await chain.block(mid)).time < start - 600) low = mid;
    else high = mid;
  }
  let prev, found;
  for (let first = low; first <= tip; first += 48) {
    const last = Math.min(first + 47, tip);
    const blocks = await chain.range(first, last);
    if (blocks.length !== last - first + 1)
      throw Error("Incomplete Zcash response");
    for (const [i, b] of blocks.entries()) {
      if (
        b.height !== first + i ||
        !b.time ||
        b.hash?.length !== 32 ||
        (prev && !prev.equals(b.prevHash))
      )
        throw Error("Unstable Zcash block range");
      prev = b.hash;
      if (b.time < start || b.time > end) continue;
      for (const tx of b.vtx ?? [])
        for (const out of tx.vout ?? []) {
          if (!expected.equals(out.scriptPubKey)) continue;
          check(
            !found && String(out.value) === amount && tx.txid?.length === 32,
          );
          found = {
            address,
            amount,
            hash: Buffer.from(tx.txid).reverse().toString("hex"),
            height: b.height,
            time: b.time,
            confirmations: tip - b.height + 1,
            block: b.hash.toString("hex"),
          };
        }
    }
    if (blocks.at(-1).time > end + 600) break;
  }
  if (!found || found.confirmations < 3) return null;
  if ((await chain.block(found.height)).hash.toString("hex") !== found.block)
    throw Error("Zcash reorg");
  return found;
}

export async function recoverOrigin(status, original, beneficiary) {
  const d = status.swapDetails,
    r = original.quoteRequest,
    q = original.quote;
  check(
    status.status === "SUCCESS" &&
      !d.originChainTxHashes?.length &&
      status.quoteResponse?.signature === original.signature &&
      verifyQuoteSignature(original) &&
      r.dry === false &&
      r.originAsset === origin &&
      r.destinationAsset === destination &&
      r.recipient.toLowerCase() === beneficiary.toLowerCase() &&
      r.depositMode === "SIMPLE" &&
      !q.depositMemo &&
      d.amountIn === q.amountIn &&
      r.amount === q.amountIn &&
      d.depositedAmount === q.amountIn &&
      BigInt(d.refundedAmount ?? 0) === 0n &&
      d.destinationChainTxHashes?.length === 1 &&
      BigInt(d.amountOut) >= BigInt(q.minAmountOut),
  );
  const c = new Client("lwd.zfnd.org:443", grpc.credentials.createSsl());
  const options = { deadline: Date.now() + 40000 };
  const call = (method, args) =>
    new Promise((resolve, reject) =>
      c[method](args, options, (err, result) =>
        err ? reject(err) : resolve(result),
      ),
    );
  const chain = {
    tip: async () => (await call("GetLatestBlock", {})).height,
    block: (height) => call("GetBlock", { height }),
    range: (first, last) =>
      new Promise((resolve, reject) => {
        const blocks = [];
        c.GetBlockRange(
          { start: { height: first }, end: { height: last }, poolTypes: [1] },
          options,
        )
          .on("data", (block) => blocks.push(block))
          .on("error", reject)
          .on("end", () => resolve(blocks));
      }),
  };
  try {
    const deadline = Date.parse(r.deadline) / 1000;
    return await scanDeposit(chain, {
      address: q.depositAddress,
      amount: q.amountIn,
      start: deadline - 1800,
      end: Math.min(deadline, Date.parse(q.deadline) / 1000),
    });
  } finally {
    c.close();
  }
}
