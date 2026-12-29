export function decimal(zats) {
  return (zats / 1e8).toFixed(8).replace(/0+$/, "").replace(/\.$/, "");
}
export function remaining(goal, state, percent = 100) {
  const gap =
    goal * 125000 -
    (state?.entries || []).reduce((sum, row) => sum + row.zats, 0);
  return decimal(Math.max(1, Math.round((gap * percent) / 100)));
}

export function shareLink(zats) {
  if (!Number.isSafeInteger(zats) || zats < 1 || zats > 125000000)
    throw Error("Invalid amount");
  return "https://sidg2hp.github.io/ShieldGrant/#demo=" + zats;
}
export function initialAmount(hash) {
  const n = /^#demo=([1-9][0-9]{0,8})$/.exec(hash)?.[1];
  return n && Number(n) <= 125000000 ? decimal(Number(n)) : "0.0125";
}
