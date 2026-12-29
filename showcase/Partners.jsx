import { useState } from "react";
import { NoirZcashWalletAdapter } from "@rhea-finance/zcash-wallet-adapter/noir-wallet";
import recorded from "./estimates.json" with { type: "json" };
import { preview, inspectPreview } from "./market.mjs";
function Compare() {
  const [rows, setRows] = useState(null);
  function verify() {
    try {
      setRows(
        ["basic", "advanced"].map((mode) => ({
          mode,
          ...inspectPreview(recorded[mode], recorded.time, mode),
        })),
      );
    } catch {
      setRows(false);
    }
  }
  return (
    <div className="paper rehearsal">
      <small>NEAR Confidential Intents · Recorded estimates</small>
      <h2>Check the two confidential routes</h2>
      <p>
        We requested Basic and Advanced quotes for 0.0015 ZEC to BSC USDT using
        placeholder addresses. Verify both locally, even offline.
      </p>
      <button className="secondary" onClick={verify}>
        Verify both estimates
      </button>
      <div role="status">
        {rows === false
          ? "Signature or route mismatch."
          : rows && (
              <>
                <p>
                  <b>Both amount signatures verified</b> ·{" "}
                  {new Date(recorded.time).toUTCString()}
                </p>
                {rows.map((r) => (
                  <div className="posting" key={r.mode}>
                    <b>{r.mode === "basic" ? "Basic" : "Advanced"}</b>
                    <span>{r.net} USDT estimated</span>
                    <span>{r.minimum} minimum</span>
                  </div>
                ))}
                <p className="small">
                  The SDK verifies the quoted amounts. We checked the returned
                  mode separately because the signature omits it. These
                  estimates created no deposit and prove no settlement. The
                  original pilot used public routing.
                </p>
              </>
            )}
      </div>
    </div>
  );
}
export function Partners() {
  const [quote, set] = useState(null),
    [wallet, report] = useState("");
  async function check() {
    set("loading");
    try {
      set(await preview());
    } catch {
      set("Unable to verify a fresh estimate. Try again later.");
    }
  }
  async function detect() {
    report("Looking for Noir…");
    try {
      report(
        (await new NoirZcashWalletAdapter({ detectionTimeout: 1500 }).detect())
          ? "Noir detected. No account access requested."
          : "Noir unavailable here. The simulation still works.",
      );
    } catch {
      report("Unable to detect Noir here.");
    }
  }
  return (
    <>
      <Compare />
      <section className="paper rehearsal">
        <small>Live tools · No payment</small>
        <h2>Would the same donation cover $1 today?</h2>
        <p>
          Compare 0.0015 native ZEC with the pilot goal. This contacts BSC
          PublicNode and NEAR Intents with placeholder addresses. The public
          quote excludes Noir network fees.
        </p>
        <button
          className="secondary"
          onClick={check}
          disabled={quote === "loading"}
        >
          {quote === "loading" ? "Checking route…" : "Check NEAR estimate"}
        </button>
        <div role="status">
          {typeof quote === "object" && quote ? (
            <>
              <p>
                <strong>1Click signature verified</strong> · {quote.at}
              </p>
              <div className="posting">
                <b>{quote.net} USDT expected</b>
                <span>{quote.minimum} USDT minimum</span>
              </div>
              <p>
                {quote.covers
                  ? "Minimum covers the pilot goal."
                  : "Minimum falls short of the pilot goal."}{" "}
                Estimate only. No deposit created.
              </p>
            </>
          ) : quote === "loading" ? null : (
            quote
          )}
        </div>
        <details>
          <summary>Check Noir Wallet availability</summary>
          <p>
            Check this browser for the Zcash adapter without connecting a wallet
            or reading balances.
          </p>
          <button className="link" onClick={detect}>
            Detect Noir
          </button>
          <p role="status">{wallet}</p>
        </details>
      </section>
    </>
  );
}
