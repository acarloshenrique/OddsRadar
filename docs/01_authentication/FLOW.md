# Fluxo de autenticação e ativação

## 1. Guest JWT

```http
POST /auth/guest/start
```

Sem body documentado.

Resposta observada nos exemplos:

```json
{
  "token": "<jwt>"
}
```

## 2. Subscribe on-chain

Para assinatura padrão:

- `serviceLevelId`
- `durationWeeks`
- `selectedLeagues = []`

Para assinatura customizada:

- `selectedLeagues = [leagueId, ...]`

## 3. Mensagem de ativação

Formato:

```text
${txSig}:${selectedLeagues.join(",")}:${jwt}
```

Assinatura padrão sem ligas:

```text
${txSig}::${jwt}
```

A mensagem deve ser assinada pela wallet usada na assinatura on-chain.

## 4. Ativação

```http
POST /api/token/activate
Authorization: Bearer <guest-jwt>
Content-Type: application/json
```

O código de exemplo comprova a presença de:

- assinatura da transação (`txSig`);
- assinatura da wallet (`walletSignature`);
- ligas selecionadas;
- dados necessários para comprovar a wallet.

O contrato exato do body deverá ser confirmado no primeira validação autorizada da API.

## 5. Consumo de dados

```http
Authorization: Bearer <guest-jwt>
X-Api-Token: <activated-api-token>
```

## Rotação

Os exemplos implementam renovação do JWT em respostas 401/403, preservando o API token.
