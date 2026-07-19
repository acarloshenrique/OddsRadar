# Ativação do API Token

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

## Pré-imagem da assinatura

Para `selectedLeagues = []`, a mensagem exata é:

```text
${txSig}::${jwt}
```

A mensagem deve ser assinada pela **mesma carteira** que enviou `subscribe`.

## Endpoint

`POST https://txline-dev.txodds.com/api/token/activate`

## Dados esperados

A documentação e o código indicam o envio de:

- assinatura da transação de assinatura;
- endereço público da carteira;
- assinatura detached codificada em Base64;
- JWT;
- lista de ligas selecionadas vazia no bundle padrão.

Consulte `examples/devnet/common/users.ts` para os nomes exatos do payload compatível com a versão atual.

## Erros comuns

- Mensagem assinada com um separador diferente.
- Assinatura feita com outra carteira.
- Base64 incorreto.
- JWT de Mainnet usado na Devnet.
- Transação ainda não confirmada.
