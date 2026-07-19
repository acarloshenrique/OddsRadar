# Matriz de cobertura da API TxLINE

| Recurso | Endpoint conhecido | Documentação | Cliente Python | Resposta real | Persistência |
|---|---|---:|---:|---:|---:|
| Guest JWT | `POST /auth/guest/start` | sim | PD-02 | pendente | captura genérica |
| Ativação | `POST /api/token/activate` | parcial | PD-02 | pendente | captura genérica |
| Fixtures snapshot | `GET /api/fixtures/snapshot` | sim | sim | pendente | bronze genérico |
| Fixtures updates | `GET /api/fixtures/updates/{epochDay}/{hourOfDay}` | sim | pendente | pendente | captura genérica |
| Fixture validation | `GET /api/fixtures/validation` | sim | pendente | pendente | captura genérica |
| Odds snapshot | `GET /api/odds/snapshot/{fixtureId}` | sim | sim | pendente | captura genérica |
| Odds updates | `GET /api/odds/updates/{epochDay}/{hourOfDay}/{interval}` | sim | pendente | pendente | captura genérica |
| Odds SSE | `GET /api/odds/stream` | sim | pendente | pendente | schema SQL definido |
| Scores snapshot | `GET /api/scores/snapshot/{fixtureId}` | sim | sim | pendente | captura genérica |
| Scores updates | endpoints por fixture/janela | sim | PD-02 parcial | pendente | captura genérica |
| Historical | `GET /api/scores/historical/{fixtureId}` | sim | PD-02 | pendente | captura genérica |
| Stat validation | endpoints de validation | parcial | pendente | pendente | pendente |
| Scores SSE | `GET /api/scores/stream` | sim | pendente | pendente | schema SQL definido |

## Critério de conclusão

Um recurso só passa a **confirmado em produção** quando houver:

1. request mascarado;
2. status e headers;
3. body integral;
4. amostra vazia e não vazia;
5. erro conhecido;
6. teste automatizado;
7. mapeamento de persistência.
