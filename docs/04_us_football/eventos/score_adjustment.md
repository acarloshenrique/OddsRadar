# Evento `score_adjustment`

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Origem

`assets/scores/schemas/usfootball/score_adjustment.json`

## Descrição

Scores adjustment. In cases when there missed scoring data updates (touchdown, field_goal, etc) or if there were no updates for quarter due to unforeseen circumstances, there could be scores adjustment sent that will update ONLY the main score for a give quarter or overtime. Once that happens, the other stats in the given quarter will not be accurate any more.
This action is *confirmed automatically* and will not be followed up with a confirmation message.

## Propriedades identificadas

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---:|---|
| `Action` | `['string']` | sim | Action Type |
| `Clock` | `['object', 'null']` | não | Game clock |
| `Data` | `['object']` | sim | Action specific info |
| `Score` | `['object', 'null']` | não | Score information, referencing the current score of the game, not the change caused by this action. Score is provided in actions that can modify the score-line |

## Tratamento recomendado

- Preserve o payload bruto.
- Normalize `fixtureId`, `seq`, `Ts` e `action`.
- Valide com JSON Schema sem descartar mensagens desconhecidas; envie incompatibilidades para quarentena.
