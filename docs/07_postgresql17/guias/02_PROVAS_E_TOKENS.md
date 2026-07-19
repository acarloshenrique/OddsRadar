# Persistência de provas e tokens

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

```sql
CREATE TABLE tx_validation_proof (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    fixture_id bigint NOT NULL,
    seq integer NOT NULL,
    stat_keys integer[] NOT NULL,
    proof_version smallint NOT NULL,
    target_ts timestamptz NOT NULL,
    epoch_day integer NOT NULL,
    response jsonb NOT NULL,
    verified boolean,
    verified_at timestamptz
);
```

Tokens devem ficar fora das tabelas de domínio. Quando armazenamento no banco for inevitável, use criptografia por aplicação e rotação de chave. Nunca salve chave privada Solana no PostgreSQL.
