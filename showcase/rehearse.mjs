import { scanOutputs } from "../lib/scan.mjs";
export const scenarios = [
  "Two confirmations",
  "Third confirmation",
  "Duplicate output",
  "Changed block",
];
export async function rehearse(index) {
  if (!scenarios[index]) throw Error("Unknown scenario");
  const tip = index === 0 ? 102 : 103;
  const hash = (h) => new Uint8Array(32).fill(h);
  const script = new Uint8Array([
    118,
    169,
    20,
    ...new Uint8Array(20).fill(17),
    136,
    172,
  ]);
  const output = { scriptPubKey: script, value: 150000 };
  const block = (height) => ({
    height,
    time: height * 50,
    hash: hash(height),
    prevHash: hash(height - 1),
    vtx:
      height === 101
        ? [{ txid: hash(42), vout: index === 2 ? [output, output] : [output] }]
        : [],
  });
  const chain = {
    tip: async () => tip,
    block: async (h) =>
      index === 3 && h === 101 ? { ...block(h), hash: hash(9) } : block(h),
    range: async (a, b) =>
      Array.from({ length: b - a + 1 }, (_, i) => block(a + i)),
  };
  return scanOutputs(
    chain,
    { address: "fixture", amount: "150000", start: 5000, end: 6800 },
    script,
  );
}

import {
  encodeEventTopics,
  erc20Abi,
  encodeAbiParameters,
  parseEther,
} from "viem";
import { token } from "../lib/route.mjs";
import { transfer } from "../lib/transfer.mjs";
export async function runRecovery(index, wrongAmount = false) {
  const origin = await rehearse(index);
  if (!origin) return null;
  const { engine } = await import("./engine.mjs");
  const vm = await engine({ id: "synthetic-recovery", goal: 1, bonus: 5 });
  // Independent synthetic destination log. No network, wallet or pilot identifiers.
  const hash = "0x" + "21".repeat(32);
  const amount = parseEther("1.166632849743495003");
  const log = {
    address: token,
    transactionHash: hash,
    logIndex: 3,
    topics: encodeEventTopics({
      abi: erc20Abi,
      eventName: "Transfer",
      args: { from: "0x" + "12".repeat(20), to: vm.receiver },
    }),
    data: encodeAbiParameters(
      [{ type: "uint256" }],
      [wrongAmount ? amount - 1n : amount],
    ),
  };
  const id = transfer(
    { status: "success", transactionHash: hash, logs: [log] },
    { hash, amount },
    vm.receiver,
  );
  const result = await vm.creditFixture(Number(origin.amount), { id, amount });
  const after = await vm.replay();
  if (
    !result.paid ||
    result.payout !== "5" ||
    after.entries.length !== 1 ||
    after.payout !== result.payout ||
    after.escrow !== "0"
  )
    throw Error("Match mismatch");
  return { origin, amount: result.amount, payout: after.payout };
}
