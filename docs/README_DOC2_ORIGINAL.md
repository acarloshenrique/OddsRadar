# Documentação TxLINE para o decide_stack

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Objetivo

Esta pasta reúne, em arquivos separados, somente o fluxo necessário para trabalhar com a **Solana Devnet**, o feed de **US Football** e os recursos que não exigem compra de TxL ou contratação de produto pago.

## Leitura recomendada

1. [Escopo e critérios](00_ESCOPO.md)
2. [Arquitetura](01_ARQUITETURA.md)
3. [Configuração Devnet](devnet/01_CONFIGURACAO.md)
4. [Assinatura gratuita](devnet/03_ASSINATURA_GRATUITA.md)
5. [Ativação do token](devnet/04_ATIVACAO_TOKEN.md)
6. [Endpoints de scores](api/03_SCORES.md)
7. [Modelo do feed US Football](us_football/01_MODELO_DO_FEED.md)
8. [Eventos US Football](us_football/03_CATALOGO_EVENTOS.md)
9. [Persistência PostgreSQL](postgresql/01_MODELO_DADOS.md)
10. [Validação on-chain](onchain/01_VALIDACAO_SCORES.md)

## Configuração oficial da Devnet

| Item | Valor |
|---|---|
| Solana RPC | `https://api.devnet.solana.com` |
| TxLINE API | `https://txline-dev.txodds.com/api/` |
| Guest Auth | `https://txline-dev.txodds.com/auth/guest/start` |
| Program ID | `6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J` |
| TxL Mint Devnet | `4Zao8ocPhmMgq7PdsYWyxvqySMGx7xb9cMftPMkEokRG` |

## Observação sobre gratuidade

A documentação original menciona tiers gratuitos e pagos. Este pacote documenta apenas o caminho de **service level 1**, usado pelos exemplos locais como free tier. A disponibilidade real de dados de US Football pode depender de cobertura ativa e de permissões aplicadas pelo servidor. “Sem custo” não significa garantia de que todo jogo ou endpoint terá dados em todos os momentos.
