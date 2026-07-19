# POST /api/trading/accept

**Nome:** Trading accept
**Confiança:** Ilustrativo
**Autenticação:** Authorization + X-Api-Token

> **Atenção:** a própria documentação classifica este endpoint como ilustrativo e fora da referência OpenAPI pública.

## Finalidade

Fluxo ilustrativo; não confirmado na referência pública.

## Parâmetros

| Nome | Local | Tipo | Observação |
|---|---|---|---|
| — | — | — | Nenhum parâmetro confirmado |

## Body

Body precisa ser confirmado pelos blocos de exemplo e pela API real.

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

- `README.md:784` — `const response = await axios.post(`${API_BASE_URL}/api/trading/accept`, acceptancePayload, {`
- `README.md:784` — `const response = await axios.post(`${API_BASE_URL}/api/trading/accept`, acceptancePayload, {`

## Teste Python mínimo

```python
response = await client.request(
    "POST",
    "/api/trading/accept",
)
response.raise_for_status()
payload = response.json()
```
