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
