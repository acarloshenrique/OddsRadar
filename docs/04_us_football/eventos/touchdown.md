# Evento `touchdown`

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Origem

`assets/scores/schemas/usfootball/touchdown.json`

## Descrição

Scoring play from advancing the ball into the opponent's end zone. Clock, PlayerId, and Type can be modified via action amend.
This action *can be followed up with updates* - new messages with the same action id can update this action.

## Propriedades identificadas

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---:|---|
| `Action` | `['string']` | sim | Action Type |
| `ActionScoreDelta` | `['object']` | não | Shows the change to the score caused by the action. See `Score` for the current score of the game. |
| `ActionPlayerStatsDelta` | `['object']` | não | Shows the change to player statistics caused by the action. See `PlayerStats` for the current player statistics of the game. |
| `Clock` | `['object', 'null']` | sim | Game clock |
| `Confirmed` | `['boolean']` | sim | Action confirmation status. This indicates an action that actually happened, as opposed to _possible_ actions, however the final confirmation is still pending and will be sent with the same action ID, and potentially more information related to the action. An unconfirmed event is closer in time to the event happening, as confirmation could be delayed by events on field. Take this in account when handling the events |
| `Data` | `['object']` | sim | Action specific info |
| `Down` | `['object', 'null']` | não | Current down info |
| `Parti1State` | `['object', 'null']` | não | State for the `Participant1`. Home/away mapping is provided by the `Participant1IsHome` flag on the fixture |
| `Parti2State` | `['object', 'null']` | não | State for the `Participant2`. Home/away mapping is provided by the `Participant1IsHome` flag on the fixture |
| `Participant` | `['number']` | não | Referenced participant number (`Participant1` vs `Participant2`). Home/away mapping is provided by the `Participant1IsHome` flag on the fixture |
| `PlayerStats` | `['object', 'null']` | não | Player statistics |
| `Score` | `['object', 'null']` | sim | Score information, referencing the current score of the game, not the change caused by this action. Score is provided in actions that can modify the score-line |
| `FollowsAction` | `['number']` | não | Action ID of a previous action that originated this action. It is used to indicate actions that may need to be discarded as a unit |

## Tratamento recomendado

- Preserve o payload bruto.
- Normalize `fixtureId`, `seq`, `Ts` e `action`.
- Valide com JSON Schema sem descartar mensagens desconhecidas; envie incompatibilidades para quarentena.
