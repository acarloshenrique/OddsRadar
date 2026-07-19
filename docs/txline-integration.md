# TxLINE Integration

## Current status

The repository contains a server-side snapshot adapter and a strict live diagnostic. The Devnet subscription transaction was confirmed, but API activation currently returns HTTP 403 and remains an external provider blocker. Mock replay mode remains the active judge path and is explicitly illustrative; no live access is claimed as homologated. See [txline-incident-2026-07-18.md](txline-incident-2026-07-18.md).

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

The dashboard consumes the odds response as one atomic provenance unit. Score and event context are incorporated only when mode, provider, fallback flag, network, scenario, and frame agree. The separate score API remains available for compatibility and diagnostics but cannot silently overwrite the dashboard snapshot.

## Safe live validation

Configure a local .env.local or process environment without committing it, then run:

~~~bash
npm run txline:validate
~~~

The command requires TXLINE_MODE=live, an explicit network, and both credentials. It checks up to five candidate fixtures by default and can target a known fixture with TXLINE_DIAGNOSTIC_FIXTURE_ID. Success requires the documented fixture contract, a selected fixture, a processable 1X2 record, three valid probabilities, a normalizable score for that same fixture, executable probability math, no mock use, and a network-matched official host. A non-empty array or HTTP 200 alone never qualifies as success. Comparable historical market validation is reported separately when available.

## Local Phantom Devnet onboarding

The `/` page exposes a development-only helper for the free TxLINE Devnet tier. Connecting Phantom requires the Devnet RPC. Creating a new on-chain subscription additionally requires the explicit safety interlock:

~~~dotenv
TXLINE_NETWORK=devnet
TXLINE_SOLANA_RPC_URL=<your QuickNode Solana Devnet HTTPS URL>
TXLINE_ONBOARDING_ALLOW_SUBSCRIBE=true
~~~

The existing Devnet subscription is confirmed. Keep `TXLINE_ONBOARDING_ALLOW_SUBSCRIBE=false` or omit it while the HTTP 403 activation incident is under provider review. The application will connect the wallet but will not construct or submit a new transaction.

Before Phantom can submit anything, the server proves that the project directory and `.env.local` are writable. After confirmation, the server validates the fee payer, TxLINE Program ID, instruction discriminator, free service level, four-week duration, and every ordered account against the official Devnet contract. Only then does it create the guest session and activation challenge.

Phantom signs the subscription transaction and the activation message. The server activates against the official Devnet host and atomically saves `TXLINE_MODE`, `TXLINE_NETWORK`, `TXLINE_GUEST_JWT`, and `TXLINE_API_TOKEN` in the gitignored `.env.local`. A sanitized receipt containing only the transaction signature, wallet, slot, timestamp, network, and token fingerprint is stored under `.tmp/txline-activation-receipt.json`.

If activation succeeds but the local write fails, use **Retry local credential save**. This retries only the disk write from server memory and never creates another on-chain transaction. Restart the development server after a successful save.

In live mode, the server renews a missing or rejected guest JWT from the network-matched guest endpoint and retries a data request exactly once after HTTP 401. It never retries HTTP 403. The route rejects non-development execution and never accepts a recovery phrase or private key.

The JSON output includes only the network, API host, fixture identity, processable record counts, historical availability, timestamps, and latency. It never includes credentials, authorization headers, or raw provider payloads. A non-zero exit code means homologation has not completed.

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
