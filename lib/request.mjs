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
 return JSON.parse(new TextDecoder("utf8",{fatal:true}).decode(bytes.subarray(0,length)))
}
