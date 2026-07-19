# GET /api/fixtures/snapshot

**Nome:** Fixtures snapshot
**Confiança:** Confirmado
**Autenticação:** Authorization + X-Api-Token



## Finalidade

Retorna snapshot de fixtures; aceita filtros opcionais.

## Parâmetros

| Nome | Local | Tipo | Observação |
|---|---|---|---|
| `competitionId` | query | integer | Filtro opcional por competição |
| `startEpochDay` | query | integer | Início da janela em epoch day |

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

- `examples/mainnet/scripts/subscription_free_tier.ts:51` — `const awesomeUrl = `/fixtures/snapshot?competitionId=72&startEpochDay=20624`;`
- `examples/devnet/scripts/subscription_free_tier.ts:51` — `const awesomeUrl = `/fixtures/snapshot?competitionId=72&startEpochDay=20624`;`
- `documentation/examples/fetching-snapshots.mdx:40` — `const fixturesResponse = await httpClient.get("/api/fixtures/snapshot", {`
- `documentation/examples/fetching-snapshots.mdx:40` — `const fixturesResponse = await httpClient.get("/api/fixtures/snapshot", {`
- `documentation/examples/fetching-snapshots.mdx:62` — `const allFixturesResponse = await httpClient.get("/api/fixtures/snapshot");`
- `documentation/examples/fetching-snapshots.mdx:62` — `const allFixturesResponse = await httpClient.get("/api/fixtures/snapshot");`

## Teste Python mínimo

```python
response = await client.request(
    "GET",
    "/api/fixtures/snapshot",
)
response.raise_for_status()
payload = response.json()
```
