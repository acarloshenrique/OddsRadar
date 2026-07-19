# Mapeamento REST → on-chain

| REST | Instrução on-chain | Uso |
|---|---|---|
| `/api/scores/stat-validation?fixtureId=...&seq=...&statKey=...` | `validateStat` | validação single/legado |
| `/api/scores/stat-validation?fixtureId=...&seq=...&statKeys=...` | `validateStatV2` | validação multi-stat |
| `/api/scores/stat-validation-v3?...` | depende do IDL/script correspondente | validar antes de usar |

## Cuidados

- `seq` começa em 1.
- A prova precisa corresponder ao mesmo fixture, seq e stat keys.
- O significado da estatística deve considerar a fase do jogo.
- Uma estatística observada durante o jogo não prova automaticamente o resultado final daquela fase.
