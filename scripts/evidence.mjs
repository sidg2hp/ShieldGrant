import { readFileSync, statSync } from "node:fs";
import { deepStrictEqual } from "node:assert/strict";
import { verify } from "../showcase/proof.mjs";
try {
  const file = process.argv[2];
  if (!file || statSync(file).size > 16384) throw Error();
  const input = JSON.parse(readFileSync(file, "utf8"));
  // No RPC endpoint, chain or contract address is supplied by the file.
  const live = await verify();
  deepStrictEqual(input, live);
  console.log(
    "PASS | BSC testnet block",
    live.block,
    "· both deployments, signed receipt and",
    live.bonus,
    "tUSD transfer. Mainnet payment is signer-attested.",
  );
} catch (e) {
  console.error(
    e.message?.startsWith("Public RPC")
      ? e.message
      : "Verification failed. Check the file, build and live testnet evidence.",
  );
  process.exitCode = 1;
}
