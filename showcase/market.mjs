import { verifyQuoteSignature } from "@defuse-protocol/one-click-sdk-typescript";
import { createPublicClient, http, formatEther } from "viem";
import { bsc } from "viem/chains";
import { request } from "../lib/route.mjs";
export function previewRequest(time) {
  // Synthetic addresses only. Never use this request to create a deposit.
  return {
    ...request(
      "150000",
      "t1KRqwQhktLV4BjbNLiuH6pb3AMoszZKcQB",
      "0x" + "11".repeat(20),
      true,
    ),
    deadline: new Date(time + 1800000).toISOString(),
    confidentiality: "public",
  };
}
export function inspectPreview(data, time, mode = "public") {
  if (!["public", "basic", "advanced"].includes(mode))
    throw Error("Invalid route");
  const req = { ...previewRequest(time), confidentiality: mode },
    r = data.quoteRequest,
    q = data.quote;
  if (
    !verifyQuoteSignature(data) ||
    !Object.entries(req).every(([k, v]) => r[k] === v) ||
    !Number.isFinite(Date.parse(data.timestamp)) ||
    Math.abs(Date.parse(data.timestamp) - time) > 90000 ||
    q.depositAddress ||
    q.depositMemo ||
    q.amountIn !== req.amount ||
    ![q.amountOut, q.minAmountOut].every(
      (v) => typeof v === "string" && /^[1-9]\d{0,76}$/.test(v),
    ) ||
    BigInt(q.amountOut) < BigInt(q.minAmountOut)
  )
    throw Error("Unverified quote");
  return {
    net: formatEther(BigInt(q.amountOut)),
    minimum: formatEther(BigInt(q.minAmountOut)),
    covers: BigInt(q.minAmountOut) >= 10n ** 18n,
    at: data.timestamp,
  };
}
export async function preview() {
  const c = createPublicClient({
    chain: bsc,
    transport: http("https://bsc-rpc.publicnode.com", {
      retryCount: 0,
      timeout: 8000,
    }),
  });
  if ((await c.getChainId()) !== 56) throw Error("Wrong chain");
  const time = Number((await c.getBlock()).timestamp) * 1000;
  const res = await fetch("https://1click.chaindefuser.com/v0/quote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout(15000),
    body: JSON.stringify(previewRequest(time)),
  });
  if (!res.ok) throw Error("Unavailable");
  return inspectPreview(await res.json(), time);
}
