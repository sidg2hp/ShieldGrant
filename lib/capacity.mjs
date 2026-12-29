import { parseUnits } from "viem";
function units(value) {
  if (typeof value !== "string" || !/^\d{1,8}(\.\d{1,8})?$/.test(value))
    throw Error("Invalid ZEC estimate");
  return parseUnits(value, 8);
}
export async function capacity(w, job) {
  const account = await w.getAccounts();
  if (
    !job.refund ||
    !job.deposit ||
    account?.transparent !== job.refund ||
    !account.shielded?.startsWith("u1")
  )
    throw Error("Account changed. Request a fresh quote.");
  const primary = account.accounts.find(
    (x) =>
      x.addresses.transparent === job.refund &&
      x.addresses.shielded === account.shielded,
  );
  if (!primary) throw Error("Cannot identify the connected Noir account.");
  const balances = await w.getBalance(
    primary.id === "current" ? undefined : primary.id,
  );
  if (!balances.accounts.some((x) => x.id === primary.id && x.synced === true))
    throw Error("Wait for Noir to finish syncing, then retry.");
  const estimate = await w.getMaxTransfer({
    to: job.deposit,
    fundingSource: "shielded",
    feeTier: "standard",
  });
  if (units(estimate.maxAmount) < units(job.zec))
    throw Error("Shielded funds do not cover this amount plus fees.");
  units(estimate.fee);
  const now = await w.getAccounts();
  if (now?.transparent !== job.refund || now?.shielded !== account.shielded)
    throw Error("Account changed. Request a fresh quote.");
  return estimate.fee;
}
