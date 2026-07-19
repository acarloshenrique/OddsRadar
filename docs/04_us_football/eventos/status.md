# Evento `status`

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Origem

`assets/scores/schemas/usfootball/status.json`

## Descrição

Sets the current game status/period. It can be deleted/canceled. Overtime is signalled with an additional field included only during overtime.
This action *can be followed up with updates* - new messages with the same action id can update this action.

## Propriedades identificadas

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---:|---|
| `Action` | `['string']` | sim | Action Type |
| `Clock` | `['object', 'null']` | não | Game clock |
| `Data` | `['object']` | sim | Action specific info |
| `InPlayInfo` | `['object', 'null']` | não | Data about current play state |
| `Parti1State` | `['object', 'null']` | não | State for the `Participant1`. Home/away mapping is provided by the `Participant1IsHome` flag on the fixture |
| `Parti2State` | `['object', 'null']` | não | State for the `Participant2`. Home/away mapping is provided by the `Participant1IsHome` flag on the fixture |
| `Score` | `['object', 'null']` | não | Score information, referencing the current score of the game, not the change caused by this action. Score is provided in actions that can modify the score-line |

## Tratamento recomendado

- Preserve o payload bruto.
- Normalize `fixtureId`, `seq`, `Ts` e `action`.
- Valide com JSON Schema sem descartar mensagens desconhecidas; envie incompatibilidades para quarentena.
