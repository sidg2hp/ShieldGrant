import { parseEventLogs, erc20Abi } from "viem";
import { token } from "./route.mjs";
import { paymentId } from "./receipt.mjs";
const same = (a, b) =>
  typeof a === "string" &&
  typeof b === "string" &&
  a.toLowerCase() === b.toLowerCase();
const check = (condition) => {
  if (!condition) throw Error("Review required");
};
export function transfer(receipt, expected, recipient) {
  check(
    receipt.status === "success" &&
      same(receipt.transactionHash, expected.hash),
  );
  const logs = parseEventLogs({
    abi: erc20Abi,
    eventName: "Transfer",
    logs: receipt.logs,
  }).filter((l) => same(l.address, token) && same(l.args.to, recipient));
  check(
    logs.length === 1 &&
      logs[0].args.value === expected.amount &&
      !logs[0].removed &&
      (!logs[0].transactionHash ||
        same(logs[0].transactionHash, expected.hash)) &&
      (!logs[0].blockHash || same(logs[0].blockHash, receipt.blockHash)) &&
      Number.isSafeInteger(logs[0].logIndex) &&
      logs[0].logIndex >= 0,
  );
  return paymentId(expected.hash, logs[0].logIndex);
}
