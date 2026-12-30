import { statement } from "./accounts.mjs";
export function Books({ state, download }) {
  return (
    <details className="books">
      <summary>Credit history ({state.entries.length})</summary>
      <p className="small">
        Simulated credits in this tab. Refresh clears the ledger.
      </p>
      {state.entries.map((row, i) => (
        <div key={row.id} className="posting">
          <div>
            <strong>
              #{i + 1} · +{row.amount} USDT
            </strong>
            <br />
            {row.running} USDT total
          </div>
          <button
            className="link"
            onClick={() =>
              download(row.receipt, "demo-credit-" + (i + 1) + ".json")
            }
          >
            Receipt {i + 1}
          </button>
        </div>
      ))}
      <button
        className="link"
        onClick={() => download(statement(state), "demo-statement.csv")}
      >
        Export CSV
      </button>
      <p className="small">
        Amounts only. Share sparingly as exact amounts may identify a payment.
      </p>
    </details>
  );
}

import { portfolio } from "./accounts.mjs";
export function Portfolio({ list, stats, download }) {
  const report = portfolio(list, stats);
  return (
    <section className="paper statement">
      <h2>Escrow statement</h2>
      <p className="small">
        This tab · {report.campaigns} funded campaigns · {report.credits}{" "}
        simulated credits
      </p>
      <div className="posting">
        <b>{report.simulatedUSDT} USDT credited</b>
        <span>{report.escrowTUSD} tUSD reserved</span>
        <span>{report.paidTUSD} tUSD paid</span>
      </div>
      <button
        className="link"
        onClick={() => download(report, "demo-sponsor-totals.json")}
      >
        Download totals
      </button>
    </section>
  );
}
