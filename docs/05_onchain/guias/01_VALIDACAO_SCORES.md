# Validação on-chain de scores

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## PDA

Seed principal:

```text
daily_scores_roots + epochDay(u16 little-endian)
```

Calcule `epochDay` a partir de `validation.summary.updateStats.minTimestamp`.

## Fluxo

1. Obter evento real e seu `seq`.
2. Pedir prova no endpoint de stat validation.
3. Ler `minTimestamp` da resposta.
4. Calcular epoch day.
5. Derivar PDA com Program ID `6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J`.
6. Converter hashes para arrays exatos de 32 bytes.
7. Montar payload Anchor.
8. Executar `.view()` para simulação de leitura.
9. Registrar resultado e payload da prova.

## Atenção

`InvalidMainTreeProof` quase sempre indica desalinhamento entre timestamp, PDA, fixture, sequência, ordem das stats ou conversão dos hashes.
