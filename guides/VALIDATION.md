# ShieldGrant evidence guide

## Independent checks · 30 December 2026

The [public payment record](https://testnet.bscscan.com/tx/0x50dd98524df48202dd690eefacd1e5065edcbf22b346c40c45f8c9c2130f117a) is on BSC testnet, block 151124120. The public app compares its typed receipt with a saved digest and signer, checks the exact credited amount and checks transaction and block membership of the credit, match and test token transfer logs. [Saved signature](../showcase/pilot-call.json) verification alone cannot establish inclusion. The earlier pilot campaign ID remains unchanged so its receipt still verifies. The v1.1 fundraising example is separate.

To reproduce the deployment checks, run `npm ci` and set `REQUIRE_RPC=1` before `npm run judge`. The verifier compares the [grant creation input](https://testnet.bscscan.com/tx/0x50d5d68c8a9fcaaec3bb07af12d785eaa4c1210511ac5c53926bd44fb25dff99) and [test credit creation input](https://testnet.bscscan.com/tx/0xbc471584418ec6e894ccacaf93b7a6198e88d577136b96f418ad82226423c8d4) byte for byte with the local builds, including the grant constructor arguments reconstructed from the receipt and contract state. Git preserves the Solidity file’s original line endings because they affect compiler metadata. This check establishes which code was deployed. It cannot establish the truth of the signer’s mainnet attestation.

For a private review on the pilot host, compile the artifacts then run `node scripts/review-private.mjs` with the private database directory as its optional argument. Do not upload the database. This read-only check was run against the original order. It validated the recorded quote, independently located the 150,000 zatoshi deposit by scanning compact blocks, checked the finalized BSC USDT log and matched its payment ID and exact amount to the testnet receipt. It queries 1Click by deposit address, the Zcash indexer by block height and public BSC endpoints. It prints only stage results. Provider availability and historical data retention can affect future checks.

The source shielding is based on wallet evidence. A transparent deposit alone cannot prove a shielded source or independent donor. The verifier, indexer and RPCs remain trust assumptions.

## Earlier verification · 28 December 2026

## Evidence captured

- 1Click token catalog matched native ZEC (8 decimals) and BNB Smart Chain USDT (18 decimals). A request without recipient and refund addresses was rejected. The probe now generates throwaway address-shaped placeholders exclusively for dry quotes.
- At 12:49 UTC the official SDK verified both provider signatures. The 0.01 ZEC dry quote returned 7.996676762315241 USDT with a 460-second estimate. The 0.1 ZEC quote returned 80.09317900542610558 USDT with a 458-second estimate. These are historical observations. A separate probe timed out before a successful retry.
- The Solidity build and the local chain tests passed. The test suite includes a second campaign at a different address for unused bonus recovery, a fresh service reading existing SQLite records, duplicate starts and a simulated signature replay. No testnet gas was spent.
- The Next.js production build and headless Chromium test passed. The test completed a demo donation, rejected a replay, resumed from the receipt link after refreshing, and checked the mobile layout at 390 pixels.
- Unlike the proposed production stack, this prototype uses local SQLite, Node's test runner, solc and Foundry's Anvil. A single host can run it without a separate database service.

## Limits

Dry quotes show provider support at the time of testing. They do not prove that NoirWallet can fund a transparent deposit, that a solver will complete the swap, or that refunds work. The subsequent pilot verified mainnet settlement, finality and testnet relay after assisted recovery. The local demo intentionally keeps those steps separate from real funds. No public submission has been made.

## Zero-cost rehearsal update

At 13:48 UTC on Dec 27 a signed dry quote for 0.00132 ZEC returned approximately 1.0390 USDT. Lower input probes returned a bridge minimum of 132,000 zatoshis. For 0.013 ZEC, estimated payout was 10.3254 USDT with minimum 10.2221. These are time-specific quotes. The Zcash sending fee is separate. No funds were sent.

A disposable local chain configured with ID 97 ran six transactions including a real transfer of a local test token and the match release. Aggregate gas was 2,071,374, or about 0.00020714 tBNB at the sampled 0.1 gwei. The subsequent [public testnet run](TESTNET.md) confirmed all six transactions and the final balances. The test-only campaign uses its own asset, network and campaign ID. This cannot serve as ZEC payment evidence.

## Completed pilot and local replay

A self-directed 0.0015 ZEC transaction delivered 1.166632849743495003 mainnet USDT and released 5 tUSD on BSC testnet. NEAR returned an empty source hash list. The live payment required manual verification before relay.

The upgraded worker found the Zcash transaction by scanning transparent outputs, with no transaction ID supplied to the resolver. A localhost replay used the original signed quote, read-only provider status, Zcash blocks and BSC receipt. The worker stayed pending through simulated outage and insufficient evidence, then credited exactly once. A simulated restart after broadcast produced no second transaction. Signing and writes during the replay were restricted to a disposable Anvil chain.

Offline tests cover missing or wrong outputs, conflicting payments, t1 and t3 scripts, checksum failures, three-confirmation gating, interrupted scans, chain discontinuities, reorgs, duplicate receipts and payout limits. Live refund behavior remains untested.
