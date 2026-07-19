# Ordem de execução

| Ordem | Ação | Saída |
|---:|---|---|
| 1 | confirmar DNS e TLS | conectividade |
| 2 | `POST /auth/guest/start` | contrato do JWT |
| 3 | decodificar apenas claims públicas do JWT | TTL e issuer |
| 4 | executar subscribe em devnet | assinatura on-chain |
| 5 | `POST /api/token/activate` | API token |
| 6 | fixtures snapshot | fixture real |
| 7 | odds snapshot | mercados e odds |
| 8 | scores snapshot | placar e eventos |
| 9 | historical | sequência histórica |
| 10 | updates | semântica de delta |
| 11 | SSE scores | eventos ao vivo |
| 12 | SSE odds | odds ao vivo |
| 13 | validation | prova on-chain |
| 14 | gerar schemas observados | modelos Pydantic |
| 15 | persistir bronze | PostgreSQL 17 |
