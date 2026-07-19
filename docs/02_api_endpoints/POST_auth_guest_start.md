# POST /auth/guest/start

**Nome:** Guest JWT
**Confiança:** Confirmado
**Autenticação:** Bearer não exigido



## Finalidade

Inicia sessão guest e retorna JWT temporário.

## Parâmetros

| Nome | Local | Tipo | Observação |
|---|---|---|---|
| — | — | — | Nenhum parâmetro confirmado |

## Body

Body precisa ser confirmado pelos blocos de exemplo e pela API real.

## Headers

Bearer não exigido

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

- `README.md:90` — `1. **Start a guest session** - call `POST /auth/guest/start` on the matching TxLINE host to receive the guest JWT.`
- `documentation/quickstart.mdx:319` — `| Guest JWT | `POST /auth/guest/start` on the matching host | Sent as `Authorization: Bearer <jwt>` and included in the activation signature preimage |`

## Teste Python mínimo

```python
response = await client.request(
    "POST",
    "/auth/guest/start",
)
response.raise_for_status()
payload = response.json()
```
