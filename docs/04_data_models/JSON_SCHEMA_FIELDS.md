# Campos por schema

## basketball/2pt_attempt.json
- Título: 2pt_attempt
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/3pt_attempt.json
- Título: 3pt_attempt
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/action_amend.json
- Título: action_amend
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: `BasketballTwoPoints`, `BasketballThreePoints`, `BasketballFoul`, `BasketballTurnover`, `BasketballRebound`, `BasketballFreeThrow`, `BasketballSubstitution`

## basketball/action_discarded.json
- Título: action_discarded
- Propriedades: —
- Obrigatórias: `Action`, `ConnectionId`, `FixtureId`, `Id`, `Parti1State`, `Parti2State`, `Possession`, `Score`, `Seq`, `Ts`
- Definições locais: —

## basketball/clock_adjustment.json
- Título: clock_adjustment
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/comment.json
- Título: comment
- Propriedades: —
- Obrigatórias: `Action`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `Ts`
- Definições locais: —

## basketball/common.json
- Título: Common Fields Schema
- Propriedades: `ConnectionId`, `FixtureId`, `GlobalSeq`, `Id`, `Seq`, `ServerId`, `TracingInfo`, `Ts`, `Type`, `UserId`, `StatusId`, `OvertimeNumber`, `VirtualFixture`
- Obrigatórias: —
- Definições locais: `Clock`, `PlayerData`, `PlayerLineupData`, `LineupData`, `PartiState`, `Score`, `ScoreParticipant`, `ScoreParticipantPeriod`, `PlayerStatsForParticipants`, `PlayerStats`, `PlayersOnCourt`, `PlayerOnCourtFlag`

## basketball/connected.json
- Título: connected
- Propriedades: —
- Obrigatórias: `Action`, `Confirmed`, `ConnectionId`, `ConnectionServerId`, `ConnectionType`, `FixtureId`, `Id`, `Seq`, `Ts`
- Definições locais: —

## basketball/coverage_update.json
- Título: coverage_update
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/disconnected.json
- Título: disconnected
- Propriedades: —
- Obrigatórias: `Action`, `Confirmed`, `ConnectionId`, `ConnectionServerId`, `ConnectionType`, `FixtureId`, `Id`, `Seq`, `Ts`
- Definições locais: —

## basketball/fast_break.json
- Título: fast_break
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/foul.json
- Título: foul
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Participant`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/free_throw_attempt.json
- Título: free_throw_attempt
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Parti1State`, `Parti2State`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/free_throws.json
- Título: free_throws
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Participant`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/game_finalised.json
- Título: game_finalised
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/held_ball.json
- Título: held_ball
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/injury.json
- Título: injury
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Parti1State`, `Parti2State`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/instant_replay.json
- Título: instant_replay
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/instant_replay_end.json
- Título: instant_replay_end
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Parti1State`, `Parti2State`, `PossibleChallenge`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/jersey.json
- Título: jersey
- Propriedades: —
- Obrigatórias: `Action`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Participant`, `Seq`, `Ts`, `Type`
- Definições locais: —

## basketball/lineup.json
- Título: lineup
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `FixtureId`, `Id`, `Parti1State`, `Parti2State`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/lineups.json
- Título: lineups
- Propriedades: —
- Obrigatórias: `Action`, `Confirmed`, `FixtureId`, `Id`, `Lineups`, `Seq`, `Ts`
- Definições locais: —

## basketball/player_disqualified.json
- Título: player_disqualified
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/player_stats_adjustment.json
- Título: player_stats_adjustment
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Parti1State`, `Parti2State`, `PlayerStats`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/players_on_court_adjustment.json
- Título: players_on_court_adjustment
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/players_on_the_court.json
- Título: players_on_the_court
- Propriedades: —
- Obrigatórias: `Action`, `Confirmed`, `ConnectionId`, `FixtureId`, `Id`, `Seq`, `Ts`, `Type`
- Definições locais: —

## basketball/players_warming_up.json
- Título: players_warming_up
- Propriedades: —
- Obrigatórias: `Action`, `Confirmed`, `ConnectionId`, `FixtureId`, `Id`, `Seq`, `Ts`, `Type`
- Definições locais: —

## basketball/possession.json
- Título: possession
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/possession_arrow.json
- Título: possession_arrow
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/possible.json
- Título: possible
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Parti1State`, `Parti2State`, `PossibleChallenge`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/rebound.json
- Título: rebound
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Parti1State`, `Parti2State`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/score_adjustment.json
- Título: score_adjustment
- Propriedades: —
- Obrigatórias: `Action`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Parti1State`, `Parti2State`, `Score`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/standby.json
- Título: standby
- Propriedades: —
- Obrigatórias: `Action`, `Confirmed`, `ConnectionId`, `FixtureId`, `Id`, `Seq`, `Ts`, `Type`
- Definições locais: —

## basketball/status.json
- Título: status
- Propriedades: —
- Obrigatórias: `Action`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `Ts`, `Type`
- Definições locais: —

## basketball/substitution.json
- Título: substitution
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Parti1State`, `Parti2State`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/suspend.json
- Título: suspend
- Propriedades: —
- Obrigatórias: `Action`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `Ts`
- Definições locais: —

## basketball/team_stats_adjustment.json
- Título: team_stats_adjustment
- Propriedades: —
- Obrigatórias: `Action`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Parti1State`, `Parti2State`, `Score`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/timeout.json
- Título: timeout
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/timeout_ended.json
- Título: timeout_ended
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `TVTimeoutActive`, `Parti1State`, `Parti2State`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/tipoff.json
- Título: tipoff
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/turnover.json
- Título: turnover
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Parti1State`, `Parti2State`, `Possession`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## basketball/venue.json
- Título: venue
- Propriedades: —
- Obrigatórias: `Action`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `Ts`, `Type`
- Definições locais: —

## usfootball/1pt_conversion.json
- Título: 1pt_conversion
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Participant`, `Score`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/1pt_conversion_attempt.json
- Título: 1pt_conversion_attempt
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Down`, `FixtureId`, `Id`, `Participant`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/1pt_safety.json
- Título: 1pt_safety
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Down`, `FixtureId`, `Id`, `InPlayInfo`, `KickoffInfo`, `Participant`, `Score`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/2pt_conversion.json
- Título: 2pt_conversion
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Participant`, `Score`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/2pt_conversion_attempt.json
- Título: 2pt_conversion_attempt
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Down`, `FixtureId`, `Id`, `Participant`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/action_amend.json
- Título: action_amend
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: `UsFootballRush`, `UsFootballPass`, `UsFootballTouchdown`

## usfootball/action_discarded.json
- Título: action_discarded
- Propriedades: —
- Obrigatórias: `Action`, `ConnectionId`, `FixtureId`, `Id`, `Seq`, `Ts`
- Definições locais: —

## usfootball/clock_adjustment.json
- Título: clock_adjustment
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/coin_toss.json
- Título: coin_toss
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/comment.json
- Título: comment
- Propriedades: —
- Obrigatórias: `Action`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `Ts`
- Definições locais: —

## usfootball/common.json
- Título: Common Fields Schema
- Propriedades: `ConnectionId`, `FixtureId`, `GlobalSeq`, `Id`, `Seq`, `ServerId`, `TracingInfo`, `Ts`, `Type`, `UserId`, `OvertimeNumber`, `StatusId`, `VirtualFixture`
- Obrigatórias: —
- Definições locais: `Clock`, `PlayerData`, `PlayerLineupData`, `LineupData`, `Score`, `ScoreParticipant`, `ScoreParticipantPeriod`, `KickoffInfo`, `Down`, `InPlayInfo`, `PartiState`, `PossiblePartyEvent`, `PossibleEvent`, `PlayerStatsForParticipants`, `PlayerStats`, `PlayerPassStats`, `PasserStats`, `ReceiverStats`, `StatsNYDT`, `StatsNYD`, `StatsN`

## usfootball/connected.json
- Título: connected
- Propriedades: —
- Obrigatórias: `Action`, `Confirmed`, `ConnectionId`, `ConnectionServerId`, `ConnectionType`, `FixtureId`, `Id`, `Seq`, `Ts`
- Definições locais: —

## usfootball/conversion_safety.json
- Título: conversion_safety
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Down`, `FixtureId`, `Id`, `InPlayInfo`, `KickoffInfo`, `Participant`, `Score`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/coverage_update.json
- Título: coverage_update
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/defensive_conversion.json
- Título: defensive_conversion
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Participant`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/disconnected.json
- Título: disconnected
- Propriedades: —
- Obrigatórias: `Action`, `Confirmed`, `ConnectionId`, `ConnectionServerId`, `ConnectionType`, `FixtureId`, `Id`, `Seq`, `Ts`
- Definições locais: —

## usfootball/end_play.json
- Título: end_play
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `InPlayInfo`, `KickoffInfo`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/field_goal.json
- Título: field_goal
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Participant`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/fumble.json
- Título: fumble
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/game_finalised.json
- Título: game_finalised
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/injury.json
- Título: injury
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/instant_replay.json
- Título: instant_replay
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/instant_replay_end.json
- Título: instant_replay_end
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/jersey.json
- Título: jersey
- Propriedades: —
- Obrigatórias: `Action`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Participant`, `Seq`, `Ts`, `Type`
- Definições locais: —

## usfootball/kickoff.json
- Título: kickoff
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/kickoff_outcome.json
- Título: kickoff_outcome
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Participant`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/kickoff_team.json
- Título: kickoff_team
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/lateral.json
- Título: lateral
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/lineup.json
- Título: lineup
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `FixtureId`, `Id`, `Parti1State`, `Parti2State`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/lineups.json
- Título: lineups
- Propriedades: —
- Obrigatórias: `Action`, `Confirmed`, `FixtureId`, `Id`, `Lineups`, `Seq`, `Ts`
- Definições locais: —

## usfootball/pass.json
- Título: pass
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/penalty_flag.json
- Título: penalty_flag
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/pitch.json
- Título: pitch
- Propriedades: —
- Obrigatórias: `Action`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/player_stats_adjustment.json
- Título: player_stats_adjustment
- Propriedades: —
- Obrigatórias: `Action`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/players_lining_up.json
- Título: players_lining_up
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/players_on_the_field.json
- Título: players_on_the_field
- Propriedades: —
- Obrigatórias: `Action`, `Confirmed`, `ConnectionId`, `FixtureId`, `Id`, `Seq`, `Ts`, `Type`
- Definições locais: —

## usfootball/players_warming_up.json
- Título: players_warming_up
- Propriedades: —
- Obrigatórias: `Action`, `Confirmed`, `ConnectionId`, `FixtureId`, `Id`, `Seq`, `Ts`, `Type`
- Definições locais: —

## usfootball/possession.json
- Título: possession
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/possible.json
- Título: possible
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/punt.json
- Título: punt
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Participant`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/rush.json
- Título: rush
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/safety.json
- Título: safety
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Down`, `FixtureId`, `Id`, `InPlayInfo`, `KickoffInfo`, `Participant`, `Score`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/score_adjustment.json
- Título: score_adjustment
- Propriedades: —
- Obrigatórias: `Action`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/scrimmage_adjust.json
- Título: scrimmage_adjust
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/snap.json
- Título: snap
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/standby.json
- Título: standby
- Propriedades: —
- Obrigatórias: `Action`, `Confirmed`, `ConnectionId`, `FixtureId`, `Id`, `Seq`, `Ts`, `Type`
- Definições locais: —

## usfootball/start_overtime.json
- Título: start_overtime
- Propriedades: —
- Obrigatórias: `Action`, `Confirmed`, `ConnectionId`, `Data`, `Down`, `FixtureId`, `Id`, `InPlayInfo`, `KickoffInfo`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/status.json
- Título: status
- Propriedades: —
- Obrigatórias: `Action`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/suspend.json
- Título: suspend
- Propriedades: —
- Obrigatórias: `Action`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `Ts`
- Definições locais: —

## usfootball/timeout.json
- Título: timeout
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/timeout_ended.json
- Título: timeout_ended
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `InPlayInfo`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/touchdown.json
- Título: touchdown
- Propriedades: —
- Obrigatórias: `Action`, `Clock`, `Confirmed`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Score`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —

## usfootball/venue.json
- Título: venue
- Propriedades: —
- Obrigatórias: `Action`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `Ts`, `Type`
- Definições locais: —

## usfootball/weather.json
- Título: weather
- Propriedades: —
- Obrigatórias: `Action`, `ConnectionId`, `Data`, `FixtureId`, `Id`, `Seq`, `StatusId`, `Ts`, `Type`
- Definições locais: —
