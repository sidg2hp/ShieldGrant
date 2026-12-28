import { createPublicClient, http } from "viem";
import { bsc } from "viem/chains";
import { assertLiveClock, catalog } from "./route.mjs";

// Use independent clocks for this request only. Never change OS time.
export async function networkTime(url) {
  const chain = createPublicClient({
    chain: bsc, transport: http(url, { timeout: 10000, retryCount: 0 }),
  });
  const start = performance.now();
  const [id, block, { serverTime }] = await Promise.all([
    chain.getChainId(), chain.getBlock({ blockTag: "finalized" }), catalog(),
  ]);
  if (id !== 56 || !block.hash || performance.now() - start > 25000)
    throw Error("Network time unavailable");
  assertLiveClock(serverTime, Number(block.timestamp) * 1000);
  return serverTime;
}
