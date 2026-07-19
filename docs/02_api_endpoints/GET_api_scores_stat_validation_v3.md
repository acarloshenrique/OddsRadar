# GET /api/scores/stat-validation-v3

**Nome:** Stat validation v3
**Confiança:** Parcial
**Autenticação:** Authorization + X-Api-Token

> **Atenção:** encontrado em scripts de exemplo; o contrato deve ser confirmado na API.

## Finalidade

Validação multi-stat em versão experimental/exemplo.

## Parâmetros

| Nome | Local | Tipo | Observação |
|---|---|---|---|
| `fixtureId` | query | integer | ID da fixture |
| `seq` | query | integer >= 1 | Sequência observada |
| `statKey` | query | integer | Uma stat key; formato legado/single |
| `statKey2` | query | integer | Segunda stat key opcional no legado |
| `statKeys` | query | CSV de inteiros | Múltiplas stat keys |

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

- `examples/mainnet/scripts/subscription_scores_v3c.ts:216` — `const url = `/scores/stat-validation-v3?fixtureId=18218149&seq=1087&statKeys=${keys}`;`
- `examples/devnet/scripts/subscription_scores_v3c.ts:218` — `const url = `/scores/stat-validation-v3?fixtureId=${fixtureId}&seq=${seq}&statKeys=${keys}`;`

## Teste Python mínimo

```python
response = await client.request(
    "GET",
    "/api/scores/stat-validation-v3",
)
response.raise_for_status()
payload = response.json()
```
