# Arquitetura consolidada

A TxLINE usa uma arquitetura híbrida:

1. O usuário abre uma sessão guest e recebe um JWT.
2. Quando necessário, solicita uma cotação para adquirir TxL.
3. Executa uma assinatura `subscribe` no programa Solana.
4. Assina uma mensagem que vincula:
   - assinatura da transação;
   - ligas selecionadas;
   - JWT guest.
5. Envia essa assinatura ao endpoint de ativação.
6. Recebe um `apiToken`.
7. Consome REST e SSE com dois headers:
   - `Authorization: Bearer <guest-jwt>`
   - `X-Api-Token: <activated-api-token>`

## Hosts

| Ambiente | Guest auth | API base |
|---|---|---|
| Mainnet | `https://txline.txodds.com/auth/guest/start` | `https://txline.txodds.com/api` |
| Devnet | `https://txline-dev.txodds.com/auth/guest/start` | `https://txline-dev.txodds.com/api` |

## Programa Solana

| Ambiente | Program ID | TxL mint |
|---|---|---|
| Mainnet | `9ExbZjAapQww1vfcisDmrngPinHTEfpjYRWMunJgcKaA` | `Zhw9TVKp68a1QrftncMSd6ELXKDtpVMNuMGr1jNwdeL` |
| Devnet | `6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J` | `4Zao8ocPhmMgq7PdsYWyxvqySMGx7xb9cMftPMkEokRG` |

## Consistência de rede

RPC, IDL, program ID, mint, guest JWT e host da API devem pertencer ao mesmo ambiente.
