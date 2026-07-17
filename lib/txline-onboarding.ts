import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

import {
  Connection,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import nacl from "tweetnacl";

import { TXLINE_OFFICIAL_CONFIG, resolveTxLineNetwork } from "@/lib/txline-config";

const SERVICE_LEVEL_ID = 1;
const DURATION_WEEKS = 4;
const SUBSCRIBE_DISCRIMINATOR = [254, 28, 191, 138, 156, 179, 183, 53];

export type OnboardingEnvironment = Record<string, string | undefined>;

export class TxLineOnboardingError extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message);
    this.name = "TxLineOnboardingError";
  }
}

function requireDevnetRpc(env: OnboardingEnvironment = process.env): string {
  if (resolveTxLineNetwork(env, true) !== "devnet") {
    throw new TxLineOnboardingError(
      "This local Phantom onboarding helper is limited to TxLINE Devnet. Set TXLINE_NETWORK=devnet.",
    );
  }
  const raw = env.TXLINE_SOLANA_RPC_URL?.trim();
  if (!raw) {
    throw new TxLineOnboardingError(
      "Add your QuickNode Solana Devnet HTTP URL as TXLINE_SOLANA_RPC_URL in .env.local, then restart npm run dev.",
    );
  }
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new TxLineOnboardingError("TXLINE_SOLANA_RPC_URL must be a valid HTTPS URL.");
  }
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) {
    throw new TxLineOnboardingError("TXLINE_SOLANA_RPC_URL must be a plain HTTPS endpoint URL.");
  }
  return url.toString();
}

function connection(env?: OnboardingEnvironment) {
  return new Connection(requireDevnetRpc(env), "confirmed");
}

function wallet(value: string): PublicKey {
  try {
    return new PublicKey(value);
  } catch {
    throw new TxLineOnboardingError("The connected Phantom wallet address is invalid.");
  }
}

export function getOnboardingStatus(env: OnboardingEnvironment = process.env) {
  let network: string | null = null;
  try {
    network = resolveTxLineNetwork(env, true);
  } catch {
    // Configuration is represented in the response instead of leaking secrets.
  }
  return {
    enabled: env.NODE_ENV === "development" && network === "devnet" && Boolean(env.TXLINE_SOLANA_RPC_URL?.trim()),
    network,
    developmentOnly: true,
  };
}

export async function buildFreeTierTransaction(walletAddress: string, env?: OnboardingEnvironment) {
  const user = wallet(walletAddress);
  const rpc = connection(env);
  const config = TXLINE_OFFICIAL_CONFIG.devnet;
  const programId = new PublicKey(config.programId);
  const mint = new PublicKey(config.txlTokenMint);
  const userTokenAccount = getAssociatedTokenAddressSync(
    mint,
    user,
    false,
    TOKEN_2022_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );
  const [pricingMatrix] = PublicKey.findProgramAddressSync([Buffer.from("pricing_matrix")], programId);
  const [treasuryPda] = PublicKey.findProgramAddressSync([Buffer.from("token_treasury_v2")], programId);
  const treasuryVault = getAssociatedTokenAddressSync(
    mint,
    treasuryPda,
    true,
    TOKEN_2022_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );
  const transaction = new Transaction();
  const tokenAccountExists = Boolean(await rpc.getAccountInfo(userTokenAccount, "confirmed"));
  if (!tokenAccountExists) {
    transaction.add(
      createAssociatedTokenAccountInstruction(
        user,
        userTokenAccount,
        user,
        mint,
        TOKEN_2022_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID,
      ),
    );
  }
  transaction.add(
    new TransactionInstruction({
      programId,
      keys: [
        { pubkey: user, isSigner: true, isWritable: true },
        { pubkey: pricingMatrix, isSigner: false, isWritable: false },
        { pubkey: mint, isSigner: false, isWritable: false },
        { pubkey: userTokenAccount, isSigner: false, isWritable: true },
        { pubkey: treasuryVault, isSigner: false, isWritable: true },
        { pubkey: treasuryPda, isSigner: false, isWritable: false },
        { pubkey: TOKEN_2022_PROGRAM_ID, isSigner: false, isWritable: false },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
        { pubkey: ASSOCIATED_TOKEN_PROGRAM_ID, isSigner: false, isWritable: false },
      ],
      data: Buffer.from([...SUBSCRIBE_DISCRIMINATOR, SERVICE_LEVEL_ID, 0, DURATION_WEEKS]),
    }),
  );
  transaction.feePayer = user;
  transaction.recentBlockhash = (await rpc.getLatestBlockhash("confirmed")).blockhash;
  return {
    transaction: transaction.serialize({ requireAllSignatures: false, verifySignatures: false }).toString("base64"),
    createsTokenAccount: !tokenAccountExists,
  };
}

export async function assertConfirmedWalletTransaction(walletAddress: string, txSig: string, env?: OnboardingEnvironment) {
  const user = wallet(walletAddress);
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,88}$/.test(txSig)) {
    throw new TxLineOnboardingError("The Solana transaction signature is invalid.");
  }
  const result = await connection(env).getTransaction(txSig, {
    commitment: "confirmed",
    maxSupportedTransactionVersion: 0,
  });
  if (!result || result.meta?.err) {
    throw new TxLineOnboardingError("The subscription transaction is not confirmed yet. Wait a few seconds and retry.", 409);
  }
  if (!result.transaction.message.staticAccountKeys.some((key) => key.equals(user))) {
    throw new TxLineOnboardingError("The transaction does not belong to the connected Phantom wallet.");
  }
}

export async function startGuestSession() {
  const response = await fetch(`${TXLINE_OFFICIAL_CONFIG.devnet.apiOrigin}/auth/guest/start`, {
    method: "POST",
    cache: "no-store",
  });
  const payload: unknown = await response.json().catch(() => null);
  const token = payload && typeof payload === "object" && "token" in payload ? (payload as { token: unknown }).token : null;
  if (!response.ok || typeof token !== "string" || !token) {
    throw new TxLineOnboardingError("TxLINE could not create a Devnet guest session.", 502);
  }
  return token;
}

export function activationMessage(txSig: string, guestJwt: string) {
  return `${txSig}::${guestJwt}`;
}

export function assertActivationSignature(walletAddress: string, txSig: string, guestJwt: string, encoded: string) {
  const valid = nacl.sign.detached.verify(
    new TextEncoder().encode(activationMessage(txSig, guestJwt)),
    Buffer.from(encoded, "base64"),
    wallet(walletAddress).toBytes(),
  );
  if (!valid) throw new TxLineOnboardingError("The Phantom signature does not match the activation challenge.");
}

export async function activateSubscription(txSig: string, guestJwt: string, walletSignature: string) {
  const response = await fetch(`${TXLINE_OFFICIAL_CONFIG.devnet.apiBaseUrl}/token/activate`, {
    method: "POST",
    headers: { Authorization: `Bearer ${guestJwt}`, "Content-Type": "application/json" },
    body: JSON.stringify({ txSig, walletSignature, leagues: [] }),
    cache: "no-store",
  });
  const payload: unknown = await response.json().catch(() => null);
  const token = typeof payload === "string" ? payload : payload && typeof payload === "object" && "token" in payload ? (payload as { token: unknown }).token : null;
  if (!response.ok || typeof token !== "string" || !token) {
    const providerMessage = payload && typeof payload === "object"
      ? ["message", "error", "detail"].map((key) => (payload as Record<string, unknown>)[key]).find((value): value is string => typeof value === "string")
      : null;
    const safeMessage = providerMessage?.replace(/[\r\n]/g, " ").slice(0, 240);
    throw new TxLineOnboardingError(
      `TxLINE rejected activation (HTTP ${response.status || 502})${safeMessage ? `: ${safeMessage}` : ". Confirm Devnet, wallet, and signed message."}`,
      response.status || 502,
    );
  }
  return token;
}

function replaceEnvValue(content: string, key: string, value: string) {
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key}=.*$`, "m");
  return pattern.test(content) ? content.replace(pattern, line) : `${content.replace(/\n?$/, "\n")}${line}\n`;
}

export async function persistDevnetCredentials(guestJwt: string, apiToken: string) {
  if (process.env.NODE_ENV !== "development") {
    throw new TxLineOnboardingError("Credentials may only be saved by the local development server.", 403);
  }
  if (/\r|\n/.test(guestJwt) || /\r|\n/.test(apiToken)) {
    throw new TxLineOnboardingError("Refusing to persist malformed credentials.");
  }
  const path = join(process.cwd(), ".env.local");
  let content = "";
  try {
    content = await readFile(path, "utf8");
  } catch (error: unknown) {
    if (!(error && typeof error === "object" && "code" in error && error.code === "ENOENT")) throw error;
  }
  content = replaceEnvValue(content, "TXLINE_MODE", "live");
  content = replaceEnvValue(content, "TXLINE_NETWORK", "devnet");
  content = replaceEnvValue(content, "TXLINE_GUEST_JWT", guestJwt);
  content = replaceEnvValue(content, "TXLINE_API_TOKEN", apiToken);
  await writeFile(path, content, { encoding: "utf8", mode: 0o600 });
  const persisted = await readFile(path, "utf8");
  if (!persisted.includes("TXLINE_MODE=live") || !persisted.includes(`TXLINE_GUEST_JWT=${guestJwt}`) || !persisted.includes(`TXLINE_API_TOKEN=${apiToken}`)) {
    throw new TxLineOnboardingError("The local credential file could not be verified after saving.", 500);
  }
}

export function onboardingError(error: unknown) {
  return error instanceof TxLineOnboardingError
    ? error
    : new TxLineOnboardingError("Unexpected local onboarding error.", 500);
}
