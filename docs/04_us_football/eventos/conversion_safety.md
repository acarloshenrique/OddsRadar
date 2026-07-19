# Evento `conversion_safety`

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Origem

`assets/scores/schemas/usfootball/conversion_safety.json`

## Descrição

A safety that happens during a conversion play: Ball carrier tackled or forced out of own end zone. Ball dead in teams end zone with defending team being responsible for ball being there. Infringements in own end zone. Scoring play that results in 1 point being awarded to the scoring team.
This action *can be followed up with updates* - new messages with the same action id can update this action.

## Propriedades identificadas

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---:|---|
| `Action` | `['string']` | sim | Action Type |
| `ActionScoreDelta` | `['object']` | não | Shows the change to the score caused by the action. See `Score` for the current score of the game. |
| `Clock` | `['object', 'null']` | sim | Game clock |
| `Confirmed` | `['boolean']` | sim | Action confirmation status. This indicates an action that actually happened, as opposed to _possible_ actions, however the final confirmation is still pending and will be sent with the same action ID, and potentially more information related to the action. An unconfirmed event is closer in time to the event happening, as confirmation could be delayed by events on field. Take this in account when handling the events |
| `Down` | `['object', 'null']` | sim | Current down info |
| `FollowsAction` | `['number']` | não | Action ID of a previous action that originated this action. It is used to indicate actions that may need to be discarded as a unit |
| `InPlayInfo` | `['object', 'null']` | sim | Data about current play state |
| `KickoffInfo` | `['object', 'null']` | sim | Kick-off information |
| `Participant` | `['number']` | sim | Referenced participant number (`Participant1` vs `Participant2`). Home/away mapping is provided by the `Participant1IsHome` flag on the fixture |
| `PossibleEvent` | `['object', 'null']` | não | Possible events happening during the game, not associated to a particular team. To be confirmed by relevant events later on. This is different from an unconfirmed event, as in we are only indicating a possibility of the event, the event itself may never happen |
| `Score` | `['object', 'null']` | sim | Score information, referencing the current score of the game, not the change caused by this action. Score is provided in actions that can modify the score-line |

## Tratamento recomendado

- Preserve o payload bruto.
- Normalize `fixtureId`, `seq`, `Ts` e `action`.
- Valide com JSON Schema sem descartar mensagens desconhecidas; envie incompatibilidades para quarentena.
