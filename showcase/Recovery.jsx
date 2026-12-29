import { useState } from "react";
import { rehearse, scenarios } from "./rehearse.mjs";
export function Recovery() {
  const [current, set] = useState(-1),
    [result, show] = useState("");
  async function run(i) {
    set(i);
    try {
      const match = await rehearse(i);
      show(
        match
          ? "Recovered at block " +
              match.height +
              " with " +
              match.confirmations +
              " confirmations. Next check the BSC transfer."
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
    }
  }
  return (
    <section className="paper rehearsal">
      <small>Offline exercise · Synthetic blocks</small>
      <h2>Where did the deposit go?</h2>
      <p>
        The provider left out the Zcash transaction ID. Run the worker’s scanner
        against a 150,000 zatoshi example. It checks a transparent output, not
        the donor’s identity.
      </p>
      <div className="posting">
        {scenarios.map((label, i) => (
          <button
            key={label}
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
