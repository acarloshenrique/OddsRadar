# Scores: endpoints de leitura

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Snapshot por fixture

```text
GET /scores/snapshot/{fixtureId}
GET /scores/snapshot/{fixtureId}?asOf={timestamp_ms}
```

Retorna o estado conhecido da fixture e/ou a sequência de mensagens necessária para reconstruí-lo.

## Updates recentes por fixture

```text
GET /scores/updates/{fixtureId}
```

## Updates por intervalo UTC

```text
GET /scores/updates/{epochDay}/{hourOfDay}/{interval}
```

## Histórico

```text
GET /scores/historical/{fixtureId}
```

Use para replay de partidas concluídas dentro da janela histórica oferecida pelo serviço.

## Sequência

`seq` começa em 1 e cresce por fixture. Nunca envie `seq=0` para validação. Capture o valor real de um evento recebido.
