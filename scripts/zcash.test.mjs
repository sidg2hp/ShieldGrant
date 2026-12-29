import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import bs58 from "bs58";
import { scanDeposit } from "../lib/zcash.mjs";
const sha = (b) => createHash("sha256").update(b).digest();
const addr = (prefix) => {
  const data = Buffer.from(prefix + "11".repeat(20), "hex");
  return bs58.encode(Buffer.concat([data, sha(sha(data)).subarray(0, 4)]));
};
const params = {
  address: addr("1cb8"),
  amount: "150000",
  start: 5000,
  end: 6800,
};
const output = () => ({
  value: 150000,
  scriptPubKey: Buffer.from("76a914" + "11".repeat(20) + "88ac", "hex"),
});
const txid = Buffer.from(Array.from({ length: 32 }, (_, i) => i));
const hash = (n) => sha(String(n));
function chain(tip = 110, outputs = [output()], mined = 101) {
  const block = (height) => ({
    height,
    time: height * 50,
    hash: hash(height),
    prevHash: hash(height - 1),
    vtx: height === mined ? [{ txid, vout: outputs }] : [],
  });
  return {
    tip: async () => tip,
    block: async (h) => block(h),
    range: async (a, b) =>
      Array.from({ length: b - a + 1 }, (_, i) => block(a + i)),
  };
}
test("transparent scan recovers txid from script and exact amount on third confirmation", async () => {
  assert.equal(await scanDeposit(chain(102), params), null);
  const p = await scanDeposit(chain(103), params);
  assert.equal(p.confirmations, 3);
  assert.equal(p.hash, Buffer.from(txid).reverse().toString("hex"));
  assert.equal(p.height, 101);
  const t3 = {
    ...output(),
    scriptPubKey: Buffer.from("a914" + "11".repeat(20) + "87", "hex"),
  };
  assert.equal(
    (await scanDeposit(chain(110, [t3]), { ...params, address: addr("1cbd") }))
      .height,
    101,
  );
});
test("wrong address, absent and out-of-window payments stay pending", async () => {
  for (const c of [
    chain(110, []),
    chain(110, [{ ...output(), scriptPubKey: Buffer.alloc(25) }]),
    chain(110, [output()], 99),
    chain(150, [output()], 137),
  ])
    assert.equal(await scanDeposit(c, params), null);
});
test("duplicate or mismatched payment and invalid checksum fail closed", async () => {
  for (const c of [
    chain(110, [output(), output()]),
    chain(110, [{ ...output(), value: 149999 }]),
  ])
    await assert.rejects(scanDeposit(c, params), /Review required/);
  await assert.rejects(
    scanDeposit(chain(), {
      ...params,
      address: params.address.slice(0, -1) + "1",
    }),
    /Review required/,
  );
});
test("retry on index outage, truncated response, discontinuity or changed block", async () => {
  const c = chain();
  await assert.rejects(
    scanDeposit(
      {
        ...c,
        tip: async () => {
          throw Error("timeout");
        },
      },
      params,
    ),
    /timeout/,
  );
  await assert.rejects(
    scanDeposit({ ...c, range: async () => [] }, params),
    /Incomplete/,
  );
  await assert.rejects(
    scanDeposit(
      {
        ...c,
        range: async (a, b) => {
          const blocks = await c.range(a, b);
          blocks[1].prevHash = hash(0);
          return blocks;
        },
      },
      params,
    ),
    /Unstable/,
  );
  await assert.rejects(
    scanDeposit(
      { ...c, block: async (h) => ({ ...(await c.block(h)), hash: hash(-1) }) },
      params,
    ),
    /reorg/,
  );
});

import {script} from "../lib/transparent.mjs";
test("only checksummed mainnet t1 and t3 refund destinations qualify",()=>{
 for(const prefix of ["1cb8","1cbd"]) assert(script(addr(prefix)).length>0)
 for(const value of [addr("1d25"),null,[],params.address+" ", "t1"+"a".repeat(33)])assert.throws(()=>script(value),/Review required/)
})

test("invalid scan terms never contact the indexer",async()=>{
 for(const patch of [{amount:"0"},{amount:"1e5"},{start:0},{end:6801},{end:NaN}]){
  await assert.rejects(scanDeposit({}, {...params,...patch}),/Review required/)
 }
})

test("malformed indexer metadata cannot masquerade as absence",async()=>{
 for(const patch of [{time:"5000"},{hash:"0".repeat(32)}]){
  const c=chain()
  await assert.rejects(scanDeposit({...c,range:async(a,b)=>(await c.range(a,b)).map(x=>({...x,...patch}))},params),/Unstable/)
 }
})

test("both quote endpoints are inclusive",async()=>{
 for(const height of [100,136]){
  const found=await scanDeposit(chain(160,[output()],height),params)
  assert.equal(found.height,height)
 }
})

test("another matching transaction in a later block requires review",async()=>{
 const c=chain(180)
 const range=async(a,b)=>(await c.range(a,b)).map(x=>x.height===134?{...x,vtx:[{txid:hash(1),vout:[output()]}]}:x)
 await assert.rejects(scanDeposit({...c,range},params),/Review required/)
})
