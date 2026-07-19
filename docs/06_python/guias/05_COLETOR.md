# Pipeline do coletor

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Ordem recomendada

1. Descobrir fixture.
2. Buscar snapshot inicial.
3. Persistir eventos por sequência.
4. Abrir SSE.
5. Deduplicar por `(fixture_id, seq, action_hash)`.
6. Detectar lacunas de sequência.
7. Recuperar lacunas por snapshot/historical.
8. Atualizar estado derivado.
9. Só então executar regras de decisão.

## Idempotência

Use `INSERT ... ON CONFLICT DO NOTHING` no evento bruto e uma transação separada para atualizar o estado agregado.
