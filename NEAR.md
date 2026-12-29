# NEAR Confidential Intents feasibility check

The browser demo and the historical pilot use the public 1Click route. This separate Node command tests access to confidential estimates only. It cannot settle a swap.

1. Sign in at the [NEAR Intents Partner Portal](https://partners.near-intents.org/home). Check for an API key for ShieldGrant. If an application is required, describe the ZEC to BSC USDT flow and request no-cost development access for basic and advanced confidential estimates. Confirm any terms or fees before proceeding.
2. After the normal project install, run `npm install --prefix .local --ignore-scripts --no-save @defuse-protocol/intents-sdk@0.99.0` to isolate the optional SDK.
3. Provide the partner JWT through the local environment variable ONECLICK_JWT or paste just the token into the ignored file `.local/near-partner.txt`. Never put it in docs, the frontend, screenshots or issues. Remove the file after use.
4. Run `npm run probe:confidential`. The command submits dry requests only, using synthetic addresses. It tries the partner key first. If that fails, it tests a temporary wallet session alongside the key. If neither works, ask the partner team which access scope applies to external-chain quotes. There is no automatic public route fallback.

Without a partner key, `npm run probe:confidential -- --session-only` can reproduce the session test. This signs an empty login message with a disposable, unfunded account and exchanges it for a user session. No personal wallet or transaction is involved. Our session succeeded but quotes returned HTTP 401 for both modes. This does not establish whether a partner key alone suffices.

The check verifies the provider signature on the quoted amounts and checks the echoed route and mode separately. The installed SDK does not bind the confidentiality flag in its signed fields. A successful estimate would establish quote availability only. A real transfer would require separate consent, network fees and validation of settlement evidence. Public Zcash deposits and BSC payouts may still be correlated.

[Confidential swaps](https://docs.near-intents.org/integration/distribution-channels/1click-api/quickstart/confidential-swaps) · [Partner authentication](https://docs.near-intents.org/integration/distribution-channels/1click-api/authentication) · [User sessions](https://docs.near-intents.org/api-reference/user-auth/authenticate-user-with-signed-data) · [Fees](https://docs.near-intents.org/resources/fees)
