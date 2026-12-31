# NEAR Confidential Intents feasibility check

We verified Basic and Advanced dry quotes on 29 December 2026 with a Distribution Channel key alone. Both used placeholder addresses for 0.0015 native ZEC to USDT on BSC. No payment was made. The original funded pilot used public routing.

## Verify without a key

Open [Settlement proof](https://sidg2hp.github.io/ShieldGrant/#proof) and select **Verify both estimates**. The browser checks the two [recorded estimates](../showcase/estimates.json) offline against the original observation time. The public live price button still uses the public route. The partner key stays on the server.

## Request fresh dry quotes

1. Sign in at the [NEAR Intents Partner Portal](https://partners.near-intents.org/home). Check for an API key for ShieldGrant. If an application is required, describe the ZEC to BSC USDT flow and request no-cost development access for basic and advanced confidential estimates. Confirm any terms or fees before proceeding.
2. After the normal project install, run `npm install --prefix .local --ignore-scripts --no-save @defuse-protocol/intents-sdk@0.99.0` to isolate the optional SDK.
3. Provide the partner JWT through the local environment variable ONECLICK_JWT or paste just the token into the ignored file `.local/near-partner.txt`. Never put it in docs, the frontend, screenshots or issues. Remove the file after use.
4. Run `npm run probe:confidential`. The command submits dry requests only, using synthetic addresses. It tries the partner key first. If that fails, it tests a temporary wallet session alongside the key. If neither works, ask the partner team which access scope applies to external-chain quotes. There is no automatic public route fallback.

Without a partner key, `npm run probe:confidential -- --session-only` can reproduce the session test. This signs an empty login message with a disposable, unfunded account and exchanges it for a user session. No personal wallet or transaction is involved. Our session succeeded but quotes returned HTTP 401 for both modes. A partner key alone succeeded for both modes. Use the optional --record flag with the partner key to regenerate the two allowlisted snapshots. Review the changes before publishing.

## Private checkout

Set SG_CONFIDENTIALITY to basic or advanced in the server and worker environments for an explicitly configured live deployment. Both processes need the same partner key. Use the ONECLICK_JWT environment variable or the ignored local file with the project start and worker scripts. A missing key or unknown mode stops confidential requests. The checkout shows the route before approval. A changed mode requires a new quote. Existing public orders retain their original route. The default remains public. Do not enable live mode for the rehearsal.

The check verifies the provider signature on the quoted amounts and checks the echoed route and mode separately. The installed SDK does not bind the confidentiality flag in its signed fields. Successful estimates establish quote availability only. A real transfer would require separate consent, network fees and validation of settlement evidence. Public Zcash deposits and BSC payouts may still be correlated.

[Confidential swaps](https://docs.near-intents.org/integration/distribution-channels/1click-api/quickstart/confidential-swaps) · [Partner authentication](https://docs.near-intents.org/integration/distribution-channels/1click-api/authentication) · [User sessions](https://docs.near-intents.org/api-reference/user-auth/authenticate-user-with-signed-data) · [Fees](https://docs.near-intents.org/resources/fees)
