# Checklist de validação

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

- [ ] Host e Program ID são Devnet.
- [ ] Fixture ID veio de dado observado.
- [ ] `seq` veio de evento real e é maior que zero.
- [ ] `statKeys` estão na ordem esperada.
- [ ] O registro representa o período desejado.
- [ ] Para resultado final: `game_finalised`, status 100, period 100.
- [ ] `epochDay` foi calculado do timestamp da prova.
- [ ] Cada hash tem exatamente 32 bytes.
- [ ] PDA usa u16 little-endian.
- [ ] Resultado da simulação foi persistido com a prova.
