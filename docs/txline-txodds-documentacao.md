# TxLINE (TxODDS) — Documentação Consolidada

> Documento gerado a partir de raspagem/navegação completa em:
> - `https://txline-docs.txodds.com/documentation/quickstart`
> - `https://txline-docs.txodds.com/api-reference/authentication/start-a-new-guest-session`
> - e todas as páginas listadas no índice `https://txline-docs.txodds.com/llms.txt`
>
> Domínio real de conteúdo: `txline.txodds.com` (o domínio `txline-docs.txodds.com` redireciona/serve o mesmo conteúdo).

---

## Índice

1. [Visão Geral](#visão-geral)
2. [Quickstart](#quickstart)
3. [World Cup Free Tier](#world-cup-free-tier)
4. [Subscription Tiers & Pricing](#subscription-tiers--pricing)
5. [Odds — Overview & Coverage](#odds)
6. [Scores — Overview, Schedule e Feeds por Esporte](#scores)
7. [Solana Programs — Endereços, IDL e Tipos](#solana-programs)
8. [Exemplos — Snapshots, Streaming, Validação On-Chain, Scripts Devnet, Troubleshooting](#exemplos)
9. [API Reference — Autenticação](#api-reference)
10. [Referência Rápida de Endpoints](#referência-rápida-de-endpoints)

---

## Visão Geral

TxLINE é a API de dados esportivos da TxODDS que entrega fixtures, odds e placares através de um sistema híbrido on-chain (Solana) / off-chain. Cada registro de dado é canonicalizado e pode ser verificado criptograficamente contra raízes Merkle publicadas na blockchain Solana — ou seja, qualquer cliente pode auditar de forma independente se um preço, placar ou fixture realmente correspondem ao que foi publicado pelo sistema, sem precisar confiar cegamente na TxODDS.

Características-chave do sistema:

- **Odds StablePrice**: mecanismo de consenso de preços da TxODDS, com desmarginação e filtragem de outliers, cobrindo mercados-chave de futebol europeu.
- **Camada gratuita**: dados da Copa do Mundo 2026 e amistosos internacionais, amostrados a cada 60 segundos, sem necessidade de compra de token.
- **Pagamento via token TxL**, atrelado a USDT (1 USDT = 1.000 TxL), através de um programa Solana.
- **Seleção granular de nível de serviço**: pacotes de ligas pré-definidos ou seleção customizada de ligas.
- **Snapshots históricos e atualizações históricas** por chave (fixture/mercado) e período.
- **Streams ao vivo** via Server-Sent Events (SSE).
- **Validação on-chain**: obtenção de provas Merkle para verificar dados contra as raízes publicadas on-chain.

Fluxo geral de acesso (resumo):

1. Para tiers pagos, o usuário compra tokens TxL usando USDT (esse passo é pulado no tier gratuito da Copa do Mundo).
2. Como convidado (guest), sem autenticação prévia, o usuário chama `POST /auth/guest/start` (mainnet ou `txline-dev` para devnet) para obter um JWT anônimo. **Esse JWT expira em 30 dias.**
3. O usuário cria, assina e confirma uma transação Solana para a instrução `subscribe`, indicando a duração em semanas (múltiplo de 4, ex.: 4, 8, 12) e o nível de serviço escolhido. Para o tier gratuito, o contrato registra a assinatura cobrando 0 tokens TxL.
4. O usuário registra a assinatura de transação confirmada (`txSig`).
5. O usuário constrói uma mensagem estrita combinando `txSig`, a lista de ligas selecionadas (separadas por vírgula) e o `jwt`.
6. O usuário assina essa mensagem criptograficamente com a wallet, gerando uma assinatura *detached*, codificada em Base64.
7. O usuário ativa a assinatura no servidor off-chain via `POST /api/token/activate` (ou `txline-dev` para devnet), enviando `txSig`, a assinatura Base64 e o array de ligas, usando o JWT para autorização.
8. O servidor valida a prova criptográfica e as entitlements, emitindo um Token de API ou rejeitando a ativação.
9. O usuário chama as APIs documentadas enquanto a assinatura for válida, enviando tanto o JWT quanto o Token de API.
10. Antes da assinatura expirar, o usuário pode chamar `subscribe` novamente para estender a validade (múltiplos de 4 semanas), reaproveitando a mesma chamada de ativação off-chain. As ligas selecionadas também podem ser alteradas.
11. Se a assinatura anterior expirou, o usuário pode ativar um novo Token de API repetindo o processo.

---

## Quickstart

### Selecionar a rede

Escolha **uma** rede e use-a de forma consistente em toda a integração (RPC Solana, program ID, mint do token TxL, autenticação guest e host de ativação devem todos pertencer à mesma rede).

| Network | Program ID | TxL Token Mint | Guest Auth | API Base |
|---|---|---|---|---|
| Mainnet | `9ExbZjAapQww1vfcisDmrngPinHTEfpjYRWMunJgcKaA` | `Zhw9TVKp68a1QrftncMSd6ELXKDtpVMNuMGr1jNwdeL` | `https://txline.txodds.com/auth/guest/start` | `https://txline.txodds.com/api/` |
| Devnet | `6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J` | `4Zao8ocPhmMgq7PdsYWyxvqySMGx7xb9cMftPMkEokRG` | `https://txline-dev.txodds.com/auth/guest/start` | `https://txline-dev.txodds.com/api/` |

> ⚠️ Nunca ative uma transação de devnet em `txline.txodds.com` nem uma transação de mainnet em `txline-dev.txodds.com`.

Tiers gratuitos não exigem compra de TxL, mas a transação on-chain `subscribe` ainda precisa de SOL para taxas de rede e rent. Em devnet, financie a wallet com um airdrop de SOL de devnet antes de assinar.

### Setup básico (TypeScript / Anchor)

```typescript
import * as anchor from "@coral-xyz/anchor";
import type { Txoracle } from "./types/txoracle"; // Use o tipo correspondente à rede (mainnet/devnet)
import txoracleIdl from "./idl/txoracle.json"; // Use o IDL correspondente à rede
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { Connection, PublicKey, SystemProgram } from "@solana/web3.js";
import axios from "axios";
import nacl from "tweetnacl";

const NETWORK: "mainnet" | "devnet" = "mainnet";

const CONFIG = {
  mainnet: {
    rpcUrl: "https://api.mainnet-beta.solana.com",
    apiOrigin: "https://txline.txodds.com",
    programId: new PublicKey("9ExbZjAapQww1vfcisDmrngPinHTEfpjYRWMunJgcKaA"),
    txlTokenMint: new PublicKey("Zhw9TVKp68a1QrftncMSd6ELXKDtpVMNuMGr1jNwdeL"),
  },
  devnet: {
    rpcUrl: "https://api.devnet.solana.com",
    apiOrigin: "https://txline-dev.txodds.com",
    programId: new PublicKey("6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J"),
    txlTokenMint: new PublicKey("4Zao8ocPhmMgq7PdsYWyxvqySMGx7xb9cMftPMkEokRG"),
  },
} as const;

const { rpcUrl, apiOrigin, programId, txlTokenMint } = CONFIG[NETWORK];
const apiBaseUrl = `${apiOrigin}/api`;

const connection = new Connection(rpcUrl, "confirmed");
const provider = new anchor.AnchorProvider(connection, wallet, { commitment: "confirmed" });
anchor.setProvider(provider);

const program = new anchor.Program<Txoracle>(txoracleIdl as Txoracle, provider);

if (!program.programId.equals(programId)) {
  throw new Error(`Loaded IDL program ${program.programId.toBase58()} does not match ${NETWORK} program ${programId.toBase58()}`);
}
```

A variável `wallet` é a wallet assinante. Em um app de browser, use as chaves do wallet adapter (`publicKey`, `signTransaction`, `signMessage`). Em um script Anchor local, use `ANCHOR_WALLET` e `ANCHOR_PROVIDER_URL` para carregar a wallet do payer.

### Comprar TxL (opcional)

A compra de tokens TxL é opcional — os tiers gratuitos da Copa do Mundo/amistosos internacionais não exigem pagamento. Para comprar, a wallet precisa estar financiada com USDT (via Jupiter ou outra exchange na Solana). O processo tem 2 passos:

**Passo 1 — Solicitar cotação de compra:**

```typescript
const authResponse = await axios.post(`${apiOrigin}/auth/guest/start`);
const jwt = authResponse.data.token;

const txlineAmount = 50;

const quoteResponse = await fetch(`${apiBaseUrl}/guest/purchase/quote`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt}` },
  body: JSON.stringify({ buyerPubkey: wallet.publicKey.toBase58(), txlineAmount }),
});

const quoteData = await quoteResponse.json();
console.log(`Base Cost: ${quoteData.baseUsdtCost} USDT`);
console.log(`Premium Fee: ${quoteData.feeUsdtAmount} USDT`);
console.log(`Total: ${quoteData.totalUsdtCharged} USDT`);
```

**Passo 2 — Verificar e assinar a transação:**

```typescript
const txBuffer = Buffer.from(quoteData.transactionBase64, "base64");
const transaction = anchor.web3.Transaction.from(txBuffer);

const signedTransaction =
  "secretKey" in wallet
    ? (transaction.partialSign(wallet), transaction)
    : await wallet.signTransaction(transaction);

const txSignature = await connection.sendRawTransaction(signedTransaction.serialize(), {
  skipPreflight: false,
  preflightCommitment: "confirmed",
});

await connection.confirmTransaction(txSignature, "confirmed");
console.log("Purchase successful:", txSignature);
```

> Nota: a TxODDS pode recusar solicitações de compra e exigir verificação KYC conforme requisitos de compliance.

### Assinar on-chain (subscribe)

Derive as contas compartilhadas uma vez:

```typescript
const [tokenTreasuryPda] = PublicKey.findProgramAddressSync(
  [Buffer.from("token_treasury_v2")],
  program.programId
);

const tokenTreasuryVault = getAssociatedTokenAddressSync(
  txlTokenMint, tokenTreasuryPda, true, TOKEN_2022_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID
);

const [pricingMatrixPda] = PublicKey.findProgramAddressSync(
  [Buffer.from("pricing_matrix")],
  program.programId
);

const userTokenAccount = getAssociatedTokenAddressSync(
  txlTokenMint, provider.wallet.publicKey, false, TOKEN_2022_PROGRAM_ID, ASSOCIATED_TOKEN_PROGRAM_ID
);
```

Assinatura padrão (bundle padrão) vs. seleção de ligas customizada:

```typescript
// Standard Subscription
const SERVICE_LEVEL_ID = 1;
const DURATION_WEEKS = 4;
const SELECTED_LEAGUES: number[] = []; // bundle padrão

const txSig = await program.methods
  .subscribe(SERVICE_LEVEL_ID, DURATION_WEEKS)
  .accounts({
    user: provider.wallet.publicKey,
    pricingMatrix: pricingMatrixPda,
    tokenMint: txlTokenMint,
    userTokenAccount,
    tokenTreasuryVault,
    tokenTreasuryPda,
    tokenProgram: TOKEN_2022_PROGRAM_ID,
    associatedTokenProgram: ASSOCIATED_TOKEN_PROGRAM_ID,
    systemProgram: SystemProgram.programId,
  })
  .rpc();
```

```typescript
// Custom Leagues
const SERVICE_LEVEL_ID = 3;
const DURATION_WEEKS = 4;
const SELECTED_LEAGUES = [500001]; // IDs de liga desejados
// ...mesma estrutura de .accounts() acima
```

### Ativar o token de API

```typescript
const authResponse = await axios.post(`${apiOrigin}/auth/guest/start`);
const jwt = authResponse.data.token;

const messageString = `${txSig}:${SELECTED_LEAGUES.join(",")}:${jwt}`;
const message = new TextEncoder().encode(messageString);

async function signActivationMessage(message: Uint8Array): Promise<Uint8Array> {
  if ("signMessage" in wallet && wallet.signMessage) {
    return wallet.signMessage(message);
  }
  const localPayer = (provider.wallet as anchor.Wallet & { payer?: anchor.web3.Keypair }).payer;
  if (localPayer) return nacl.sign.detached(message, localPayer.secretKey);
  throw new Error("Wallet must support signMessage, or run with a local Anchor payer.");
}

const signatureBytes = await signActivationMessage(message);
const walletSignature = Buffer.from(signatureBytes).toString("base64");

const activationResponse = await axios.post(
  `${apiBaseUrl}/token/activate`,
  { txSig, walletSignature, leagues: SELECTED_LEAGUES },
  { headers: { Authorization: `Bearer ${jwt}` } }
);

const apiToken = activationResponse.data.token || activationResponse.data;
```

Para `SELECTED_LEAGUES = []`, a string exata assinada é: `${txSig}::${jwt}` (dois `:` consecutivos).

A wallet que assina deve ser a mesma que enviou a transação `subscribe`, e o `jwt` deve vir do mesmo host de rede usado na ativação.

Headers para chamadas de dados:

| Header | Valor |
|---|---|
| `Authorization` | `Bearer ${jwt}` do `/auth/guest/start` |
| `X-Api-Token` | `apiToken` retornado por `/api/token/activate` |

### Ciclo de vida das credenciais

| Credencial | De onde vem | Como é usada |
|---|---|---|
| Guest JWT | `POST /auth/guest/start` no host correspondente | Enviado como `Authorization: Bearer <jwt>` e incluído na assinatura de ativação |
| API token | `POST /api/token/activate` após transação `subscribe` confirmada | Enviado como `X-Api-Token` nas chamadas de dados |

Se uma chamada de dados retornar `401`, renove o guest JWT do mesmo host de rede e tente novamente com o mesmo token de API ativado. Se a ativação retornar `403`, verifique a mensagem assinada, a wallet, a codificação da assinatura, a rede da transação e o host de ativação.

---

## World Cup Free Tier

Tier gratuito com acesso a dados da Copa do Mundo e amistosos internacionais — sem compra de TxL, sem cartão de crédito.

> "Grátis" significa sem pagamento de assinatura TxL. Ainda é necessário SOL na rede Solana selecionada para pagar taxas de transação e eventual rent da conta.

| Network | Níveis de serviço gratuitos | Program ID | API host |
|---|---|---|---|
| Mainnet | `1` (delay de 60s), `12` (tempo real) | `9ExbZjAapQww1vfcisDmrngPinHTEfpjYRWMunJgcKaA` | `https://txline.txodds.com` |
| Devnet | `1` (linha atual reporta `samplingIntervalSec = 0`) | `6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J` | `https://txline-dev.txodds.com` |

Dependências npm sugeridas:

```bash
npm install @coral-xyz/anchor @solana/web3.js @solana/spl-token axios tweetnacl
```

O fluxo de 4 passos é: (1) escolher rede e configurar wallet; (2) assinar o tier gratuito on-chain (`subscribe` com `SERVICE_LEVEL_ID = 1` ou `12`); (3) ativar o acesso à API (mesmo fluxo de assinatura de mensagem do Quickstart); (4) fazer a primeira chamada à API.

Endpoints principais disponíveis após a ativação:

- **Fixtures** — metadados de partidas futuras/atuais.
- **Odds** — snapshots, atualizações históricas e stream de odds StablePrice.
- **Scores** — snapshots, atualizações históricas e stream de eventos de placar.
- **Provas de Validação** — provas de fixture, odds e placar para validação on-chain.

FAQ resumido:

- Renovação: assinaturas são compradas em múltiplos de 4 semanas (até 12 meses); basta re-assinar ao expirar, sem custo para tiers gratuitos.
- Upgrade: pode ser feito a qualquer momento, com efeito imediato.
- Rate limit: nenhum limite de chamadas de API no tier gratuito; mainnet nível `1` tem delay de 60s, nível `12` é tempo real.
- SOL necessário: sim, mesmo no tier gratuito (para a transação on-chain).
- Uso comercial: permitido no tier gratuito, mas produção é recomendada com dados em tempo real.

---

## Subscription Tiers & Pricing

Taxa de conversão: **1 USD = 1.000 TxL**. Assinaturas são cobradas por período de 28 dias (múltiplos de 4 semanas, mínimo 4 semanas). Todas as assinaturas incluem Scores e StablePrice Odds.

**Mainnet:**

| ID | Bundle | Delay | Preço/28 dias |
|---|---|---|---|
| 1 | World Cup & Int Friendlies | 60s | Grátis |
| 12 | World Cup & Int Friendlies | Tempo real | Grátis |
| 2 | 10 Leagues | 60s | 500.000 TxL (US$ 500) |
| 3 | 25 Leagues | 60s | 750.000 TxL (US$ 750) |
| 4 | 50 Leagues | 60s | 1.000.000 TxL (US$ 1.000) |
| 5 | 100 Leagues | 60s | 1.250.000 TxL (US$ 1.250) |
| 6 | All Leagues | 60s | 2.500.000 TxL (US$ 2.500) |
| 7 | 10 Leagues | Tempo real | 5.000.000 TxL (US$ 5.000) |
| 8 | 25 Leagues | Tempo real | 7.500.000 TxL (US$ 7.500) |
| 9 | 50 Leagues | Tempo real | 10.000.000 TxL (US$ 10.000) |
| 10 | 100 Leagues | Tempo real | 12.500.000 TxL (US$ 12.500) |
| 11 | All Leagues | Tempo real | 25.000.000 TxL (US$ 25.000) |

**Devnet:**

| ID | Bundle | Delay | Preço/28 dias |
|---|---|---|---|
| 1 | World Cup & Int Friendlies | 0s | Grátis |

Verificação de pricing direto on-chain:

```typescript
const [pricingMatrixPda] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from("pricing_matrix")],
  program.programId
);

const matrix = await program.account.pricingMatrix.fetch(pricingMatrixPda);

matrix.rows.forEach((row) => {
  console.log({
    serviceLevel: row.rowId,
    tokensPerWeek: row.pricePerWeekToken,
    samplingInterval: row.samplingIntervalSec,
    leagueBundle: row.leagueBundleId,
    marketBundle: row.marketBundleId
  });
});
```

> O pricing pode mudar a qualquer momento; assinaturas ativas mantêm os termos vigentes na data da compra.

---

## Odds

### Overview

Odds StablePrice, motor de consenso de preços da TxODDS, publicado em Solana — cada ponto de dado é verificável on-chain via provas Merkle. O StablePrice agrega linhas de operadores globais (incluindo casas "sharp" ausentes de feeds ocidentais padrão), aplicando lógica defensiva para filtrar outliers, linhas obsoletas e dados ruins.

Acesso é permissionless: paga-se em TxL para desbloquear o tier de throughput desejado e gera-se uma chave de API instantaneamente.

Recursos:

- **Consenso Global** — odds agregadas de bookmakers sharp e influentes mundialmente.
- **Lógica Defensiva** — desmarginação e filtragem de outliers embutidas.
- **Auditoria Criptográfica** — registros ancorados on-chain para verificação trustless e backtesting histórico.
- **Performance Flexível** — atualizações em lote a cada 60s (tier Build) ou streams em tempo real sub-segundo (tier Scale).

### Coverage (StablePrice Feed)

Cobertura atual:

- **Futebol (Soccer)**: lista completa de ligas disponível em CSV — [SoccerSupportedLeagues.csv](https://txodds.github.io/tx-on-chain/assets/SoccerSupportedLeagues.csv).
- **NCAAB (basquete universitário)**: competition ID `300043`.
- **NCAAF (futebol americano universitário)**: competition IDs `550001`, `10005930`, `500005`, `10005302`.

Os mercados disponíveis são retornados pela API de odds para cada fixture coberta — não assuma que um mercado (ex.: ambas marcam, cartões, escanteios, props de jogador) está disponível a menos que apareça na resposta real da API para aquela fixture/rede. Inspecione `SuperOddsType` e os parâmetros de mercado retornados por `/api/odds/snapshot/{fixtureId}` ou `/api/odds/updates/...`.

| Competition ID (NCAAF) | Liga |
|---|---|
| 550001 | NCAA Division I FCS |
| 10005930 | NCAA Extra Matches |
| 500005 | NCAA Division I FBS |
| 10005302 | NCAA Division I (W) |

---

## Scores

### Overview

O feed de scores da TxLINE entrega dados granulares de placar, verificáveis contra raízes Merkle on-chain. A documentação atual cobre futebol, futebol americano e basquete, com cobertura de Copa do Mundo/amistosos disponível nos tiers gratuitos.

Cada estatística suportada é codificada com chaves determinísticas e publicada em lotes cujas raízes são ancoradas na Solana.

Para liquidação de resultado final de partida: registros de scores com `action=game_finalised` usam `statusId=100` e `period=100` — um único marcador de resultado final independente de a partida ter terminado no tempo normal, prorrogação, pênaltis ou abandono.

| Feed | Onde consultar |
|---|---|
| Futebol (Soccer) | Chaves de estatística e fases de jogo orientadas à Copa do Mundo |
| Futebol Americano | Fases e codificações de estatística de futebol americano dos EUA |
| Basquete | Fases e codificações de estatística de basquete |

Capacidades técnicas:

- **Dados via scouts em campo** — coleta direto do estádio, removendo atraso de transmissão.
- **Arquitetura determinística** — chaves fixas voltadas para liquidação programática em smart contracts.
- **Pipelines de alta disponibilidade** — infraestrutura redundante para zero perda de dados em eventos de pico.

### Schedule (exemplo de calendário confirmado)

A página de Schedule lista fixtures confirmadas para cobertura de dados da TxLINE (Copa do Mundo 2026, fase de grupos até semifinais, com `fixtureId`, esporte, país, grupo, horário UTC, times mandante/visitante e, quando disponível, placar). Consulte a página ao vivo para a lista mais atual — os `fixtureId`s específicos mudam constantemente e a tabela completa (dezenas de partidas) foi omitida aqui por ser dado dinâmico; use a API de snapshot de fixtures para disponibilidade em tempo real.

> Todos os horários são exibidos em UTC. Fixtures estão sujeitas a mudanças. Todas as partidas incluem cobertura de Scores e StablePrice Odds.

### Soccer Feed — Especificações On-Chain

**Codificação de fase de jogo:**

| Nome | ID | Descrição |
|---|---|---|
| NS | 1 | Not started |
| H1 | 2 | Primeiro tempo em andamento |
| HT | 3 | Intervalo |
| H2 | 4 | Segundo tempo em andamento |
| F | 5 | Encerrado |
| WET | 6 | Aguardando prorrogação |
| ET1 | 7 | Prorrogação — primeiro tempo |
| HTET | 8 | Intervalo da prorrogação |
| ET2 | 9 | Prorrogação — segundo tempo |
| FET | 10 | Encerrado após prorrogação |
| WPE | 11 | Aguardando disputa de pênaltis |
| PE | 12 | Disputa de pênaltis em andamento |
| FPE | 13 | Encerrado após pênaltis |
| I | 14 | Interrompido |
| A | 15 | Abandonado |
| C | 16 | Cancelado |
| TXCC | 17 | Cobertura TX cancelada |
| TXCS | 18 | Cobertura TX suspensa |
| P | 19 | Adiado |

**Codificação de estatística por período:** `period_prefix + base_key`

Estatísticas de jogo completo (chaves 1–8):

| Key | Estatística |
|---|---|
| 1 | Gols totais — Participante 1 |
| 2 | Gols totais — Participante 2 |
| 3 | Cartões amarelos totais — Participante 1 |
| 4 | Cartões amarelos totais — Participante 2 |
| 5 | Cartões vermelhos totais — Participante 1 |
| 6 | Cartões vermelhos totais — Participante 2 |
| 7 | Escanteios totais — Participante 1 |
| 8 | Escanteios totais — Participante 2 |

Prefixos de período:

| Prefixo | Período | Exemplo |
|---|---|---|
| 0 | Total | `8` = escanteios totais do Participante 2 |
| 1000 | H1 | `1001` = gols do Participante 1 no H1 |
| 2000 | HT (intervalo) | `2001` = gols do Participante 1 no intervalo |
| 3000 | H2 | `3001` = gols do Participante 1 no H2 |
| 4000 | ET1 | `4001` = gols do Participante 1 no ET1 |
| 5000 | ET2 | `5001` = gols do Participante 1 no ET2 |
| 6000 | PE (pênaltis) | `6001` = gols de pênalti do Participante 1 |
| 7000 | ETTotal | `7008` = escanteios totais na prorrogação — Participante 2 |

Notas de integração importantes:

- Pausas para hidratação são representadas como ações `comment` com `Data.Text = "Water-drinking break"` — não são chaves numéricas de `Stats` nem um tipo de ação dedicado.
- Faltas não têm uma ação `foul` dedicada e documentada — use `free_kick` com `Data.FreeKickType != "Offside"` para tratamento de falta/tiro livre; impedimento é `free_kick` com `Data.FreeKickType = "Offside"`.
- Enums documentados atualmente:
  - `shot.Data.Outcome`: `OnTarget`, `OffTarget`, `Woodwork`, `Blocked`
  - `Data.FreeKickType`: `Safe`, `Attack`, `Danger`, `HighDanger`, `Offside`
  - `var.Data.Type`: `Goal`, `Penalty`, `RedCard`, `SecondYellowCard`, `CornerKick`, `MistakenIdentity`, `Other`
  - `var_end.Data.Outcome`: `Stands`, `Overturned`
  - Resultados de pênalti: `Scored`, `Missed`, `Retake`

PDF completo: [txodds-soccer-feed-v1.1.pdf](https://txodds.github.io/tx-on-chain/assets/txodds-soccer-feed-v1.1.pdf) — atualizações da v1.1 incluem: mensagens `Substitution` podem conter `FollowsAction` (ligando uma substituição confirmada à ação não confirmada de origem); `Action Amend` pode conter `Participant`; `halftime_finalised` pode ser enviado mais de uma vez para o mesmo intervalo.

### American Football Feed — Especificações On-Chain

**Fases padrão:**

| Nome | ID | Descrição |
|---|---|---|
| NS | 1 | Not started |
| Q1 | 2 | 1º quarto em andamento |
| Q1B | 3 | Intervalo do 1º quarto |
| Q2 | 4 | 2º quarto em andamento |
| HT | 5 | Intervalo |
| Q3 | 6 | 3º quarto em andamento |
| Q3B | 7 | Intervalo do 3º quarto |
| Q4 | 8 | 4º quarto em andamento |
| F | 9 | Encerrado |
| WO | 10 | Aguardando prorrogação |
| OT | 11 | Prorrogação |
| OB | 12 | Intervalo da prorrogação |
| FO | 13 | Encerrado após prorrogação |
| I | 14 | Interrompido |
| A | 15 | Abandonado |
| C | 16 | Cancelado |
| TXCC | 17 | Cobertura TX cancelada |
| TXCS | 18 | Cobertura TX suspensa |

**Fases de prorrogação:** `OT1=1011`, `OB1=1012`, `OT2=2011`, `OB2=2012`, ... (continua até OT12).

**Codificação de estatística:** `(half * 1000 OU quarter * 10000) + base_key`

Estatísticas de jogo completo (chaves 1–16):

| Key | Estatística |
|---|---|
| 1/2 | Pontuação total (P1/P2) |
| 3/4 | Touchdowns totais (P1/P2) |
| 5/6 | Field goals totais (P1/P2) |
| 7/8 | Conversões de 1pt totais (P1/P2) |
| 9/10 | Conversões de 2pt totais (P1/P2) |
| 11/12 | Safeties totais (P1/P2) |
| 13/14 | Safeties de 1pt totais (P1/P2) |
| 15/16 | Conversões defensivas de 2pt totais (P1/P2) |

Multiplicadores de período: H1 = +1000, H2 = +2000, Q1 = +10000, Q2 = +20000, Q3 = +30000, Q4 = +40000.

PDF completo: [txodds-us-football-feed-v1.17.4.pdf](https://txodds.github.io/tx-on-chain/assets/txodds-us-football-feed-v1.17.4.pdf)

### Basketball Feed — Especificações On-Chain

**Fases de jogo:**

| Nome | ID | Descrição | Tipo de competição |
|---|---|---|---|
| NS | 1 | Not started | Todas |
| Q1/Q1B/Q2/Q3/Q3B/Q4 | 2/3/4/6/7/8 | Quartos e intervalos | NBA |
| HT | 5 | Intervalo | Todas |
| F | 9 | Encerrado | Todas |
| WO/OT/OB/FO | 10/11/12/13 | Prorrogação e derivados | Todas |
| H1/H2 | 19/20 | Primeiro/segundo tempo | NCAA |

**Codificação de estatística:** `(half * 1000 OU quarter * 10000) + base_key` — 36 chaves de estatística de jogo completo cobrindo pontuação, faltas (totais e pessoais), bloqueios, rebotes, arremessos livres/2pts/3pts (feitos, perdidos, tentados), assistências, turnovers, roubos de bola e tempos técnicos usados, para ambos os participantes. Multiplicadores de período iguais aos demais esportes (H1 +1000, H2 +2000, Q1–Q4 +10000 a +40000).

PDF completo: [txodds-basketball-feed-v1.14.2.pdf](https://txodds.github.io/tx-on-chain/assets/txodds-basketball-feed-v1.14.2.pdf)

---

## Solana Programs

### Endereços (Program Addresses)

**Mainnet:**

| Tipo | Endereço |
|---|---|
| Program ID | `9ExbZjAapQww1vfcisDmrngPinHTEfpjYRWMunJgcKaA` |
| TxL Token Mint | `Zhw9TVKp68a1QrftncMSd6ELXKDtpVMNuMGr1jNwdeL` |
| API Endpoint | `https://txline.txodds.com/api/` |

**Devnet:**

| Tipo | Endereço |
|---|---|
| Program ID | `6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J` |
| TxL Token Mint | `4Zao8ocPhmMgq7PdsYWyxvqySMGx7xb9cMftPMkEokRG` |
| API Endpoint | `https://txline-dev.txodds.com/api/` |

**Checklist de consistência de rede:**

| Network | Solana RPC | Program ID | TxL Mint | Guest JWT URL | Activation URL |
|---|---|---|---|---|---|
| Mainnet | `https://api.mainnet-beta.solana.com` | `9ExbZjAapQww1vfcisDmrngPinHTEfpjYRWMunJgcKaA` | `Zhw9TVKp68a1QrftncMSd6ELXKDtpVMNuMGr1jNwdeL` | `https://txline.txodds.com/auth/guest/start` | `https://txline.txodds.com/api/token/activate` |
| Devnet | `https://api.devnet.solana.com` | `6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J` | `4Zao8ocPhmMgq7PdsYWyxvqySMGx7xb9cMftPMkEokRG` | `https://txline-dev.txodds.com/auth/guest/start` | `https://txline-dev.txodds.com/api/token/activate` |

A assinatura da transação, o guest JWT, o endpoint de ativação e o program ID devem vir todos da mesma linha da tabela — se um valor vier de uma linha diferente, a ativação pode falhar mesmo que a transação on-chain tenha confirmado.

**Contas públicas de validação:**

| Conta | Seed(s) | Propósito |
|---|---|---|
| Daily scores roots | `daily_scores_roots` + `epochDay` (u16 little-endian) | Validação de prova de scores |
| Daily batch roots | `daily_batch_roots` + `epochDay` (u16 little-endian) | Validação de prova de odds |
| Ten daily fixtures roots | `ten_daily_fixtures_roots` + epoch day alinhado (u16 little-endian) | Validação de prova de fixtures |

> ⚠️ Derive o epoch day a partir do timestamp exato retornado na resposta de prova — nunca de `Date.now()`. Para scores use `validation.summary.updateStats.minTimestamp`; para fixtures use `validation.snapshot.Ts`; para odds use `validation.odds.Ts`. Recalcule para cada prova.

```typescript
import { PublicKey } from "@solana/web3.js";
import { BN } from "@coral-xyz/anchor";

const programId = new PublicKey("9ExbZjAapQww1vfcisDmrngPinHTEfpjYRWMunJgcKaA");
// Para devnet, substitua por: 6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J

function epochDayFromProofTimestamp(proofTimestampMs: number): number {
  if (!Number.isSafeInteger(proofTimestampMs) || proofTimestampMs < 0) {
    throw new Error("Expected a non-negative proof timestamp in milliseconds");
  }
  const epochDay = Math.floor(proofTimestampMs / 86400000);
  if (epochDay > 0xffff) throw new Error("Proof timestamp is outside the u16 epoch-day range");
  return epochDay;
}

function deriveDailyValidationPda(seed: "daily_scores_roots" | "daily_batch_roots", proofTimestampMs: number): PublicKey {
  const epochDay = epochDayFromProofTimestamp(proofTimestampMs);
  return PublicKey.findProgramAddressSync(
    [Buffer.from(seed), new BN(epochDay).toArrayLike(Buffer, "le", 2)],
    programId
  )[0];
}

function deriveTenDailyFixturesPda(fixtureProofTimestampMs: number): PublicKey {
  const epochDay = epochDayFromProofTimestamp(fixtureProofTimestampMs);
  const alignedEpochDay = Math.floor(epochDay / 10) * 10;
  return PublicKey.findProgramAddressSync(
    [Buffer.from("ten_daily_fixtures_roots"), new BN(alignedEpochDay).toArrayLike(Buffer, "le", 2)],
    programId
  )[0];
}
```

### IDL & Types — Mainnet (v1.5.2)

Programa: `txoracle`, endereço `9ExbZjAapQww1vfcisDmrngPinHTEfpjYRWMunJgcKaA`.

**Instruções principais:**

| Instrução | Descrição |
|---|---|
| `subscribe(service_level_id: u16, weeks: u8)` | Assina/estende um nível de serviço por N semanas |
| `purchase_subscription_token_usdt(txline_amount: u64)` | Compra tokens TxL com USDT (requer cosign do backend admin) |
| `validate_fixture(snapshot, summary, sub_tree_proof, main_tree_proof) → bool` | Valida uma fixture contra a raiz de 10 dias |
| `validate_fixture_batch(index, metadata, proof) → bool` | Valida um lote de fixtures |
| `validate_odds(ts, odds_snapshot, summary, sub_tree_proof, main_tree_proof) → bool` | Valida um snapshot de odds |
| `validate_stat(ts, fixture_summary, fixture_proof, main_tree_proof, predicate, stat_a, stat_b?, op?) → bool` | Valida uma ou duas estatísticas (legado) |
| `initialize_pricing_matrix` / `update_pricing_matrix` / `close_pricing_matrix` | Administração da matriz de preços |
| `initialize_treasury_v2` / `initialize_usdt_treasury` | Inicialização de tesourarias de token |
| `insert_batch_root` / `insert_fixtures_root` / `insert_scores_root` | Inserção de raízes Merkle diárias (autoridade do oráculo) |
| `withdraw_usdt(amount: u64)` | Saque de USDT da tesouraria (autoridade) |

**Tipos principais:** `Fixture`, `FixtureBatchSummary`, `FixtureUpdateStats`, `Odds`, `OddsBatchSummary`, `OddsUpdateStats`, `PricingMatrix`, `ProofNode`, `ScoreStat` (leaf da árvore Merkle: `key: u32`, `value: i32`, `period: i32`), `ScoresBatchSummary`, `ScoresUpdateStats`, `ServiceRow`, `StatTerm`, `TraderPredicate`, `Comparison` (enum: `GreaterThan`/`LessThan`/`EqualTo`), `BinaryExpression` (enum: `Add`/`Subtract`), `BatchMetadata`.

**Constantes relevantes:**

| Nome | Tipo | Valor |
|---|---|---|
| `LAMPORTS_PER_SOL` | f64 | 1000000000.0 |
| `MIN_DEPOSIT_TOKENS` | u64 | 1000000 |
| `MIN_USER_BALANCE` | u64 | 1000000 |
| `STAKE_AMOUNT` | u64 | 250000000 |
| `SUBSCRIPTION_DURATION` | i64 | 604800 |
| `SUBSCRIPTION_PRICE_TOKEN` | u64 | 25000000 |
| `TOKEN_DECIMALS` | u32 | 6 |
| `TOKEN_PRICE_IN_SOL` | f64 | 0.01 |
| `TOKEN_PRICE_IN_USDT` | u128 | 1000 |
| `TXLINE_MINT` | pubkey | `Zhw9TVKp68a1QrftncMSd6ELXKDtpVMNuMGr1jNwdeL` |
| `USDT_MINT` | pubkey | `Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB` |
| `BACKEND_ADMIN_PUBKEY` | pubkey | `54Wot8oX53yKTtfoJwMc8RHrsqL1p6WC71devAoB1GGT` |

**Códigos de erro (seleção relevante para integração):**

| Código | Nome | Mensagem |
|---|---|---|
| 6003 | InvalidSubTreeProof | Invalid sub-tree proof. The snapshot does not belong to the summary. |
| 6004 | InvalidMainTreeProof | Invalid main tree proof. The summary does not belong to the on-chain root. |
| 6007 | RootNotAvailable | Merkle root for this time slot has not been posted by the oracle. |
| 6013 | InvalidTimeSlot | Invalid time slot, must be aligned on a 5-min boundary. |
| 6016 | ActiveSubscription | You already have an active subscription. |
| 6021 | PredicateFailed | Predicate failed. |
| 6024 | InvalidStatCombination | invalid stat combination |
| 6039 | InvalidSubscriptionTs | Subscription end Ts invalid. |
| 6040 | CannotShortenSubscription | Cannot shorten an existing subscription. |
| 6041 | InvalidWeeks | Weeks must be a multiple of 4. |
| 6058 | RateLimitExceeded | Rate limit exceeded |
| 6059 | InvalidServiceLevelId | Invalid service level Id |

(Lista completa de ~66 erros disponível na página original `/documentation/programs/mainnet` — resumida aqui aos códigos mais relevantes para integração de cliente.)

O JSON completo do IDL (formato snake_case para Rust/Anchor) e o arquivo de tipos TypeScript (camelCase) foram capturados na íntegra durante a raspagem; por serem grandes (centenas de linhas), a estrutura acima resume o essencial — o conteúdo bruto completo pode ser obtido novamente em `https://txline.txodds.com/documentation/programs/mainnet` se for necessário o arquivo IDL/tipos byte-a-byte.

### Program Reference — Devnet

Mesma estrutura do mainnet, com valores próprios:

| Tipo | Valor |
|---|---|
| Solana RPC | `https://api.devnet.solana.com` |
| Program ID | `6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J` |
| TxL Token Mint | `4Zao8ocPhmMgq7PdsYWyxvqySMGx7xb9cMftPMkEokRG` |
| Guest Auth | `https://txline-dev.txodds.com/auth/guest/start` |
| Activation | `https://txline-dev.txodds.com/api/token/activate` |
| API Base | `https://txline-dev.txodds.com/api/` |

Endpoint de validação de score suporta duas formas:

| Requisição API | Método on-chain | Uso |
|---|---|---|
| `/scores/stat-validation?fixtureId=...&seq=...&statKey=...` | `validateStat` | Validação legada de 1 ou 2 estatísticas |
| `/scores/stat-validation?fixtureId=...&seq=...&statKeys=1,2,...` | `validateStatV2` | Validação multi-estatística com estratégias indexadas |

---

## Exemplos

### Fetching Snapshots (buscar snapshots)

Pré-requisito: completar a ativação do Quickstart ou do World Cup Free Tier. `jwt` = guest JWT; `apiToken` = token retornado por `/api/token/activate`.

```typescript
import axios from "axios";

const httpClient = axios.create({
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${jwt}`,
    "X-Api-Token": apiToken
  },
  baseURL: "https://txline.txodds.com",
});

// Fixtures de uma competição específica
const fixturesResponse = await httpClient.get("/api/fixtures/snapshot", {
  params: { competitionId: 500005 }, // NCAA Division I FBS
});
const fixtures = fixturesResponse.data;

// Todas as fixtures
const allFixturesResponse = await httpClient.get("/api/fixtures/snapshot");
```

> `Participant1IsHome` é a designação mandante/visitante do feed para mapear `Participant1`/`Participant2` — não é garantia de local do jogo (em competições neutras como Copa do Mundo, `true` só indica o lado listado como mandante para fins do feed).
> `GameState` no payload de fixtures: `1` = agendada, `6` = cancelada.

**Odds:**

```typescript
const fixtureId = 17271370;

// Odds de uma fixture específica
const fixtureOddsResponse = await httpClient.get(`/api/odds/snapshot/${fixtureId}`);

// Odds por período (epochDay/hourOfDay/interval de 5min)
const epochDay = 20085;
const hourOfDay = 15;
const interval = 0;
const updatesResponse = await httpClient.get(`/api/odds/updates/${epochDay}/${hourOfDay}/${interval}`);
```

**Scores:**

```typescript
const fixtureId = 17271370;

const snapshotScoresResponse = await httpClient.get(`/api/scores/snapshot/${fixtureId}`);
const liveScoresResponse = await httpClient.get(`/api/scores/updates/${fixtureId}`);

const epochDay = 20085;
const hourOfDay = 15;
const interval = 0;
const historicalUpdatesResponse = await httpClient.get(`/api/scores/updates/${epochDay}/${hourOfDay}/${interval}`);
```

### Streaming Data (SSE)

Uma conexão SSE aberta indica que as credenciais e a requisição de stream foram aceitas — não garante que uma fixture coberta está produzindo dados naquele exato momento. Se o stream abrir mas só chegarem heartbeats: verifique o Schedule, mantenha o stream aberto durante uma janela ao vivo coberta, ou use `/api/scores/historical/{fixtureId}` para replay de fixture já encerrada.

Scripts devnet prontos no repositório (`examples/devnet/scripts`): `subscription_free_tier.ts` (odds), `subscription_scores.ts` (scores), `subscription_scores_v2.ts` (scores + validação V2).

Helper de parsing SSE:

```typescript
type SseMessage = { id?: string; event?: string; data: string; retry?: number };

function parseSseBlock(block: string): SseMessage | null {
  const message: SseMessage = { data: "" };
  for (const rawLine of block.split(/\r?\n/)) {
    if (!rawLine || rawLine.startsWith(":")) continue;
    const separatorIndex = rawLine.indexOf(":");
    const field = separatorIndex === -1 ? rawLine : rawLine.slice(0, separatorIndex);
    const value = separatorIndex === -1 ? "" : rawLine.slice(separatorIndex + 1).replace(/^ /, "");
    if (field === "data") message.data += `${value}\n`;
    if (field === "event") message.event = value;
    if (field === "id") message.id = value;
    if (field === "retry") message.retry = Number(value);
  }
  message.data = message.data.replace(/\n$/, "");
  return message.data || message.event || message.id ? message : null;
}

async function* readSseMessages(response: Response): AsyncGenerator<SseMessage> {
  if (!response.body) throw new Error("Stream response has no body");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      let separator = buffer.match(/\r?\n\r?\n/);
      while (separator?.index !== undefined) {
        const block = buffer.slice(0, separator.index);
        buffer = buffer.slice(separator.index + separator[0].length);
        const message = parseSseBlock(block);
        if (message) yield message;
        separator = buffer.match(/\r?\n\r?\n/);
      }
    }
    buffer += decoder.decode();
    const message = parseSseBlock(buffer);
    if (message) yield message;
  } finally {
    reader.releaseLock();
  }
}

function parseSseData(data: string) {
  try { return JSON.parse(data); } catch { return data; }
}
```

Conectar aos streams:

```typescript
// Odds stream
const streamResponse = await fetch("https://txline.txodds.com/api/odds/stream", {
  headers: { Authorization: `Bearer ${jwt}`, "X-Api-Token": apiToken, Accept: "text/event-stream", "Cache-Control": "no-cache" },
});
for await (const message of readSseMessages(streamResponse)) {
  console.log(message.event ?? "message", parseSseData(message.data));
}

// Scores stream: mesma estrutura em https://txline.txodds.com/api/scores/stream
```

Use o host `txline-dev.txodds.com` para devnet. Mensagens do stream de scores podem ser usadas como input de validação — quando a mensagem contém um campo de sequência real, use o `Seq`/`seq` observado em `/api/scores/stat-validation` (nunca substitua por `0` ou um valor sintético).

**Histórico:** `/api/scores/historical/{fixtureId}` retorna a sequência completa de atualizações de score — disponível apenas para fixtures com início entre 2 semanas e 6 horas atrás.

> Compressão de stream: adicionar `"Accept-Encoding": "gzip"` reduz a banda em até 70–80% (requer descompressão com `gunzipSync()` do módulo `zlib`).

### On-Chain Validation (Validação com Provas Merkle)

O endpoint público `/api/scores/stat-validation` suporta duas formas:

| Forma de query | Método on-chain | Notas |
|---|---|---|
| `statKey=...` + `statKey2=...` opcional | `validateStat` | Validação legada de 1 ou 2 estatísticas |
| `statKeys=1,2,...` | `validateStatV2` | Validação multi-estatística atual, com predicados de estratégia indexados |

**Checklist de validação:**

- A prova veio do mesmo host de API da assinatura ativada.
- O program ID corresponde à rede da prova.
- `daily_scores_roots` é derivado do mesmo timestamp passado para `validateStat`.
- O epoch day é codificado como u16 little-endian.
- Todo hash de prova é decodificado para exatamente 32 bytes.
- O fixture ID e o número de sequência se referem à atualização de score pretendida.
- Para V2: cada índice de estratégia se refere à mesma posição no array `statKeys` requisitado.

**Setup:**

```typescript
import * as anchor from "@coral-xyz/anchor";
import { PublicKey, ComputeBudgetProgram } from "@solana/web3.js";
import { BN } from "@coral-xyz/anchor";
import axios from "axios";

const provider = anchor.AnchorProvider.env();
anchor.setProvider(provider);
const program = anchor.workspace.Txoracle as anchor.Program<Txoracle>;

const httpClient = axios.create({
  timeout: 30000,
  headers: { "Content-Type": "application/json", "Authorization": `Bearer ${jwt}`, "X-Api-Token": apiToken },
  baseURL: "https://txline.txodds.com", // devnet: "https://txline-dev.txodds.com"
});

function toBytes32(value: string | number[] | Uint8Array): number[] {
  const bytes = Array.isArray(value) ? Uint8Array.from(value)
    : value instanceof Uint8Array ? value
    : value.startsWith("0x") ? Buffer.from(value.slice(2), "hex")
    : Buffer.from(value, "base64");
  if (bytes.length !== 32) throw new Error(`Expected 32 bytes, received ${bytes.length}`);
  return Array.from(bytes);
}

function toProofNodes(nodes: Array<{ hash: string | number[] | Uint8Array; isRightSibling: boolean }>) {
  return nodes.map((node) => ({ hash: toBytes32(node.hash), isRightSibling: node.isRightSibling }));
}
```

**Escolha do `seq`:** não é um placeholder — deve vir de um registro real de score observado via `/api/scores/snapshot/{fixtureId}`, `/api/scores/updates/{epochDay}/{hourOfDay}/{interval}`, `/api/scores/historical/{fixtureId}` ou `/api/scores/stream`. Sequências começam em `1` e incrementam. **Nunca chame `stat-validation` com `seq=0`.**

**Semântica de fase/status:** escolha o registro de score cuja fase corresponde à condição a ser provada (ex.: "placar final do primeiro tempo" deve usar o registro do primeiro tempo já concluído/intervalo, não uma atualização arbitrária em andamento). Para liquidação de resultado final, use um registro com `action=game_finalised` (`statusId=100`, `period=100`) — cobre vitória em tempo normal, prorrogação, pênaltis e partidas abandonadas.

**Validação de estatística única:**

```typescript
const response = await httpClient.get("/api/scores/stat-validation", {
  params: { fixtureId: 17952170, seq: 941, statKey: 1002 }
});
const validation = response.data;

const fixtureSummary = {
  fixtureId: new BN(validation.summary.fixtureId),
  updateStats: {
    updateCount: validation.summary.updateStats.updateCount,
    minTimestamp: new BN(validation.summary.updateStats.minTimestamp),
    maxTimestamp: new BN(validation.summary.updateStats.maxTimestamp),
  },
  eventsSubTreeRoot: toBytes32(validation.summary.eventStatsSubTreeRoot),
};

const fixtureProof = toProofNodes(validation.subTreeProof);
const mainTreeProof = toProofNodes(validation.mainTreeProof);

const stat1 = {
  statToProve: validation.statToProve,
  eventStatRoot: toBytes32(validation.eventStatRoot),
  statProof: toProofNodes(validation.statProof),
};

const predicate = { threshold: 0, comparison: { greaterThan: {} } };
// Para sanity check exato: threshold: validation.statToProve.value, comparison: { equalTo: {} }

const targetTs = validation.summary.updateStats.minTimestamp;
const epochDay = Math.floor(targetTs / (24 * 60 * 60 * 1000));

const [dailyScoresPda] = PublicKey.findProgramAddressSync(
  [Buffer.from("daily_scores_roots"), new BN(epochDay).toArrayLike(Buffer, "le", 2)],
  program.programId
);

const computeBudgetIx = ComputeBudgetProgram.setComputeUnitLimit({ units: 1_400_000 });

const isValid = await program.methods
  .validateStat(new BN(targetTs), fixtureSummary, fixtureProof, mainTreeProof, predicate, stat1, null, null)
  .accounts({ dailyScoresMerkleRoots: dailyScoresPda })
  .preInstructions([computeBudgetIx])
  .view();
```

**Validação de duas estatísticas (ex.: diferença de placar):**

```typescript
const response2 = await httpClient.get("/api/scores/stat-validation", {
  params: { fixtureId: 17952170, seq: 941, statKey: 1002, statKey2: 1003 }
});
const validation2 = response2.data;

const stat2 = {
  statToProve: validation2.statToProve2,
  eventStatRoot: toBytes32(validation2.eventStatRoot),
  statProof: toProofNodes(validation2.statProof2),
};

const op = { subtract: {} };
const predicate2 = { threshold: 5, comparison: { lessThan: {} } };

const isValid2 = await program.methods
  .validateStat(new BN(targetTs), fixtureSummary, fixtureProof, mainTreeProof, predicate2, stat1, stat2, op)
  .accounts({ dailyScoresMerkleRoots: dailyScoresPda })
  .preInstructions([computeBudgetIx])
  .view();
```

**Validação V2 multi-estatística:** a ordem de `statKeys` é parte do contrato de prova — os arrays de resposta `statsToProve`/`statProofs` são mapeados por posição, e campos de estratégia (`index`, `indexA`, `indexB`, `statIndex`) referenciam essas mesmas posições `0..N`. Cada stat em `payload.stats` deve ser coberta exatamente uma vez pela estratégia, ou o programa retorna `IncompleteStatCoverage`.

```typescript
const responseV2 = await httpClient.get("/api/scores/stat-validation", {
  params: { fixtureId: 18175981, seq: 991, statKeys: "1,2,3001" },
});
const validationV2 = responseV2.data;

const targetTsV2 = validationV2.summary.updateStats.minTimestamp;
const epochDayV2 = Math.floor(targetTsV2 / (24 * 60 * 60 * 1000));

const [dailyScoresPdaV2] = PublicKey.findProgramAddressSync(
  [Buffer.from("daily_scores_roots"), new BN(epochDayV2).toArrayLike(Buffer, "le", 2)],
  program.programId
);

const payload = {
  ts: new BN(targetTsV2),
  fixtureSummary: {
    fixtureId: new BN(validationV2.summary.fixtureId),
    updateStats: {
      updateCount: validationV2.summary.updateStats.updateCount,
      minTimestamp: new BN(validationV2.summary.updateStats.minTimestamp),
      maxTimestamp: new BN(validationV2.summary.updateStats.maxTimestamp),
    },
    eventsSubTreeRoot: toBytes32(validationV2.summary.eventStatsSubTreeRoot),
  },
  fixtureProof: toProofNodes(validationV2.subTreeProof),
  mainTreeProof: toProofNodes(validationV2.mainTreeProof),
  eventStatRoot: toBytes32(validationV2.eventStatRoot),
  stats: validationV2.statsToProve.map((stat: unknown, index: number) => ({
    stat, statProof: toProofNodes(validationV2.statProofs[index]),
  })),
};

const strategy = {
  geometricTargets: [],
  distancePredicate: null,
  discretePredicates: [
    { binary: { indexA: 0, indexB: 1, op: { subtract: {} }, predicate: { threshold: 0, comparison: { equalTo: {} } } } },
    { single: { index: 2, predicate: { threshold: 0, comparison: { greaterThan: {} } } } },
  ],
};

const isValidV2 = await program.methods
  .validateStatV2(payload, strategy)
  .accounts({ dailyScoresMerkleRoots: dailyScoresPdaV2 })
  .preInstructions([computeBudgetIx])
  .view();
```

**Erros comuns de validação:**

| Sintoma | O que verificar |
|---|---|
| `InvalidMainTreeProof` | Mesmo `targetTs` para `validateStat` e derivação da PDA; hashes com exatamente 32 bytes; fixture ID e `seq` batem com a prova retornada |
| Integridade da conta OK mas prova falha | PDA provavelmente na rede certa, mas timestamp/intervalo/payload podem não bater com a raiz on-chain |
| Predicado retorna `false` | Testar primeiro com predicado exato contra o valor retornado, depois trocar pelo predicado da aplicação |
| `IncompleteStatCoverage` | Garantir que cada entrada de `payload.stats` é referenciada exatamente uma vez |
| Estratégia V2 valida o stat errado | Confirmar que a ordem de `statKeys` bate com os índices posicionais da estratégia |
| `401`/`403` no endpoint de prova | Renovar guest JWT; confirmar que ambas as credenciais vêm do mesmo host de rede |

### Runnable Devnet Examples

Repositório: [`examples/devnet`](https://github.com/txodds/tx-on-chain/tree/main/examples/devnet), usando o IDL/tipos de devnet (`examples/devnet/idl/txoracle.json`, `examples/devnet/types/txoracle.ts`).

**Requisitos:** Node.js 20+ (o lockfile resolve `eventsource@4.1.0`, que exige `node >=20.0.0`); wallet devnet financiada para `ANCHOR_WALLET`; `ANCHOR_PROVIDER_URL="https://api.devnet.solana.com"`; `TOKEN_MINT_ADDRESS=4Zao8ocPhmMgq7PdsYWyxvqySMGx7xb9cMftPMkEokRG`.

```bash
yarn install

TOKEN_MINT_ADDRESS=4Zao8ocPhmMgq7PdsYWyxvqySMGx7xb9cMftPMkEokRG \
ANCHOR_PROVIDER_URL="https://api.devnet.solana.com" \
ANCHOR_WALLET="./_keys/testuser-wallet-1.json" \
yarn ts-node examples/devnet/scripts/subscription_free_tier.ts
```

**Índice de scripts:**

| Script | O que demonstra |
|---|---|
| `subscription_free_tier.ts` | Ativação de assinatura free-tier, fetch de snapshots de odds, streams SSE de odds |
| `subscription_scores.ts` | Snapshots de scores, scan de scores recentes, `validateStat` legado, streams SSE de scores |
| `subscription_scores_1stat.ts` | Validação V2 com um `statKeys` e `validateStatV2` |
| `subscription_scores_v2.ts` | Validação V2 com dois stats, predicados binários e geométricos |
| `subscription_scores_v2a.ts` | Validação V2 rica com `statKeys=1,2,3001,3002` e estratégias multi-leg |
| `fixture_validation_view_only.ts` | Validação de prova de fixture por simulação |

Helpers compartilhados em `examples/devnet/common`: `config.ts` (hosts de API/JWT devnet), `users.ts` (setup de wallet, assinatura free-tier, assinatura de ativação, renovação de JWT, cliente de API, helpers de segurança de transação).

### Troubleshooting

**Causas mais comuns de problemas de integração:**

1. Misturar valores de devnet e mainnet.
2. Assinar a mensagem de ativação errada.
3. Usar um guest JWT expirado ou ausente.
4. Derivar PDAs de validação a partir de um timestamp que não bate com o payload da prova.

**Checklist de ativação:**

- Transação on-chain `subscribe(serviceLevelId, durationWeeks)` confirmada.
- `txSig` da mesma rede do endpoint de ativação.
- Guest JWT do mesmo host de rede.
- Wallet assinante = wallet que enviou `subscribe`.
- `walletSignature` é uma assinatura detached codificada em base64.
- `leagues` é `[]` para o bundle padrão gratuito.

**Tabela de erros comuns:**

| Sintoma | Causa provável | O que verificar |
|---|---|---|
| Script de exemplo falha antes de conectar | Runtime Node ou variáveis de ambiente desatualizadas | Node.js 20+; `ANCHOR_PROVIDER_URL`, `ANCHOR_WALLET`, `TOKEN_MINT_ADDRESS` configurados |
| `504 Gateway Timeout` em `/api/token/activate` | Mismatch de rede (ex.: transação devnet enviada ao host mainnet) ou timeout de backend | Confirmar que `txSig`, JWT, program ID e URL de ativação são todos da mesma rede |
| `403 signature verification failed` | Preimage errada, wallet errada, encoding errado ou JWT do host errado | Assinar a string exata, usar a wallet do subscribe, enviar assinatura detached base64 |
| `401 Unauthorized` em endpoints de dados | Guest JWT ausente/expirado | Solicitar novo JWT do mesmo host e repetir com o mesmo `X-Api-Token` |
| `403 Access denied` em endpoints de dados | Token de API inválido, assinatura expirada, token de rede errada | Confirmar que `X-Api-Token` é da mesma rede/bundle |
| `Invalid public key input` | Placeholder não substituído por chave pública real | Substituir todos os placeholders |
| SSE conecta mas sem mensagens | Pode não haver fixture coberta ativa naquele momento | Verificar Schedule; manter stream aberto; usar endpoints históricos |
| `stat-validation` chamado com `seq=0` ou aleatório | Sequência tratada como placeholder | Obter `seq` real de snapshot/updates/historical/stream |
| `InvalidMainTreeProof` | Mismatch de timestamp/PDA/decodificação de prova | Derivar `daily_scores_roots` do mesmo timestamp; decodificar hashes para 32 bytes |
| `validateStatV2` valida valor errado | Ordem de `statKeys` e índices de estratégia trocados | Manter ordem de `statKeys` alinhada com `index`/`indexA`/`indexB`/`statIndex` |
| Liquidação de resultado final usa fase errada | Registro em andamento usado em vez do registro de finalização | Usar registro com `action=game_finalised`, `statusId=100`, `period=100` |

**Headers de autenticação (endpoints de dados):**

| Header | Valor |
|---|---|
| `Authorization` | `Bearer <guest-jwt>` de `/auth/guest/start` |
| `X-Api-Token` | Token de API ativado de `/api/token/activate` |

**Template de suporte** (o que incluir ao abrir um chamado): rede (mainnet/devnet); endpoint e status HTTP; program ID; service level ID e duração; prefixo/sufixo redigido da assinatura de transação; para ativação: array de ligas selecionadas e se a mensagem assinada foi `txSig::jwt`; para validação: fixture ID, seq, stat key, timestamp, epoch day e PDA; para V2: lista completa de `statKeys` e índices de estratégia checados; para liquidação final: se o registro usado tinha `action=game_finalised`, `statusId=100`, `period=100`; para validação de fixture: valor de `GameState`; corpo de resposta com segredos removidos. **Nunca incluir**: guest JWT, `X-Api-Token`, chave secreta da wallet, logs completos com headers de autorização.

---

## API Reference

### Autenticação — Start a New Guest Session

**`POST /auth/guest/start`**

Inicia uma nova sessão anônima de convidado (guest) e retorna um JSON Web Token (JWT). Esse token deve ser enviado como Bearer token no header `Authorization` para chamadas subsequentes (ex.: ativação de token). **O JWT expira em 30 dias.**

Especificação OpenAPI do endpoint:

```yaml
paths:
  /auth/guest/start:
    post:
      tags:
        - Authentication
      summary: Start a new guest session
      operationId: postAuthGuestStart
      responses:
        '200':
          description: A JWT for the guest session.
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/TokenResponse'
        '500':
          description: Returned if an unexpected error occurs during token issuance.
          content:
            text/plain:
              schema:
                type: string
components:
  schemas:
    TokenResponse:
      title: TokenResponse
      type: object
      required:
        - token
      properties:
        token:
          type: string
```

Metadados gerais da especificação OpenAPI (`openapi: 3.1.0`, título "TxLINE off-chain API for the Hybrid on-chain/off-chain TxODDS Data system", versão `1.5.2`):

- **Servers:**
  - Produção: `https://txline.txodds.com`
  - Teste (devnet): `http://txline-dev.txodds.com`
- **Security:** nenhuma exigida globalmente no schema (autenticação é feita via headers `Authorization`/`X-Api-Token` conforme documentado acima, endpoint a endpoint).
- Resumo do fluxo de acesso descrito na spec: idêntico ao passo a passo já detalhado na seção [Visão Geral](#visão-geral) deste documento (compra opcional de TxL → guest JWT → `subscribe` on-chain → assinatura da mensagem → `/api/token/activate` → uso das APIs com JWT + API Token → renovação/extensão via novo `subscribe`).

> Nota sobre o restante da API Reference: o índice de documentação (`llms.txt`) só expõe publicamente o link direto para este endpoint de autenticação e para o arquivo-fonte OpenAPI (`https://txline.txodds.com/docs/docs.yaml`, servido como YAML binário — não foi possível extrair seu texto integral via fetch nesta sessão, pois o servidor o entrega como `application/yaml` sem renderização em texto). Os demais endpoints de dados (fixtures, odds, scores, validação) **estão documentados em detalhe, com exemplos de request/response reais**, nas seções [Exemplos](#exemplos) acima — extraídos das páginas de Quickstart, Fetching Snapshots, Streaming Data e On-Chain Validation.

---

## Referência Rápida de Endpoints

| Método | Path | Descrição | Rede base |
|---|---|---|---|
| `POST` | `/auth/guest/start` | Obtém JWT de convidado (expira em 30 dias) | mainnet: `txline.txodds.com` · devnet: `txline-dev.txodds.com` |
| `POST` | `/api/guest/purchase/quote` | Solicita cotação de compra de TxL (USDT) | idem |
| `POST` | `/api/token/activate` | Ativa o token de API após `subscribe` on-chain confirmado | idem |
| `GET` | `/api/fixtures/snapshot` | Snapshot de fixtures (opcionalmente por `competitionId`) | idem |
| `GET` | `/api/odds/snapshot/{fixtureId}` | Snapshot de odds de uma fixture | idem |
| `GET` | `/api/odds/updates/{epochDay}/{hourOfDay}/{interval}` | Atualizações de odds por janela de tempo (intervalos de 5 min) | idem |
| `GET` | `/api/odds/stream` | Stream SSE de odds em tempo real | idem |
| `GET` | `/api/scores/snapshot/{fixtureId}` | Snapshot de scores de uma fixture | idem |
| `GET` | `/api/scores/updates/{fixtureId}` | Atualizações de scores ao vivo de uma fixture | idem |
| `GET` | `/api/scores/updates/{epochDay}/{hourOfDay}/{interval}` | Atualizações históricas de scores por janela de tempo | idem |
| `GET` | `/api/scores/historical/{fixtureId}` | Sequência histórica completa de scores (fixtures entre 2 semanas e 6h atrás) | idem |
| `GET` | `/api/scores/stream` | Stream SSE de scores em tempo real | idem |
| `GET` | `/api/scores/stat-validation` | Prova de validação de estatística (`statKey`/`statKey2` legado ou `statKeys=` V2) | idem |

**Instruções on-chain (programa `txoracle`):** `subscribe`, `purchase_subscription_token_usdt`, `validate_fixture`, `validate_fixture_batch`, `validate_odds`, `validate_stat`, `validate_stat_v2` (referenciado nos exemplos, não detalhado na IDL capturada nesta sessão), `initialize_pricing_matrix`, `update_pricing_matrix`, `close_pricing_matrix`, `initialize_treasury_v2`, `initialize_usdt_treasury`, `insert_batch_root`, `insert_fixtures_root`, `insert_scores_root`, `withdraw_usdt`.

---

## Fontes desta raspagem

| Página | URL |
|---|---|
| Índice (`llms.txt`) | `https://txline-docs.txodds.com/llms.txt` |
| Quickstart | `https://txline.txodds.com/documentation/quickstart` |
| World Cup Free Tier | `https://txline.txodds.com/documentation/worldcup` |
| Subscription Tiers | `https://txline.txodds.com/documentation/subscription-tiers` |
| Odds Overview | `https://txline.txodds.com/documentation/odds/overview` |
| Odds Coverage | `https://txline.txodds.com/documentation/odds/odds-coverage` |
| Scores Overview | `https://txline.txodds.com/documentation/scores/overview` |
| Scores Schedule | `https://txline.txodds.com/documentation/scores/schedule` |
| Soccer Feed | `https://txline.txodds.com/documentation/scores/soccer-feed` |
| American Football Feed | `https://txline.txodds.com/documentation/scores/football-feed` |
| Basketball Feed | `https://txline.txodds.com/documentation/scores/basketball-feed` |
| Program Addresses | `https://txline.txodds.com/documentation/programs/addresses` |
| Program Reference (Mainnet) | `https://txline.txodds.com/documentation/programs/mainnet` |
| Program Reference (Devnet) | `https://txline.txodds.com/documentation/programs/devnet` |
| Fetching Snapshots | `https://txline.txodds.com/documentation/examples/fetching-snapshots` |
| Streaming Data | `https://txline.txodds.com/documentation/examples/streaming-data` |
| On-Chain Validation | `https://txline.txodds.com/documentation/examples/onchain-validation` |
| Runnable Devnet Examples | `https://txline.txodds.com/documentation/examples/devnet-examples` |
| Troubleshooting | `https://txline.txodds.com/documentation/examples/troubleshooting` |
| API Reference — Start Guest Session | `https://txline-docs.txodds.com/api-reference/authentication/start-a-new-guest-session` |
| OpenAPI source (binário, não extraído em texto) | `https://txline.txodds.com/docs/docs.yaml` |
