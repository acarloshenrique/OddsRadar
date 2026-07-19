# Runbook — obter o `X-Api-Token` real (devnet grátis)

Todos os endpoints de dados da TxLINE (`/api/fixtures`, `/api/odds`, `/api/scores`)
exigem o header **`X-Api-Token`**. Ele só é emitido após uma transação
`subscribe` **on-chain na Solana** e a chamada `POST /api/token/activate`. O guest
JWT sozinho recebe `403 Missing API token`.

Este runbook usa a **devnet** (rede de teste): o SOL é gratuito por airdrop, então
não há custo real. A transação on-chain é uma ação irreversível com a sua
carteira — execute-a você mesmo; o Decide Stack não a faz por você.

> Enquanto o token não existir, o projeto roda em `DECIDE_DATA_MODE=mock` e tudo
> (dashboard + alertas) funciona com dados simulados. Este runbook liga o dado real.

---

## Pré-requisitos

- **Node.js 20+** e `ts-node` (o exemplo TS usa `EventSource`, que pede Node 20+).
- **Solana CLI** (para criar carteira e pedir airdrop) — opcional, mas recomendado.
- A pasta de exemplos oficial: `tx-on-chain-main/examples/devnet/` (já está na raiz).

---

## Passo 1 — Carteira devnet + SOL

```bash
solana-keygen new --outfile ./_keys/testuser-wallet-1.json
solana airdrop 2 $(solana address -k ./_keys/testuser-wallet-1.json) \
  --url https://api.devnet.solana.com
```

Sem a Solana CLI, gere o keypair via `@solana/web3.js` e use um faucet de devnet.

## Passo 2 — Expor o token no script de exemplo

Abra `tx-on-chain-main/examples/devnet/scripts/subscription_free_tier.ts` e
garanta que o token seja impresso após `setupUser` (a linha já existe comentada):

```ts
// depois de: const user = await users.setupUser(...)
console.log("API Token:", users.authState.apiToken);
```

O `setupUser` já faz, em sequência: cria a conta Token-2022, `subscribe`
(serviceLevelId=1, 4 semanas, ligas `[]`), assina a mensagem
`${txSig}::${jwt}` e chama `/api/token/activate`. O token fica em
`users.authState.apiToken`.

## Passo 3 — Rodar o fluxo (subscribe + activate)

Na raiz de `tx-on-chain-main`:

```bash
npm install
TOKEN_MINT_ADDRESS=4Zao8ocPhmMgq7PdsYWyxvqySMGx7xb9cMftPMkEokRG \
ANCHOR_PROVIDER_URL="https://api.devnet.solana.com" \
ANCHOR_WALLET="./_keys/testuser-wallet-1.json" \
npx ts-node examples/devnet/scripts/subscription_free_tier.ts
```

Copie o valor impresso em `API Token: ...`.

> Se `activate` retornar `403`: confira a mensagem assinada, a carteira (precisa
> ser a mesma do `subscribe`), a codificação base64 e se a rede do JWT e do host
> de ativação batem (devnet com devnet). Ver
> `tx-on-chain-main/documentation/examples/troubleshooting.mdx`.

## Passo 4 — Ligar o Decide Stack no dado real

No `decide_stack/.env`:

```dotenv
DECIDE_DATA_MODE=real
TXLINE_NETWORK=devnet
TXLINE_BASE_URL=https://txline-dev.txodds.com/
TXLINE_API_TOKEN=<cole o API Token do passo 3>
# guest JWT é renovado automaticamente; pode deixar o atual ou limpar.
```

Reinicie a API (`docker compose up` ou `uvicorn app.main:app`). Em `/health` o
campo `mode` deve mudar para `real` e `network` para `devnet`. O
`DataProvider` passa a buscar fixtures/odds/scores reais; a normalização, o motor
de pressão e as duas frentes (web + Telegram) continuam iguais.

## Verificação rápida

```bash
python -m scripts.collect        # deve gravar capturas reais em samples/ (ou Pg17)
curl localhost:8100/api/state    # live_matches vindos da TxLINE
```

---

## Mainnet (tier Copa grátis)

O fluxo é o mesmo trocando a rede: `apiOrigin=https://txline.txodds.com`,
`programId=9Exb...cKaA`, `TOKEN_MINT_ADDRESS=Zhw9...deL`, service level `1`
(atraso de 60s) ou `12` (tempo real). A carteira precisa de **SOL real** para as
taxas — por isso preferimos devnet para o hackathon. No `.env`, use
`TXLINE_NETWORK=mainnet` e `TXLINE_BASE_URL=https://txline.txodds.com/`.

Referências: `documentation/quickstart.mdx`, `documentation/worldcup.mdx` e a
matriz [API_COVERAGE_MATRIX.md](API_COVERAGE_MATRIX.md).
