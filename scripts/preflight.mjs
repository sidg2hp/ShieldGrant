import assert from "node:assert/strict";
import { createPublicClient, http, erc20Abi } from "viem";
import { bsc } from "viem/chains";
import { token, assertLiveClock } from "../lib/route.mjs";
import { networkTime } from "../lib/network-time.mjs";

// Read-only. No wallet, quote, deposit address or transaction.
const rpc = createPublicClient({
  chain: bsc,
  transport: http(process.env.MAINNET_RPC || "https://bsc-dataseed.bnbchain.org"),
});
assert.equal(await rpc.getChainId(), 56);
const block = await rpc.getBlock({ blockTag: "finalized" });
assert(block.number > 0n && block.hash);
const read = (functionName) =>
  rpc.readContract({
    address: token,
    abi: erc20Abi,
    functionName,
    blockNumber: block.number,
  });
assert.equal(await read("decimals"), 18);
assert.equal(await read("symbol"), "USDT");
console.log("BSC 56 USDT verified at finalized block", String(block.number));
const serverTime = await networkTime(process.env.MAINNET_RPC || "https://bsc-dataseed.bnbchain.org");
const chainTime = Number(block.timestamp) * 1000;
console.log("Clock offsets in seconds", {
  provider: Math.round((serverTime - Date.now()) / 1000),
  chain: Math.round((chainTime - Date.now()) / 1000),
});
assertLiveClock(serverTime, chainTime);
console.log("Clock and token checks passed. Campaign configuration still required.");
