import test from "node:test"
import assert from "node:assert/strict"
import {readRequest} from "../lib/request.mjs"
const stream=(...chunks)=>({body:new ReadableStream({start(c){for(const part of chunks)c.enqueue(Buffer.from(part));c.close()}})})
test("body limit counts bytes across chunks",async()=>{
 const payload='{"action":"summary"}'
 assert.equal((await readRequest(stream(payload," ".repeat(2048-payload.length)))).action,"summary")
 await assert.rejects(readRequest(stream(payload," ".repeat(2048))),/too large/)
 await assert.rejects(readRequest(stream('"',Buffer.from([255]),'"')))
 await assert.rejects(readRequest(stream("null{")))
})
