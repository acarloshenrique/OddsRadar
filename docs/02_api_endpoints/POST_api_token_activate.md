# POST /api/token/activate

**Nome:** Activate API token
**Confiança:** Confirmado
**Autenticação:** Authorization: Bearer <guest-jwt>



## Finalidade

Ativa token de API após assinatura on-chain.

## Parâmetros

| Nome | Local | Tipo | Observação |
|---|---|---|---|
| — | — | — | Nenhum parâmetro confirmado |

## Body

Body precisa ser confirmado pelos blocos de exemplo e pela API real.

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

- `README.md:93` — `4. **Activate API access** - sign `${txSig}:${selectedLeagues.join(",")}:${jwt}` with the subscription wallet, then call `POST /api/token/activate` on the matching TxLINE host. For the free standard bundle, `selectedLeag`
- `README.md:93` — `4. **Activate API access** - sign `${txSig}:${selectedLeagues.join(",")}:${jwt}` with the subscription wallet, then call `POST /api/token/activate` on the matching TxLINE host. For the free standard bundle, `selectedLeag`
- `README.md:93` — `4. **Activate API access** - sign `${txSig}:${selectedLeagues.join(",")}:${jwt}` with the subscription wallet, then call `POST /api/token/activate` on the matching TxLINE host. For the free standard bundle, `selectedLeag`
- `documentation/quickstart.mdx:288` — ``${apiBaseUrl}/token/activate`,`
- `documentation/quickstart.mdx:313` — `| `X-Api-Token` | `apiToken` returned by `/api/token/activate` |`
- `documentation/quickstart.mdx:313` — `| `X-Api-Token` | `apiToken` returned by `/api/token/activate` |`
- `documentation/quickstart.mdx:320` — `| API token | `POST /api/token/activate` after a confirmed `subscribe` transaction | Sent as `X-Api-Token` on data requests |`
- `documentation/quickstart.mdx:320` — `| API token | `POST /api/token/activate` after a confirmed `subscribe` transaction | Sent as `X-Api-Token` on data requests |`
- `documentation/quickstart.mdx:320` — `| API token | `POST /api/token/activate` after a confirmed `subscribe` transaction | Sent as `X-Api-Token` on data requests |`
- `documentation/worldcup.mdx:208` — ``${apiBaseUrl}/token/activate`,`
- `examples/mainnet/common/users.ts:345` — `const activationUrl = `${config.API_BASE_URL}/token/activate`;`
- `examples/devnet/common/users.ts:346` — `const activationUrl = `${config.API_BASE_URL}/token/activate`;`

## Teste Python mínimo

```python
response = await client.request(
    "POST",
    "/api/token/activate",
)
response.raise_for_status()
payload = response.json()
```
