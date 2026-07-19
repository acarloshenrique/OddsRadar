# Normalização dos payloads

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

```python
def pick(payload: dict, *names: str):
    for name in names:
        if name in payload:
            return payload[name]
    return None

def normalize_score_event(raw: dict) -> dict:
    return {
        "fixture_id": pick(raw, "fixtureId", "FixtureId"),
        "seq": pick(raw, "seq", "Seq"),
        "ts_ms": pick(raw, "ts", "Ts", "timestamp"),
        "action": pick(raw, "action", "Action"),
        "status_id": pick(raw, "statusId", "StatusId"),
        "period": pick(raw, "period", "Period"),
        "raw": raw,
    }
```

Rejeite apenas mensagens sem identidade mínima; mensagens com campos novos devem permanecer armazenadas para compatibilidade futura.
