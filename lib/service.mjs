import {script} from "./transparent.mjs";
import { mkdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import {
  formatEther,
  parseUnits,
  isAddress,
  keccak256,
  stringToHex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { client } from "./evm.mjs";
import { campaign, paymentId, typed } from "./receipt.mjs";
import { call, request, token, routeMode } from "./route.mjs";
import { inspect, validateQuote } from "./verify.mjs";
import { networkTime } from "./network-time.mjs";

const serialize = (o) =>
  JSON.stringify(o, (_, v) => (typeof v === "bigint" ? v.toString() : v));
const lower = (x) => x.toLowerCase();
export function service(worker = false, recoverOrigin) {
  const e = process.env,
    live = e.SG_MODE === "live";
  const mode=live?routeMode(e.SG_CONFIDENTIALITY,e.ONECLICK_JWT):"public";
  const cfg = live
    ? {
        chainId: 97,
        rpc: e.TESTNET_RPC,
        relay: e.RELAY_TEST_KEY,
        sign: e.VERIFIER_TEST_KEY,
        address: e.MATCH_ADDRESS,
        beneficiary: e.BENEFICIARY,
      }
    : JSON.parse(e.SG_LOCAL || "{}");
  const { chainId, rpc, relay, sign, address, beneficiary } = cfg;
  if (
    !isAddress(address) ||
    !isAddress(beneficiary) ||
    !rpc ||
    chainId !== (live ? 97 : 31337) ||
    (live && !e.MAINNET_RPC)
  )
    throw Error("Missing configuration");
  const readOnly = live && !worker;
  const c = client(rpc, chainId, readOnly ? undefined : relay),
    signer = readOnly
      ? { address: e.VERIFIER_ADDRESS }
      : privateKeyToAccount(sign);
  if (
    live &&
    (!isAddress(e.VERIFIER_ADDRESS) ||
      lower(signer.address) !== lower(e.VERIFIER_ADDRESS))
  )
    throw Error("Verifier configuration");
  if (
    live &&
    worker &&
    lower(c.wallet.account.address) === lower(signer.address)
  )
    throw Error("Use a separate relayer");
  const read = (f, args) => c.read(address, f, args);
  mkdirSync(".local", { recursive: true });
  const db = new DatabaseSync(
    ".local/" + chainId + "-" + lower(address) + ".sqlite",
  );
  db.exec(
    "PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,data TEXT NOT NULL, pid TEXT UNIQUE)",
  );
  const get = (id) => {
    const row = db.prepare("SELECT data FROM jobs WHERE id=?").get(id);
    if (!row) throw Error("Unknown receipt");
    return JSON.parse(row.data);
  };
  const save = (j) =>
    db
      .prepare(
        "INSERT INTO jobs VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,pid=excluded.pid",
      )
      .run(j.id, serialize(j), j.message?.paymentId || null);
  const summary = async () => {
    if ((await c.pub.getChainId()) !== chainId) throw Error("Network mismatch");
    const [
      goal,
      bonus,
      total,
      paid,
      deadline,
      opened,
      owner,
      key,
      asset,
      code,sourceChain,
    ] = await Promise.all(
      [
        "goal",
        "bonus",
        "total",
        "paid",
        "deadline",
        "opened",
        "beneficiary",
        "signer",
        "sourceToken",
        "campaign","sourceChain",
      ].map((f) => read(f)),
    );
    if (
      !opened ||
      lower(owner) !== lower(beneficiary) ||
      lower(key) !== lower(signer.address) ||
      lower(asset) !== token ||
      sourceChain!==56n || code !== campaign
    )
      throw Error("Terms mismatch");
    return {
      live,
      mode,
      pilot: live && (e.SG_PILOT === "1" || goal === parseUnits("1", 18)),
      goal: formatEther(goal),
      bonus: formatEther(bonus),
      total: formatEther(total),
      paid,
      deadline: Number(deadline),
      address,
      beneficiary,
      chainId,
    };
  };
  const view = (j) => ({
    id: j.id,
    mode:j.quote?.quoteRequest.confidentiality??"public",
    state: j.state,
    reason:j.reason,
    zec: j.zec,
    net: j.net,
    minimum: j.minimum,
    deposit: j.quote?.quote.depositAddress,
    expiry: j.expiry,
    tx: j.tx,
    relay: j.relay,
    refund: j.quote?.quoteRequest.refundTo,
    withdrawFee: j.withdrawFee,
    refundFee: j.refundFee,
    proof: j.message?.paymentId,
  });
  async function quote(zec, refund) {
    const terms = await summary();
    const now = live ? await networkTime(e.MAINNET_RPC) : Date.now();
    if (terms.paid || terms.deadline * 1000 < now + 1800000)
      throw Error("Closed");
    if (
      typeof zec !== "string" ||
      !/^\d{1,4}(\.\d{1,8})?$/.test(zec) ||
      parseUnits(zec, 8) <= 0n
    )
      throw Error("Amount");
    const j = {
      id: randomBytes(24).toString("hex"),
      zec,
      state: "Quoted",
      expiry: Date.now() + 1800000,
    };
    if (live) {
      if (terms.pilot && parseUnits(zec, 8) !== 150000n)
        throw Error("Pilot limits");
      script(refund);
      const req = request(
        String(parseUnits(zec, 8)),
        refund,
        beneficiary,
        false,
      );
      req.confidentiality=mode;
      req.deadline = new Date(now + 1800000).toISOString();
      const response = await call("quote", req, now);
      const q = validateQuote(response, req, now);
      if (
        terms.pilot &&
        (req.amount !== "150000" ||
          BigInt(q.minAmountOut) < parseUnits(terms.goal, 18))
      )
        throw Error("Pilot limits");
      Object.assign(j, {
        quote: response,
        net: formatEther(BigInt(q.amountOut)),
        minimum: formatEther(BigInt(q.minAmountOut)),
        expiry: Date.parse(q.deadline),
        withdrawFee: q.withdrawFee,
        refundFee: q.refundFee,
      });
    } else j.net = j.minimum = formatEther(parseUnits(zec, 18) * 800n);
    save(j);
    return view(j);
  }
  async function processJob(id) {
    if (readOnly) throw Error("Worker only");
    const j = get(id);
    if (!["Pending", "Verified"].includes(j.state)) return view(j);
    if (!j.message) {
      let evidence;
      try {
        if (live) {
          const status = await call(
            "status?depositAddress=" +
              encodeURIComponent(j.quote.quote.depositAddress),
          );
          let proof;
          if (
            status.status === "SUCCESS" &&
            !status.swapDetails?.originChainTxHashes?.length
          ) {
            if (!recoverOrigin) throw Error("Zcash resolver unavailable");
            proof = await recoverOrigin(status, j.quote, beneficiary);
            if (!proof) return view(j);
          }
          evidence = await inspect(status, j.quote, e.MAINNET_RPC, proof);
          if (proof && typeof evidence !== "string") j.originEvidence = proof;
        } else
          evidence = {
            amount: parseUnits(j.net, 18),
            paymentId: paymentId(keccak256(stringToHex(id)), 0),
            settledAt: (await c.pub.getBlock()).timestamp,
          };
      } catch (err) {
        if (err.message !== "Review required") throw err;
        evidence = "Review";
      }
      if (typeof evidence === "string") {
        j.state = evidence;
        if(evidence==="Review") j.reason="Incomplete or conflicting settlement evidence"
        save(j);
        return view(j);
      }
      const { amount, paymentId: pid, settledAt, hash } = evidence;
      if (
        settledAt < (await read("opened")) ||
        settledAt > (await read("deadline"))
      ) {
        j.state = "Review";
        j.reason="Outside campaign window"
        save(j);
        return view(j);
      }
      const existing=db.prepare("SELECT id FROM jobs WHERE pid=?").get(pid)
      if(existing && existing.id!==j.id){
        j.state="Review"
        j.reason="Transfer already linked"
        save(j)
        return view(j)
      }
      j.net = formatEther(amount);
      j.tx = hash;
      j.message = {
        campaign,
        sourceChain: 56n,
        token,
        beneficiary,
        amount,
        paymentId: pid,
        settledAt,
        expiry: (await read("deadline")) + 86400n,
      };
      j.sig = await signer.signTypedData(typed(chainId, address, j.message));
      j.state = "Verified";
      save(j);
    }
    if (!(await read("used", [j.message.paymentId]))) {
      if((await c.pub.getBlock()).timestamp > BigInt(j.message.expiry)){
        j.state="Review"
        j.reason="Relay window expired"
        save(j)
        return view(j)
      }
      if(j.relay){
        const receipt=await c.pub.getTransactionReceipt({hash:j.relay})
        if(receipt.status==="reverted"){
          j.reason="Relay reverted"
          j.state="Review"
          save(j)
          return view(j)
        }
        // A lagging RPC can show the receipt before the contract state.
        if(!await read("used",[j.message.paymentId])) return view(j)
      }else{
      const r = await c.send({
        address,
        abi: c.abi,
        functionName: "submit",
        args: [j.message, j.sig],
      },hash=>{j.relay=hash;save(j)});
      j.relay = r.transactionHash;
      }
    }
    j.state = "Credited";
    save(j);
    return view(j);
  }
  let queue = Promise.resolve();
  function tick(id) {
    const task = queue.then(() => processJob(id));
    queue = task.catch(() => {});
    return task;
  }
  async function handle({ action, id, zec, refund }) {
    if (action === "summary") return summary();
    if (action === "quote") return quote(zec, refund);
    const j = get(id);
    if (live && action === "check") {
      const [now, terms] = await Promise.all([
        networkTime(e.MAINNET_RPC),
        summary(),
      ]);
      if (
        (j.quote?.quoteRequest.confidentiality??"public")!==mode ||
        !["Quoted", "Pending"].includes(j.state) ||
        terms.paid ||
        j.expiry <= now + 120000 ||
        terms.deadline * 1000 < j.expiry
      )
        throw Error("Closed");
      return { valid: true };
    }
    if (!live && action === "start" && j.state === "Quoted") {
      if (j.expiry <= Date.now()) throw Error("Expired");
      j.state = "Pending";
      save(j);
    }
    if (action === "replay" && !live && j.state === "Credited") {
      try {
        await c.pub.simulateContract({
          address,
          abi: c.abi,
          functionName: "submit",
          args: [j.message, j.sig],
        });
      } catch (error) {
        if (String(error).includes("already credited"))
          return { rejected: true };
        throw error;
      }
      throw Error("Unexpected acceptance");
    }
    if(!live && action==="status" && j.state==="Quoted") return view(j)
    if (action === "status" || action === "start")
      return live
        ? { ...view(j), state: j.state === "Quoted" ? "Pending" : j.state }
        : tick(id);
    throw Error("Invalid action");
  }
  async function work() {
    const jobs = db
      .prepare(
        "SELECT id FROM jobs WHERE json_extract(data,'$.state') IN ('Pending','Verified','Quoted') ORDER BY CASE json_extract(data,'$.state') WHEN 'Verified' THEN 0 ELSE 1 END, rowid",
      )
      .all();
    if (!jobs.length) return;
    await summary();
    const now = live
      ? Number((await c.pub.getBlock()).timestamp) * 1000
      : Date.now();
    for (const { id } of jobs) {
      try {
        const j = get(id);
        if (j.state === "Quoted") {
          if (j.expiry + 86400000 < now) {
            j.state = "Review";
            j.reason="Deposit confirmation timed out"
            save(j);
            continue;
          }
          // Only live deposits can arrive without a start request (wallet tab closed).
          // A local preview is not consent to run a synthetic payment.
          if (!live) continue;
          j.state = "Pending";
          save(j);
        }
        if (j.expiry + 86400000 < now && j.state === "Pending") {
          j.state = "Review";
          j.reason="Deposit confirmation timed out"
          save(j);
          continue;
        }
        await tick(id);
      } catch {
        console.warn("Settlement retry pending");
      }
    }
  }
  function counts(){
    return Object.fromEntries(db.prepare("SELECT json_extract(data,'$.state') AS state,COUNT(*) AS n FROM jobs GROUP BY state").all().map(({state,n})=>[state,n]))
  }
  return { handle, work, counts, close:()=>db.close() };
}
