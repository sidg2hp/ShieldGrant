import { useState } from "react";
import { NoirZcashWalletAdapter } from "@rhea-finance/zcash-wallet-adapter/noir-wallet";
import { preview } from "./market.mjs";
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
    <section className="paper rehearsal">
      <small>Live tools · No payment</small>
      <h2>Would the same donation cover $1 today?</h2>
      <p>
        Compare 0.0015 native ZEC with the pilot goal. This contacts BSC
        PublicNode and NEAR Intents with placeholder addresses. The public quote
        excludes Noir network fees.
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
  );
}
