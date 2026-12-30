import { verify, checkArchive } from "../showcase/proof.mjs";
import { runRecovery } from "../showcase/rehearse.mjs";

const result = await runRecovery(1);
console.log("SYNTHETIC | Recovered after", result.origin.confirmations,
  "confirmations. Checked USDT log, paid", result.payout, "test credits, rejected replay.");
console.log("ARCHIVE | Signature matches saved digest and signer from BSC testnet block",
  await checkArchive(), "(no chain-state claim).");
if (process.env.REQUIRE_RPC === "1") {
  const proof = await verify();
  console.log("LIVE | Both testnet deployment inputs match compiled code and campaign terms.");
  console.log("LIVE | BSC testnet attestation for", proof.amount, "USDT and",
    proof.bonus, "tUSD payout verified at block", proof.block);
} else {
  console.log("Optional live BSC testnet check: set REQUIRE_RPC=1.");
}
