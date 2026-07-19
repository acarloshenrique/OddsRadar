# Evento `action_discarded`

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Origem

`assets/scores/schemas/usfootball/action_discarded.json`

## Descrição

Deletes previously added action. The action discarded is the action whose Id matches the Id field provided.
This action is *confirmed automatically* and will not be followed up with a confirmation message.

## Propriedades identificadas

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---:|---|
| `Action` | `['string']` | sim | Action Type |
| `Clock` | `['object', 'null']` | não | Game clock |
| `Down` | `['object', 'null']` | não | Current down info |
| `InPlayInfo` | `['object', 'null']` | não | Data about current play state |
| `KickoffInfo` | `['object', 'null']` | não | Kick-off information |
| `Parti1State` | `['object', 'null']` | não | State for the `Participant1`. Home/away mapping is provided by the `Participant1IsHome` flag on the fixture |
| `Parti2State` | `['object', 'null']` | não | State for the `Participant2`. Home/away mapping is provided by the `Participant1IsHome` flag on the fixture |
| `PlayerStats` | `['object', 'null']` | não | Player statistics |
| `Score` | `['object', 'null']` | não | Score information, referencing the current score of the game, not the change caused by this action. Score is provided in actions that can modify the score-line |
| `Data` | `['object']` | não | Action specific info |

## Tratamento recomendado

- Preserve o payload bruto.
- Normalize `fixtureId`, `seq`, `Ts` e `action`.
- Valide com JSON Schema sem descartar mensagens desconhecidas; envie incompatibilidades para quarentena.
