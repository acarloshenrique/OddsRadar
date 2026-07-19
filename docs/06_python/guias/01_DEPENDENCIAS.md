# Dependências Python

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

```toml
[project]
requires-python = ">=3.12"
dependencies = [
  "httpx>=0.27",
  "pydantic>=2.8",
  "sseclient-py>=1.8",
  "solana>=0.35",
  "solders>=0.21",
  "pynacl>=1.5",
  "sqlalchemy>=2.0",
  "asyncpg>=0.29",
  "tenacity>=9.0",
  "orjson>=3.10"
]
```

A integração on-chain completa com Anchor pode exigir construção manual de instruções com `solders` ou um wrapper específico. Preserve os scripts TypeScript oficiais como referência até validar equivalência byte a byte.
