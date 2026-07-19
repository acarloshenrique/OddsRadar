# GET /api/scores/updates/{epochDay}/{hourOfDay}/{interval}

**Nome:** Scores updates by window
**Confiança:** Confirmado
**Autenticação:** Authorization + X-Api-Token



## Finalidade

Atualizações de score por janela temporal.

## Parâmetros

| Nome | Local | Tipo | Observação |
|---|---|---|---|
| `epochDay` | path | integer | Dia Unix/Epoch usado pela API |
| `hourOfDay` | path | integer | Hora do dia |
| `interval` | path | integer/string | Intervalo solicitado |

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

- `documentation/examples/onchain-validation.mdx:124` — `- `/api/scores/updates/{epochDay}/{hourOfDay}/{interval}``
- `documentation/examples/onchain-validation.mdx:124` — `- `/api/scores/updates/{epochDay}/{hourOfDay}/{interval}``

## Teste Python mínimo

```python
response = await client.request(
    "GET",
    "/api/scores/updates/{epochDay}/{hourOfDay}/{interval}",
)
response.raise_for_status()
payload = response.json()
```
