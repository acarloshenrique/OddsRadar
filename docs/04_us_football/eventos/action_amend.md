# Evento `action_amend`

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Origem

`assets/scores/schemas/usfootball/action_amend.json`

## Descrição

Amends an action that was previously sent. The Id field should match the Id of the action to amend. The Action name should match (same action type). Previous is the previous payload sent for the action, so they payload can vary depending on the action being amended. New contains the new values for that action, to replace the previous one. The fields amended are usually fields like PlayerId or Timestamp, that shouldn't have an impact on the game state itself (no changes to score, scrimmage, etc). Important note: the status id associated to this action will match the status id of the action being amended. For example, an amend during Q2 of an action that happened in Q1, will display Q1 in the status id.
This action is *confirmed automatically* and will not be followed up with a confirmation message.

## Propriedades identificadas

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---:|---|
| `Action` | `['string']` | sim | Action Type |
| `ActionPlayerStatsDelta` | `['object']` | não | Shows the change to player statistics caused by the action. See `PlayerStats` for the current player statistics of the game. |
| `Clock` | `['object', 'null']` | sim | Game clock |
| `Data` | `['object']` | sim | Action specific info |
| `FollowsAction` | `['number']` | não | Action ID of a previous action that originated this action. It is used to indicate actions that may need to be discarded as a unit |
| `PlayerStats` | `['object', 'null']` | não | Player statistics |
| `Score` | `['object', 'null']` | não | Score information, referencing the current score of the game, not the change caused by this action. Score is provided in actions that can modify the score-line |

## Tratamento recomendado

- Preserve o payload bruto.
- Normalize `fixtureId`, `seq`, `Ts` e `action`.
- Valide com JSON Schema sem descartar mensagens desconhecidas; envie incompatibilidades para quarentena.
