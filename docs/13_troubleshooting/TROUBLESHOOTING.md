# Troubleshooting

**Escopo:** Devnet + US Football + produtos sem custo

> Documento derivado dos arquivos locais do `tx-on-chain-main` e adaptado para o `decide_stack` em Python/PostgreSQL 17. Recursos Mainnet, Soccer, Basketball, Trading pago e tiers pagos foram excluídos.

| Sintoma | Causa provável | Ação |
|---|---|---|
| `504` na ativação | redes misturadas ou timeout | conferir txSig, JWT, Program ID e host Devnet |
| `403 signature verification failed` | mensagem/carteira/Base64 incorretos | assinar exatamente `txSig::jwt` com a carteira da assinatura |
| SSE abre sem dados | nenhum jogo coberto ativo | manter conexão, descobrir fixtures ou usar historical |
| validação com `seq=0` | sequência inventada | usar `Seq`/`seq` de evento real |
| `InvalidMainTreeProof` | PDA/timestamp/prova incompatíveis | recalcular epoch day a partir da prova e revisar bytes32 |
| decisão final incorreta | evento ainda in-running | usar `game_finalised`, status 100, period 100 |
| lacunas de sequência | reconexão/perda de stream | recuperar snapshot ou historical e reprocessar |
