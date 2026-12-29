import bs58 from "bs58";
import {createHash} from "node:crypto";
function check(ok){if(!ok) throw Error("Review required")}
const sha = (b) => createHash("sha256").update(b).digest();
export function script(address) {
  check(typeof address === "string" && /^t[13][1-9A-HJ-NP-Za-km-z]{33}$/.test(address));
  const b = Buffer.from(bs58.decode(address));
  check(
    b.length === 26 &&
      sha(sha(b.subarray(0, 22)))
        .subarray(0, 4)
        .equals(b.subarray(22)),
  );
  const prefix = b.readUInt16BE();
  check(prefix === 0x1cb8 || prefix === 0x1cbd);
  const hash = b.subarray(2, 22).toString("hex");
  return Buffer.from(
    prefix === 0x1cb8 ? "76a914" + hash + "88ac" : "a914" + hash + "87",
    "hex",
  );
}
