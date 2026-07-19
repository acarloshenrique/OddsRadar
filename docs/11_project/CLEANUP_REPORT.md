# Relatório de saneamento

## Itens removidos

| Caminho | Motivo |
|---|---|
| `.env` | arquivo local potencialmente sensível; manter apenas .env.example |
| `app/__pycache__` | cache Python |
| `pd02/__pycache__` | cache Python |
| `app/txline` | implementação duplicada e incompleta; app/sources/txline é a localização canônica |
| `docs/01_guest.md` | conteúdo supersedido pela documentação consolidada em docs/01_authentication e docs/02_api_endpoints |
| `docs/02_subscribe.md` | conteúdo supersedido pela documentação consolidada em docs/01_authentication e docs/02_api_endpoints |
| `docs/03_activate.md` | conteúdo supersedido pela documentação consolidada em docs/01_authentication e docs/02_api_endpoints |
| `docs/04_api_token.md` | conteúdo supersedido pela documentação consolidada em docs/01_authentication e docs/02_api_endpoints |
| `docs/05_rest.md` | conteúdo supersedido pela documentação consolidada em docs/01_authentication e docs/02_api_endpoints |
| `docs/06_streams.md` | conteúdo supersedido pela documentação consolidada em docs/01_authentication e docs/02_api_endpoints |
| `docs/07_refresh.md` | conteúdo supersedido pela documentação consolidada em docs/01_authentication e docs/02_api_endpoints |
| `docs/FLOW.md` | conteúdo supersedido pela documentação consolidada em docs/01_authentication e docs/02_api_endpoints |
| `research/03_payloads.md` | duplicado funcional de research/03_payload_inventory.md |

## Correções aplicadas

- `requirements.txt` alinhado ao `pyproject.toml`.
- `.gitignore` fortalecido para segredos, caches e evidências brutas.
- cliente TxLINE consolidado em `app/sources/txline/` e convertido para `httpx.AsyncClient`.
- `Collector` convertido para async.
- configuração TxLINE atualizada para Pydantic Settings v2.
- modelo SQLAlchemy atualizado com timestamp timezone-aware.
- defaults mutáveis em modelos Pydantic corrigidos.
- índice mestre e documentação operacional adicionados.

## Decisões de preservação

- `pd02/` foi mantido porque é o laboratório real de captura.
- `research/` foi mantido como diário de validação, removendo apenas o arquivo redundante.
- `docs/10_source_extracts/` foi preservado para rastreabilidade.
- Slate e VaingloriousEye não foram incorporados ao runtime; servem apenas como referências.
