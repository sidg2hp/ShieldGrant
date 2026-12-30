import { useState } from "react";
import { planRound } from "./rounds.mjs";
export { prepareRound } from "./rounds.mjs";
export function Round({ list, stats, launch, example }) {
  const templates = list.filter((x) => x.status === "open" && !x.round);
  const rounds = [...new Set(list.map((x) => x.round).filter(Boolean))];
  const [omit, set] = useState([]),
    [budget, cap] = useState("10");
  const selected = templates.filter((x) => !omit.includes(x.id));
  const sum = selected.reduce((a, x) => a + x.bonus, 0);
  const next = Math.max(0, ...rounds) + 1;
  const ready =
    selected.length >= 2 &&
    selected.length <= 10 &&
    Number.isSafeInteger(+budget) &&
    +budget >= sum &&
    +budget <= 10000;
  return (
    <details className="paper round">
      <summary>Run a multi-project round</summary>
      <p>
        Reuse approved terms with fresh balances. Each release gets its own
        simulated contract. Only the selected bonuses are reserved. Reloading
        resets all simulated balances.
      </p>
      {templates.length < 2 ? (
        <>
          <p>
            Create and approve a second campaign below, or add our sample
            documentation release with a 6 USDT goal and a 5 tUSD bonus.
          </p>
          <button className="secondary" onClick={example}>
            Approve sample guide
          </button>
        </>
      ) : (
        <>
          {templates.map((x) => (
            <label className="posting" key={x.id}>
              <span>
                <input
                  style={{ width: "auto" }}
                  type="checkbox"
                  checked={!omit.includes(x.id)}
                  onChange={(e) =>
                    set(
                      e.target.checked
                        ? omit.filter((id) => id !== x.id)
                        : [...omit, x.id],
                    )
                  }
                />{" "}
                {x.name}
              </span>
              <b>{x.bonus} tUSD</b>
            </label>
          ))}
          <label>
            Round budget in test credits
            <input
              type="number"
              min="1"
              max="10000"
              value={budget}
              onChange={(e) => cap(e.target.value)}
            />
          </label>
          <p role="status">
            {sum} tUSD requested ·{" "}
            {sum > +budget
              ? "Over budget by " + (sum - budget)
              : +budget - sum + " unallocated"}
          </p>
          <button
            className="primary fit"
            disabled={!ready}
            onClick={() => launch(planRound(selected, +budget, next))}
          >
            Fund round {next}
          </button>
          {!ready && (
            <p>
              Choose 2–10 projects and a whole budget covering their bonuses, up
              to 10,000.
            </p>
          )}
          {rounds.map((n) => (
            <p key={n}>
              Round {n} · {list.filter((x) => x.round === n).length} releases ·{" "}
              {list
                .filter((x) => x.round === n)
                .reduce((s, x) => s + x.bonus, 0)}{" "}
              tUSD approved ·{" "}
              {list.filter((x) => x.round === n && stats[x.id]?.paid).length}{" "}
              paid this session
            </p>
          ))}
        </>
      )}
    </details>
  );
}
