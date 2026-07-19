# GET /api/odds/stream

**Nome:** Odds SSE
**Confiança:** Confirmado
**Autenticação:** Authorization + X-Api-Token



## Finalidade

Stream SSE de odds permitidas.

## Parâmetros

| Nome | Local | Tipo | Observação |
|---|---|---|---|
| — | — | — | Nenhum parâmetro confirmado |

## Body

Nenhum body.

## Headers

`Authorization: Bearer <guest-jwt>` e `X-Api-Token: <api-token>`.

## Resposta

O schema integral de resposta não está presente como OpenAPI local. A primeira chamada real deve ser capturada integralmente e armazenada em `evidence/live_responses/`.

## Erros a testar

- 400 para parâmetros ausentes ou inválidos;
- 401 para JWT ausente/expirado;
- 403 para tier, liga ou API token sem acesso;
- 404 para fixture inexistente;
- 429 para rate limit;
- 5xx para falhas transitórias.

## Evidências

- `examples/mainnet/scripts/subscription_free_tier.ts:89` — `const streamUrl = `${config.API_BASE_URL}/odds/stream`;`
- `examples/devnet/scripts/subscription_free_tier.ts:88` — `const streamUrl = `${config.API_BASE_URL}/odds/stream`;`
- `documentation/examples/streaming-data.mdx:122` — `const streamUrl = "https://txline.txodds.com/api/odds/stream";`
- `documentation/examples/streaming-data.mdx:122` — `const streamUrl = "https://txline.txodds.com/api/odds/stream";`
- `documentation/examples/streaming-data.mdx:141` — `Use `https://txline-dev.txodds.com/api/odds/stream` for a devnet subscription.`
- `documentation/examples/streaming-data.mdx:141` — `Use `https://txline-dev.txodds.com/api/odds/stream` for a devnet subscription.`

## Teste Python mínimo

```python
response = await client.request(
    "GET",
    "/api/odds/stream",
)
response.raise_for_status()
payload = response.json()
```
