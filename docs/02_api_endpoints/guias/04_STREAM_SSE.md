# Streaming de scores via SSE

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Endpoint

```text
GET https://txline-dev.txodds.com/api/scores/stream
```

## Comportamento

Uma conexão aberta indica que autenticação e pedido foram aceitos, mas não garante que existam mensagens naquele instante. O jogo precisa estar coberto e produzindo eventos.

## Requisitos do cliente

- Reconexão com backoff.
- Parser de eventos SSE multilinha.
- Deduplicação por `(fixture_id, seq)`.
- Persistência antes da interpretação.
- Heartbeat/timeout de inatividade.

## Python

Veja [cliente SSE](../python/03_CLIENTE_SSE.md).
