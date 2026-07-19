# Referência da API TxLINE — endpoints disponíveis

Fonte autoritativa: OpenAPI **v1.5.6** (`https://txline.txodds.com/docs/docs.yaml`),
cruzado com testes empíricos nesta base. Documento consolidado dos **19 endpoints**.

- **Base (devnet, usada neste projeto):** `https://txline-dev.txodds.com/`
- **Base (mainnet):** `https://txline.txodds.com/`

> ⚠️ A rede do `X-Api-Token` precisa casar com a base. Token de devnet em base
> mainnet → `403`. Ver [DEVNET_ACTIVATION](../11_project/DEVNET_ACTIVATION.md).

## Autenticação

Dois esquemas, combinados na maioria das chamadas de dados:

| Esquema (OpenAPI) | Header | Origem |
|---|---|---|
| `httpAuth` | `Authorization: Bearer <jwt>` | `POST /auth/guest/start` (renovável) |
| `apiKeyAuth` | `X-Api-Token: <api-token>` | `POST /api/token/activate` (após `subscribe` on-chain) |

- **Público (sem auth):** `POST /auth/guest/start`.
- **Só JWT:** `POST /api/token/activate`, `POST /api/guest/purchase/quote`.
- **JWT + X-Api-Token:** todos os endpoints de `fixtures`, `odds`, `scores`
  (dados e validação). Sem o `X-Api-Token` retornam **`403 Missing API token`**.

Erros comuns: `400` parâmetros inválidos · `401` JWT ausente/expirado (renove e
repita) · `403` tier/liga/token sem acesso · `404` fixture inexistente ·
`429` rate limit · `5xx` transitório.

## Convenções de parâmetros

- `epochDay` = `floor(unix_segundos / 86400)` (dia desde a época Unix).
- `hourOfDay` = hora **UTC** (0–23).
- `interval` = fatia de 5 min dentro da hora, **0–11** (0 = :00–:05).
- `fixtureId` = inteiro; IDs da Copa em [`data/schedule.mdx`](../../data/schedule.mdx).
- Timestamps (`asOf`, `ts`, `timestamp`) em **milissegundos**.

## Formato de resposta (observado)

| Tipo | Endpoints | Formato |
|---|---|---|
| Snapshot | `*/snapshot*` | **JSON array** |
| Histórico / updates / stream | `historical`, `updates`, `stream` | **SSE**: linhas `data: {…}` |
| Validação | `*validation*` | JSON (metadados + prova Merkle) |

O corpo pode vir **vazio** (ex.: histórico de jogo sem log). Nosso cliente
(`app/txline/client.py`) já parseia JSON array **e** SSE, e trata vazio como `[]`.

---

## 1. Autenticação e assinatura

### `POST /auth/guest/start`
Inicia sessão de convidado e devolve um JWT. **Sem auth.** Sem body.
Resposta: `{ "token": "<jwt>" }`. ✅ testado.

### `POST /api/token/activate`
Ativa a assinatura on-chain e emite o `X-Api-Token`. Auth: **JWT**.
Body (`ActivationPayload`, obrigatórios `txSig`, `walletSignature`):
```json
{ "txSig": "<assinatura da tx subscribe>",
  "walletSignature": "<assinatura base64 da mensagem ${txSig}:${leagues}:${jwt}>",
  "leagues": [] }
```
Resposta: `{ "token": "txoracle_api_..." }`. ✅ usado na ativação devnet.

### `POST /api/guest/purchase/quote`
Gera uma transação Solana parcialmente assinada para comprar tokens TxLINE.
Auth: **JWT**. Body (`PurchaseQuoteRequest`): `buyerPubkey` (string),
`txlineAmount` (int > 0). Só necessário para tiers pagos (o tier Copa é grátis).

---

## 2. Fixtures

### `GET /api/fixtures/snapshot`
Último snapshot de fixtures (opcionalmente a partir de/ até 30 dias após um dia).
Query: `startEpochDay` (int, opc.), `competitionId` (int, opc.). ✅ testado
(devnet: 8 fixtures Copa/Amistosos). Resposta: JSON array de fixtures.

### `GET /api/fixtures/updates/{epochDay}/{hourOfDay}`
Atualizações de fixtures de um dia/hora. ✅ testado (devnet devolveu `[]` p/ dias
sem atualização). Uso: descobrir `fixtureId` de jogos por data.

### `GET /api/fixtures/validation`
Prova Merkle de **uma** atualização de fixture. Query: `fixtureId` (int, **obr.**),
`timestamp` (ms, opc.). Para validar um fixture contra a raiz on-chain. ✅ testado
(devnet, `fixtureId=18187298`: devolve `snapshot` + prova).

### `GET /api/fixtures/batch-validation`
Prova Merkle do **lote horário inteiro** de fixtures (o da URL que você enviou).
Query: `epochDay` (**obr.**), `hourOfDay` (**obr.**). Resposta
(`FixtureBatchValidation`): `metadata { totalUpdateCount, numUniqueFixtures,
overallBatchStartTs, overallBatchEndTs }` + `proof: [{ hash, isRightSibling }]`.
✅ testado (devnet, `epochDay=20639&hourOfDay=20`: `totalUpdateCount=65`).

---

## 3. Odds

### `GET /api/odds/snapshot/{fixtureId}`
Últimas odds por linha de mercado da fixture. Query: `asOf` (ms, opc. = snapshot
histórico). ✅ testado. Resposta: JSON array.

### `GET /api/odds/updates/{fixtureId}`
Odds ao vivo da fixture, do cache de 5 min em memória.

### `GET /api/odds/updates/{epochDay}/{hourOfDay}/{interval}`
Todas as odds de um intervalo histórico de 5 min. Query opc.: `fixtureId`.

### `GET /api/odds/stream`
Stream **SSE** de odds em tempo real. Query opc.: `fixtureId`. Header opc.:
`Last-Event-ID` (retomar o stream). Conexão longa.

### `GET /api/odds/validation`
Prova Merkle de **uma** odds. Query: `messageId` (**obr.**), `ts` (**obr.**).

---

## 4. Scores

### `GET /api/scores/snapshot/{fixtureId}`
Snapshot de cada ação nos eventos recentes de score. Query: `asOf` (ms, opc.).
✅ testado. Resposta: JSON array.

### `GET /api/scores/updates/{fixtureId}`
Sequência de updates da fixture no intervalo de 5 min atual (com dados ao vivo).
Formato **SSE**.

### `GET /api/scores/updates/{epochDay}/{hourOfDay}/{interval}`
Updates de score de um intervalo histórico de 5 min (**sem** dados ao vivo).
Query opc.: `fixtureId`.

### `GET /api/scores/historical/{fixtureId}`
**Log completo** de um jogo. Formato **SSE** (`data: {…}`). ✅ testado a fundo
(Brazil × Norway, fixture `18187298`: 1102 eventos). Notas do feed real:
mensagens **planas** (`Action` no topo, sem `Update`); **sem atribuição de lado**
nas ações (só `substitution` tem `Participant`); placar/escanteios/cartões vêm
das **chaves `Stats`** codificadas (1/2 gols, 3/4 amarelos, 5/6 vermelhos,
7/8 escanteios). Ver `app/txline/normalize.py`.

### `GET /api/scores/stream`
Stream **SSE** de scores em tempo real. Query opc.: `fixtureId`. Header opc.:
`Last-Event-ID`.

### `GET /api/scores/stat-validation`
Prova Merkle de estatísticas de uma fixture. Query: `fixtureId` (**obr.**),
`seq` (**obr.**), `statKey`/`statKey2` (legado, opc.), `statKeys` (V2,
lista separada por vírgula, opc.).

### `GET /api/scores/stat-validation-v3`
**Multiproof** Merkle de estatísticas. Query: `fixtureId` (**obr.**),
`seq` (**obr.**), `statKeys` (**obr.**, 1 a 5 chaves separadas por vírgula).

---

## Tabela-resumo

| # | Método | Path | Auth | Testado |
|---|---|---|---|:--:|
| 1 | POST | `/auth/guest/start` | — | ✅ |
| 2 | POST | `/api/token/activate` | JWT | ✅ |
| 3 | POST | `/api/guest/purchase/quote` | JWT | — |
| 4 | GET | `/api/fixtures/snapshot` | JWT+Token | ✅ |
| 5 | GET | `/api/fixtures/updates/{epochDay}/{hourOfDay}` | JWT+Token | ✅ |
| 6 | GET | `/api/fixtures/validation` | JWT+Token | ✅ |
| 7 | GET | `/api/fixtures/batch-validation` | JWT+Token | ✅ |
| 8 | GET | `/api/odds/snapshot/{fixtureId}` | JWT+Token | ✅ |
| 9 | GET | `/api/odds/updates/{fixtureId}` | JWT+Token | — |
| 10 | GET | `/api/odds/updates/{epochDay}/{hourOfDay}/{interval}` | JWT+Token | — |
| 11 | GET | `/api/odds/stream` | JWT+Token | — |
| 12 | GET | `/api/odds/validation` | JWT+Token | — |
| 13 | GET | `/api/scores/snapshot/{fixtureId}` | JWT+Token | ✅ |
| 14 | GET | `/api/scores/updates/{fixtureId}` | JWT+Token | ✅ |
| 15 | GET | `/api/scores/updates/{epochDay}/{hourOfDay}/{interval}` | JWT+Token | — |
| 16 | GET | `/api/scores/historical/{fixtureId}` | JWT+Token | ✅ |
| 17 | GET | `/api/scores/stream` | JWT+Token | — |
| 18 | GET | `/api/scores/stat-validation` | JWT+Token | — |
| 19 | GET | `/api/scores/stat-validation-v3` | JWT+Token | — |

---

## Exemplos (base devnet)

```bash
BASE=https://txline-dev.txodds.com
JWT=$(curl -s -X POST $BASE/auth/guest/start | jq -r .token)
TOKEN=txoracle_api_...   # do .env (TXLINE_API_TOKEN)

# Fixtures da Copa do Mundo (competitionId 72)
curl -s "$BASE/api/fixtures/snapshot?competitionId=72" \
  -H "Authorization: Bearer $JWT" -H "X-Api-Token: $TOKEN"

# Log histórico completo (Brazil x Norway) — formato SSE
curl -s "$BASE/api/scores/historical/18187298" \
  -H "Authorization: Bearer $JWT" -H "X-Api-Token: $TOKEN"

# Prova Merkle do lote horário de fixtures (ex. real: Brazil x Norway)
curl -s "$BASE/api/fixtures/batch-validation?epochDay=20639&hourOfDay=20" \
  -H "Authorization: Bearer $JWT" -H "X-Api-Token: $TOKEN"
```

## Mapeamento no código (`app/txline/client.py`)

| Endpoint | Método do cliente |
|---|---|
| `/auth/guest/start` | `refresh_guest_jwt()` |
| `/api/fixtures/snapshot` | `fixtures_snapshot(competition_id, start_epoch_day)` |
| `/api/fixtures/updates/{d}/{h}` | `fixtures_updates(epoch_day, hour_of_day)` |
| `/api/odds/snapshot/{id}` | `odds_snapshot(fixture_id, as_of)` |
| `/api/scores/snapshot/{id}` | `scores_snapshot(fixture_id, as_of)` |
| `/api/scores/updates/{id}` | `scores_updates(fixture_id)` |
| `/api/scores/historical/{id}` | `scores_historical(fixture_id)` |

Endpoints de validação/proof e streams ainda **não** têm método dedicado no
cliente (fora do escopo atual do dashboard/alertas); são acessíveis via curl
ou podem ser adicionados a `client.py` quando necessário.
