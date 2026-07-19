# Headers e ciclo de sessão

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Headers obrigatórios

```http
Authorization: Bearer <guest-jwt>
X-Api-Token: <activated-api-token>
Accept: application/json
```

Para SSE, também use:

```http
Accept: text/event-stream
Cache-Control: no-cache
```

## Armazenamento

- JWT: memória ou cache de curta duração.
- API Token: secret manager ou coluna criptografada.
- Nunca registrar valores completos em logs.
- Registrar apenas prefixo curto e data de expiração, quando disponível.
