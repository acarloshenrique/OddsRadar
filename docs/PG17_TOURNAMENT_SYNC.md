# Sincronização de competições no PostgreSQL 17

A versão 0.15 persiste competições, equipes, fixtures, jogadores, escalações, eventos e estatísticas no schema `txline`.

## Subir o PostgreSQL 17

```bash
docker compose up -d db
```

Em volume novo, os scripts `infra/postgres/init.sql` e `app/db/schema.sql` são aplicados automaticamente. Em volume existente, aplique a evolução manualmente:

```bash
docker compose exec -T db psql -U decide -d decide < app/db/schema.sql
```

## Validar os arquivos sem gravar

```bash
python scripts/sync_pg17.py --samples samples --competition "Copa do Mundo" --dry-run
```

## Importar todos os dados disponíveis

```bash
python decide.py pg-sync
```

Ou somente a Copa:

```bash
python scripts/sync_pg17.py --samples samples --competition "Copa do Mundo"
```

## Consultas úteis

```sql
SELECT * FROM txline.competition ORDER BY name;
SELECT * FROM txline.fixture WHERE competition ILIKE '%Copa do Mundo%' ORDER BY start_time;
SELECT * FROM txline.v_fixture_players WHERE competition ILIKE '%Copa do Mundo%';
SELECT team_name, roster_number, preferred_name
FROM txline.v_fixture_players
WHERE competition ILIKE '%Copa do Mundo%'
ORDER BY team_name, roster_number;
```

O importador é idempotente (`UPSERT`) e mantém os payloads originais em `JSONB`.
