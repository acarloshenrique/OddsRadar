# OddsRadar Agent — 60-second pitch

OddsRadar Agent is an explainable football market-intelligence layer built for TxLINE.

During a match, odds and scores change quickly, but most products only display numbers. OddsRadar converts those movements into concise, explainable alerts.

The system accepts fixture, odds, and score snapshots through a typed TxLINE adapter, normalizes the 1X2 market, calculates implied probability changes, and classifies movement with deterministic logic. A bounded explanation agent then describes what changed and why it matters using only the verified evidence supplied to it.

Every alert exposes its evidence, data source, confidence, and safety positioning. For judging, a versioned four-frame replay makes the whole experience deterministic and testable without a wallet or paid account. The interface labels this data as illustrative; it never impersonates a live feed.

When provider activation is available, the same domain contracts switch to TxLINE snapshots without changing the analysis or explanation layers. If either provider is unavailable, transparent fallbacks preserve the experience without hiding the source change.

OddsRadar is not an execution product. It is an informational intelligence layer for fans, analysts, media products, and builders who need to understand live market movement through traceable sports data.
