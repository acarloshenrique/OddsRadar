# Evento `possible`

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Origem

`assets/scores/schemas/usfootball/possible.json`

## Descrição

Indicates a possible situation, which will be confirmed by the relevant events later on. This is different from an unconfirmed event, as in we are only raising a possibility of the event, the event itself may never happen. The contents of the Data field depend on the presence of a Participant field in the action. If present, we indicate a possible event linked to that participant. It not present, we indicate a possible event for the game in itself. Fields are annotated with `Participant event` or `Game event` if relevant.
This action is *confirmed automatically* and will not be followed up with a confirmation message.

## Propriedades identificadas

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---:|---|
| `Action` | `['string']` | sim | Action Type |
| `Clock` | `['object', 'null']` | sim | Game clock |
| `Data` | `['object']` | sim | Action specific info |
| `FollowsAction` | `['number']` | não | Action ID of a previous action that originated this action. It is used to indicate actions that may need to be discarded as a unit |
| `Parti1State` | `['object', 'null']` | não | State for the `Participant1`. Home/away mapping is provided by the `Participant1IsHome` flag on the fixture |
| `Parti2State` | `['object', 'null']` | não | State for the `Participant2`. Home/away mapping is provided by the `Participant1IsHome` flag on the fixture |
| `Participant` | `['number']` | não | Referenced participant number (`Participant1` vs `Participant2`). Home/away mapping is provided by the `Participant1IsHome` flag on the fixture |
| `PossibleEvent` | `['object', 'null']` | não | Possible events happening during the game, not associated to a particular team. To be confirmed by relevant events later on. This is different from an unconfirmed event, as in we are only indicating a possibility of the event, the event itself may never happen |

## Tratamento recomendado

- Preserve o payload bruto.
- Normalize `fixtureId`, `seq`, `Ts` e `action`.
- Valide com JSON Schema sem descartar mensagens desconhecidas; envie incompatibilidades para quarentena.
