import {writeFileSync} from "node:fs";
import {formatUnits} from "viem";
export function preview(time, incoming, outgoing) {
  const zec = raw => formatUnits(BigInt(raw),8);
  const usdt = raw => formatUnits(BigInt(raw),18);
  const reserve = zec(BigInt(incoming.minAmountOut)-150000n);
  const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'">
<title>ShieldGrant · Swap preview</title>
<style>
*{box-sizing:border-box}body{background:#082922;color:#effff7;font:17px/1.55 system-ui;margin:0 auto;max-width:760px;padding:5vw 18px}header{color:#a9e9c1;letter-spacing:.14em;font-size:13px;font-weight:700}h1{font-size:clamp(30px,6vw,46px);line-height:1.1;margin:22px 0 8px}section{background:#f0faf3;color:#123d32;border-radius:18px;padding:21px;margin:20px 0}h2{font-size:18px;margin:0}strong{display:block;font-size:26px;margin-top:6px}small{display:block;opacity:.85}hr{border:0;border-top:1px solid #b2cebf;margin:18px 0}input{width:100%;padding:10px;font:inherit;border:1px solid #799789;border-radius:8px;margin:6px 0 12px}output{font-weight:650;display:block}code{color:#bcf7c7}</style>
<header>SHIELDGRANT / NEAR INTENTS</header>
<h1>Swap preview</h1>
<small>Signed dry quotes · ${new Date(time).toUTCString()}</small>
<p>Read only. No wallet connection, deposit address or transaction. These independent prices can change.</p>
<section><h2>1 · Spend 1.80 USDC on Base</h2>
<strong>≈ ${zec(incoming.amountOut)} ZEC</strong>
<small>Quoted minimum ${zec(incoming.minAmountOut)} ZEC · Transparent Zcash</small>
<hr><h2>2 · Shield in Noir and send 0.0015 ZEC</h2>
<p>At the first minimum, up to <b>${reserve} ZEC</b> remains for both wallet fees. Stop if they exceed it.</p>
<hr><h2>3 · Receive USDT on BNB Smart Chain</h2>
<strong>≈ ${usdt(outgoing.amountOut)} USDT</strong>
<small>Quoted minimum ${usdt(outgoing.minAmountOut)} USDT · Goal 1 USDT</small></section>
<section><label for="fee">MetaMask network fee in USDC</label>
<input id="fee" type="number" min="0" step="any" placeholder="Enter the amount from your preview">
<output id="result" aria-live="polite"></output>
<small>Based on 4.995 USDC. Assumes stablecoin parity and excludes leftover ZEC, taxes and cash-out costs.</small></section>
<small>Refresh the snapshot by running <code>npm run preview</code> in ShieldGrant and reopening this file.</small>
<script>
const fee=document.querySelector('#fee'),result=document.querySelector('#result');
fee.oninput=()=>{const n=fee.valueAsNumber;
result.textContent=!Number.isFinite(n)||n<0?'Enter a nonnegative fee.':n>3.195?'Insufficient USDC.':
'Remaining on Base ≈ '+(3.195-n).toFixed(6)+' USDC. Estimated decrease in combined stablecoins ≈ $'+(1.8+n-${usdt(outgoing.amountOut)}).toFixed(4)+'.'};
</script></html>`;
  writeFileSync("Swap-preview.html",html);
}
