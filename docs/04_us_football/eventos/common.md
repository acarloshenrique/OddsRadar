# Evento `common`

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Origem

`assets/scores/schemas/usfootball/common.json`

## Descrição

Format of fields that can appear in all Fixture Actions

## Propriedades identificadas

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---:|---|
| `ConnectionId` | `['number']` | não | Internal ID of the connection |
| `FixtureId` | `['number']` | não | The normative Id of the fixture |
| `GlobalSeq` | `['number']` | não | Global update sequence. When tracking event sequence numbers, use `Seq` instead. |
| `Id` | `['number']` | não | Action ID. Messages for the same action will have the same action ID. For example, an unconfirmed action followed by a confirmation |
| `Seq` | `['number']` | não | Update sequence number for a fixture |
| `ServerId` | `['string']` | não | Internal ID of the server that handled the action |
| `TracingInfo` | `['object']` | não | Observability information for the action. Relevant if issues are reported. |
| `Ts` | `['number']` | não | Timestamp of the update |
| `Type` | `['string']` | não | Sport Type |
| `UserId` | `['string']` | não | Internal ID of the user that sent the action |
| `OvertimeNumber` | `['number', 'null']` | não | Additional field included only for Overtime periods. The value is the current Overtime |
| `StatusId` | `['number']` | não | The ID for the current game period. See [StatusId](#status-id) |
| `VirtualFixture` | `['null', 'boolean']` | não | If true, the fixture is a virtual fixture, used to replay events of an existing fixture for test purposes. |

## Tratamento recomendado

- Preserve o payload bruto.
- Normalize `fixtureId`, `seq`, `Ts` e `action`.
- Valide com JSON Schema sem descartar mensagens desconhecidas; envie incompatibilidades para quarentena.
