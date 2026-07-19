# GET /api/fixtures/validation

**Nome:** Fixture validation
**Confiança:** Confirmado
**Autenticação:** Authorization + X-Api-Token



## Finalidade

Obtém prova de validação de fixture.

## Parâmetros

| Nome | Local | Tipo | Observação |
|---|---|---|---|
| `fixtureId` | query | integer | ID da fixture |
| `timestamp` | query | integer | Timestamp `Ts` do registro |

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

- `examples/mainnet/scripts/fixture_validation_view_only.ts:91` — `const validationUrl = `${config.API_BASE_URL}/fixtures/validation?fixtureId=${sampleFixture.FixtureId}&timestamp=${sampleFixture.Ts}`;`
- `examples/devnet/scripts/fixture_validation_view_only.ts:91` — `const validationUrl = `${config.API_BASE_URL}/fixtures/validation?fixtureId=${sampleFixture.FixtureId}&timestamp=${sampleFixture.Ts}`;`

## Teste Python mínimo

```python
response = await client.request(
    "GET",
    "/api/fixtures/validation",
)
response.raise_for_status()
payload = response.json()
```
