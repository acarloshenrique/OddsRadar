# Security policy

## Reporting a vulnerability

Please do not open a public issue for a suspected vulnerability or exposed credential.
Use GitHub's private vulnerability reporting for this repository instead.

Include the affected route or component, reproduction steps, impact, and a safe proof of
concept. Do not include active API keys, wallet secrets, personal data, or production dumps.

## Operational boundaries

- TxLINE, OpenAI, Gemini, wallet, and RPC credentials are server-only.
- `.env.local` and local onboarding state must never be committed.
- The built-in rate limiter is a single-instance baseline. Multi-replica production
  deployments should use a shared store such as Redis and add tenant-aware quotas.
- Rotate a credential immediately if it is suspected to have been exposed.

## Upstream dependency advisories

As of 19 July 2026, `npm audit --omit=dev` reports public advisories inherited
through the latest `@solana/web3.js` 1.x release: GHSA-3gc7-fjrx-p6mg
(`bigint-buffer`) and GHSA-w5hq-g745-h8pq (`uuid`). No non-breaking patched
dependency path is currently published. The transaction-onboarding POST route is disabled
outside local development, reducing exposure while the upstream migration is evaluated.

Do not run `npm audit fix --force`: npm currently proposes incompatible Solana package
downgrades. Dependabot is enabled to surface a safe upstream fix when one becomes available.
