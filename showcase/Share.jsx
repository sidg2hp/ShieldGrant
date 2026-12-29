import { useState } from "react";
import { shareLink } from "./amount.mjs";
export function Share({ zats }) {
  const url = shareLink(zats);
  const [status, set] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      set("Copied");
    } catch {
      set("Select the link above to copy");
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
      <button className="link" onClick={copy}>
        Copy link
      </button>{" "}
      <small role="status">{status}</small>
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
