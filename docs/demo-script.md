# OddsRadar Agent — 90-second demo script

## Before the clock starts

- Run with `TXLINE_MODE=mock`.
- Open `http://localhost:3000`.
- Keep **Spain vs Argentina — Final** selected.
- Confirm the badge reads **Illustrative replay** and the TxLINE card reads **Replay ready**.
- Preflight all four frames for both Spain vs Argentina and France vs England; confirm score, odds, severity, deterministic insight, badge, and safety note update correctly.

## 0–12 seconds — Problem

"Markets move every second, but most products only show another number. OddsRadar explains what changed, how large it was, and exactly which evidence supports the alert."

Point to the headline and the three proof chips: deterministic math, evidence-bound agent, and TxLINE-ready adapter.

## 12–25 seconds — Transparent scenario

"The finalists and match schedule are current. For judging, the market sequence is an explicitly labelled illustrative replay — deterministic, reproducible, and available without an account."

Point to **Illustrative replay**, the disclaimer, and the four replay frames.

## 25–52 seconds — Run the signal

Click **Run replay**.

1. At **Opening baseline**, point to the 1X2 prices.
2. At **Spain opener**, point to the score, critical movement, and largest probability shift.
3. At **Argentina equalizer**, point to the market resetting from new evidence.
4. At **Late pressure**, confirm the score remains 1-1 and the explanation does not invent a goal, penalty, VAR review, or card.

"The math, severity, and evidence are computed before any language model runs. The same frame always produces the same signal."

## 52–70 seconds — Explainable agent

Point to **Agent alert**, **What changed**, **Why it matters**, **Evidence used**, and confidence.

"The explanation is bounded by calculated facts. If an AI provider is absent, the deterministic agent still produces the complete, grounded explanation."

## 70–82 seconds — TxLINE readiness

Point to the compact **TxLINE integration** card.

"The Devnet subscription transaction is confirmed. API activation is still blocked by HTTP 403 under provider review, so this demo uses the explicitly illustrative replay and makes no live-homologation claim."

## 82–90 seconds — Close

"OddsRadar turns fast market movement into auditable match intelligence: explainable for users, reliable for builders, and ready for TxLINE."

## Judge questions

- **Is this live market data?** No. The current run is an explicitly labelled illustrative replay. The Devnet subscription is confirmed, but API activation remains blocked by HTTP 403; live data is not homologated.
- **Does the LLM calculate the probabilities?** No. Pure deterministic functions calculate probabilities, deltas, overround, and severity.
- **Can I test without a wallet or paid account?** Yes. Start the app in mock mode and run either multi-frame scenario.
- **What happens when a provider fails?** The source change is visible and the app falls back to the versioned replay.
