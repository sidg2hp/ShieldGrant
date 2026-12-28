import { client, deploy } from "../lib/evm.mjs";
import { isAddress, zeroAddress } from "viem";
const e = process.env;
if (
  e.SG_DEPLOY !== "testnet" ||
  !e.TESTNET_RPC ||
  ![e.VERIFIER_ADDRESS, e.BENEFICIARY, e.TEST_RECIPIENT].every(
    (a) => isAddress(a) && a !== zeroAddress,
  )
)
  throw Error("Set testnet deployment parameters first.");
const c = client(e.TESTNET_RPC, 97, e.SPONSOR_TEST_KEY);
const out = await deploy(
  c,
  e.VERIFIER_ADDRESS,
  e.BENEFICIARY,
  e.TEST_RECIPIENT,
  e.GOAL_USDT,
  e.TEST_BONUS,
  Number(e.DURATION_SECONDS || 604800),
);
console.log("Testnet sponsor funded", out);
