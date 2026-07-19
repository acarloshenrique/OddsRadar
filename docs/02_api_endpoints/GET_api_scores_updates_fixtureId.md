# GET /api/scores/updates/{fixtureId}

**Nome:** Scores updates by fixture
**Confiança:** Confirmado
**Autenticação:** Authorization + X-Api-Token



## Finalidade

Atualizações de score por fixture.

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

- `documentation/examples/fetching-snapshots.mdx:113` — ``/api/scores/updates/${fixtureId}``
- `documentation/examples/fetching-snapshots.mdx:113` — ``/api/scores/updates/${fixtureId}``

## Teste Python mínimo

```python
response = await client.request(
    "GET",
    "/api/scores/updates/{fixtureId}",
)
response.raise_for_status()
payload = response.json()
```
