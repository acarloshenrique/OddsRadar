# OddsRadar Agent — 90-second demo script

## 0–15 seconds — Problem

“Live football markets move every second, but most screens only show changing numbers. They do not explain what changed, how large the movement was, or which evidence supports the interpretation.”

Show the OddsRadar landing view and the visible data-source badge.

## 15–30 seconds — Select the match

Select **World Cup Final - Match 104**. Point out the official kickoff, scheduled status, scenario warning, previous odds, and current odds. Then switch to **Third Place - Match 103**.

“The same interface works in mock mode for a reliable demo and in live mode through TxLINE snapshots.”

## 30–52 seconds — Deterministic calculation

Show the implied probability card.

"The two fixture slots come from FIFA's official schedule. In mock mode, OddsRadar processes illustrative 1X2 snapshots so the probability normalization and movement detector can be demonstrated without presenting unsupported market prices as live data."

## 52–72 seconds — Explainable agent

Show the alert card.

“The OddsRadar Agent receives those calculated facts plus the confirmed match context. It produces a concise explanation, displays the exact fields used, and reports confidence. The model does not calculate values or execute external actions.”

## 72–84 seconds — Safety and resilience

Point to the safety note and source badge.

“Every response is informational. If the model fails, a deterministic explanation is returned. If TxLINE is unavailable, the app declares the mock fallback instead of silently changing sources.”

## 84–90 seconds — Close

“OddsRadar turns live football odds movement into explainable match intelligence — powered by TxLINE and designed for fans, analysts, and data products.”
