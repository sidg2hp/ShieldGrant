import assert from "node:assert/strict";
import { local } from "./local.mjs";
import { campaign, paymentId, typed } from "../lib/receipt.mjs";
import { token } from "../lib/route.mjs";
import { deploy, artifact } from "../lib/evm.mjs";
import { parseEther, keccak256, stringToHex } from "viem";
const { env, c, signer, stop } = await local();
try {
  const { address, beneficiary, credit, payout } = env;
  const now = (await c.pub.getBlock()).timestamp;
  const message = (id, amount = "5") => ({
    paymentId: paymentId(keccak256(stringToHex(id)), 0),
    campaign,
    amount: parseEther(amount),
    sourceChain: 56n,
    beneficiary,
    token,
    settledAt: now,
    expiry: now + 3600n,
  });
  const sign = (m, network = 31337) =>
    signer.signTypedData(typed(network, address, m));
  const submit = async (m, s) =>
    c.send({
      address,
      abi: c.abi,
      functionName: "submit",
      args: [m, s || (await sign(m))],
    });
  const balance = () =>
    c.pub.readContract({
      address: credit,
      abi: artifact("DemoCredit").abi,
      functionName: "balanceOf",
      args: [payout],
    });
  const a = message("a");
  await submit(a);
  assert.equal(await balance(), 0n);
  await assert.rejects(submit(a), /already credited/);
  const b = message("b");
  await assert.rejects(submit(b, await sign(b, 97)), /invalid signer/);
  await assert.rejects(
    submit({ ...b, amount: 7n }, await sign(b)),
    /invalid signer/,
  );
  await assert.rejects(submit({ ...b, expiry: now - 1n }), /expired/);
  await assert.rejects(submit({ ...b, sourceChain: 97n }), /wrong terms/);
  await assert.rejects(submit({ ...b, beneficiary: payout }), /wrong terms/);
  await assert.rejects(submit({ ...b, settledAt: now - 100n }), /time/);
  for(const patch of [{amount:0n},{campaign:keccak256(stringToHex("other"))},{token:credit},{paymentId:"0x"+"00".repeat(32)}]){
    await assert.rejects(submit({...b,...patch}),/wrong terms/)
  }
  assert.equal(await c.read(address,"total"),parseEther("5"))
  assert.equal(await c.read(address,"used",[b.paymentId]),false)
  await submit(b);
  assert.equal(await balance(), parseEther("5"));
  await submit(message("c"));
  assert.equal(await balance(), parseEther("5"));
  assert.equal(await c.read(address, "total"), parseEther("15"));
  const empty = await deploy(
    c,
    signer.address,
    beneficiary,
    payout,
    "1",
    "5",
    1000,
  );
  const parallel=await deploy(c,signer.address,beneficiary,payout,"10","5",1000)
  const foreign=message("parallel")
  foreign.settledAt=(await c.pub.getBlock()).timestamp
  const signature=await sign(foreign)
  await assert.rejects(c.send({address:parallel.address,abi:c.abi,functionName:"submit",args:[foreign,signature]}),/invalid signer/)
  const late={...message("late","10"),settledAt:BigInt(parallel.deadline),expiry:BigInt(parallel.deadline)+86400n}
  const relayLate=async m=>c.send({address:parallel.address,abi:c.abi,functionName:"submit",args:[m,await signer.signTypedData(typed(31337,parallel.address,m))]})
  await c.pub.request({method:"evm_increaseTime",params:[1100]})
  await c.pub.request({method:"evm_mine",params:[]})
  await assert.rejects(relayLate({...late,settledAt:late.settledAt+1n}),/time/)
  await relayLate(late)
  assert(await c.read(parallel.address,"paid"))
  const recover = () =>
    c.send({ address: empty.address, abi: c.abi, functionName: "recover" });
  await assert.rejects(recover(), /locked/);
  await c.pub.request({ method: "evm_increaseTime", params: [90000] });
  await c.pub.request({ method: "evm_mine", params: [] });
  const sponsorBalance=()=>c.pub.readContract({address:empty.credit,abi:artifact("DemoCredit").abi,functionName:"balanceOf",args:[c.wallet.account.address]})
  const before=await sponsorBalance()
  await recover()
  assert.equal(await sponsorBalance()-before,parseEther("5"))
  await assert.rejects(c.send({address:parallel.address,abi:c.abi,functionName:"recover"}),/locked/)
  await assert.rejects(relayLate({...late,expiry:late.expiry+999999n}),/expired/)
  await assert.rejects(recover(), /locked/);
  console.log(
    "PASS local EVM: funding, threshold, single payout, duplicates, signature/domain, terms, time bounds and sponsor recovery",
  );
} finally {
  stop();
}
