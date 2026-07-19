# Endpoints de provas de scores

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Legacy / V2

```text
GET /scores/stat-validation?fixtureId={id}&seq={seq}&statKey={key}
GET /scores/stat-validation?fixtureId={id}&seq={seq}&statKeys=1,2,...
```

- `statKey`: validação simples/legada.
- `statKeys`: múltiplas estatísticas; a ordem deve permanecer estável.

## V3

Os exemplos locais também usam:

```text
GET /scores/stat-validation-v3?fixtureId={id}&seq={seq}&statKeys=...
```

A resposta contém multiproof e folhas. Trate V3 como compatível apenas se o endpoint responder no ambiente atual.

## Timestamp para PDA

Use `validation.summary.updateStats.minTimestamp`, não o relógio atual.
