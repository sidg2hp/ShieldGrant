import { verifyQuoteSignature } from "@defuse-protocol/one-click-sdk-typescript";
import { call, catalog, request, origin, destination, token } from "../lib/route.mjs";
import { formatUnits } from "viem";
import { createHash, randomBytes } from "node:crypto";
import assert from "node:assert/strict";
const { data: tokens, serverTime } = await catalog();
assert(Number.isFinite(serverTime));
console.log("Provider clock offset (seconds)", Math.round((serverTime - Date.now()) / 1000));
assert(
  tokens.some(
    (t) => t.assetId === origin && t.decimals === 8 && t.blockchain === "zec",
  ),
);
assert(
  tokens.some(
    (t) =>
      t.assetId === destination &&
      t.decimals === 18 &&
      t.contractAddress.toLowerCase() === token &&
      t.blockchain === "bsc",
  ),
);
console.log("Catalog confirms native ZEC (8) and BSC USDT (18).");
// Random address-shaped placeholders only for dry requests. Never deposit to these.
const sha = (b) => createHash("sha256").update(b).digest();
const raw = Buffer.concat([Buffer.from("1cb8", "hex"), randomBytes(20)]);
let n = BigInt(
    "0x" + Buffer.concat([raw, sha(sha(raw)).subarray(0, 4)]).toString("hex"),
  ),
  addr = "";
while (n) {
  addr =
    "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"[
      Number(n % 58n)
    ] + addr;
  n /= 58n;
}
const pilot = process.argv.includes("--pilot");
let incoming;
if (pilot) {
  const base = tokens.find(t => t.blockchain === "base" && t.symbol === "USDC" &&
    t.decimals === 6 && t.contractAddress.toLowerCase() === "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913");
  assert(base);
  const req = {
    ...request("1800000", "0x" + randomBytes(20).toString("hex"), addr, true),
    originAsset: base.assetId, destinationAsset: origin,
    deadline: new Date(serverTime + 1800000).toISOString(),
  };
  const response = await call("quote", req);
  assert(verifyQuoteSignature(response));
  for (const key of ["originAsset", "destinationAsset", "amount", "dry"])
    assert.equal(response.quoteRequest[key], req[key]);
  const q = response.quote;
  assert(!q.depositAddress && q.amountIn === req.amount);
  const reserve = BigInt(q.minAmountOut) - 150000n;
  assert(BigInt(q.amountOut) >= BigInt(q.minAmountOut));
  incoming = q;
  console.log("Dry Base 1.80 USDC -> native ZEC", q.amountOutFormatted,
    "minimum", formatUnits(BigInt(q.minAmountOut),8),
    "available for shielding + sending fees at that minimum", formatUnits(reserve,8));
  assert(reserve > 0n, "Insufficient ZEC for fees");
}
for (const amount of pilot ? ["150000"] : ["132000", "150000", "1300000"]) {
  const body = request(
    amount,
    addr,
    "0x" + randomBytes(20).toString("hex"),
    true,
  );
  body.deadline = new Date(serverTime + 1800000).toISOString();
  try {
    const response = await call("quote", body);
    const q = response.quote;
    if (pilot) assert(BigInt(q.minAmountOut) >= 10n ** 18n, "Below 1 USDT goal");
    console.log("Signature valid:", verifyQuoteSignature(response));
    assert(verifyQuoteSignature(response));
    for (const key of ["originAsset", "destinationAsset", "amount", "dry"])
      assert.equal(response.quoteRequest[key], body[key]);
    assert(
      !q.depositAddress && q.amountIn === amount && BigInt(q.minAmountOut) > 0n,
    );
    console.log(new Date(serverTime).toISOString(), amount, "zatoshi, dry only", {
      usdt: q.amountOutFormatted,
      minUSDT: formatUnits(BigInt(q.minAmountOut), 18),
      seconds: q.timeEstimate,
    });
    if (pilot && process.argv.includes("--preview")) {
      const { preview } = await import("./preview.mjs");
      preview(serverTime, incoming, q);
    }
  } catch (e) {
    console.error(amount, e.message);
    process.exitCode = 1;
  }
}

