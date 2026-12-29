export function decimal(zats) {
  return (zats / 1e8).toFixed(8).replace(/0+$/, "").replace(/\.$/, "");
}
export function remaining(goal, state, percent = 100) {
  const gap =
    goal * 125000 -
    (state?.entries || []).reduce((sum, row) => sum + row.zats, 0);
  return decimal(Math.max(1, Math.round((gap * percent) / 100)));
}
