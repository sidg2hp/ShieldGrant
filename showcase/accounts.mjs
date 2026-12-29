export function statement(state) {
  return (
    [
      "sequence,demo_zatoshis,simulated_usdt,cumulative_usdt,released_tusd",
      ...state.entries.map((r, i) =>
        [
          i + 1,
          r.zats,
          r.amount,
          r.running,
          i === state.entries.length - 1 ? state.payout : 0,
        ].join(","),
      ),
    ].join("\r\n") + "\r\n"
  );
}

export function portfolio(list, stats) {
  const rows = list
    .filter((x) => x.status === "open" && stats[x.id])
    .map((x) => stats[x.id]);
  const entries = rows.flatMap((x) => x.entries);
  return {
    scope: "Browser simulation",
    campaigns: rows.length,
    credits: entries.length,
    simulatedUSDT: entries.reduce((sum, x) => sum + x.zats, 0) / 125000,
    escrowTUSD: rows.reduce((sum, x) => sum + Number(x.escrow), 0),
    paidTUSD: rows.reduce((sum, x) => sum + Number(x.payout), 0),
  };
}
