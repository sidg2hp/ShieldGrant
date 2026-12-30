# ShieldGrant
<!-- impeccable:product-schema 1 -->

## Platform
web

## Users
Open-source donors want to support a release without disclosing a funding address to a sponsor. Maintainers want USDT on BSC. Sponsors approve campaigns and fund a one-time bonus. Hackathon judges need verifiable evidence without paying.

## Product Purpose
Give native ZEC from a shielded balance, settle USDT to a maintainer on BSC, and count each payment once toward a sponsor threshold.

## Positioning
A worker can recover a missing Zcash transaction ID from compact blocks, check the finalized BSC transfer, and sign a receipt that the contract checks for reuse.

## Operating Context
GitHub Pages runs the wallet-free simulation, the sponsor desk and verification. Next.js has a separate private checkout. See README.md.

## Capabilities and Constraints
Keep the simulation separate from the historical mainnet payment and testnet payout. Test credits have no cash value. Do not expose credentials or linked wallet data. Public endpoints can be correlated. The verifier is trusted.

## Evidence on Hand
The self-funded pilot delivered 1.166633 USDT for 0.0015 ZEC. Verification needed assistance. Automatic recovery was exercised in replay. Both confidential estimates are dry quotes. See NEAR.md and VALIDATION.md.
