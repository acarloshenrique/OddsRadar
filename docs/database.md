# PostgreSQL 17 + pgvector design

## Recommended tables

- `raw_api_payloads`
- `competitions`
- `teams`
- `players`
- `matches`
- `lineups`
- `match_events`
- `substitutions`
- `player_match_stats`
- `team_match_stats`
- `player_profiles`
- `team_state_snapshots`
- `situations`
- `situation_outcomes`
- `observations`
- `decision_runs`
- `decision_artifacts`

## Vector columns

Use vectors for semantic/contextual retrieval, not as replacements for facts.

Potential vector fields:

- player profile narrative
- tactical situation narrative
- observation narrative
- decision artifact summary

## Situation model

A situation should preserve:

- minute and phase
- score state
- competition
- home/away
- formation
- team state
- opponent state
- player entering
- player leaving
- role delta
- metrics before event
- metrics after 5, 10 and 15 minutes
- final outcome
- completeness score
- embedding

## First validation task

Before implementing production RAG, map the TxLINE API coverage against every required field.

Classify each field as:

- available directly
- derivable
- missing
- uncertain
- too expensive / rate-limited

The result should be an API coverage matrix.
