# GET /api/scores/historical/{fixtureId}

**Nome:** Historical scores
**Confiança:** Confirmado
**Autenticação:** Authorization + X-Api-Token



## Finalidade

Log histórico completo de uma fixture.

## Parâmetros

| Nome | Local | Tipo | Observação |
|---|---|---|---|
| `fixtureId` | path | integer | ID da fixture |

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

- `examples/mainnet/scripts/historical_scores.ts:52` — `let updateUrl = `${config.API_BASE_URL}/scores/historical/${fixtureId}`;`
- `examples/devnet/scripts/historical_scores.ts:52` — `let updateUrl = `${config.API_BASE_URL}/scores/historical/${fixtureId}`;`
- `documentation/examples/streaming-data.mdx:189` — `const historicalScores = await httpClient.get(`/api/scores/historical/${fixtureId}`);`
- `documentation/examples/streaming-data.mdx:189` — `const historicalScores = await httpClient.get(`/api/scores/historical/${fixtureId}`);`
- `documentation/examples/onchain-validation.mdx:125` — `- `/api/scores/historical/{fixtureId}``
- `documentation/examples/onchain-validation.mdx:125` — `- `/api/scores/historical/{fixtureId}``
- `documentation/examples/streaming-data.mdx:22` — `- Use `/api/scores/historical/{fixtureId}` when you need replay data for a completed fixture within the historical availability window.`
- `documentation/examples/streaming-data.mdx:22` — `- Use `/api/scores/historical/{fixtureId}` when you need replay data for a completed fixture within the historical availability window.`
- `documentation/examples/troubleshooting.mdx:100` — `- Use `/api/scores/historical/{fixtureId}` for a full replay when the fixture is already historical and within the supported historical window.`
- `documentation/examples/troubleshooting.mdx:100` — `- Use `/api/scores/historical/{fixtureId}` for a full replay when the fixture is already historical and within the supported historical window.`

## Teste Python mínimo

```python
response = await client.request(
    "GET",
    "/api/scores/historical/{fixtureId}",
)
response.raise_for_status()
payload = response.json()
```
