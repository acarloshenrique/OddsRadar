# GET /api/odds/updates/{epochDay}/{hourOfDay}/{interval}

**Nome:** Odds updates
**Confiança:** Confirmado
**Autenticação:** Authorization + X-Api-Token



## Finalidade

Atualizações de odds por janela temporal.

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

- Não encontrada automaticamente; verificar fontes indicadas no índice.

## Teste Python mínimo

```python
response = await client.request(
    "GET",
    "/api/odds/updates/{epochDay}/{hourOfDay}/{interval}",
)
response.raise_for_status()
payload = response.json()
```
