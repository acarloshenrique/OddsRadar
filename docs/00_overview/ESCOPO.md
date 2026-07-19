# Escopo, inclusões e exclusões

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Incluído

- Solana Devnet.
- Guest JWT.
- Assinatura on-chain com `serviceLevelId = 1`.
- Ativação do API Token.
- Headers de autenticação.
- Scores snapshot, updates, historical e SSE.
- Provas de validação de scores e chamadas `validateStat`, `validateStatV2` e `validateStatV3` quando presentes nos exemplos.
- Modelo de mensagens de US Football.
- Schemas JSON de eventos de US Football.
- Exemplos equivalentes em Python.
- Proposta de armazenamento no PostgreSQL 17.

## Excluído

- Mainnet.
- Compra de TxL.
- Tiers pagos e preços.
- StablePrice Odds como produto pago.
- Soccer, World Cup e Basketball.
- Trading e settlement comercial.
- Endpoints apenas ilustrativos ou não publicados.

## Regra de segurança

Nunca versionar `.env`, JWT, API Token, seed phrase ou chave privada. O ZIP gerado deliberadamente não replica a pasta `_keys` nem o `.env` original.
