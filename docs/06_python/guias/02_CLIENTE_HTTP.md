# Cliente HTTP Python

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

```python
from dataclasses import dataclass
import httpx

@dataclass(slots=True)
class TxLineCredentials:
    jwt: str
    api_token: str

class TxLineClient:
    def __init__(self, credentials: TxLineCredentials) -> None:
        self.client = httpx.AsyncClient(
            base_url="https://txline-dev.txodds.com/api",
            timeout=30,
            headers={
                "Authorization": f"Bearer {credentials.jwt}",
                "X-Api-Token": credentials.api_token,
                "Accept": "application/json",
            },
        )

    async def scores_snapshot(self, fixture_id: int) -> list[dict]:
        response = await self.client.get(f"/scores/snapshot/{fixture_id}")
        response.raise_for_status()
        return response.json()

    async def scores_historical(self, fixture_id: int) -> list[dict]:
        response = await self.client.get(f"/scores/historical/{fixture_id}")
        response.raise_for_status()
        return response.json()

    async def close(self) -> None:
        await self.client.aclose()
```
