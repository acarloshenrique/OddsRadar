# Evento `start_overtime`

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Origem

`assets/scores/schemas/usfootball/start_overtime.json`

## Descrição

Indicates start of an overtime period. Used for NCAAF games for the first OT period, which doesn't start overtime with a kickoff. Optional for other OT periods in NCAA.

## Propriedades identificadas

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---:|---|
| `Action` | `['string']` | sim | Action Type |
| `Clock` | `['object', 'null']` | não | Game clock |
| `Confirmed` | `['boolean']` | sim | Action confirmation status. This indicates an action that actually happened, as opposed to _possible_ actions, however the final confirmation is still pending and will be sent with the same action ID, and potentially more information related to the action. An unconfirmed event is closer in time to the event happening, as confirmation could be delayed by events on field. Take this in account when handling the events |
| `Data` | `['object']` | sim | Action specific info |
| `Down` | `['object', 'null']` | sim | Current down info |
| `InPlayInfo` | `['object', 'null']` | sim | Data about current play state |
| `KickoffInfo` | `['object', 'null']` | sim | Kick-off information |
| `Parti1State` | `['object', 'null']` | não | State for the `Participant1`. Home/away mapping is provided by the `Participant1IsHome` flag on the fixture |
| `Parti2State` | `['object', 'null']` | não | State for the `Participant2`. Home/away mapping is provided by the `Participant1IsHome` flag on the fixture |

## Tratamento recomendado

- Preserve o payload bruto.
- Normalize `fixtureId`, `seq`, `Ts` e `action`.
- Valide com JSON Schema sem descartar mensagens desconhecidas; envie incompatibilidades para quarentena.
