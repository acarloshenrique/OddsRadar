# Eventos críticos para decisão

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Pontuação

- `touchdown`
- `field_goal`
- `1pt_conversion`
- `2pt_conversion`
- `safety`
- `defensive_conversion`
- `score_adjustment`
- `game_finalised`

## Posse e jogada

- `snap`
- `pass`
- `rush`
- `punt`
- `kickoff`
- `fumble`
- `end_play`
- `possession`

## Integridade do histórico

- `action_amend`
- `action_discarded`
- `clock_adjustment`
- `player_stats_adjustment`
- `scrimmage_adjust`

## Operação/cobertura

- `connected`
- `disconnected`
- `coverage_update`
- `standby`
- `suspend`

O decide_stack não deve interpretar apenas eventos de placar. Correções, descartes e ajustes podem invalidar uma conclusão anterior.
