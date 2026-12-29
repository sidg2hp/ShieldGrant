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

## Project description

Open-source privacy maintainers need funding they can use without requiring every supporter to hold the same asset. ShieldGrant lets a donor pay from a shielded ZEC balance while the maintainer receives USDT on BNB Smart Chain. After a finalized transfer, a verifier signs a receipt. A sponsor-funded contract on BSC testnet counts that payment once and releases test credits when the campaign reaches its goal.

The demo features our own open-source recovery project with simulated funding. Our earlier self-directed pilot turned 0.0015 ZEC into 1.166632849743495003 USDT on BSC mainnet. Five test credits were released after assisted verification. We then replayed the same settlement locally with automatic Zcash lookup and verified a single payout despite a restart.

The swap deposit is transparent. The provider can observe the route, and timing and amounts may correlate. A signed receipt proves what the trusted verifier attests. It cannot prove donor independence or eliminate self-funding. The prototype gives maintainers a BNB settlement path and sponsors an auditable release condition.

## X draft

We built ShieldGrant so open-source donors can give from shielded ZEC and maintainers can receive USDT on BNB Chain. We tested a real payment and a one-time sponsor bonus in test credits. Try the contracts without a wallet https://sidg2hp.github.io/ShieldGrant/ #BNBChain
