# TxLINE Integration

## Current status

The repository contains a server-side snapshot adapter and a strict live diagnostic. Mock mode remains the default. Live TxLINE access is not considered homologated until the diagnostic completes successfully against fixtures, odds, and scores on the same fixture.

## Official network contract

| Network | API base | Program ID |
| --- | --- | --- |
| Mainnet | https://txline.txodds.com/api | 9ExbZjAapQww1vfcisDmrngPinHTEfpjYRWMunJgcKaA |
| Devnet | https://txline-dev.txodds.com/api | 6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J |

The selected API host, guest JWT, activated API token, Solana RPC, program ID, subscription transaction, and wallet must belong to the same network. The API token and wallet private material never reach the browser. During onboarding, the short-lived guest JWT is present only inside the wallet-signed activation challenge and is never exposed as a public environment variable.

## Snapshot endpoints

- GET /api/fixtures/snapshot
- GET /api/odds/snapshot/{fixtureId}
- GET /api/scores/snapshot/{fixtureId}

Each request sends Authorization: Bearer <guest JWT> and X-Api-Token: <activated API token> from the server only.

## Safe live validation

Configure a local .env.local or process environment without committing it, then run:

~~~bash
npm run txline:validate
~~~

The command requires TXLINE_MODE=live, an explicit network, and both credentials. It checks up to five candidate fixtures by default, preferring recent fixtures. Set TXLINE_DIAGNOSTIC_FIXTURE_ID to validate a known fixture directly.

## Local Phantom Devnet onboarding

The `/` page exposes a development-only helper for the free TxLINE Devnet tier. Connecting Phantom requires the Devnet RPC. Creating a new on-chain subscription additionally requires the explicit safety interlock:

~~~dotenv
TXLINE_NETWORK=devnet
TXLINE_SOLANA_RPC_URL=<your QuickNode Solana Devnet HTTPS URL>
TXLINE_ONBOARDING_ALLOW_SUBSCRIBE=true
~~~

Keep `TXLINE_ONBOARDING_ALLOW_SUBSCRIBE=false` or omit it while an earlier subscription is under investigation. The application will connect the wallet but will not construct or submit a new paid transaction.

Before Phantom can submit anything, the server proves that the project directory and `.env.local` are writable. After confirmation, the server validates the fee payer, TxLINE Program ID, instruction discriminator, free service level, four-week duration, and every ordered account against the official Devnet contract. Only then does it create the guest session and activation challenge.

Phantom signs the subscription transaction and the activation message. The server activates against the official Devnet host and atomically saves `TXLINE_MODE`, `TXLINE_NETWORK`, `TXLINE_GUEST_JWT`, and `TXLINE_API_TOKEN` in the gitignored `.env.local`. A sanitized receipt containing only the transaction signature, wallet, slot, timestamp, network, and token fingerprint is stored under `.tmp/txline-activation-receipt.json`.

If activation succeeds but the local write fails, use **Retry local credential save**. This retries only the disk write from server memory and never creates another on-chain transaction. Restart the development server after a successful save.

In live mode, the server renews a missing or rejected guest JWT from the network-matched guest endpoint and retries a data request exactly once after HTTP 401. It never retries HTTP 403. The route rejects non-development execution and never accepts a recovery phrase or private key.

The JSON output includes only the network, API host, fixture identity, record counts, timestamps, and latency. It never includes credentials, authorization headers, or raw provider payloads. A non-zero exit code means homologation has not completed.

## Error categories

| Condition | Diagnostic code |
| --- | --- |
| Missing or inconsistent configuration | configuration_error |
| HTTP 401 | authentication_error |
| HTTP 403 | authorization_error |
| HTTP 429 | rate_limited |
| Timeout | timeout |
| Invalid response contract | invalid_payload |
| No fixture with both odds and scores | no_fixture_with_data |

Official references:

- [TxLINE Quickstart](https://txline-docs.txodds.com/documentation/quickstart)
- [Fetching Snapshots](https://txline-docs.txodds.com/documentation/examples/fetching-snapshots)
- [Troubleshooting](https://txline-docs.txodds.com/documentation/examples/troubleshooting)
