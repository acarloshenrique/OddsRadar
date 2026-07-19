# Guia de uso dos GETs TxLINE

Como chamar cada endpoint GET catalogado, seus parâmetros e o que cada um
recupera. Fonte: [`config/endpoints.yaml`](../../config/endpoints.yaml),
[`API_REFERENCE.md`](API_REFERENCE.md) e os contratos extraídos em
`artifacts/contracts.json`.

## Pré-requisitos

Todos os GETs de dados exigem **duas credenciais** (sem elas: `403 Missing API token`):

| Header | Origem |
|---|---|
| `Authorization: Bearer <jwt>` | `POST /auth/guest/start` (renovável) |
| `X-Api-Token: <api-token>` | ativação on-chain devnet — ver [DEVNET_ACTIVATION](../11_project/DEVNET_ACTIVATION.md) |

- **Base devnet (usada no projeto):** `https://txline-dev.txodds.com/`
- O client injeta os headers a partir do `.env` (`TXLINE_GUEST_JWT`, `TXLINE_API_TOKEN`).
- A rede do `X-Api-Token` precisa casar com a base (token devnet em base mainnet → `403`).

## Convenções de parâmetros

| Param | Significado |
|---|---|
| `fixtureId` | ID inteiro do jogo (descoberto via `fixtures_snapshot`/`fixtures_updates`) |
| `epochDay` | `floor(unix_segundos / 86400)` |
| `hourOfDay` | hora UTC, 0–23 |
| `interval` | fatia de 5 min na hora, **0–11** (0 = :00–:05) |
| `ts` / `asOf` / `timestamp` | sempre em **milissegundos** |
| `seq` | número de sequência de um update de score |
| `statKeys` | CSV de 1–5 chaves (1/2 gols, 3/4 amarelos, 5/6 vermelhos, 7/8 escanteios) |

Erros comuns: `400` params inválidos · `401` JWT ausente/expirado (renove e repita) ·
`403` tier/liga/token sem acesso · `404` fixture inexistente · `429` rate limit · `5xx` transitório.

## Três formas de chamar

**1. Pipeline automatizado** — coleta todos, resolvendo os params sozinho:

```bash
python decide.py collect     # captura todos os GETs → samples/raw
python decide.py discover    # collect + coverage + knowledge
```

**2. Coletor com parâmetros específicos** — [`scripts/discovery/probe_gets.py`](../../scripts/discovery/probe_gets.py):

```bash
python scripts/discovery/probe_gets.py \
  --fixture-id 18187298 --epoch-day 20652 --hour 20 --interval 3 \
  --seq 401 --stat-keys "1,2" --message-id "1838280123:00003:000036-10021-stab" --ts 1784352301158
```

**3. Chamada manual, endpoint a endpoint** — `pd02` via [`run_cli.py`](../../run_cli.py):

```bash
python run_cli.py guest                                   # obtém o JWT
python run_cli.py fixtures --jwt <j> --api-token <t>
python run_cli.py request GET /api/odds/snapshot/18187298 --jwt <j> --api-token <t>
```

> `pd02` cobre um subconjunto (fixtures/odds/scores/historical/updates + `request`
> genérico). Para os endpoints de *window* e *validation*, use as formas 1 ou 2.

## Formato de resposta

| Tipo | Endpoints | Formato |
|---|---|---|
| Snapshot | `*/snapshot*` | **JSON array** |
| Histórico / updates / stream | `historical`, `updates`, `stream` | **SSE** (linhas `data: {…}`) |
| Validação | `*validation*` | JSON (metadados + prova Merkle) |

O corpo pode vir **vazio** (`[]`) — ex.: histórico de jogo sem log. O `raw_get` do
client tem `stream_seconds` para limitar a janela de coleta dos SSE.

---

## Referência dos 16 GETs

Nos exemplos, `$B=https://txline-dev.txodds.com`, `$J` = guest JWT, `$T` = X-Api-Token.
`fixtureId=18187298` é usado como exemplo.

### Fixtures

#### `fixtures_snapshot` — `GET /api/fixtures/snapshot`
Lista atual de jogos (JSON array). **Ponto de partida** para descobrir `fixtureId`.
Query opc.: `startEpochDay` (int), `competitionId` (int).

```bash
curl -s "$B/api/fixtures/snapshot" -H "Authorization: Bearer $J" -H "X-Api-Token: $T"
python run_cli.py fixtures --jwt $J --api-token $T
```

#### `fixtures_updates` — `GET /api/fixtures/updates/{epochDay}/{hourOfDay}`
Jogos atualizados num dia/hora. Uso: descobrir `fixtureId` por data.
Path (**obr.**): `epochDay`, `hourOfDay`.

```bash
curl -s "$B/api/fixtures/updates/20652/20" -H "Authorization: Bearer $J" -H "X-Api-Token: $T"
```

#### `fixtures_validation` — `GET /api/fixtures/validation`
Prova Merkle de **uma** atualização de fixture (snapshot + prova).
Query: `fixtureId` (**obr.**), `timestamp` (ms, opc.).

```bash
curl -s "$B/api/fixtures/validation?fixtureId=18187298" -H "Authorization: Bearer $J" -H "X-Api-Token: $T"
```

#### `fixtures_batch_validation` — `GET /api/fixtures/batch-validation`
Prova Merkle do **lote horário inteiro** (`metadata { totalUpdateCount, ... }` + `proof[]`).
Query: `epochDay` (**obr.**), `hourOfDay` (**obr.**).

```bash
curl -s "$B/api/fixtures/batch-validation?epochDay=20652&hourOfDay=20" -H "Authorization: Bearer $J" -H "X-Api-Token: $T"
```

### Odds

#### `odds_snapshot` — `GET /api/odds/snapshot/{fixtureId}`
Últimas odds por linha de mercado (JSON array). Cada item traz `MessageId` + `Ts`
(insumos para `odds_validation`). Query opc.: `asOf` (ms = snapshot histórico).

```bash
curl -s "$B/api/odds/snapshot/18187298" -H "Authorization: Bearer $J" -H "X-Api-Token: $T"
python run_cli.py odds 18187298 --jwt $J --api-token $T
```

#### `odds_updates_fixture` — `GET /api/odds/updates/{fixtureId}` · **SSE**
Odds ao vivo da fixture (cache de 5 min). Path (**obr.**): `fixtureId`.

```bash
curl -sN "$B/api/odds/updates/18187298" -H "Authorization: Bearer $J" -H "X-Api-Token: $T" -H "Accept: text/event-stream"
```

#### `odds_updates_window` — `GET /api/odds/updates/{epochDay}/{hourOfDay}/{interval}` · **SSE**
Todas as odds de um intervalo histórico de 5 min. Path (**obr.**): os 3. Query opc.: `fixtureId`.

```bash
curl -sN "$B/api/odds/updates/20652/20/3" -H "Authorization: Bearer $J" -H "X-Api-Token: $T" -H "Accept: text/event-stream"
```

#### `odds_stream` — `GET /api/odds/stream` · **SSE**
Stream de odds em tempo real (conexão longa). Query opc.: `fixtureId`. Header opc.: `Last-Event-ID`.

```bash
curl -sN "$B/api/odds/stream?fixtureId=18187298" -H "Authorization: Bearer $J" -H "X-Api-Token: $T" -H "Accept: text/event-stream"
```

#### `odds_validation` — `GET /api/odds/validation`
Prova Merkle de **uma** odds. `messageId` e `ts` **precisam ser do mesmo item** de
`odds_snapshot`/`odds_updates` (par casado), senão `404`.
Query: `messageId` (**obr.**), `ts` (**obr.**, ms).

```bash
curl -s "$B/api/odds/validation?messageId=1838280123:00003:000036-10021-stab&ts=1784352301158" \
  -H "Authorization: Bearer $J" -H "X-Api-Token: $T"
```

### Scores

#### `scores_snapshot` — `GET /api/scores/snapshot/{fixtureId}`
Snapshot das ações de score recentes (JSON array). Cada ação traz `seq` (insumo
para `stat-validation`). Query opc.: `asOf` (ms).

```bash
curl -s "$B/api/scores/snapshot/18187298" -H "Authorization: Bearer $J" -H "X-Api-Token: $T"
python run_cli.py scores 18187298 --jwt $J --api-token $T
```

#### `scores_updates_fixture` — `GET /api/scores/updates/{fixtureId}` · **SSE**
Updates da fixture no intervalo de 5 min atual (com dados ao vivo). Path (**obr.**): `fixtureId`.

```bash
curl -sN "$B/api/scores/updates/18187298" -H "Authorization: Bearer $J" -H "X-Api-Token: $T" -H "Accept: text/event-stream"
python run_cli.py updates 18187298 --jwt $J --api-token $T
```

#### `scores_updates_window` — `GET /api/scores/updates/{epochDay}/{hourOfDay}/{interval}` · **SSE**
Updates de score de um intervalo histórico (sem dados ao vivo). Path (**obr.**): os 3. Query opc.: `fixtureId`.

```bash
curl -sN "$B/api/scores/updates/20652/20/3" -H "Authorization: Bearer $J" -H "X-Api-Token: $T" -H "Accept: text/event-stream"
```

#### `scores_historical` — `GET /api/scores/historical/{fixtureId}` · **SSE**
**Log completo** de um jogo encerrado (pode vir vazio). Path (**obr.**): `fixtureId`.

```bash
curl -sN "$B/api/scores/historical/18187298" -H "Authorization: Bearer $J" -H "X-Api-Token: $T" -H "Accept: text/event-stream"
python run_cli.py historical 18187298 --jwt $J --api-token $T
```

#### `scores_stream` — `GET /api/scores/stream` · **SSE**
Stream de scores em tempo real. Query opc.: `fixtureId`. Header opc.: `Last-Event-ID`.

```bash
curl -sN "$B/api/scores/stream?fixtureId=18187298" -H "Authorization: Bearer $J" -H "X-Api-Token: $T" -H "Accept: text/event-stream"
```

#### `scores_stat_validation` — `GET /api/scores/stat-validation`
Prova Merkle de estatísticas (V2/legado). Query (**obr.**): `fixtureId`, `seq`,
`statKeys` (CSV) — ou `statKey`/`statKey2` no modo legado.

```bash
curl -s "$B/api/scores/stat-validation?fixtureId=18187298&seq=401&statKeys=1,2" \
  -H "Authorization: Bearer $J" -H "X-Api-Token: $T"
```

#### `scores_stat_validation_v3` — `GET /api/scores/stat-validation-v3`
Multiproof Merkle de estatísticas (V3). Query (**obr.**): `fixtureId`, `seq`,
`statKeys` (1 a 5 chaves separadas por vírgula).

```bash
curl -s "$B/api/scores/stat-validation-v3?fixtureId=18187298&seq=401&statKeys=1,2,3,4,5" \
  -H "Authorization: Bearer $J" -H "X-Api-Token: $T"
```

---

## Ordem de uso recomendada

Como quase tudo precisa de `fixtureId`, o fluxo natural é encadeado:

1. **`fixtures_snapshot`** (ou `fixtures_updates`) → obtém `fixtureId`.
2. **`odds_snapshot` / `scores_snapshot` `{fixtureId}`** → estado atual.
   Cada odd traz `MessageId`+`Ts` (para `odds_validation`); cada score traz `seq`
   (para `stat-validation`).
3. **`*_updates` / `*_stream` / `historical`** → séries temporais (SSE).
4. **`*_validation`** → provas Merkle usando os IDs coletados nos passos anteriores.

O coletor (`probe_gets.py`) já faz esse encadeamento automaticamente: descobre
valores nas respostas e resolve os params dos endpoints seguintes, mantendo pares
acoplados (`messageId`+`ts`, `fixtureId`+`seq`) coerentes.
