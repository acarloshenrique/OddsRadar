# Estratégia PostgreSQL 17

## Princípio

Primeiro armazenar o contrato real; depois normalizar.

## Camadas

1. **Captura HTTP bruta** — toda chamada e resposta.
2. **Eventos SSE brutos** — toda mensagem recebida.
3. **Projeções operacionais** — fixture, odds e score.
4. **Modelos analíticos** — adicionados somente após observar volume e consultas.

## Recursos PostgreSQL 17 úteis

- `jsonb`;
- GIN;
- índices parciais;
- particionamento por tempo, caso o volume exija;
- `MERGE` para projeções;
- generated identity;
- `COPY` para replay e importação;
- logical replication apenas se realmente necessário.

## Evitar no hackathon

- normalização prematura;
- dezenas de tabelas antes de observar payloads;
- event sourcing formal completo;
- particionamento sem evidência de volume.
