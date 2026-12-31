# ShieldGrant

Fund an open-source release from a shielded ZEC balance. The maintainer receives USDT on BNB Smart Chain. A sponsor can put a bonus in escrow and release it once the campaign reaches its goal.

[![Try the ShieldGrant ZEC demo](docs/badge.svg)](https://sidg2hp.github.io/ShieldGrant/#demo=500000)

[Watch the 89-second pitch](https://sidg2hp.github.io/ShieldGrant/pitch.mp4) · [Verify the pilot](https://sidg2hp.github.io/ShieldGrant/#proof) · [Run a sponsor round](https://sidg2hp.github.io/ShieldGrant/#desk) · [Read the contract](contracts/ShieldGrant.sol)

![ShieldGrant campaign showing the funding goal, sponsor bonus and donation preview](docs/campaign.jpg)

## What ran on-chain?

| Environment | What happened | What you can check |
| --- | --- | --- |
| Zcash → BSC mainnet | In a self-funded pilot, **0.0015 ZEC** sent from NoirWallet through NEAR Intents 1Click delivered **1.166633 USDT** to the builder’s own BSC wallet. | The linked mainnet records are available for private review. The public receipt contains the verifier’s attestation. |
| BSC testnet | The receipt exceeded the pilot’s **1 USDT** goal. The contract released **5 tUSD** in test credits with no cash value. | [Inspect the payout](https://testnet.bscscan.com/tx/0x50dd98524df48202dd690eefacd1e5065edcbf22b346c40c45f8c9c2130f117a) or reproduce the verification below. |
| Browser demo | A separate **10 USDT** campaign runs compiled Solidity in a local EthereumJS EVM. Donations use a fixed simulated rate of 800 USDT per ZEC. | Try the flow without a wallet, API key or funds. Reloading resets simulated balances. |

## Try it in two minutes

1. **Make a partial donation.** Open the [campaign](https://sidg2hp.github.io/ShieldGrant/#demo=500000), choose **Preview donation** and **Run demo donation**. The first 0.005 ZEC credits 4 USDT. The bonus stays in escrow.
2. **Reach the goal.** Fill the remaining 6 USDT and run the second donation. Select **Try duplicate receipt**. The contract rejects the repeat and the payout stays at 5 tUSD.
3. **Test the budget.** In [Sponsor desk](https://sidg2hp.github.io/ShieldGrant/#desk), expand **Run a multi-project round** and approve the sample guide. Try a budget of 9, then 10. Fund the round and complete one campaign. The other bonus stays reserved.
4. **Share a demo.** On a fresh campaign, expand **Share this demo amount** to copy a README badge or save a QR code. The link carries only the simulated amount.

## How a donation becomes a match

1. **Payment.** NoirWallet spends native ZEC from a shielded balance to a transparent deposit address. NEAR Intents routes USDT directly to the maintainer’s BSC address.
2. **Verification.** The [worker](lib/service.mjs) checks the order, Zcash output and [finalized USDT transfer](lib/verify.mjs). A trusted signer issues an EIP-712 receipt. Its payment ID identifies the destination transfer by transaction hash and log index.
3. **Matching.** The [escrow contract](contracts/ShieldGrant.sol) verifies the signature and campaign terms, rejects reused payment IDs and pays the prefunded bonus once.

### What if the Zcash transaction ID is missing?

The USDT arrived during our pilot, but the provider omitted the source transaction ID. We assisted the original verification. The updated worker later recovered the exact output in a local replay of that order.

Try **Two confirmations** and **Third confirmation** under [Settlement proof](https://sidg2hp.github.io/ShieldGrant/#proof). The synthetic exercise shows why the scanner waits. Conflicting outputs require review. [Recovery design and tests](guides/RECOVERY.md)

## Read the payout on BscScan

Open [Logs (3) at block 151124120](https://testnet.bscscan.com/tx/0x50dd98524df48202dd690eefacd1e5065edcbf22b346c40c45f8c9c2130f117a#eventlog). These events belong to one testnet transaction.

| Log | Event | Meaning |
| --- | --- | --- |
| 28 | `Credited` | The grant contract recorded 1.166632849743495003 USDT of attested funding. This first credit also equals the cumulative total. |
| 29 | `Transfer` | The token contract moved 5 tUSD from escrow to the beneficiary. The raw amount uses 18 decimal places. |
| 30 | `Matched` | The grant contract recorded completion of that same bonus payout. |

**Verify on BSC** in the app checks the two deployment inputs against the compiled builds, the campaign terms, the receipt signer, the consumed payment ID and the transfer logs. The check reads BSC testnet. It cannot independently prove the original Zcash spend.

## Run locally

Use Node.js 24.13+ and npm. From a fresh checkout, run the offline checks after installing dependencies.

```sh
git clone https://github.com/sidg2hp/ShieldGrant.git
cd ShieldGrant
npm ci
npm run judge
```

To serve the wallet-free demo at [localhost:8080](http://127.0.0.1:8080), build the site and serve the output with Python 3.

```sh
npm run site
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

To verify a downloaded file, select **Verify on BSC → Download evidence** on the [proof page](https://sidg2hp.github.io/ShieldGrant/#proof). In a separate terminal at the repository root, supply the file path. This command needs internet access and sends no transactions.

```sh
npm run evidence -- "path/to/shieldgrant-pilot.json"
```

See [Development](guides/DEVELOPMENT.md) for the Next.js checkout, Anvil, full test suite and browser checks.

## Privacy and trust

- Shielded spending conceals the funding address on-chain. The deposit and USDT transfer are public. Amounts and timing can link them, and the route provider sees the order.
- The pilot used the standard 1Click route. [Confidential Intents](guides/NEAR.md) testing covered signed quotes only.
- Sponsors trust the verifier. A unique payment ID prevents duplicate credit within a campaign. It cannot establish donor independence or prevent self-funding.
- Live mode is disabled by default. This prototype has not been audited. Keep private receipt links, wallet keys and order databases out of issues, recordings and commits.

## Repository guide

| Path | Contents |
| --- | --- |
| [showcase/](showcase/) · [docs/](docs/) | React demo source and published GitHub Pages build. Edit the source, then run `npm run site`. |
| [app/](app/) · [lib/](lib/) | Next.js checkout, wallet integration, settlement verification and recovery |
| [contracts/](contracts/) · [scripts/](scripts/) | Solidity contracts, worker, deployment tools, tests and evidence checks |
| [guides/](guides/) | [Validation](guides/VALIDATION.md) · [Pilot operations](guides/OPERATIONS.md) · [Separate testnet rehearsal](guides/TESTNET.md) · [HackQuest submission](guides/SUBMISSION.md) |

[Share feedback](https://github.com/sidg2hp/ShieldGrant/issues/new?template=review.md) without wallet or payment identifiers.

Project code uses the [ISC license](LICENSE). The Solidity source uses MIT. Third-party assets retain their own licenses.
