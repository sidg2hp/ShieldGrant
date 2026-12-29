# ShieldGrant v1.1 · Recovering a donation with a missing transaction ID

**Proposed release by sidg2hp, the maintainer of this repository.** The browser campaign simulates a 10 USDT goal and a 5 tUSD sponsor bonus. It accepts no real funds. No external endorsement or sponsor commitment is implied.

## Why this work matters

Our first self-funded pilot settled on BNB Smart Chain, but the swap provider returned an empty list of Zcash transaction IDs. The maintainer had been paid. The sponsor still needed reliable evidence. A donor in this position should never need to pay again to fix a verification problem.

The [worker](lib/service.mjs) now asks the [Zcash resolver](lib/zcash.mjs) to find the exact transparent output in the signed quote window. The [settlement checks](lib/verify.mjs) bind the payment to its recipient, asset, value and finalized transfer. The [contract](contracts/ShieldGrant.sol) rejects a repeated payment ID. This path has been exercised in local replay against the original order. The historical campaign identifier remains unchanged.

## Proposed release criteria

- Extract the private replay scenarios into a reusable synthetic fixture pack that needs no wallet history or credentials.
- Exercise late indexer recovery, ambiguous outputs and a crash after relay in one offline command. Check that the beneficiary receives the bonus once.
- Publish a maintainer guide to distinguish an indexing delay from an ambiguous or refunded payment. Include a redacted issue template.

## Try the existing checks

With dependencies installed, run node --test scripts/zcash.test.mjs scripts/checks.mjs for the existing isolated fixtures. Run npm test for contract and persistence checks. The [validation notes](VALIDATION.md) distinguish these tests from the historical pilot.

Contributors can propose synthetic edge cases in this repository. Keep real deposits, refund addresses, signed quotes, payment links and wallet data out of issues and patches.

## Maintainer runbook

Run **npm run test:recovery** with installed dependencies and Anvil. This uses synthetic blocks, a local SQLite database and disposable contract accounts. It does not need the pilot order. Import recoveringChain from scripts/compact-fixture.mjs to reproduce outage, two confirmations and three confirmations in order.

| Observation | Action |
| --- | --- |
| Missing source ID or indexer outage | Leave pending. Recheck the original order after connectivity returns. |
| Conflicting deposits or an incomplete swap | Pause credit and reconcile provider records privately. Never ask for another payment to repair the match. |
| Refund reported | Check the refund wallet. The bonus remains locked. |
| Relay hash known but confirmation missing | Check the existing hash and used payment ID before any intervention. Preserve the database. |
| Review after the deadline | Check the original settlement time and contract grace window. Escalate unresolved cases to the maintainer. |

For a public issue include the software version, stage, synthetic reproduction steps, expected state and actual state. Omit exact amounts, timestamps, transaction IDs, receipt links, credentials and wallet addresses. Use an isolated synthetic reproduction wherever possible.
