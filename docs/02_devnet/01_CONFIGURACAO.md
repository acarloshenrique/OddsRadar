# Configuração da Devnet

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Variáveis

```env
SOLANA_RPC_URL=https://api.devnet.solana.com
TXLINE_API_BASE=https://txline-dev.txodds.com/api
TXLINE_GUEST_AUTH_URL=https://txline-dev.txodds.com/auth/guest/start
TXLINE_PROGRAM_ID=6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J
TXLINE_TOKEN_MINT=4Zao8ocPhmMgq7PdsYWyxvqySMGx7xb9cMftPMkEokRG
SOLANA_KEYPAIR_PATH=./secrets/devnet-wallet.json
```

## Requisitos

- Carteira descartável de Devnet.
- SOL de teste suficiente para taxas e criação de contas.
- IDL compatível com o programa implantado.
- Relógio do sistema correto.

## Verificação rápida

1. Consultar saldo da carteira.
2. Confirmar cluster `devnet`.
3. Confirmar Program ID.
4. Gerar novo guest JWT no host Devnet.
5. Nunca reutilizar JWT emitido pelo host Mainnet.
