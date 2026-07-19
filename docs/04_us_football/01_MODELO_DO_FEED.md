# Modelo do feed de US Football

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Fonte

Feed “American football”, versão 1.17.4, datado de 16 de abril de 2026.

## Estrutura geral de uma mensagem

Os schemas locais mostram um núcleo comum combinado com propriedades específicas de cada `action`. A ingestão deve preservar o JSON original e extrair campos indexáveis.

Campos centrais esperados:

- action
- fixtureId
- seq
- timestamp
- status/period
- participantes
- relógio e down
- placar
- dados de jogador e equipe
- indicadores de correção ou descarte

## Estratégia de modelagem

1. Persistir a mensagem bruta imutável.
2. Normalizar chaves centrais.
3. Aplicar projeções por tipo de evento.
4. Recalcular o estado da partida na ordem de `seq`.
5. Tratar `action_amend` e `action_discarded` como alterações do histórico lógico, sem apagar o bruto.
