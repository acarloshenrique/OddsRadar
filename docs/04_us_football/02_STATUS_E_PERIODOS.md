# Status, períodos e encerramento

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Períodos principais

O feed trabalha com pré-jogo, quartos, intervalos e prorrogações. Os códigos completos devem ser lidos da documentação e dos campos recebidos, pois variantes podem evoluir.

## Registro final

Na versão atual dos exemplos TxLINE, o resultado final deve ser identificado por:

```text
action = game_finalised
statusId = 100
period = 100
```

Esse registro é o candidato correto para validação do resultado final, inclusive quando houve prorrogação ou abandono.

## Regra operacional

Um evento recebido durante o primeiro tempo prova apenas o estado naquele momento. Ele não prova o resultado final do período. Para decisões, confirme que o período/estado correspondente terminou.
