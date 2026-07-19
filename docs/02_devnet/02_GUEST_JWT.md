# Guest JWT

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Endpoint

`POST https://txline-dev.txodds.com/auth/guest/start`

O JWT identifica uma sessão convidada e deve ser enviado como `Authorization: Bearer <jwt>` nas chamadas da API.

## Python

```python
import httpx

async def start_guest_session() -> str:
    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post("https://txline-dev.txodds.com/auth/guest/start")
        response.raise_for_status()
        payload = response.json()
        return payload.get("jwt") or payload.get("token")
```

## Renovação

Se o JWT expirar, gere outro no mesmo host Devnet. Normalmente não é necessário reativar o API Token enquanto a assinatura e o token continuarem válidos.
