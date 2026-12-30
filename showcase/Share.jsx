import { useState } from "react";
import { shareLink } from "./amount.mjs";
export function Share({ zats }) {
  const url = shareLink(zats);
  const [status, set] = useState("");
  const markdown =
    "[![Try the ShieldGrant ZEC demo](https://sidg2hp.github.io/ShieldGrant/badge.svg)](" +
    url +
    ")";
  async function copy(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      set(label + " copied");
    } catch {
      set("Select the text to copy manually");
    }
  }
  const [png, render] = useState("");
  async function generate() {
    try {
      const qr = await import("qrcode");
      render(
        await qr.default.toDataURL(url, {
          width: 480,
          margin: 4,
          errorCorrectionLevel: "M",
          color: { dark: "#132f29" },
        }),
      );
    } catch {
      set("QR unavailable. Use the link instead.");
    }
  }
  return (
    <details className="books">
      <summary>Share this demo amount</summary>
      <p className="small">
        Opens a fresh simulation. Only the amount travels with the link.
      </p>
      <input
        aria-label="Demo link"
        readOnly
        value={url}
        onFocus={(e) => e.target.select()}
      />
      <button className="link" onClick={() => copy(url, "Link")}>
        Copy link
      </button>{" "}
      <button className="link" onClick={() => copy(markdown, "Markdown")}>
        Copy README badge
      </button>
      <small role="status">{status}</small>
      <details>
        <summary>Preview GitHub badge</summary>
        <p>
          Paste this Markdown into a README. It opens the toolkit demo with your
          amount. It cannot collect money.
        </p>
        <a href={url}>
          <img
            src="./badge.svg"
            width="222"
            height="32"
            alt="Try the ShieldGrant ZEC demo"
          />
        </a>
        <input
          aria-label="Badge Markdown"
          readOnly
          value={markdown}
          onFocus={(e) => e.target.select()}
        />
      </details>
      <div className="posting">
        {png ? (
          <>
            <img
              src={png}
              alt="QR for the wallet-free demo"
              width="160"
              height="160"
            />
            <a download="shieldgrant-demo.png" href={png}>
              Save QR
            </a>
          </>
        ) : (
          <button className="link" onClick={generate}>
            Create QR
          </button>
        )}
      </div>
    </details>
  );
}
