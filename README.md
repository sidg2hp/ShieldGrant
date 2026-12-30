# ShieldGrant

[![Try the ShieldGrant ZEC demo](https://sidg2hp.github.io/ShieldGrant/badge.svg)](https://sidg2hp.github.io/ShieldGrant/#demo=500000)

Choose an amount and open **Share this demo amount → Copy README badge** to invite reviewers to a wallet-free simulation. Only the amount travels in the link.

**Give from shielded ZEC. Receive USDT on BNB Smart Chain. Unlock a sponsor bonus once.**

[Try the demo](https://sidg2hp.github.io/ShieldGrant/) · [Watch the narrated pitch](https://sidg2hp.github.io/ShieldGrant/pitch.mp4) · [Inspect the match transaction](https://testnet.bscscan.com/tx/0x50dd98524df48202dd690eefacd1e5065edcbf22b346c40c45f8c9c2130f117a) · [Validation](VALIDATION.md)

An open-source maintainer can accept a stable asset without managing a Zcash wallet. A donor can pay from a shielded balance without publishing a source address in the sponsor contract. A sponsor can commit a bonus before fundraising and audit each credit afterward.

### Try a sponsor round

Open [Sponsor desk](https://sidg2hp.github.io/ShieldGrant/#desk) → Run a multi-project round → Approve sample guide. Lower the budget to 9 to see the cap, then restore 10 and fund the round. Open a Round 1 campaign and fill its goal. The other bonus stays reserved. Round 2 reuses terms with fresh contract instances. This is a browser simulation with a per-round budget and separate local escrows. Reloading clears their balances.

### Check a downloaded receipt

Open [Settlement proof](https://sidg2hp.github.io/ShieldGrant/#proof) → Verify on BSC → Download evidence. In a separate checkout after `npm ci`, run `npm run evidence -- "path/to/shieldgrant-pilot.json"`. The checker uses the repository’s pinned transaction and testnet endpoints, reconstructs the evidence and compares every field. Internet access is required. This verifies the BSC testnet payout and attestation. The original mainnet transfers are private review material.

[Leave public demo feedback](https://github.com/sidg2hp/ShieldGrant/issues/new?template=review.md). Please omit all payment identifiers.

![ShieldGrant campaign demo](docs/campaign.jpg)

## Check the hardest case first

Open [Settlement proof](https://sidg2hp.github.io/ShieldGrant/#proof). Under **Where did the deposit go?**, compare **Two confirmations** with **Third confirmation**. The second path checks a synthetic USDT transfer, signs a receipt, runs the Solidity payout locally and resubmits the receipt. One payout survives. Try **Duplicate output** and **Changed block** to see why an uncertain deposit gets no automatic credit.

| Evidence | What it establishes |
| --- | --- |
| **Verify on BSC** | A finalized testnet transaction, the exact signed amount, used payment ID and one 5 tUSD transfer. The signer attests to the mainnet payment. |
| **Check saved signature offline** | After the page loads, checks the saved digest against the recorded signer. No independent confirmation of chain state. |
| **Private pilot review** | The presenter can independently rescan Zcash blocks and check the finalized USDT transfer against the public payment ID. Mainnet identifiers are deliberately excluded from the demo. |

For a fresh checkout, use Node 24.13+ and run `npm ci` then `npm run judge`. This runs the recovery, receipt and campaign checks without a wallet, private database, Anvil, browser or API key. Set `REQUIRE_RPC=1` to also query BSC testnet. No transactions are submitted. See [verification notes](VALIDATION.md).

## Judge walkthrough

1. Open the demo. Choose **Full goal** and preview the donation, then run it. For a two-step demo, start with the default 0.005 ZEC and choose **Finish** after the first credit. The browser deploys both Solidity contracts, funds escrow, signs a synthetic EIP-712 receipt and checks the recipient balance.
2. Try the duplicate. The contract reverts. Save the receipt and check it again in the same dialog. Change its amount to test rejection.
3. In Sponsor desk, submit a proposal and approve its terms. Choose two smaller payments to see the threshold in action. Proposals stay in local storage. Refreshing resets the EVM. The featured [ShieldGrant v1.1 toolkit](RECOVERY.md) belongs to this repository. All funding on this site is simulated.
4. Open [Settlement proof](https://sidg2hp.github.io/ShieldGrant/#proof) and click Verify on BSC. This makes read-only requests to public RPC providers. It compares both deployment inputs with the compiled builds and all nine grant settings. It checks the finalized testnet transaction, signer, campaign, consumed payment ID and token transfer.

5. For a private review, expand Compare a transfer privately after verification. Disconnect from the network and enter the BSC mainnet transaction hash. The browser recomputes the payment ID for chain 56 and log indices 0 through 4095. A match links the supplied hash and log index to the signed receipt. Check the actual USDT transfer separately on BSC. Only use a trusted copy of the app.

## Sponsor integration walkthrough

| Check | What runs | Boundary |
| --- | --- | --- |
| Settlement proof → Verify both estimates | [Basic and Advanced confidential dry quotes](NEAR.md) for native ZEC to BSC USDT | Recorded provider responses. Offline signature checks cover amounts. Confidential settlement remains untested. |
| Settlement proof → Check NEAR estimate | BSC mainnet block time and a signed NEAR Intents 1Click dry quote for 0.0015 native ZEC to USDT | Public route, fixed placeholders, no deposit. The browser contacts PublicNode and 1Click. The estimate never credits a campaign. |
| Settlement proof → Detect Noir | NoirZcashWalletAdapter discovers the extension locally | No wallet connection. A funded wallet is unnecessary. |
| Private checkout → Check shielded capacity | The [Noir adapter](https://www.npmjs.com/package/@rhea-finance/zcash-wallet-adapter) checks the primary account, sync status and shielded send-max estimate for the specific deposit | The fee is for send-max. Review the actual amount in Noir. The upgraded adapter was exercised with a synthetic provider. |
| Settlement proof → Where did the deposit go? | The worker's [output scanner](lib/scan.mjs) processes synthetic blocks including duplicates and a reorg | Offline, no real hashes. The private worker separately checks the signed quote and BSC finality. |
| Sponsor desk → Escrow statement | Simulated credit totals, tUSD reserves and payouts read from the local EVM | Session only. Hide sponsor details before screen sharing. CSV omits identifiers but exact amounts can be correlated. |

Try a [four USDT simulation](https://sidg2hp.github.io/ShieldGrant/#demo=500000), then choose Finish to fund the remaining six. The QR shares a suggested demo amount only. Open Credit history to download individual signed receipts or a numeric statement. To exercise the live read-only checks, set REQUIRE_RPC=1 and run npm run site:test after npm run site.

Design precedents include Zapp's QR payments in the [Zypherpunk results](https://forum.zcashcommunity.com/t/zypherpunk-hackathon-winners/53985), and Pendrake Watch's discreet mode and ZEC-OS's explorer in the [ZecHub winners](https://forum.zcashcommunity.com/t/zechub-hackathon-3-0-is-live/55831/17). ShieldGrant uses original implementations for grant accounting and recovery.

**Pilot result.** A self-directed payment of 0.0015 native ZEC via Noir Wallet and NEAR Intents delivered 1.166632849743495003 USDT on BSC mainnet. A trusted verifier attested the payment and the [matching contract](https://testnet.bscscan.com/address/0x3bbd75728cb315ab3a33082541fd0eca13c40367) released 5 test credits on chain 97. The original missing source hash required human assistance. The upgraded worker recovered it automatically in a local replay. The public check proves the testnet match. The linked mainnet records remain private.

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

## Network boundaries

| Environment | Donation | Bonus |
| --- | --- | --- |
| Local | Synthetic receipt at fixed rate | Local ERC-20 on chain 31337 |
| Self-directed pilot | Native ZEC via 1Click to USDT on BSC 56 | DemoCredit on BSC testnet 97 |

[NoirWallet](https://docs.zknoir.com/noir-sdk-integration/) is requested only after user interaction in live mode. A [1Click exact-input quote](https://docs.near-intents.org/api-reference/oneclick/request-a-swap-quote) specifies the campaign recipient and a transparent ZEC refund address controlled by the connected wallet. The site checks the [provider signature](https://docs.near-intents.org/integration/distribution-channels/1click-api/verify-quote-signature). Never send to an expired quote or a placeholder. Wallet broadcast requires the donor's own confirmation.

The worker polls [swap status](https://docs.near-intents.org/api-reference/oneclick/check-swap-execution-status), requires SUCCESS tied to the saved quote, checks the finalized BSC block and matches a single transfer from the configured USDT token to the maintainer. It rejects ambiguous outputs. Gross input, minimum output and net payout use integer units. The only time credited is the destination block timestamp.

The EIP-712 receipt binds chain 97 and the matching contract, campaign, source chain, payout asset, mainnet beneficiary, net amount, payment ID, settlement time and expiry. The payment ID binds chain 56, transaction hash and log index. The single campaign contract accepts each ID once, even when the relayer retries. The deadline applies to settlement. An extra day allows late relay. Afterward an unmatched sponsor can call recover(). Test tokens have no redemption value.

## Automatic recovery for missing Zcash hashes

For a successful signed order with a missing origin hash, the worker requests transparent compact blocks by height from the Zcash Foundation lightwalletd endpoint over TLS. It matches the signed t1 or t3 deposit script and exact zatoshi amount locally during the 30-minute quote window. It requires three confirmations and rechecks the block hash. It also requires the signed quote, exact provider deposit, no refund, correct beneficiary, minimum output and one finalized BSC transfer. The receipt binds that transfer to its log index.

A missing payment, insufficient confirmations or an unavailable indexer leaves the job pending for a later worker cycle. Conflicting outputs go to review. Pending orders time out to review 24 hours after quote expiry. The worker trusts a single Zcash indexer and BSC RPC. It does not validate consensus independently. Only the worker needs outbound gRPC access to lwd.zfnd.org on port 443. Keep lib/zcash.proto beside the worker library.

Run npm test for offline fixtures. On the original pilot machine only, npm run replay:pilot reads the private saved order and live public chain data, then deploys fresh contracts with ephemeral keys on local Anvil. It tests interruption and restart. It never sends a public transaction. See [validation](VALIDATION.md) and the [submission checklist](SUBMISSION.md).

## Operating a live pilot

**Live mode is disabled by default.** Use a private single-host pilot with dedicated wallets. This is not an audited public service. Obtain approval for the exact spend and fees before any mainnet transfer. A new live run requires a compatible funded NoirWallet, a BSC recipient, BSC RPC with finalized-block support, testnet gas and separate test-only signing keys.

1. Review .env.example. Set configuration through the process environment. Use isolated secrets for the three processes. Do not put private keys in a Next.js .env file. Compile with npm run compile. Run the dry probe first.
2. After confirming the goal, beneficiary, time window, test recipient and verifier address, give only the deployment process SPONSOR_TEST_KEY and SG_DEPLOY=testnet. Run node scripts/deploy.mjs. It deploys and funds the test contracts on chain 97. Record the returned address in MATCH_ADDRESS and check all terms independently. Never fund the sponsor key with production assets.
3. Start exactly one worker with SG_MODE=live, the common configuration, VERIFIER_TEST_KEY and a distinct RELAY_TEST_KEY funded for testnet gas. Run npm run worker. The verifier address must match its key. Start npm start with common settings and SG_MODE=live, without private keys. Both processes need the same durable private .local directory. SQLite is the local persistence layer. Do not deploy this configuration on ephemeral serverless storage.
4. Check the campaign's Verification tab against the known addresses. Connect the dedicated wallet and review the quote, refunds, network fees, destination and expiry. Confirm shielded funding in the wallet. If anything disagrees, cancel. Avoid using real personal wallets for judge evidence.
5. Capture the swap result, finalized mainnet event and testnet receipt separately. A late or ambiguous transfer needs review. If the relay fails, check the worker and contract before retrying. Never resend a donation to fix a missing match. See [the evidence checklist](SUBMISSION.md).

## Limitations and privacy

[1Click supports transparent Zcash destinations](https://docs.near-intents.org/resources/chain-support). Sending from a shielded balance still exposes a transparent deposit. The provider sees routing data and the standard route can reveal amounts and timing. The receipt does not prove source wallet shielding. A payment ID can be correlated with a known public transfer. A trusted verifier can misstate credit. Sponsor approval cannot prevent self-funding.

The receipt URL fragment is a bearer secret. Anyone with it can retrieve private details. Do not share it publicly or record it in a demo. Local SQLite contains sensitive quotes and signatures in plaintext. Use encrypted storage with restricted access. The deployment needs access controls, rate limits, key isolation, data retention policies, a monitored job queue and independent review before public operation. Totals reflect contract credits, which can lag settled payments. A failed, partial or refunded swap never unlocks a bonus automatically.

## Zero-cost BSC testnet rehearsal

Run from the ShieldGrant directory on Windows with PowerShell 7. This rehearsal uses an independent campaign ID, test-only keys and test token transfers on chain 97. It never asks for a mainnet wallet, ZEC, or a deposit. It does not prove Zcash compatibility.

- Run `npm run compile` then `node scripts/testnet.mjs estimate` to exercise all six transactions on loopback with throwaway keys.
- Run `./scripts/testnet.ps1 status` for the public sponsor address and tBNB balance. The first invocation creates separate test-only sponsor, verifier and payee keys under the current Windows account's LocalAppData in ShieldGrant-testnet. They are protected with Windows DPAPI and excluded from the project. Never send real assets to them.
- Request free **BSC Testnet** tBNB to that address from the [official BNB Chain support bot](https://t.me/bnbchain_official_bot) or Discord, per the [BNB Chain developer guide](https://docs.bnbchain.org/bnb-smart-chain/developers/faucet/). QuickNode’s current form requires a mainnet balance. Avoid opBNB, mainnet and paid options. The script requires a 0.001 tBNB buffer. Check the current gas price and balance.
- `./scripts/testnet.ps1 deploy` deploys and funds the separate test-only campaign. `./scripts/testnet.ps1 rehearse` performs those steps if needed, pays the test recipient 10 tUSD, signs the actual chain-97 receipt and verifies a 5 tUSD bonus and replay rejection. The source asset is the demo credit contract, so the campaign rejects chain-56 receipts.
- The script journals hashes in manifest-97.json before broadcast. Inspect unconfirmed hashes and nonces before resuming. Never discard the journal to retry an uncertain broadcast. Local demo and live pilot remain isolated from this rehearsal.

The probe now checks 0.00132 and 0.013 ZEC without creating a deposit. On December 27, 2026, the API reported a bridge floor of 132,000 zatoshis. A wallet fee would be additional. Use the local demo to test without spending money.
