import { createEVM } from "@ethereumjs/evm";
import { createCustomCommon, Mainnet, Hardfork } from "@ethereumjs/common";
import { createAddressFromString } from "@ethereumjs/util";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import {
  encodeDeployData,
  encodeFunctionData,
  decodeFunctionResult,
  hexToBytes,
  bytesToHex,
  keccak256,
  stringToHex,
  parseEther,
  formatEther,
} from "viem";
import credit from "../artifacts/DemoCredit.json" with { type: "json" };
import grant from "../artifacts/ShieldGrant.json" with { type: "json" };
import { typed, paymentId } from "../lib/receipt.mjs";
const asset = "0x55d398326f99059ff775485246999027b3197955";
const addr = createAddressFromString;
const key = () => privateKeyToAccount(generatePrivateKey());
export async function engine(project) {
  const sponsor = key().address,
    verifier = key(),
    receiver = key().address;
  const evm = await createEVM({
    common: createCustomCommon({ chainId: 31337 }, Mainnet, {
      hardfork: Hardfork.Cancun,
    }),
  });
  const time = BigInt(Math.floor(Date.now() / 1000)),
    block = { header: { timestamp: time, number: 1n } };
  const campaign = keccak256(stringToHex(JSON.stringify(project)));
  async function run(data, to, read = false) {
    const { execResult: r, createdAddress } = await evm.runCall({
      caller: addr(sponsor),
      block,
      gasLimit: 10000000n,
      data: hexToBytes(data),
      to: to ? addr(to) : undefined,
      isStatic: read,
    });
    if (r.exceptionError) {
      const error = bytesToHex(r.returnValue);
      throw Error(
        error.startsWith("0x08c379a0")
          ? new TextDecoder()
              .decode(r.returnValue.slice(68))
              .replaceAll("\0", "")
          : r.exceptionError.error,
      );
    }
    return to ? bytesToHex(r.returnValue) : createdAddress.toString();
  }
  const bonus = parseEther(String(project.bonus));
  const token = await run(encodeDeployData(credit));
  const match = await run(
    encodeDeployData({
      ...grant,
      args: [
        verifier.address,
        receiver,
        receiver,
        asset,
        token,
        parseEther(String(project.goal)),
        bonus,
        time + 604800n,
        campaign,
      ],
    }),
  );
  const write = (to, abi, functionName, args) =>
    run(encodeFunctionData({ abi, functionName, args }), to);
  async function read(to, abi, functionName, args = []) {
    const data = await run(
      encodeFunctionData({ abi, functionName, args }),
      to,
      true,
    );
    return decodeFunctionResult({ abi, functionName, data });
  }
  await write(token, credit.abi, "approve", [match, bonus]);
  await write(match, grant.abi, "fund", []);
  if ((await read(token, credit.abi, "balanceOf", [match])) !== bonus)
    throw Error("Escrow funding failed");
  const entries = [];
  let credited = 0n;
  let last,
    seq = 0;
  async function state() {
    const total = await read(match, grant.abi, "total");
    const paid = await read(match, grant.abi, "paid");
    const balance = await read(token, credit.abi, "balanceOf", [receiver]);
    if (balance !== (paid ? bonus : 0n)) throw Error("Incorrect match balance");
    const escrow = await read(token, credit.abi, "balanceOf", [match]);
    if (escrow + balance !== bonus || credited !== total)
      throw Error("Ledger mismatch");
    return {
      entries: entries.slice(),
      escrow: formatEther(escrow),
      total: Number(formatEther(total)),
      paid,
      payout: formatEther(balance),
      match,
      token,
      signer: verifier.address,
    };
  }
  let busy = false;
  async function exclusive(fn) {
    if (busy) throw Error("Operation in progress");
    busy = true;
    try {
      return await fn();
    } finally {
      busy = false;
    }
  }
  async function give(zats, settlement) {
    if (await read(match, grant.abi, "paid")) throw Error("Campaign complete");
    if (!Number.isSafeInteger(zats) || zats < 1 || zats > 125000000)
      throw Error("Invalid amount");
    const id =
      settlement?.id ??
      paymentId(keccak256(stringToHex(match + "-" + ++seq)), 0);
    const msg = {
      campaign,
      sourceChain: 56n,
      token: asset,
      beneficiary: receiver,
      amount: settlement?.amount ?? BigInt(zats) * 800n * 10n ** 10n,
      paymentId: id,
      settledAt: time,
      expiry: time + 3600n,
    };
    const data = typed(31337, match, msg);
    const signature = await verifier.signTypedData(data);
    await write(match, grant.abi, "submit", [msg, signature]);
    last = [msg, signature];
    credited += msg.amount;
    const receipt = { data, signature, signer: verifier.address };
    entries.push(
      Object.freeze({
        id,
        zats,
        amount: formatEther(msg.amount),
        running: formatEther(credited),
        recorded: new Date().toISOString(),
        receipt,
      }),
    );
    return {
      ...(await state()),
      id,
      amount: formatEther(msg.amount),
      receipt,
    };
  }
  async function replay() {
    if (!last) throw Error("No donation yet");
    try {
      await write(match, grant.abi, "submit", last);
    } catch (err) {
      if (err.message === "already credited") return state();
      throw err;
    }
    throw Error("Replay accepted unexpectedly");
  }
  return {
    // Only used by the isolated offline recovery exercise.
    receiver,
    creditFixture: (zats, settlement) =>
      exclusive(() => give(zats, settlement)),
    state: () => exclusive(state),
    give: (z) => exclusive(() => give(z)),
    replay: () => exclusive(replay),
  };
}
