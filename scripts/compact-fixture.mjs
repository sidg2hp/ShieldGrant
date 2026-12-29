import { createHash } from "node:crypto";
import bs58 from "bs58";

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

export {addr,params,chain,output,hash,txid}

export function recoveringChain(){
 let stage=0
 return ()=>{
   stage++
   if(stage===1)return {...chain(),tip:async()=>{throw Error("Indexer offline")}}
   if(stage===2)return chain(102)
   return chain(103)
 }
}
