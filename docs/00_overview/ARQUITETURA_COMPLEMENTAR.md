# Arquitetura da integração

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Fluxo

```text
Carteira Solana Devnet
        |
        | 1. POST /auth/guest/start
        v
Guest JWT
        |
        | 2. subscribe(1, semanas) no programa 6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J
        v
Assinatura da transação (txSig)
        |
        | 3. assinar "txSig::jwt" com a mesma carteira
        | 4. POST /api/token/activate
        v
API Token
        |
        | Authorization: Bearer <jwt>
        | X-Api-Token: <api-token>
        v
Scores API: snapshot / updates / historical / stream / validation
        |
        v
PostgreSQL 17 + camada decide_stack
```

## Componentes

- **Solana/Anchor:** registra a assinatura e mantém raízes Merkle públicas.
- **TxLINE off-chain:** emite JWT, ativa tokens e entrega dados.
- **decide_stack:** coleta, normaliza, persiste e interpreta os eventos.
- **PostgreSQL 17:** armazena fixtures, eventos, estados derivados, tokens criptografados e provas.

## Regra de consistência de rede

Todos os componentes precisam pertencer à Devnet: RPC, Program ID, transação, JWT e host de ativação. Misturar redes costuma causar `403`, `504` ou falha de verificação.
