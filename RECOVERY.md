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
