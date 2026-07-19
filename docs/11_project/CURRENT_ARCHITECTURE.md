# Arquitetura atual

```text
TxLINE REST/SSE
      |
      v
pd02 explorer / app.sources.txline
      |
      v
captura raw + evidências
      |
      v
PostgreSQL 17 (bronze)
      |
      v
projeções de partida e jogador
      |
      v
motor determinístico
      |
      v
evidências + hipóteses + riscos
      |
      v
FastAPI / demonstração
```

## Camadas

### `pd02/`
Laboratório de engenharia reversa. Faz chamadas customizadas, registra respostas
e mascara credenciais. Deve permanecer separado do domínio.

### `app/sources/txline/`
Integração mínima e assíncrona com endpoints já confirmados.

### `app/domain/`
Contratos Pydantic do domínio de decisão.

### `app/engines/`
Cálculos determinísticos. Não deve acessar HTTP nem banco.

### `app/retrieval/`
Busca de situações semelhantes. A implementação em memória é demonstrativa;
`pgvector_repository.py` registra a arquitetura futura.

### `app/services/`
Orquestração do caso de uso.

### `app/api/`
Rotas do produto. A aplicação principal ainda prioriza o explorador PD-02;
a consolidação das rotas é uma tarefa de curto prazo.
