# Catálogo de endpoints

> 📘 **Referência consolidada e atualizada:** [API_REFERENCE.md](API_REFERENCE.md)
> — os 19 endpoints do OpenAPI v1.5.6 com parâmetros, auth, formatos e exemplos
> na base **devnet** (`https://txline-dev.txodds.com/`).
>
> 🚀 **Guia prático de uso dos GETs:** [GET_USAGE.md](GET_USAGE.md) — como chamar
> cada GET (pipeline, coletor ou `pd02`), parâmetros e um comando pronto por endpoint.

| Método | Endpoint | Confiança | Finalidade |
|---|---|---|---|
| `POST` | `/auth/guest/start` | Confirmado | Inicia sessão guest e retorna JWT temporário. |
| `POST` | `/api/guest/purchase/quote` | Confirmado | Gera cotação e transação serializada para compra de TxL. |
| `POST` | `/api/token/activate` | Confirmado | Ativa token de API após assinatura on-chain. |
| `GET` | `/api/fixtures/snapshot` | Confirmado | Retorna snapshot de fixtures; aceita filtros opcionais. |
| `GET` | `/api/fixtures/updates/{epochDay}/{hourOfDay}` | Confirmado | Atualizações de fixtures por dia/hora. |
| `GET` | `/api/fixtures/validation` | Confirmado | Obtém prova de validação de fixture. |
| `GET` | `/api/odds/snapshot/{fixtureId}` | Confirmado | Snapshot de odds de uma fixture; aceita asOf opcional. |
| `GET` | `/api/odds/updates/{epochDay}/{hourOfDay}/{interval}` | Confirmado | Atualizações de odds por janela temporal. |
| `GET` | `/api/odds/stream` | Confirmado | Stream SSE de odds permitidas. |
| `GET` | `/api/scores/snapshot/{fixtureId}` | Confirmado | Snapshot de score/eventos por fixture; aceita asOf opcional. |
| `GET` | `/api/scores/updates/{fixtureId}` | Confirmado | Atualizações de score por fixture. |
| `GET` | `/api/scores/updates/{epochDay}/{hourOfDay}/{interval}` | Confirmado | Atualizações de score por janela temporal. |
| `GET` | `/api/scores/historical/{fixtureId}` | Confirmado | Log histórico completo de uma fixture. |
| `GET` | `/api/scores/stat-validation` | Confirmado | Prova criptográfica para um ou mais stat keys. |
| `GET` | `/api/scores/stat-validation-v3` | Parcial | Validação multi-stat em versão experimental/exemplo. |
| `GET` | `/api/scores/stream` | Confirmado | Stream SSE de scores/eventos permitidos. |
| `POST` | `/api/trading/accept` | Ilustrativo | Fluxo ilustrativo; não confirmado na referência pública. |
| `POST` | `/api/trading/sign` | Ilustrativo | Fluxo ilustrativo; não confirmado na referência pública. |
