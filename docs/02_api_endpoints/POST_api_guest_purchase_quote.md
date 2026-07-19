# POST /api/guest/purchase/quote

**Nome:** Purchase quote
**Confiança:** Confirmado
**Autenticação:** Authorization: Bearer <guest-jwt>



## Finalidade

Gera cotação e transação serializada para compra de TxL.

## Parâmetros

| Nome | Local | Tipo | Observação |
|---|---|---|---|
| — | — | — | Nenhum parâmetro confirmado |

## Body

```json
{
  "buyerPubkey": "<wallet-public-key>",
  "txlineAmount": 50
}
```

## Headers

Authorization: Bearer <guest-jwt>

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

- `README.md:91` — `2. **Purchase TxL if needed** - paid tiers use `POST /api/guest/purchase/quote`, followed by local transaction verification and signing. Free World Cup tiers do not require a TxL purchase.`
- `README.md:91` — `2. **Purchase TxL if needed** - paid tiers use `POST /api/guest/purchase/quote`, followed by local transaction verification and signing. Free World Cup tiers do not require a TxL purchase.`
- `README.md:91` — `2. **Purchase TxL if needed** - paid tiers use `POST /api/guest/purchase/quote`, followed by local transaction verification and signing. Free World Cup tiers do not require a TxL purchase.`
- `documentation/quickstart.mdx:123` — `const quoteResponse = await fetch(`${apiBaseUrl}/guest/purchase/quote`, {`

## Teste Python mínimo

```python
response = await client.request(
    "POST",
    "/api/guest/purchase/quote",
)
response.raise_for_status()
payload = response.json()
```
