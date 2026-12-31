# Development and integration checks

Run all commands from the repository root. For the short walkthrough, see the [README](../README.md).

## Reproduce the public app

Use Node 24.13+ and npm. Run npm ci, npm run site, then npm run site:test. The browser test uses Edge by default or CHROME_PATH pointing to a Chromium executable. Set REQUIRE_RPC=1 to require a successful live proof check. Set PITCH=1 for local pitch captures. The published video includes synthetic narration. The optional editing script requires FFmpeg and six private voice takes under .local/voice. The app build uses the included MP4.

Serve docs as static files, for example with python -m http.server 8080 --bind 127.0.0.1 --directory docs. The site uses EthereumJS, React, viem and opt-in read-only sponsor checks. It has no signing service, funded account or wallet connection. The demo signer is ephemeral and cannot authorize the deployed contract. The full wallet adapter, 1Click client, recovery worker and Anvil integration are in the separate application below.

Original project code follows the ISC license declared in package.json unless marked otherwise. The Solidity source carries its own MIT identifier. Third-party dependencies retain their licenses.

## Local demo

Use Node 24.13+ or 26 and npm. Windows x64 uses the Anvil binary pinned by npm. On other platforms install Foundry and put Anvil on PATH.

```sh
npm ci
npm test
npm run build
npm start
```

Open [the campaign](http://127.0.0.1:3100). No wallet, RPC credentials or monetary funds are needed. The server starts a fresh private Anvil instance on loopback. Restarting resets the chain and old receipt links stop working. Use npm run dev for development.

1. Select 0.005 ZEC and preview $4 in simulated USDT. Run the demo and return to the campaign.
2. Enter 0.0075 ZEC for $6. The $10 goal releases 5 tUSD on the local EVM. The demo price of 800 USDT/ZEC is a fixed fixture.
3. Test a duplicate receipt. The server simulates resubmission against the contract and checks its revert reason. Refresh the private link to see the persisted result.

The demo fabricates swap evidence only. Deployment, signatures, receipt checks, accounting and bonus transfers execute on Anvil. No public blockchain deployment is included in this walkthrough.

## Checks

- **npm run probe** sends two dry quotes with random placeholder addresses. It checks the token catalog, signed responses, positive minimum outputs and absence of deposit addresses. It never creates an executable quote. Quote availability and amounts change.
- **npm test** compiles Solidity and exercises funding, network and signer binding, expiry, wrong beneficiary, recovery, repeated and altered receipts, incomplete and ambiguous swaps, exact transfer logs and persisted state.
- **npm run browser** uses Playwright against a fresh running local demo. Set CHROME_PATH to a Chromium executable and PORT if needed. It submits a demo donation. The local screenshots go under .local.
- **node scripts/tour.mjs** records the two-donation demo on a fresh local chain. Requires Playwright's video support and FFmpeg. It refuses to proceed unless it sees Local demo and zero progress.

## Sponsor integration walkthrough

| Check | What runs | Boundary |
| --- | --- | --- |
| Settlement proof → Verify both estimates | [Basic and Advanced confidential dry quotes](NEAR.md) for native ZEC to BSC USDT | Recorded provider responses. Offline signature checks cover amounts. Confidential settlement remains untested. |
| Settlement proof → Check NEAR estimate | BSC mainnet block time and a signed NEAR Intents 1Click dry quote for 0.0015 native ZEC to USDT | Public route, fixed placeholders, no deposit. The browser contacts PublicNode and 1Click. The estimate never credits a campaign. |
| Settlement proof → Detect Noir | NoirZcashWalletAdapter discovers the extension locally | No wallet connection. A funded wallet is unnecessary. |
| Private checkout → Check shielded capacity | The [Noir adapter](https://www.npmjs.com/package/@rhea-finance/zcash-wallet-adapter) checks the primary account, sync status and shielded send-max estimate for the specific deposit | The fee is for send-max. Review the actual amount in Noir. The upgraded adapter was exercised with a synthetic provider. |
| Settlement proof → Where did the deposit go? | The worker's [output scanner](../lib/scan.mjs) processes synthetic blocks including duplicates and a reorg | Offline, no real hashes. The private worker separately checks the signed quote and BSC finality. |
| Sponsor desk → Escrow statement | Simulated credit totals, tUSD reserves and payouts read from the local EVM | Session only. Hide sponsor details before screen sharing. CSV omits identifiers but exact amounts can be correlated. |

Try a [four USDT simulation](https://sidg2hp.github.io/ShieldGrant/#demo=500000), then choose Finish to fund the remaining six. The QR shares a suggested demo amount only. Open Credit history to download individual signed receipts or a numeric statement. To exercise the live read-only checks, set REQUIRE_RPC=1 and run npm run site:test after npm run site.

Design precedents include Zapp's QR payments in the [Zypherpunk results](https://forum.zcashcommunity.com/t/zypherpunk-hackathon-winners/53985), and Pendrake Watch's discreet mode and ZEC-OS's explorer in the [ZecHub winners](https://forum.zcashcommunity.com/t/zechub-hackathon-3-0-is-live/55831/17). ShieldGrant uses original implementations for grant accounting and recovery.
