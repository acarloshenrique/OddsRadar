# Knowledge Builder

Transforma os dados brutos de `samples/` em artefatos reutilizáveis.

## Execução

```bash
python scripts/build_knowledge.py
```

Com caminhos personalizados:

```bash
python scripts/build_knowledge.py --samples samples --output artifacts
```

## Entradas reconhecidas

- `samples/raw/*/*/response.json`
- `samples/raw/*/*/response.sse`
- arquivos JSON legados nas demais subpastas de `samples/`

## Saídas

- `artifacts/endpoints.json`
- `artifacts/fields.json`
- `artifacts/values.json`
- `artifacts/entities.json`
- `artifacts/relations.json`
- `artifacts/graph.json`
- `artifacts/statistics.json`
- `artifacts/coverage.json`
- `artifacts/records.jsonl`

`records.jsonl` é a saída mais simples para carga em banco, pipeline ETL ou mecanismo de busca. Cada linha contém o endpoint, arquivo de origem, índice do registro e o dado original.
