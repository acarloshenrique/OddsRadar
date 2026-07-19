# Convenções da API

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Base URL

`https://txline-dev.txodds.com/api`

## Datas e intervalos

Os endpoints de updates usam `epochDay`, `hourOfDay` e, em alguns casos, `interval`. Calcule tudo em UTC.

```python
from datetime import datetime, timezone

def epoch_day_and_hour(ts_ms: int) -> tuple[int, int]:
    dt = datetime.fromtimestamp(ts_ms / 1000, tz=timezone.utc)
    epoch_day = int(dt.timestamp() // 86400)
    return epoch_day, dt.hour
```

## Campos com diferenças de capitalização

O feed pode expor `Seq`/`seq`, `FixtureId`/`fixtureId` e `Ts`/`ts`. A camada de ingestão deve aceitar ambas as formas e normalizar internamente.
