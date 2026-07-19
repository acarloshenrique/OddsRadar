# Erros conhecidos

| Status/condição | Interpretação provável | Ação |
|---|---|---|
| 401 | JWT inválido/expirado | renovar guest JWT e repetir |
| 403 | JWT expirado, token sem permissão ou liga fora do bundle | renovar JWT; validar tier, liga e API token |
| API token ausente | acesso não ativado | concluir subscribe + activate |
| ambiente divergente | tx devnet em host mainnet ou inverso | alinhar RPC, IDL, program ID e API host |
| saldo SOL insuficiente | falha na assinatura on-chain | financiar wallet |
| saldo TxL insuficiente | tier pago não pode ser adquirido | comprar TxL ou usar tier gratuito |
| `seq=0` | sequência inválida para prova de score | usar sequência observada, iniciando em 1 |
