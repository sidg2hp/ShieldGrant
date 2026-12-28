import { privateKeyToAccount, generatePrivateKey } from "viem/accounts";
import {
  formatEther,
  formatGwei,
  parseEther,
  encodeDeployData,
  encodeFunctionData,
  decodeEventLog,
  keccak256,
  stringToHex,
} from "viem";
import { client, artifact } from "../lib/evm.mjs";
import { paymentId, typed, campaign } from "../lib/receipt.mjs";
import { token } from "../lib/route.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";

const env = process.env;
const action = process.argv[2] || "status";
const estimate = ["estimate", "estimate-pilot"].includes(action);
const pilot = ["pilot", "estimate-pilot"].includes(action);
const draft = pilot && JSON.parse(fs.readFileSync(".local/pilot-draft.json","utf8"));
if (pilot) {
  assert.equal(draft.beneficiary, env.SG_APPROVED_BENEFICIARY);
  assert.equal(draft.matchingChainId, 97);
  assert.equal(draft.settlementChainId, 56);
  assert.equal(draft.asset, token);
  assert.equal(draft.goalUSDT, "1");
}
const account = (role) =>
  privateKeyToAccount(estimate ? generatePrivateKey() : env["SG_TEMP_" + role]);
const sponsorKey = estimate ? generatePrivateKey() : env.SG_TEMP_SPONSOR;
const sponsor = privateKeyToAccount(sponsorKey),
  signer = account("SIGNER"),
  payee = account("PAYEE");
const remote = "https://data-seed-prebsc-1-s1.bnbchain.org:8545";
const testId = pilot ? campaign : keccak256(stringToHex("shieldgrant/TESTNET-ONLY/tUSD/v1"));
let sandbox;
let url = remote;
if (estimate) {
  // Use random keys, a loopback-only node and no public signing account.
  const port = 20000 + Math.floor(Math.random() * 30000);
  url = "http://127.0.0.1:" + port;
  sandbox = spawn(
    process.platform === "win32"
      ? "node_modules/@foundry-rs/anvil-win32-amd64/bin/anvil.exe"
      : "anvil",
    [
      "--chain-id",
      "97",
      "--port",
      String(port),
      "--no-cors",
      "--silent",
      "--base-fee",
      "0",
    ],
    { windowsHide: true, stdio: "ignore" },
  );
  process.once("exit", () => sandbox.kill());
}
try {
  const { pub, read, abi, wallet } = client(url, 97, sponsorKey);
  if (estimate) {
    for (let n = 0; n < 25; n++) {
      try {
        await pub.request({
          method: "anvil_setBalance",
          params: [sponsor.address, "0xde0b6b3a7640000"],
        });
        break;
      } catch (err) {
        if (n === 24) throw err;
        await sleep(100);
      }
    }
  } else console.log("BSC TESTNET only. Fund with tBNB only:", sponsor.address);
  assert.equal(await pub.getChainId(), 97);
  const balance = await pub.getBalance({ address: sponsor.address });
  const price = estimate ? 100000000n : await pub.getGasPrice();
  console.log(
    estimate ? "Local chain 97 rehearsal" : "Public BSC testnet",
    "tBNB",
    formatEther(balance),
    "gas price",
    formatGwei(price),
    "gwei",
  );
  const file = estimate ? null : path.join(env.SG_TEST_DIR, pilot ? "pilot-97.json" : "manifest-97.json");
  const manifest =
    file && fs.existsSync(file)
      ? JSON.parse(fs.readFileSync(file, "utf8"))
      : {
          sponsor: sponsor.address,
          payee: payee.address,
          verifier: signer.address,
          transactions: {},
        };
  const save = () => {
    if (file) {
      fs.writeFileSync(file + ".tmp", JSON.stringify(manifest, null, 2));
      fs.renameSync(file + ".tmp", file);
    }
  };
  assert.equal(manifest.sponsor, sponsor.address);
  assert.equal(manifest.payee, payee.address);
  assert.equal(manifest.verifier, signer.address);
  if (action === "status") {
    console.log(
      "Recorded steps",
      Object.keys(manifest.transactions).join(", ") || "none",
    );
    process.exit(0);
  }
  assert(pilot || ["estimate", "deploy", "rehearse"].includes(action));
  if (pilot) {
    manifest.beneficiary ??= draft.beneficiary;
    assert.equal(manifest.beneficiary, draft.beneficiary);
  }
  if (!estimate && balance < parseEther("0.001"))
    throw Error("Waiting for free tBNB. No transaction sent.");
  if (price > 1000000000n) throw Error("Gas price above rehearsal cap");
  let gas = 0n;
  async function step(label, data, to) {
    let hash = manifest.transactions[label];
    if (!hash) {
      const request = {
        data,
        to,
        gasPrice: price,
        chain: wallet.chain,
        account: sponsor,
        type: "legacy",
      };
      const limit = ((await pub.estimateGas(request)) * 125n) / 100n;
      assert(limit < 3000000n);
      assert.equal(await pub.getChainId(), 97);
      const nonce = await pub.getTransactionCount({
        address: sponsor.address,
        blockTag: "pending",
      });
      const raw = await sponsor.signTransaction({
        type: "legacy",
        chainId: 97,
        nonce,
        gas: limit,
        gasPrice: price,
        data,
        to,
      });
      hash = keccak256(raw);
      manifest.transactions[label] = hash;
      save();
      assert.equal(
        await pub.sendRawTransaction({ serializedTransaction: raw }),
        hash,
      );
    }
    const receipt = await pub.waitForTransactionReceipt({
      hash,
      timeout: 60000,
    });
    assert.equal(receipt.status, "success");
    assert.equal(receipt.from.toLowerCase(), sponsor.address.toLowerCase());
    gas += receipt.gasUsed;
    console.log(
      label,
      String(receipt.gasUsed),
      "gas",
      estimate ? "" : "https://testnet.bscscan.com/tx/" + hash,
    );
    return receipt;
  }
  const usd = artifact("DemoCredit");
  const credit = (await step("credit", encodeDeployData(usd))).contractAddress;
  const bonus = parseEther("5"),
    target = parseEther(pilot ? draft.goalUSDT : "10");
  manifest.deadline ??= Number((await pub.getBlock()).timestamp) + 21 * 86400;
  save();
  const args = [
    signer.address,
    pilot ? draft.beneficiary : payee.address,
    pilot ? draft.beneficiary : payee.address,
    pilot ? token : credit,
    credit,
    target,
    bonus,
    BigInt(manifest.deadline),
    testId,
  ];
  const match = (await step("match", encodeDeployData({ ...artifact(), args })))
    .contractAddress;
  const encode = (abi, functionName, ...args) =>
    encodeFunctionData({ abi, functionName, args });
  assert.equal(await read(match, "campaign"), testId);
  assert.equal(await read(match, "sourceChain"), pilot ? 56n : 97n);
  assert.equal((await read(match, "sourceToken")).toLowerCase(), pilot ? token : credit.toLowerCase());
  if (pilot) {
    assert.equal(await read(match,"beneficiary"),draft.beneficiary);
    assert.equal(await read(match,"payout"),draft.beneficiary);
    assert.equal(await read(match,"goal"),target);
    assert.equal(await read(match,"bonus"),bonus);
  }
  await step("allowance", encode(usd.abi, "approve", match, bonus), credit);
  await step("sponsor", encode(abi, "fund"), match);
  console.log("tUSD", credit, "matching contract", match);
  if (pilot) {
    assert(await read(match,"opened") > 0n);
    Object.assign(manifest,{match,credit,payout:draft.beneficiary});
    save();
    if (!estimate) fs.writeFileSync(".local/pilot-97.json",JSON.stringify({...manifest,payee:draft.beneficiary},null,2));
    console.log("Pilot funded, no donation submitted",new Date(manifest.deadline*1000).toISOString());
  } else if (action !== "deploy") {
    const tx = await step(
      "testDonation",
      encode(usd.abi, "transfer", payee.address, target),
      credit,
    );
    const logs = tx.logs.filter(
      (l) => l.address.toLowerCase() === credit.toLowerCase(),
    );
    assert.equal(logs.length, 1);
    const event = decodeEventLog({
      abi: usd.abi,
      data: logs[0].data,
      topics: logs[0].topics,
    });
    assert.equal(event.eventName, "Transfer");
    assert.equal(event.args.value, target);
    assert.equal(event.args.to, payee.address);
    const message = {
      campaign: testId,
      sourceChain: 97n,
      token: credit,
      beneficiary: payee.address,
      amount: target,
      paymentId: paymentId(tx.transactionHash, logs[0].logIndex, 97n),
      settledAt: (await pub.getBlock({ blockNumber: tx.blockNumber }))
        .timestamp,
      expiry: BigInt(manifest.deadline),
    };
    const signature = await signer.signTypedData(typed(97, match, message));
    await step("release", encode(abi, "submit", message, signature), match);
    assert.equal(await read(match, "paid"), true);
    assert.equal(await read(match, "total"), target);
    assert.equal(
      await pub.readContract({
        abi: usd.abi,
        address: credit,
        functionName: "balanceOf",
        args: [payee.address],
      }),
      target + bonus,
    );
    await assert.rejects(
      pub.simulateContract({
        address: match,
        abi,
        functionName: "submit",
        args: [message, signature],
      }),
      /already credited/,
    );
    console.log(
      "PASS: 10 tUSD test transfer, 5 tUSD test match, replay rejected. No ZEC.",
    );
  }
  console.log(
    "Gas used",
    String(gas),
    "cost at sampled price",
    formatEther(gas * price),
    "tBNB",
  );
} finally {
  sandbox?.kill();
}

