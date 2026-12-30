import { DatabaseSync } from "node:sqlite";
import { join } from "node:path";
import { formatEther } from "viem";
import { call } from "../lib/route.mjs";
import { inspect, validateQuote } from "../lib/verify.mjs";
import { recoverOrigin } from "../lib/zcash.mjs";
import { verify, hash, contract } from "../showcase/proof.mjs";

// Private presenter only. Never print order IDs, linked hashes, addresses or RPC errors.
async function review() {
  const db = new DatabaseSync(
    join(process.argv[2] || ".local", "97-" + contract + ".sqlite"),
    { readOnly: true },
  );
  let job;
  try {
    job = JSON.parse(
      db
        .prepare(
          "SELECT data FROM jobs WHERE json_extract(data,'$.relay')=? AND json_extract(data,'$.state')='Credited'",
        )
        .get(hash).data,
    );
  } finally {
    db.close();
  }
  const { quote } = job,
    req = quote.quoteRequest;
  validateQuote(quote, req, Date.parse(req.deadline) - 1800000);
  if (
    req.amount !== "150000" ||
    req.recipient.toLowerCase() !== job.message.beneficiary.toLowerCase()
  )
    throw Error();
  console.log("PASS signed pilot quote and stored recipient");
  const status = await call(
    "status?depositAddress=" + encodeURIComponent(quote.quote.depositAddress),
  );
  const sources = status.swapDetails?.originChainTxHashes ?? [];
  // Resolve the original deposit independently even if the provider later backfills the hash.
  const proof = await recoverOrigin(
    {
      ...status,
      swapDetails: { ...status.swapDetails, originChainTxHashes: [] },
    },
    quote,
    req.recipient,
  );
  if (
    !proof ||
    proof.hash !== job.originEvidence.hash ||
    proof.confirmations < 3 ||
    sources.some((x) => x.hash.toLowerCase() !== proof.hash)
  )
    throw Error();
  console.log(
    "PASS Zcash compact blocks, exact 0.0015 ZEC output and confirmation threshold",
  );
  const main = await inspect(
    status,
    quote,
    "https://bsc-dataseed.bnbchain.org",
    proof,
  );
  if (
    typeof main === "string" ||
    main.hash !== job.tx ||
    main.paymentId !== job.message.paymentId ||
    String(main.amount) !== job.message.amount
  )
    throw Error();
  console.log("PASS finalized BSC USDT log and payment ID");
  const test = await verify();
  if (
    test.paymentId !== main.paymentId ||
    test.amount !== formatEther(main.amount) ||
    test.bonus !== "5"
  )
    throw Error();
  console.log(
    "PASS same payment ID and amount in the signed testnet receipt, 5 tUSD paid",
  );
}
review().catch(() => {
  console.error(
    "Review incomplete. Check private records and provider availability. Do not resend funds.",
  );
  process.exitCode = 1;
});
