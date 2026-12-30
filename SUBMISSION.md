# ShieldGrant submission checklist

[HackQuest track brief](https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon) · [BNB Chain dates and requirements](https://www.bnbchain.org/en/blog/introducing-the-bnb-chain-privacy-hackathon-with-65-000-in-base-prizes)

**Deadline** — 16 January 2027 at 05:29 IST (15 January at 23:59 UTC). Target 14 January IST for submission.

## Submission links

- [Source and setup](https://github.com/sidg2hp/ShieldGrant)
- [Wallet-free app](https://sidg2hp.github.io/ShieldGrant/)
- [Narrated pitch](https://sidg2hp.github.io/ShieldGrant/pitch.mp4)
- Publish the introduction below on X and paste its permalink into the form.

## Shielded Labs × NoirWallet

Confirm registration and team details in HackQuest. Select the track and check any additional form fields. The public proof verifies the BSC testnet payout. Arrange a private walkthrough of the original settlement if needed. Linking the two mainnets publicly may identify a wallet. Keep raw orders, credentials and receipt URLs private.

## What judges can verify

| Track criterion | ShieldGrant evidence | Try it |
| --- | --- | --- |
| Functionality | Our self-funded pilot turned 0.0015 ZEC into 1.166633 USDT on BSC mainnet. When the source ID was missing, we assisted the original verification and later reproduced recovery locally. | [Replay a missing ID](https://sidg2hp.github.io/ShieldGrant/#proof) with synthetic data. Compare two confirmations with three. |
| ZEC adoption | A supporter can spend a shielded NoirWallet balance on an open-source release. The maintainer needs only a BSC address. | Open Privacy to see who can link the public deposit and payout. |
| BNB Chain value | USDT settles on BSC. A signed receipt crossed the pilot goal and released 5 tUSD once on BSC testnet. | Verify both deployments, the signer and the [test credit transfer](https://testnet.bscscan.com/tx/0x50dd98524df48202dd690eefacd1e5065edcbf22b346c40c45f8c9c2130f117a). |
| User experience | A reviewer can test underfunding, goal completion and a duplicate receipt without a wallet or funds. | [Preview a partial donation](https://sidg2hp.github.io/ShieldGrant/#demo=500000), finish the goal, then try the receipt again. |
| Adoption potential | A maintainer can share a release demo in a README. A sponsor can evaluate terms and inspect an escrow statement. | Copy the demo badge and open the [sponsor desk](https://sidg2hp.github.io/ShieldGrant/#desk). Independent maintainer adoption is still to be tested. |

## Submission order

1. Open the HackQuest brief above. Confirm registration, team membership and the Shielded Labs × NoirWallet track.
2. Use ShieldGrant as the name. The short description below fits a 140-character field. Use the longer description for the project overview.
3. Paste the code, app and video links above. Include the proof link in the description and the public testnet transaction as supporting evidence.
4. Post the X draft from the submitting account and add the public post URL. Verify all four links from a signed-out browser before submitting.
5. Check the privacy disclosure and team details, submit once, then save the confirmation.

## Short description

Fund open source from shielded ZEC. Maintainers receive USDT on BNB Chain. Sponsors verify each credit and match once.

## Project overview

The USDT arrived. The Zcash transaction ID was missing. Should the donor have to pay twice?

ShieldGrant lets open-source supporters pay from a shielded ZEC balance while maintainers receive USDT directly on BNB Smart Chain. In our self-funded mainnet pilot, 0.0015 ZEC delivered 1.166633 USDT. The provider omitted the source hash, so the original verification required help. A signed receipt released five test credits on BSC testnet.

We built a recovery worker and replayed that order locally. It found the matching transparent Zcash output, checked confirmations and verified the finalized BSC transfer. The contract rejects reused payment IDs. No repeat donation was needed.

We verified Basic and Advanced NEAR Confidential Intents quotes separately from the public-route pilot. Judges can check both recorded estimates offline.

Try a duplicate receipt on the campaign page or run the missing-hash exercise at https://sidg2hp.github.io/ShieldGrant/#proof. The public demo simulates donations and verifies the real testnet payout. The provider sees the route, and public amounts and timing may be linked. Sponsors trust the receipt signer.

## Project name

ShieldGrant

## Tagline

Give from shielded ZEC. Receive USDT on BNB Smart Chain. Verify the sponsor match.

## Problem and solution

Open-source supporters may want to keep their wallet history private. Maintainers need spendable funds, and sponsors need to know that each payment counts once. ShieldGrant lets supporters send native ZEC from a shielded Noir Wallet balance through NEAR Intents. The maintainer receives USDT directly on BNB Smart Chain without operating a Zcash wallet.

## What we built and tested

Our self-funded pilot turned 0.0015 ZEC into 1.166633 USDT on BSC mainnet. The swap succeeded, but the provider omitted the Zcash transaction ID. After assisted verification, a signed receipt triggered a one-time payout of five test credits on BSC testnet.

We built an automatic recovery worker and replayed the original order locally. It found the exact Zcash output in the signed quote window, waited for confirmations and checked the finalized USDT transfer. It withheld credit during a simulated outage. A restart after broadcast caused no second payout.

The current checkout uses the Noir Zcash Wallet Adapter to check sync and shielded capacity before approval. The historical payment used Noir via its SDK. Our public demo verifies a fresh, signed 1Click estimate using placeholder addresses. The funded pilot used public routing. We also integrated opt-in Basic and Advanced NEAR Confidential Intents requests and verified both dry quotes with a partner key. Select Verify both estimates on the proof page to check the signed amounts offline. The mode is checked separately. No confidential swap was funded.

## Technology

Noir Wallet Zcash Wallet Adapter, NEAR Intents 1Click, Zcash lightwalletd, BNB Smart Chain, Solidity, OpenZeppelin, EIP-712, viem, EthereumJS, Anvil, React, Next.js and SQLite.

## Why BNB Chain and who benefits

ZEC holders can support BSC projects without first sourcing BNB or stablecoins. Maintainers receive a stable asset on BSC. Sponsors can audit the payout condition and pre-fund a bonus. Our first use case is our own [open-source recovery toolkit](RECOVERY.md). Maintainers can run the recovery tests offline. Judges can trigger a duplicate deposit or a reorg in the browser and see the scanner withhold credit. The public campaign simulates funding.

## Reproduce in one minute

Choose Full goal, preview the donation, run it, then try the duplicate receipt. The browser runs the Solidity bytecode locally. Open [Settlement proof](https://sidg2hp.github.io/ShieldGrant/#proof) and click Verify on BSC to check the signed receipt, consumed payment ID and [testnet payout](https://testnet.bscscan.com/tx/0x50dd98524df48202dd690eefacd1e5065edcbf22b346c40c45f8c9c2130f117a). The linked mainnet records are available for private review.

## Privacy and trust

The funding address is shielded on-chain. The deposit and destination transfer remain public and can be correlated by amount and time. The provider sees routing information. The contract trusts a verifier and cannot establish donor independence or prove shielded origin.

## X draft

I sent myself 0.0015 ZEC to test ShieldGrant. The USDT landed on @BNBCHAIN, but the swap response left out the Zcash tx ID.

So I built a way to find it without asking a donor to pay twice.

@ShieldedLabs @noir_wallet @near_intents
#BNBPrivacyHackathon
https://sidg2hp.github.io/ShieldGrant/
