import { scanOutputs } from "./scan.mjs";
import grpc from "@grpc/grpc-js";
import loader from "@grpc/proto-loader";
import { script } from "./transparent.mjs";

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
export async function scanDeposit(chain, params) {
  return scanOutputs(chain, params, script(params.address));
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
        const stream = c
          .GetBlockRange(
            { start: { height: first }, end: { height: last }, poolTypes: [1] },
            options,
          )
          .on("data", (block) => {
            if (blocks.length >= last - first + 1) {
              reject(Error("Oversized Zcash response"));
              stream.cancel();
            } else blocks.push(block);
          })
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
      end: Math.min(
        deadline,
        Date.parse(q.deadline) / 1000,
        q.timeWhenInactive ? Date.parse(q.timeWhenInactive) / 1000 : Infinity,
      ),
    });
  } finally {
    c.close();
  }
}
