# GET /api/scores/stream

**Nome:** Scores SSE
**Confiança:** Confirmado
**Autenticação:** Authorization + X-Api-Token



## Finalidade

Stream SSE de scores/eventos permitidos.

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

- `examples/mainnet/scripts/subscription_scores_v2a.ts:410` — `const streamUrl = `${config.API_BASE_URL}/scores/stream`;`
- `examples/devnet/scripts/subscription_scores.ts:239` — `const streamUrl = `${config.API_BASE_URL}/scores/stream`;`
- `examples/devnet/scripts/subscription_scores_v2.ts:303` — `const streamUrl = `${config.API_BASE_URL}/scores/stream`;`
- `examples/devnet/scripts/subscription_scores_v2a.ts:410` — `const streamUrl = `${config.API_BASE_URL}/scores/stream`;`
- `documentation/examples/onchain-validation.mdx:126` — `- `/api/scores/stream``
- `documentation/examples/onchain-validation.mdx:126` — `- `/api/scores/stream``
- `documentation/examples/onchain-validation.mdx:410` — `const streamUrl = "https://txline.txodds.com/api/scores/stream";`
- `documentation/examples/onchain-validation.mdx:410` — `const streamUrl = "https://txline.txodds.com/api/scores/stream";`
- `documentation/examples/streaming-data.mdx:148` — `const streamUrl = "https://txline.txodds.com/api/scores/stream";`
- `documentation/examples/streaming-data.mdx:148` — `const streamUrl = "https://txline.txodds.com/api/scores/stream";`
- `documentation/examples/streaming-data.mdx:167` — `Use `https://txline-dev.txodds.com/api/scores/stream` for a devnet subscription.`
- `documentation/examples/streaming-data.mdx:167` — `Use `https://txline-dev.txodds.com/api/scores/stream` for a devnet subscription.`

## Teste Python mínimo

```python
response = await client.request(
    "GET",
    "/api/scores/stream",
)
response.raise_for_status()
payload = response.json()
```
