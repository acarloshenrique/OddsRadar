# GET /api/scores/snapshot/{fixtureId}

**Nome:** Scores snapshot
**Confiança:** Confirmado
**Autenticação:** Authorization + X-Api-Token



## Finalidade

Snapshot de score/eventos por fixture; aceita asOf opcional.

## Parâmetros

| Nome | Local | Tipo | Observação |
|---|---|---|---|
| `fixtureId` | path | integer | ID da fixture |
| `asOf` | query | integer | Timestamp opcional para snapshot histórico |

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

- `examples/mainnet/scripts/subscription_scores_v2a.ts:83` — `? `/scores/snapshot/${fixtureId}?asOf=${asOf}``
- `examples/devnet/scripts/subscription_scores.ts:69` — `? `/scores/snapshot/${fixtureId}?asOf=${asOf}``
- `examples/devnet/scripts/subscription_scores_v2.ts:83` — `? `/scores/snapshot/${fixtureId}?asOf=${asOf}``
- `examples/devnet/scripts/subscription_scores_v2a.ts:83` — `? `/scores/snapshot/${fixtureId}?asOf=${asOf}``
- `examples/mainnet/scripts/subscription_scores_v2a.ts:84` — `: `/scores/snapshot/${fixtureId}`;`
- `examples/devnet/scripts/subscription_scores.ts:70` — `: `/scores/snapshot/${fixtureId}`;`
- `examples/devnet/scripts/subscription_scores_v2.ts:84` — `: `/scores/snapshot/${fixtureId}`;`
- `examples/devnet/scripts/subscription_scores_v2a.ts:84` — `: `/scores/snapshot/${fixtureId}`;`
- `documentation/examples/fetching-snapshots.mdx:105` — ``/api/scores/snapshot/${fixtureId}``
- `documentation/examples/fetching-snapshots.mdx:105` — ``/api/scores/snapshot/${fixtureId}``
- `documentation/examples/onchain-validation.mdx:102` — `const response = await httpClient.get(`/api/scores/snapshot/${fixtureId}?asOf=${Date.now()}`);`
- `documentation/examples/onchain-validation.mdx:102` — `const response = await httpClient.get(`/api/scores/snapshot/${fixtureId}?asOf=${Date.now()}`);`

## Teste Python mínimo

```python
response = await client.request(
    "GET",
    "/api/scores/snapshot/{fixtureId}",
)
response.raise_for_status()
payload = response.json()
```
