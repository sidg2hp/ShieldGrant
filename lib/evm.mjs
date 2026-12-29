import { readFileSync } from "node:fs";
import { createPublicClient, createWalletClient, http, parseEther } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { foundry, bscTestnet } from "viem/chains";
import { campaign } from "./receipt.mjs";
import { token } from "./route.mjs";

export function artifact(name = "ShieldGrant") {
  return JSON.parse(
    readFileSync(process.cwd() + "/artifacts/" + name + ".json", "utf8"),
  );
}
export function client(url, chainId, key) {
  if (![97, 31337].includes(chainId)) throw Error("Test networks only");
  const chain = chainId === 97 ? bscTestnet : foundry;
  const transport = http(url, { retryCount: 1 });
  const pub = createPublicClient({ chain, transport, pollingInterval: 100 });
  const wallet = key
    ? createWalletClient({
        chain,
        transport,
        account: privateKeyToAccount(key),
      })
    : null;
  async function send(params, onBroadcast) {
    if (!wallet || (await pub.getChainId()) !== chainId)
      throw Error("Unexpected network");
    const hash = params.bytecode
      ? await wallet.deployContract(params)
      : await wallet.writeContract(params);
    onBroadcast?.(hash);
    const result = await pub.waitForTransactionReceipt({
      hash,
      timeout: 45000,
    });
    if (result.status !== "success") throw Error("Transaction reverted");
    return result;
  }
  const abi = artifact().abi;
  const read = (address, functionName, args = []) =>
    pub.readContract({ address, abi, functionName, args });
  return { pub, wallet, send, read, abi };
}
export async function deploy(
  c,
  signer,
  beneficiary,
  payout,
  goal,
  bonus,
  duration = 7 * 86400,
) {
  const d = artifact("DemoCredit");
  const credit = (await c.send(d)).contractAddress;
  const deadline = (await c.pub.getBlock()).timestamp + BigInt(duration);
  const args = [
    signer,
    beneficiary,
    payout,
    token,
    credit,
    parseEther(goal),
    parseEther(bonus),
    deadline,
    campaign,
  ];
  const address = (await c.send({ ...artifact(), args })).contractAddress;
  await c.send({
    address: credit,
    abi: d.abi,
    functionName: "approve",
    args: [address, parseEther(bonus)],
  });
  await c.send({ address, abi: c.abi, functionName: "fund" });
  return {
    address,
    credit,
    beneficiary,
    payout,
    goal,
    bonus,
    deadline: Number(deadline),
  };
}
