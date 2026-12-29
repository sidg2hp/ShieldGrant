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
    </details>
  );
}
