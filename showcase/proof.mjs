import {
  createPublicClient,
  http,
  decodeFunctionData,
  encodeDeployData,
  parseEventLogs,
  erc20Abi,
  verifyTypedData,
  hashTypedData,
  recoverAddress,
  formatEther,
  getAddress,
  parseEther,
} from "viem";
import { bscTestnet } from "viem/chains";
import { typed, campaign } from "../lib/receipt.mjs";
import snapshot from "./pilot-call.json" with { type: "json" };
import grant from "../artifacts/ShieldGrant.json" with { type: "json" };
import credit from "../artifacts/DemoCredit.json" with { type: "json" };
export const builds = [
  "0x50d5d68c8a9fcaaec3bb07af12d785eaa4c1210511ac5c53926bd44fb25dff99",
  "0xbc471584418ec6e894ccacaf93b7a6198e88d577136b96f418ad82226423c8d4",
];
export const hash =
  "0x50dd98524df48202dd690eefacd1e5065edcbf22b346c40c45f8c9c2130f117a";
export const contract = "0x3bbd75728cb315ab3a33082541fd0eca13c40367";
export const explorer = "https://testnet.bscscan.com";
export const endpoints = [
  "https://data-seed-prebsc-1-s1.bnbchain.org:8545",
  "https://bsc-testnet-rpc.publicnode.com",
  "https://bsc-testnet-dataseed.bnbchain.org",
];
const check = (value) => {
  if (!value) throw Error("Evidence mismatch");
};
// The public archive contains no raw mainnet transaction, deposit or beneficiary.
export async function checkArchive(
  digest = snapshot.digest,
  signature = snapshot.signature,
) {
  check(
    getAddress(await recoverAddress({ hash: digest, signature })) ===
      getAddress(snapshot.signer),
  );
  return snapshot.block;
}
export function compareBuilds(grantInput, creditInput, args) {
  check(
    creditInput === credit.bytecode &&
      grantInput ===
        encodeDeployData({ abi: grant.abi, bytecode: grant.bytecode, args }),
  );
}
async function creation(c, hash, address, before) {
  const [tx, r] = await Promise.all([
    c.getTransaction({ hash }),
    c.getTransactionReceipt({ hash }),
  ]);
  check(
    tx.hash === hash &&
      tx.to === null &&
      r.transactionHash === hash &&
      r.status === "success" &&
      r.contractAddress?.toLowerCase() === address.toLowerCase() &&
      r.blockNumber < before &&
      tx.blockHash === r.blockHash &&
      (await c.getBlock({ blockNumber: r.blockNumber })).hash === r.blockHash,
  );
  return tx.input;
}
export async function inspect(c) {
  const abi = grant.abi;
  const [id, receipt, tx, tip] = await Promise.all([
    c.getChainId(),
    c.getTransactionReceipt({ hash }),
    c.getTransaction({ hash }),
    c.getBlock({ blockTag: "finalized" }),
  ]);
  check(
    id === 97 &&
      receipt.status === "success" &&
      receipt.to.toLowerCase() === contract &&
      tx.to.toLowerCase() === contract &&
      receipt.transactionHash === hash &&
      tx.hash === hash &&
      tip.number >= receipt.blockNumber,
  );
  const decoded = decodeFunctionData({ abi, data: tx.input });
  check(decoded.functionName === "submit");
  const [m, sig] = decoded.args;
  const read = (functionName, args = []) =>
    c.readContract({
      address: contract,
      abi,
      functionName,
      args,
      blockNumber: tip.number,
    });
  const [block, signer, token, recipient, paid, used, goal, bonus, deadline] =
    await Promise.all([
      c.getBlock({ blockNumber: receipt.blockNumber }),
      read("signer"),
      read("credit"),
      read("payout"),
      read("paid"),
      read("used", [m.paymentId]),
      read("goal"),
      read("bonus"),
      read("deadline"),
    ]);
  check(
    block.hash === receipt.blockHash &&
      paid &&
      used &&
      goal === parseEther("1") &&
      bonus === parseEther("5"),
  );
  check(
    m.campaign === campaign &&
      m.sourceChain === 56n &&
      m.token.toLowerCase() === "0x55d398326f99059ff775485246999027b3197955" &&
      m.beneficiary === recipient &&
      m.amount === parseEther("1.166632849743495003") &&
      String(receipt.blockNumber) === snapshot.block &&
      getAddress(signer) === getAddress(snapshot.signer) &&
      hashTypedData(typed(97, contract, m)) === snapshot.digest &&
      sig === snapshot.signature,
  );
  check(
    await verifyTypedData({
      ...typed(97, contract, m),
      address: signer,
      signature: sig,
    }),
  );
  check(m.settledAt <= deadline);
  const [grantInput, creditInput] = await Promise.all([
    creation(c, builds[0], contract, receipt.blockNumber),
    creation(c, builds[1], token, receipt.blockNumber),
  ]);
  compareBuilds(grantInput, creditInput, [
    signer,
    m.beneficiary,
    recipient,
    m.token,
    token,
    goal,
    bonus,
    deadline,
    campaign,
  ]);
  function event(eventName, address = contract, source = abi) {
    const logs = parseEventLogs({
      abi: source,
      eventName,
      logs: receipt.logs,
    }).filter((x) => x.address.toLowerCase() === address.toLowerCase());
    check(
      logs.length === 1 &&
        !logs[0].removed &&
        logs[0].transactionHash === hash &&
        logs[0].blockHash === receipt.blockHash,
    );
    return logs[0].args;
  }
  const credited = event("Credited"),
    matched = event("Matched"),
    transfer = event("Transfer", token, erc20Abi);
  check(
    credited.id === m.paymentId &&
      credited.amount === m.amount &&
      credited.cumulative === m.amount &&
      matched.recipient === recipient &&
      matched.bonus === bonus &&
      transfer.to === recipient &&
      transfer.from === getAddress(contract) &&
      transfer.value === bonus,
  );
  return {
    schema: "shieldgrant-pilot/1",
    scope:
      "BSC testnet payout only. Mainnet settlement is attested by the signer.",
    chainId: 97,
    contract,
    deployments: builds,
    campaign,
    blockHash: receipt.blockHash,
    goal: formatEther(goal),
    digest: snapshot.digest,
    signature: sig,
    amount: formatEther(m.amount),
    bonus: formatEther(bonus),
    block: String(receipt.blockNumber),
    paymentId: m.paymentId,
    signer,
    tx: hash,
  };
}
export async function verify() {
  for (const url of endpoints) {
    try {
      return await inspect(
        createPublicClient({
          chain: bscTestnet,
          transport: http(url, { batch: true, timeout: 5000, retryCount: 0 }),
        }),
      );
    } catch (e) {
      if (e.message === "Evidence mismatch") throw e;
    }
  }
  throw Error("Public RPC unavailable. Try again or open the explorer.");
}
