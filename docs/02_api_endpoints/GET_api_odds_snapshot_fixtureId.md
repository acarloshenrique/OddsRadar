# GET /api/odds/snapshot/{fixtureId}

**Nome:** Odds snapshot
**Confiança:** Confirmado
**Autenticação:** Authorization + X-Api-Token



## Finalidade

Snapshot de odds de uma fixture; aceita asOf opcional.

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

- `examples/mainnet/scripts/subscription_free_tier.ts:60` — `const baseUrl = `/odds/snapshot/${fixtureId}`;`
- `examples/devnet/scripts/subscription_free_tier.ts:60` — `const baseUrl = `/odds/snapshot/${fixtureId}`;`
- `documentation/examples/fetching-snapshots.mdx:77` — ``/api/odds/snapshot/${fixtureId}``
- `documentation/examples/fetching-snapshots.mdx:77` — ``/api/odds/snapshot/${fixtureId}``
- `documentation/odds/odds-coverage.mdx:17` — `For each fixture, inspect the returned `SuperOddsType` and market parameters from `/api/odds/snapshot/{fixtureId}` or `/api/odds/updates/...`. The competition coverage list tells you which competitions can be covered; th`
- `documentation/odds/odds-coverage.mdx:17` — `For each fixture, inspect the returned `SuperOddsType` and market parameters from `/api/odds/snapshot/{fixtureId}` or `/api/odds/updates/...`. The competition coverage list tells you which competitions can be covered; th`

## Teste Python mínimo

```python
response = await client.request(
    "GET",
    "/api/odds/snapshot/{fixtureId}",
)
response.raise_for_status()
payload = response.json()
```
