# Contributing

This repository contains the OddsRadar Agent hackathon MVP and is organized for a clean Git handoff.

## Local setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

On PowerShell:

```powershell
npm install
Copy-Item .env.example .env.local
npm run dev
```

## Before opening a PR or creating a final commit

Run:

```bash
npm test
npm run typecheck
npm run build
```

## Repository hygiene

- Do not commit credentials or tokens. Keep secrets only in `.env.local`.
- Do not commit generated folders such as `node_modules/`, `.next/`, `dist/`, `build/`, or coverage output.
- Keep user-facing behavior deterministic when the model layer is unavailable.
- Preserve the visible safety note and provenance signaling in UI changes.

## Suggested commit scope

- Source changes in `app/`, `components/`, `lib/`, `scripts/`, and `tests/`
- Documentation updates in `README.md` and `docs/`
- Config changes that are required to build, test, or run the project

## Documentation map

- [README.md](README.md): project overview, setup, environment, API, and demo flow
- [docs/architecture.md](docs/architecture.md): application architecture
- [docs/demo-script.md](docs/demo-script.md): short demo path for reviewers
- [docs/txline-integration.md](docs/txline-integration.md): live-mode validation contract
- [docs/INDEX.md](docs/INDEX.md): broader document index
