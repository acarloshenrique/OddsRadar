# PD-03 — TxLINE Contract Discovery

Pacote consolidado para iniciar a descoberta contratual autorizada da API real da TxLINE.

## Objetivo

Transformar os documentos, exemplos TypeScript, IDLs, schemas JSON e ativos fornecidos em:

- catálogo realista de endpoints;
- fluxo de autenticação e ativação;
- documentação SSE;
- inventário de modelos e schemas;
- mapeamento para Python;
- desenho PostgreSQL 17;
- evidências rastreáveis;
- backlog de testes contra a API real.

## Regra de confiança

- **Confirmado**: aparece claramente na documentação ou em exemplo executável.
- **Evidência forte**: aparece em mais de uma fonte ou em código funcional.
- **Parcial**: endpoint existe em exemplo, mas contrato completo não está documentado.
- **Ilustrativo**: documentação avisa que o endpoint ainda não integra a referência pública.

## Ordem recomendada para execução

1. `01_authentication/`
2. `02_api_endpoints/`
3. `03_streaming/`
4. `06_python/`
5. `09_backlog/API_CONTRACT_DISCOVERY_PLAN.md`

## Stack alvo

- Python 3.12+
- `httpx`
- `pydantic` v2
- `sse-starlette` ou cliente SSE compatível
- SQLAlchemy 2
- Alembic
- PostgreSQL 17

## Limites deste levantamento

O ZIP contém documentação pública e exemplos, mas não contém o OpenAPI YAML hospedado. Portanto, alguns schemas de resposta só poderão ser confirmados ao chamar a API real.

## Documentação consolidada

Esta pasta reúne o conteúdo anteriormente distribuído entre `docs/` e `doc2/`.
O conteúdo complementar foi preservado e as duplicatas byte a byte foram removidas.

### Áreas incorporadas

- `02_devnet/`: configuração, autenticação convidada, assinatura gratuita e ativação.
- `02_api_endpoints/guias/`: convenções, fixtures, scores, SSE e validação.
- `04_us_football/`: modelo do feed, períodos, eventos e catálogo individual.
- `05_onchain/guias/`: validação de scores, V2/V3 e checklist.
- `06_python/guias/`: dependências, clientes HTTP/SSE, normalização e coletor.
- `07_postgresql17/guias/`: modelo de dados, provas e tokens.
- Referências externas: consulte os canais oficiais listados em [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).

Consulte também [`CONSOLIDACAO.md`](CONSOLIDACAO.md).
