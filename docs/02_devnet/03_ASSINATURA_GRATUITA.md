# Assinatura gratuita on-chain

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Chamada Anchor

```text
subscribe(serviceLevelId, durationWeeks)
```

Nos exemplos locais:

- `serviceLevelId = 1`
- `durationWeeks = 4`
- `selectedLeagues = []`

## Contas importantes

A implementação TypeScript deriva PDAs de pricing e treasury conforme a IDL. Não tente inventar endereços: derive-os usando as seeds da IDL e o Program ID `6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J`.

## Resultado necessário

Guardar a assinatura confirmada da transação (`txSig`). Ela será usada na ativação do token.

## Limite da afirmação “gratuito”

O repositório usa o nível 1 como free tier nos scripts. A cobertura disponível deve ser validada diretamente pelas respostas da API; não presuma que todos os jogos de US Football estejam liberados.
