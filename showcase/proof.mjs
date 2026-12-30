import {
  createPublicClient,
  http,
  decodeFunctionData,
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
  const [block, signer, token, recipient, paid, used, goal, bonus] =
    await Promise.all([
      c.getBlock({ blockNumber: receipt.blockNumber }),
      read("signer"),
      read("credit"),
      read("payout"),
      read("paid"),
      read("used", [m.paymentId]),
      read("goal"),
      read("bonus"),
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
