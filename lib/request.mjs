export async function readRequest(req){
 const reader=req.body?.getReader()
 if(!reader)throw Error("Missing body")
 const bytes=new Uint8Array(2048)
 let length=0
 try{
  while(true){
   const {done,value}=await reader.read()
   if(done)break
   if(value.length+length>bytes.length){
    await reader.cancel()
    throw Error("Request too large")
   }
   bytes.set(value,length)
   length+=value.length
  }
 }finally{reader.releaseLock()}
 const input=JSON.parse(new TextDecoder("utf8",{fatal:true}).decode(bytes.subarray(0,length)))
 const {action,id}=input??{}
 const allowed=action==="summary"?["action"]:action==="quote"?["action","zec","refund"]:["action","id"]
 if(!["summary","quote","status","check","start","replay"].includes(action)||Object.keys(input).some(k=>!allowed.includes(k)))throw Error("Unknown action")
 if(allowed.includes("id")&&(typeof id!=="string"||!/^[0-9a-f]{48}$/.test(id)))throw Error("Invalid receipt")
 if(action==="quote"&&(typeof input.zec!=="string" || (input.refund!==undefined && typeof input.refund!=="string")))throw Error("Invalid quote")
 return input
}
