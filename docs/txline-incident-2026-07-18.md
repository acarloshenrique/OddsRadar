# TxLINE Devnet activation incident — 18 July 2026

## Executive summary

A confirmed free-tier Devnet subscription cannot be activated because
POST /api/token/activate returns HTTP 403. The application has therefore kept
new subscription transactions safety-locked and uses a visibly labelled,
deterministic replay for the hackathon demo.

No JWT, API token, private key, recovery phrase, raw authorization header, or
complete transaction payload is included in this report.

## Sanitized environment

| Field | Value |
| --- | --- |
| Network | Solana Devnet |
| API host | https://txline-dev.txodds.com/api |
| Program ID | 6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J |
| Service level | 1 — free |
| Duration | 4 weeks |
| League filter | empty array |
| Wallet | 9Z26…Ymkf |
| Confirmed signature | 5FwsM…Bj1P2 |
| Activation result | HTTP 403 |

## Reproduction

1. Start a guest session against the Devnet API host.
2. Use the same Devnet wallet that paid for the confirmed subscription.
3. Build and validate exactly one TxLINE Subscribe instruction against the
   documented Devnet Program ID.
4. Confirm the transaction on Solana Devnet.
5. Build the exact activation preimage as transaction_signature::guest_jwt.
6. Sign those UTF-8 bytes with Phantom using the same wallet.
7. Verify the detached Ed25519 signature locally against that wallet.
8. Base64-encode the detached signature and call /api/token/activate.
9. Observe HTTP 403.

## Checks already completed

- Transaction confirmation is checked through the configured Devnet RPC.
- Fee payer equals the connected wallet.
- Program ID, discriminator, service, duration, accounts, and account order are
  validated before Phantom can submit.
- Activation preimage is unit-tested as exactly txSig::jwt.
- Wallet signature is verified locally before the provider call.
- Guest session, transaction, wallet, Program ID, and activation host all use
  Devnet.
- HTTP 403 is not retried and never triggers another on-chain subscription.
- Credentials remain server-only and .env.local remains gitignored.
- Repository verification currently passes TypeScript and the full automated
  test suite.

## Requested provider action

Please inspect the Devnet entitlement/subscription record for the sanitized
wallet and confirmed signature above, and identify the backend authorization
reason associated with the 403 response. Please also confirm whether the
existing subscription can be activated or reset without submitting another
transaction.

## Safe workaround in the product

The product preserves the production adapter and typed data contracts. Until
provider activation succeeds, it runs a versioned multi-frame illustrative
replay with explicit provenance, no wallet requirement, and no claim of live
market data. This keeps the hackathon evaluation functional without weakening
the integration or inventing provider access.

## Escalation channels

- Email: [txline@txodds.com](mailto:txline@txodds.com)
- Discord: [TxODDS official](https://discord.gg/txoddsofficial)
- Telegram: [TxLINE Chat](https://t.me/TxLINEChat)
- GitHub: [txodds/tx-on-chain issues](https://github.com/txodds/tx-on-chain/issues)
