# Stat keys para validação

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Jogo completo

| Key | Estatística |
|---:|---|
| 1 | Placar total do participante 1 |
| 2 | Placar total do participante 2 |
| 3 | Touchdowns do participante 1 |
| 4 | Touchdowns do participante 2 |
| 5 | Field goals do participante 1 |
| 6 | Field goals do participante 2 |
| 7 | Conversões de 1 ponto do participante 1 |
| 8 | Conversões de 1 ponto do participante 2 |
| 9 | Conversões de 2 pontos do participante 1 |
| 10 | Conversões de 2 pontos do participante 2 |
| 11 | Safeties do participante 1 |
| 12 | Safeties do participante 2 |
| 13 | Safeties de 1 ponto do participante 1 |
| 14 | Safeties de 1 ponto do participante 2 |
| 15 | Conversões defensivas de 2 pontos do participante 1 |
| 16 | Conversões defensivas de 2 pontos do participante 2 |

## Multiplicadores por período

- Primeiro tempo: `1000 + base_key`
- Segundo tempo: `2000 + base_key`
- Q1: `10000 + base_key`
- Q2: `20000 + base_key`
- Q3: `30000 + base_key`
- Q4: `40000 + base_key`

Exemplo: `3001` é o placar do participante 1 no segundo tempo; `10001` é o placar do participante 1 no primeiro quarto.
