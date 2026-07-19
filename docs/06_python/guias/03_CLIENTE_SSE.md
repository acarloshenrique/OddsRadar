# Cliente SSE Python

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

```python
import asyncio
import json
import httpx

async def stream_scores(jwt: str, api_token: str):
    headers = {
        "Authorization": f"Bearer {jwt}",
        "X-Api-Token": api_token,
        "Accept": "text/event-stream",
        "Cache-Control": "no-cache",
    }
    delay = 1
    while True:
        try:
            async with httpx.AsyncClient(timeout=None) as client:
                async with client.stream("GET", "https://txline-dev.txodds.com/api/scores/stream", headers=headers) as r:
                    r.raise_for_status()
                    delay = 1
                    data_lines = []
                    async for line in r.aiter_lines():
                        if line == "":
                            if data_lines:
                                yield json.loads("\n".join(data_lines))
                                data_lines.clear()
                        elif line.startswith("data:"):
                            data_lines.append(line[5:].lstrip())
        except (httpx.HTTPError, json.JSONDecodeError):
            await asyncio.sleep(delay)
            delay = min(delay * 2, 30)
```

Em produção, adicione métricas, jitter, persistência idempotente e tratamento de eventos SSE nomeados.
