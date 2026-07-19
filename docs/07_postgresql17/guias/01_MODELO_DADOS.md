# Modelo de dados PostgreSQL 17

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

```sql
CREATE TABLE tx_fixture (
    fixture_id bigint PRIMARY KEY,
    sport text NOT NULL DEFAULT 'us_football',
    start_time timestamptz,
    participant_1 jsonb,
    participant_2 jsonb,
    coverage_status text,
    raw jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE tx_score_event (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    fixture_id bigint NOT NULL,
    seq integer NOT NULL,
    action text NOT NULL,
    ts timestamptz,
    status_id integer,
    period integer,
    payload_hash bytea NOT NULL,
    raw jsonb NOT NULL,
    received_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (fixture_id, seq, payload_hash)
);

CREATE INDEX ix_tx_score_event_fixture_seq
ON tx_score_event (fixture_id, seq);
CREATE INDEX ix_tx_score_event_action
ON tx_score_event (action);
CREATE INDEX ix_tx_score_event_raw_gin
ON tx_score_event USING gin (raw jsonb_path_ops);
```

## Estado derivado

Crie uma tabela `tx_game_state` com uma linha por fixture para placar, posse, período, relógio, último seq e flag finalizada. Ela pode ser reconstruída a qualquer momento a partir dos eventos brutos.
