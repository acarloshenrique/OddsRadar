# Dashboard web + alertas Telegram — arquitetura entregue

Duas frentes sobre o mesmo dado TxLINE, com fallback automático para simulação
quando não há `X-Api-Token`.

## Fluxo

```
TxLINE / Mock ──► DataProvider ──► normalize.py ──► LiveMatch
                                                       │
                                                 PressureEngine
                                                 (janela móvel)
                                                       │
                                   ┌───────────────────┴───────────────────┐
                                   ▼                                       ▼
                             GoalAlert                               live_view()
                                   │                                       │
                          services/alerts.py                       api/dashboard.py
                          (Telegram / dry-run)                     /api/state (JSON)
                                                                          │
                                                                  app/web/index.html
                                                                   (Bolão + AO VIVO)
```

## Componentes

| Camada | Arquivo | Papel |
|---|---|---|
| Config | `app/config.py` | Fonte única (modo, token, Telegram, limiares). |
| Cliente real | `app/txline/client.py` | HTTP + auto-refresh do guest JWT + `X-Api-Token`. |
| Simulador | `app/txline/mock.py` | Copa 2026 + Valencia×Real Madrid, no envelope bruto real. |
| Normalização | `app/txline/normalize.py` | Feed bruto → `LiveMatch` (raw-first). |
| Provedor | `app/txline/provider.py` | Escolhe real vs mock; devolve `LiveMatch`. |
| Motor | `app/engines/pressure.py` | Índice de pressão 0–10 e `GoalAlert`. |
| Hub | `app/services/hub.py` | Estado ao vivo + buffer de alertas (web e Telegram). |
| Bolão | `app/services/bolao.py` | Ranking, série por rodada, tópicos quentes. |
| Alertas | `app/services/alerts.py` | Formata e envia o "ALERTA DE GOL". |
| API | `app/api/dashboard.py` | `/api/state`, `/api/live`, `/api/alerts`, ... |
| Web | `app/web/index.html` | Dashboard Bolão (frontend-02-web.jpeg). |
| Scripts | `scripts/run_telegram.py`, `scripts/collect.py` | Bot standalone e coletor raw-first. |

## Índice de pressão

`pressão = 3·Δfin_no_gol + 1·Δfinalizações + 1·Δescanteios + 0,4·Δataques_perigosos`
(limitado a 10), medido na janela de `DECIDE_PRESSURE_WINDOW` minutos.
Intensidade: **forte ≥ 6,5**, **moderada ≥ 4**, senão **fraca**. Alerta dispara
quando um lado cruza `DECIDE_PRESSURE_THRESHOLD` (padrão 6,5), com cooldown de
8 minutos por lado. Os pesos foram calibrados para reproduzir o mockup do
Telegram (pressão 7,00 com Δ fin_no_gol +1, fin +2, escanteios +2).

## Persistência (opcional)

`app/db/schema.sql` (Pg17) guarda capturas brutas, observações normalizadas,
leituras de pressão e alertas. Ligada por `DECIDE_ENABLE_PERSISTENCE=true` +
`DATABASE_URL`. Desligada, o coletor grava em `samples/`.
