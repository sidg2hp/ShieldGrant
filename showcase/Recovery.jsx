import { useState } from "react";
import { runRecovery, scenarios } from "./rehearse.mjs";
export function Recovery() {
  const [current, set] = useState(-1),
    [result, show] = useState("");
  const [busy, wait] = useState(false);
  async function run(i) {
    wait(true);
    show("Checking the synthetic payment…");
    set(i);
    try {
      const result = await runRecovery(i);
      const match = result?.origin;
      show(
        match
          ? "Recovered at block " +
              match.height +
              " with " +
              match.confirmations +
              " confirmations. The USDT log matched. The local contract paid " +
              result.payout +
              " tUSD once and rejected the duplicate receipt."
          : "Wait for another block. No receipt issued.",
      );
    } catch (e) {
      show(
        e.message === "Review required"
          ? "Review required. Two matching outputs make the deposit ambiguous."
          : e.message === "Zcash reorg"
            ? "Retry the scan. The deposit block changed."
            : "Scan unavailable.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <section className="paper rehearsal">
      <small>Offline exercise · Synthetic blocks</small>
      <h2>Where did the deposit go?</h2>
      <p>
        The provider left out the Zcash transaction ID. Run the worker’s scanner
        against a 150,000 zatoshi example. It checks a transparent output, not
        the donor’s identity. With three confirmations, the demo checks a
        synthetic BSC transfer, signs a receipt and tries to collect the same
        bonus twice. All steps run locally.
      </p>
      <div className="posting">
        {scenarios.map((label, i) => (
          <button
            key={label}
            disabled={busy}
            className="secondary"
            aria-pressed={i === current}
            onClick={() => run(i)}
          >
            {label}
          </button>
        ))}
      </div>
      {current >= 0 && (
        <div className="blocks">
          {["100", "101", "102", "103"].map((h, i) => (
            <div key={h}>
              <b>#{h}</b>
              <br />
              {
                [
                  "Start",
                  current === 2
                    ? "2 outputs"
                    : current === 3
                      ? "Reorg"
                      : "Deposit",
                  "2 conf.",
                  current === 0 ? "Pending" : "3 conf.",
                ][i]
              }
            </div>
          ))}
        </div>
      )}
      <p role="status">
        {result || "Choose a scenario to inspect the decision."}
      </p>
    </section>
  );
}
