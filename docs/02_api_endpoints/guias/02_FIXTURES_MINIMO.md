# Fixtures: uso mínimo para US Football

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Finalidade

Fixtures indicam quais partidas existem e quais podem ter cobertura de scores. Embora este pacote não documente o produto completo de fixtures, o decide_stack precisa capturar pelo menos:

- FixtureId
- competição/grupo
- participantes
- horário de início
- estado da partida
- cobertura de scores

## Endpoints observados

```text
GET /fixtures/snapshot
GET /fixtures/updates/{epochDay}/{hourOfDay}
GET /fixtures/validation?fixtureId={id}&timestamp={ts}
```

## Uso no decide_stack

Use fixtures para descobrir IDs válidos. Não use IDs fixos dos exemplos em produção.
