import {readFileSync,writeFileSync,existsSync} from "node:fs";
import {createInterface} from "node:readline/promises";
import {createHash} from "node:crypto";
import {verifyQuoteSignature} from "@defuse-protocol/one-click-sdk-typescript";
import {isAddress,zeroAddress,formatUnits} from "viem";
import assert from "node:assert/strict";
import {call,request,origin} from "../lib/route.mjs";
import {networkTime} from "../lib/network-time.mjs";
const path=".local/direct-order.json";
const p=JSON.parse(readFileSync(".local/pilot-97.json","utf8"));
const base="nep141:base-0x833589fcd6edb6e08f4c7c32d4f71b54bda02913.omft.near";
const digest=s=>createHash("sha256").update(s).digest("hex");
const expected=readFileSync(".local/noir-recipient.sha256","utf8").replace(/^\uFEFF/,"").trim();
const now=()=>networkTime("https://bsc-dataseed.bnbchain.org");
function validate(r,b){
 assert(verifyQuoteSignature(r),"Signature rejected");
 const a=r.quoteRequest,q=r.quote;
 for(const [k,v] of Object.entries(b)){
  if(k==="deadline") assert.equal(Date.parse(a[k]),Date.parse(v));
  else if(k==="refundTo") assert.equal(a[k].toLowerCase(),v.toLowerCase());
  else assert.equal(a[k],v,k);
 }
 assert(a.depositMode==="SIMPLE" && !a.appFees?.length && !a.customRecipientMsg && !a.virtualChainRecipient);
 assert(q.amountIn==="1800000" && BigInt(q.amountOut)>=BigInt(q.minAmountOut));
 assert(BigInt(q.minAmountOut)>=180000n,"Insufficient minimum ZEC for pilot buffer");
 if(!b.dry){
  assert(isAddress(q.depositAddress)&&q.depositAddress!==zeroAddress&&!q.depositMemo);
  assert(q.depositAddress.toLowerCase()!==p.beneficiary.toLowerCase());
  assert(Number.isFinite(Date.parse(q.deadline)),"Missing provider deadline");
 }
}
async function main(){
 const mode=process.argv[2];
 if(mode==="status"){
  assert(existsSync(path),"No local order yet");
  const r=JSON.parse(readFileSync(path));
  assert(verifyQuoteSignature(r));
  const s=await call("status?depositAddress="+encodeURIComponent(r.quote.depositAddress));
  assert(s.quoteResponse?.signature===r.signature);
  console.log("Order status",s.status,"Check wallet history before any further action.");
  return;
 }
 if(mode==="test"){
  const req={...request("1800000","0x"+'1'.repeat(40),"t1J2ZbJFHnawo1ow1fSMHuPfSXpcVsK3SnA",true),originAsset:base,destinationAsset:origin,deadline:new Date(await now()+1800000).toISOString()};
  const r=await call("quote",req);
  validate(r,req);
  assert(!r.quote.depositAddress);
  assert.throws(()=>validate(r,{...req,recipient:"invalid"}));
  console.log("Dry test passed. Minimum ZEC",formatUnits(BigInt(r.quote.minAmountOut),8));
  return;
 }
 assert.equal(mode,"quote");
 assert(!existsSync(path),"Existing quote saved. Check status first. Do not pay twice.");
 const rl=createInterface({input:process.stdin,output:process.stdout});
 let recipient;
 try{
  console.log("Quote only. 1Click will see both addresses. No transfer or wallet signing.");
  console.log("Base refund address",p.beneficiary);
  recipient=(await rl.question("Paste your PUBLIC Noir Legacy t1 receive address: ")).trim();
  assert(digest(recipient)===expected,"Does not match original Noir address");
  assert.equal(await rl.question("If eligible and the addresses match, type QUOTE to request a live quote: "),"QUOTE");
 }finally{rl.close()}
 const start=await now();
 assert(p.deadline*1000>start+3600000,"Campaign closing");
 const req={...request("1800000",p.beneficiary,recipient,false),originAsset:base,destinationAsset:origin,deadline:new Date(start+1800000).toISOString()};
 const r=await call("quote",req,start);
 validate(r,req);
 const q=r.quote;
 const expiry=Math.min(Date.parse(req.deadline),Date.parse(q.deadline),q.timeWhenInactive?Date.parse(q.timeWhenInactive):Infinity);
 console.log("Requested, provider, inactive deadlines",req.deadline,q.deadline,q.timeWhenInactive);
 const check=await now();
 assert(expiry>check+300000,"Not enough time left");
 writeFileSync(path,JSON.stringify(r,null,2),{flag:"wx",mode:0o600});
 console.log("Quote only. No money sent. Never send twice.");
 console.log("Receive in Noir",recipient,"minimum ZEC",formatUnits(BigInt(q.minAmountOut),8));
 console.log("Base refund",p.beneficiary,"Provider refund fee (raw units)",q.refundFee);
 console.log("Stop by",new Date(expiry-180000).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"}),"IST");
 console.log("Exact amount 1.80 native USDC on Base only. One-time deposit address:");
 console.log(q.depositAddress);
}
main().catch(e=>{console.error("STOP. Do not send funds.",e.message);process.exitCode=1});
