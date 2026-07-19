# GET /api/scores/stat-validation

**Nome:** Stat validation
**Confiança:** Confirmado
**Autenticação:** Authorization + X-Api-Token



## Finalidade

Prova criptográfica para um ou mais stat keys.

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

- `README.md:855` — `const url = `${API_BASE_URL}/api/scores/stat-validation?fixtureId=17271370&seq=401&statKey=1``
- `README.md:855` — `const url = `${API_BASE_URL}/api/scores/stat-validation?fixtureId=17271370&seq=401&statKey=1``
- `examples/mainnet/scripts/subscription_scores_1stat.ts:87` — `const url = `/scores/stat-validation?fixtureId=18179550&seq=1315&statKeys=1`;`
- `examples/devnet/scripts/subscription_scores_1stat.ts:87` — `const url = `/scores/stat-validation?fixtureId=18179550&seq=1315&statKeys=1`;`
- `examples/mainnet/scripts/subscription_scores_v2a.ts:157` — `const url = `/scores/stat-validation?fixtureId=18193785&seq=991&statKeys=1,2,3001,3002`;`
- `examples/mainnet/scripts/subscription_scores_v3c.ts:158` — `const urlV2 = `/scores/stat-validation?fixtureId=18218149&seq=1087&statKeys=1002,1007,2007,1`;`
- `examples/mainnet/scripts/subscription_scores_v3c.ts:216` — `const url = `/scores/stat-validation-v3?fixtureId=18218149&seq=1087&statKeys=${keys}`;`
- `examples/devnet/scripts/subscription_scores.ts:134` — `const url = `/scores/stat-validation?fixtureId=17952170&seq=941&statKey=1002`;`
- `examples/devnet/scripts/subscription_scores_v2.ts:157` — `const url = `/scores/stat-validation?fixtureId=17926686&seq=880&statKeys=1,2`;`
- `examples/devnet/scripts/subscription_scores_v2a.ts:157` — `const url = `/scores/stat-validation?fixtureId=18175981&seq=991&statKeys=1,2,3001,3002`;`
- `documentation/examples/devnet-examples.mdx:64` — `const url = "/scores/stat-validation?fixtureId=18175981&seq=991&statKeys=1,2,3001,3002";`
- `examples/devnet/scripts/subscription_scores_v3c.ts:165` — `const urlV2 = `/scores/stat-validation?fixtureId=${fixtureId}&seq=${seq}&statKeys=1002,1007,2007,1`;`

## Teste Python mínimo

```python
response = await client.request(
    "GET",
    "/api/scores/stat-validation",
)
response.raise_for_status()
payload = response.json()
```
