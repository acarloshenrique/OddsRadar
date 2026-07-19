# Mapa de componentes

| Caminho | Responsabilidade | Situação |
|---|---|---|
| `app/main.py` | API do laboratório TxLINE | funcional, foco PD-02 |
| `pd02/` | exploração e captura de contratos | funcional |
| `app/sources/txline/` | cliente TxLINE assíncrono mínimo | saneado |
| `app/domain/models.py` | contratos de análise | funcional |
| `app/engines/` | delta, evidências, hipóteses e riscos | funcional |
| `app/services/` | caso de uso de substituição | funcional |
| `app/retrieval/in_memory.py` | situação semelhante demonstrativa | mock explícito |
| `app/retrieval/pgvector_repository.py` | desenho de retrieval híbrido | planejado |
| `app/db/models.py` | primeiro modelo bronze | saneado |
| `docs/` | documentação e evidências | consolidada |
| `samples/` | respostas reais mascaradas | aguardando validação autorizada da API |
| `research/` | diário de validação | ativo |
