import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  createPublicClient,
  http,
  formatEther,
  parseEther,
  parseEventLogs,
  getAddress,
} from "viem";
import { bscTestnet } from "viem/chains";
import assert from "node:assert/strict";
import { artifact } from "../lib/evm.mjs";
import { paymentId } from "../lib/receipt.mjs";
const info = JSON.parse(
  readFileSync(
    process.argv[2] ||
      join(process.env.LOCALAPPDATA, "ShieldGrant-testnet", "manifest-97.json"),
    "utf8",
  ),
);
const c = createPublicClient({
  chain: bscTestnet,
  transport: http(
    process.env.CHECK_RPC || "https://bsc-testnet-rpc.publicnode.com",
    { batch: true, timeout: 16000 },
  ),
});
assert.equal(await c.getChainId(), 97);
const labels = [
  "credit",
  "match",
  "allowance",
  "sponsor",
  "testDonation",
  "release",
];
const rows = await Promise.all(
  labels.map((label) =>
    c.getTransactionReceipt({ hash: info.transactions[label] }),
  ),
);
const [credit, match, , , donation, release] = rows;
const address = getAddress(match.contractAddress),
  token = getAddress(credit.contractAddress);
const abi = artifact().abi,
  erc = artifact("DemoCredit").abi;
const logs = (tx, contract, abi, eventName) =>
  parseEventLogs({
    abi,
    eventName,
    logs: tx.logs.filter((l) => getAddress(l.address) === contract),
  });
const donor = logs(donation, token, erc, "Transfer");
assert.equal(donor.length, 1);
const id = paymentId(donation.transactionHash, donor[0].logIndex, 97n);
const read = (functionName, ...args) =>
  c.readContract({ address, abi, functionName, args });
const [
  head,
  bal,
  signer,
  used,
  paid,
  total,
  source,
  payout,
  usd,
  recipient,
  block,
] = await Promise.all([
  c.getBlock({ blockTag: "finalized" }),
  c.getBalance({ address: info.sponsor }),
  read("signer"),
  read("used", id),
  read("paid"),
  read("total"),
  read("sourceChain"),
  read("payout"),
  read("sourceToken"),
  c.readContract({
    address: token,
    abi: erc,
    functionName: "balanceOf",
    args: [info.payee],
  }),
  c.getBlock({ blockNumber: release.blockNumber }),
]);
assert.equal(block.hash, release.blockHash);
assert(head.number >= release.blockNumber);
assert.deepEqual(
  [signer, used, paid, total, source, payout, usd],
  [info.verifier, true, true, parseEther("10"), 97n, info.payee, token],
);
assert.equal(recipient, parseEther("15"));
assert.equal(donor[0].args.to, payout);
assert.equal(donor[0].args.value, total);
assert.equal(logs(rows[3], address, abi, "Funded").length, 1);
assert.equal(logs(release, address, abi, "Credited")[0].args.id, id);
assert.equal(
  logs(release, address, abi, "Matched")[0].args.bonus,
  parseEther("5"),
);
const payment = logs(release, token, erc, "Transfer")[0].args;
assert.deepEqual(
  [payment.from, payment.to, payment.value],
  [address, payout, parseEther("5")],
);
let fee = 0n;
const scan = "https://testnet.bscscan.com/";
const lines = [
  "# ShieldGrant public testnet evidence",
  "",
  "BNB Smart Chain testnet · chain 97 · " +
    new Date(Number(block.timestamp) * 1000).toISOString(),
  "",
  "[Matching contract](" + scan + "address/" + address + ") — " + address,
  "",
  "[Test token](" + scan + "address/" + token + ") — " + token,
  "",
  "The sponsor transferred 10 test tokens to the demo recipient. A signed receipt triggered a 5-token bonus. The recipient held 15 test tokens at verification. This exercise involved no mainnet funds or ZEC.",
  "",
  "| Step | Block | Fee (tBNB) |",
  "|---|---:|---:|",
];
rows.forEach((r, i) => {
  assert.equal(r.status, "success");
  assert.equal(getAddress(r.from), info.sponsor);
  const cost = r.gasUsed * r.effectiveGasPrice;
  fee += cost;
  lines.push(
    "| [" +
      labels[i] +
      "](" +
      scan +
      "tx/" +
      r.transactionHash +
      ") | " +
      r.blockNumber +
      " | " +
      formatEther(cost) +
      " |",
  );
});
lines.push(
  "",
  "Total fees were " +
    formatEther(fee) +
    " tBNB. The sponsor had " +
    formatEther(bal) +
    " tBNB remaining.",
  "",
  "The contract recorded the receipt as used. Finalized block at verification was " +
    head.number +
    ".",
  "",
  "To repeat these read-only checks, run `node scripts/verify97.mjs guides/evidence-97.json` after compiling.",
);
writeFileSync("guides/TESTNET.md", lines.join("\n") + "\n");
writeFileSync("guides/evidence-97.json", JSON.stringify(info, null, 2) + "\n");
console.log({
  address,
  token,
  finalized: head.number,
  fee: formatEther(fee),
  remaining: formatEther(bal),
  paid,
  used,
});
