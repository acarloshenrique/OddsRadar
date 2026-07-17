import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import {
  Connection,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
  type LoadedAddresses,
  type VersionedMessage,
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
const PROJECT_NAME = "oddsradar-agent";
const RECEIPT_RELATIVE_PATH = join(".tmp", "txline-activation-receipt.json");
const EXPECTED_SUBSCRIBE_DATA = Buffer.from([
  ...SUBSCRIBE_DISCRIMINATOR,
  SERVICE_LEVEL_ID,
  0,
  DURATION_WEEKS,
]);

export type OnboardingEnvironment = Record<string, string | undefined>;
export type OnboardingErrorCode =
  | "configuration_error"
  | "transaction_pending"
  | "transaction_rejected"
  | "signature_rejected"
  | "provider_activation_rejected"
  | "local_persistence_failed"
  | "unexpected_error";
export type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export type ConfirmedTransactionLike = {
  slot: number;
  blockTime?: number | null;
  transaction: {
    message: VersionedMessage;
    signatures: string[];
  };
  meta: {
    err: unknown;
    loadedAddresses?: LoadedAddresses | null;
  } | null;
};

export type SubscriptionConfirmation = {
  transactionSignature: string;
  walletAddress: string;
  slot: number;
  blockTime: number | null;
};

export type ActivationReceipt = SubscriptionConfirmation & {
  version: 1;
  status: "activated";
  network: "devnet";
  activatedAt: string;
  tokenFingerprint: string;
};

type PersistenceOptions = {
  env?: OnboardingEnvironment;
  projectDirectory?: string;
  now?: Date;
};


export class TxLineOnboardingError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
    public readonly code: OnboardingErrorCode = "configuration_error",
  ) {
    super(message);
    this.name = "TxLineOnboardingError";
  }
}
function timeoutMilliseconds(env: OnboardingEnvironment = process.env): number {
  const parsed = Number(env.TXLINE_TIMEOUT_MS ?? 8_000);
  return Number.isInteger(parsed) && parsed >= 1_000 && parsed <= 30_000 ? parsed : 8_000;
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
  const enabled =
    env.NODE_ENV === "development" &&
    network === "devnet" &&
    Boolean(env.TXLINE_SOLANA_RPC_URL?.trim());
  const liveCredentialsPresent =
    env.TXLINE_MODE?.trim().toLowerCase() === "live" && Boolean(env.TXLINE_API_TOKEN?.trim());
  return {
    enabled,
    canSubscribe:
      enabled &&
      !liveCredentialsPresent &&
      env.TXLINE_ONBOARDING_ALLOW_SUBSCRIBE?.trim().toLowerCase() === "true",
    liveCredentialsPresent,
    network,
    developmentOnly: true,
  };
}

function freeTierContext(user: PublicKey) {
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
  return {
    programId,
    mint,
    userTokenAccount,
    pricingMatrix,
    treasuryPda,
    treasuryVault,
    orderedAccounts: [
      user,
      pricingMatrix,
      mint,
      userTokenAccount,
      treasuryVault,
      treasuryPda,
      TOKEN_2022_PROGRAM_ID,
      SystemProgram.programId,
      ASSOCIATED_TOKEN_PROGRAM_ID,
    ],
  };
}

export async function buildFreeTierTransaction(walletAddress: string, env?: OnboardingEnvironment) {
  const effectiveEnv = env ?? process.env;
  if (effectiveEnv.TXLINE_ONBOARDING_ALLOW_SUBSCRIBE?.trim().toLowerCase() !== "true") {
    throw new TxLineOnboardingError(
      "New subscriptions are locked. Set TXLINE_ONBOARDING_ALLOW_SUBSCRIBE=true only after TxLINE support confirms that a new activation is allowed.",
      403,
      "configuration_error",
    );
  }
  const user = wallet(walletAddress);
  const rpc = connection(effectiveEnv);
  const context = freeTierContext(user);
  const { programId, mint, userTokenAccount, pricingMatrix, treasuryPda, treasuryVault } =
    context;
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
      data: EXPECTED_SUBSCRIBE_DATA,
    }),
  );
  transaction.feePayer = user;
  transaction.recentBlockhash = (await rpc.getLatestBlockhash("confirmed")).blockhash;
  return {
    transaction: transaction.serialize({ requireAllSignatures: false, verifySignatures: false }).toString("base64"),
    createsTokenAccount: !tokenAccountExists,
  };
}

function accountKeysFor(message: VersionedMessage, loadedAddresses?: LoadedAddresses | null) {
  return message.version === "legacy"
    ? message.getAccountKeys()
    : message.getAccountKeys({ accountKeysFromLookups: loadedAddresses ?? undefined });
}

export function validateFreeTierTransaction(
  result: ConfirmedTransactionLike,
  walletAddress: string,
  txSig: string,
): SubscriptionConfirmation {
  const user = wallet(walletAddress);
  if (result.transaction.signatures[0] !== txSig) {
    throw new TxLineOnboardingError(
      "The RPC transaction signature does not match the requested subscription.",
      400,
      "transaction_rejected",
    );
  }

  const message = result.transaction.message;
  let accountKeys;
  try {
    accountKeys = accountKeysFor(message, result.meta?.loadedAddresses);
  } catch {
    throw new TxLineOnboardingError(
      "The subscription transaction account table could not be resolved safely.",
      400,
      "transaction_rejected",
    );
  }

  if (!accountKeys.get(0)?.equals(user) || !message.isAccountSigner(0)) {
    throw new TxLineOnboardingError(
      "The connected Phantom wallet is not the subscription fee payer.",
      400,
      "transaction_rejected",
    );
  }

  const context = freeTierContext(user);
  const resolvedInstructions = message.compiledInstructions.map((instruction) => {
    const program = accountKeys.get(instruction.programIdIndex);
    if (!program) {
      throw new TxLineOnboardingError(
        "The subscription transaction contains an unresolved program instruction.",
        400,
        "transaction_rejected",
      );
    }
    return { instruction, program };
  });
  const txLineInstructions = resolvedInstructions
    .filter(({ program }) => program.equals(context.programId))
    .map(({ instruction }) => instruction);
  const auxiliaryInstructions = resolvedInstructions.filter(
    ({ program }) => !program.equals(context.programId),
  );
  if (auxiliaryInstructions.length > 1) {
    throw new TxLineOnboardingError(
      "The subscription transaction contains unexpected auxiliary instructions.",
      400,
      "transaction_rejected",
    );
  }
  for (const { instruction, program } of auxiliaryInstructions) {
    if (!program.equals(ASSOCIATED_TOKEN_PROGRAM_ID)) {
      throw new TxLineOnboardingError(
        "The subscription transaction contains an unexpected program instruction.",
        400,
        "transaction_rejected",
      );
    }
    const expectedAccounts = [
      user,
      context.userTokenAccount,
      user,
      context.mint,
      SystemProgram.programId,
      TOKEN_2022_PROGRAM_ID,
    ];
    // Compiled Solana messages merge privileges by account key. The owner is the same
    // key as the already writable signer/fee payer, so its effective privileges are elevated.
    const expectedMetas = [
      { signer: true, writable: true },
      { signer: false, writable: true },
      { signer: true, writable: true },
      { signer: false, writable: false },
      { signer: false, writable: false },
      { signer: false, writable: false },
    ];
    if (instruction.data.length !== 0 || instruction.accountKeyIndexes.length !== 6) {
      throw new TxLineOnboardingError(
        "The auxiliary instruction is not the expected associated-token-account creation.",
        400,
        "transaction_rejected",
      );
    }
    instruction.accountKeyIndexes.forEach((index, position) => {
      const expectedMeta = expectedMetas[position];
      if (
        !accountKeys.get(index)?.equals(expectedAccounts[position]) ||
        message.isAccountSigner(index) !== expectedMeta.signer ||
        message.isAccountWritable(index) !== expectedMeta.writable
      ) {
        throw new TxLineOnboardingError(
          "The associated-token-account instruction does not match the expected Devnet account.",
          400,
          "transaction_rejected",
        );
      }
    });
  }

  if (txLineInstructions.length !== 1) {
    throw new TxLineOnboardingError(
      "The transaction must contain exactly one TxLINE Subscribe instruction.",
      400,
      "transaction_rejected",
    );
  }

  const subscribeInstruction = txLineInstructions[0];
  if (!Buffer.from(subscribeInstruction.data).equals(EXPECTED_SUBSCRIBE_DATA)) {
    throw new TxLineOnboardingError(
      "The TxLINE instruction is not the expected free four-week subscription.",
      400,
      "transaction_rejected",
    );
  }
  if (subscribeInstruction.accountKeyIndexes.length !== context.orderedAccounts.length) {
    throw new TxLineOnboardingError(
      "The TxLINE subscription account list is incomplete.",
      400,
      "transaction_rejected",
    );
  }

  const expectedMetas = [
    { signer: true, writable: true },
    { signer: false, writable: false },
    { signer: false, writable: false },
    { signer: false, writable: true },
    { signer: false, writable: true },
    { signer: false, writable: false },
    { signer: false, writable: false },
    { signer: false, writable: false },
    { signer: false, writable: false },
  ];
  subscribeInstruction.accountKeyIndexes.forEach((index, position) => {
    const expected = context.orderedAccounts[position];
    const expectedMeta = expectedMetas[position];
    if (
      !accountKeys.get(index)?.equals(expected) ||
      message.isAccountSigner(index) !== expectedMeta.signer ||
      message.isAccountWritable(index) !== expectedMeta.writable
    ) {
      throw new TxLineOnboardingError(
        "The TxLINE subscription accounts do not match the official Devnet free-tier contract.",
        400,
        "transaction_rejected",
      );
    }
  });

  return {
    transactionSignature: txSig,
    walletAddress: user.toBase58(),
    slot: result.slot,
    blockTime: result.blockTime ?? null,
  };
}

export async function assertConfirmedWalletTransaction(
  walletAddress: string,
  txSig: string,
  env?: OnboardingEnvironment,
): Promise<SubscriptionConfirmation> {
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,88}$/.test(txSig)) {
    throw new TxLineOnboardingError(
      "The Solana transaction signature is invalid.",
      400,
      "transaction_rejected",
    );
  }
  const result = await connection(env).getTransaction(txSig, {
    commitment: "confirmed",
    maxSupportedTransactionVersion: 0,
  });
  if (!result || result.meta?.err) {
    throw new TxLineOnboardingError(
      "The subscription transaction is not confirmed yet. Wait a few seconds and retry.",
      409,
      "transaction_pending",
    );
  }
  return validateFreeTierTransaction(result, walletAddress, txSig);
}

export async function startGuestSession(
  fetchImpl: FetchLike = fetch,
  env: OnboardingEnvironment = process.env,
) {
  const response = await fetchImpl(`${TXLINE_OFFICIAL_CONFIG.devnet.apiOrigin}/auth/guest/start`, {
    method: "POST",
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMilliseconds(env)),
  });
  const payload: unknown = await response.json().catch(() => null);
  const token = payload && typeof payload === "object" && "token" in payload ? (payload as { token: unknown }).token : null;
  if (!response.ok || typeof token !== "string" || !token) {
    throw new TxLineOnboardingError(
      "TxLINE could not create a Devnet guest session.",
      502,
      "provider_activation_rejected",
    );
  }
  return token;
}

export function activationMessage(txSig: string, guestJwt: string) {
  return `${txSig}::${guestJwt}`;
}

export function assertActivationSignature(walletAddress: string, txSig: string, guestJwt: string, encoded: string) {
  let signature: Buffer;
  try {
    signature = Buffer.from(encoded, "base64");
  } catch {
    throw new TxLineOnboardingError(
      "The Phantom signature is not valid Base64.",
      400,
      "signature_rejected",
    );
  }
  const valid =
    signature.length === nacl.sign.signatureLength &&
    nacl.sign.detached.verify(
      new TextEncoder().encode(activationMessage(txSig, guestJwt)),
      signature,
      wallet(walletAddress).toBytes(),
    );
  if (!valid) {
    throw new TxLineOnboardingError(
      "The Phantom signature does not match the activation challenge.",
      400,
      "signature_rejected",
    );
  }
}

export async function activateSubscription(
  txSig: string,
  guestJwt: string,
  walletSignature: string,
  fetchImpl: FetchLike = fetch,
  env: OnboardingEnvironment = process.env,
) {
  const response = await fetchImpl(`${TXLINE_OFFICIAL_CONFIG.devnet.apiBaseUrl}/token/activate`, {
    method: "POST",
    headers: { Authorization: `Bearer ${guestJwt}`, "Content-Type": "application/json" },
    body: JSON.stringify({ txSig, walletSignature, leagues: [] }),
    signal: AbortSignal.timeout(timeoutMilliseconds(env)),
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
      "provider_activation_rejected",
    );
  }
  return token;
}

function replaceEnvValue(content: string, key: string, value: string) {
  const line = `${key}=${value}`;
  const pattern = new RegExp(`^${key}=.*$`, "m");
  return pattern.test(content) ? content.replace(pattern, line) : `${content.replace(/\n?$/, "\n")}${line}\n`;
}

async function verifiedProjectDirectory(projectDirectory: string): Promise<string> {
  const resolved = resolve(projectDirectory);
  let packagePayload: unknown;
  try {
    packagePayload = JSON.parse(await readFile(join(resolved, "package.json"), "utf8"));
  } catch {
    throw new TxLineOnboardingError(
      "Local credential storage could not verify the OddsRadar project directory.",
      500,
      "local_persistence_failed",
    );
  }
  if (
    !packagePayload ||
    typeof packagePayload !== "object" ||
    !("name" in packagePayload) ||
    packagePayload.name !== PROJECT_NAME
  ) {
    throw new TxLineOnboardingError(
      "Refusing to save credentials outside the OddsRadar project directory.",
      500,
      "local_persistence_failed",
    );
  }
  return resolved;
}

async function atomicWrite(path: string, content: string, mode = 0o600) {
  const temporaryPath = `${path}.${process.pid}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporaryPath, content, { encoding: "utf8", mode, flag: "wx" });
    await rename(temporaryPath, path);
  } finally {
    await rm(temporaryPath, { force: true }).catch(() => undefined);
  }
}

function readEnvValue(content: string, key: string): string | null {
  const match = content.match(new RegExp(`^${key}=([^\\r\\n]*)$`, "m"));
  return match?.[1] ?? null;
}

export async function assertCredentialPersistenceReady(
  options: PersistenceOptions = {},
): Promise<void> {
  const env = options.env ?? process.env;
  if (env.NODE_ENV !== "development") {
    throw new TxLineOnboardingError(
      "Credentials may only be saved by the local development server.",
      403,
      "local_persistence_failed",
    );
  }
  const projectDirectory = await verifiedProjectDirectory(
    options.projectDirectory ?? process.cwd(),
  );
  const probePath = join(
    projectDirectory,
    `.txline-write-probe.${process.pid}.${randomUUID()}`,
  );
  try {
    await writeFile(probePath, "ok", { encoding: "utf8", mode: 0o600, flag: "wx" });
    if ((await readFile(probePath, "utf8")) !== "ok") {
      throw new Error("probe verification failed");
    }
  } catch {
    throw new TxLineOnboardingError(
      "The project directory is not ready to save TxLINE credentials safely.",
      500,
      "local_persistence_failed",
    );
  } finally {
    await rm(probePath, { force: true }).catch(() => undefined);
  }
}

export async function persistDevnetCredentials(
  credentials: {
    guestJwt: string;
    apiToken: string;
    confirmation: SubscriptionConfirmation;
  },
  options: PersistenceOptions = {},
): Promise<ActivationReceipt> {
  const env = options.env ?? process.env;
  if (env.NODE_ENV !== "development") {
    throw new TxLineOnboardingError(
      "Credentials may only be saved by the local development server.",
      403,
      "local_persistence_failed",
    );
  }
  const { guestJwt, apiToken, confirmation } = credentials;
  if (!guestJwt || !apiToken || /\r|\n/.test(guestJwt) || /\r|\n/.test(apiToken)) {
    throw new TxLineOnboardingError(
      "Refusing to persist malformed credentials.",
      400,
      "local_persistence_failed",
    );
  }
  const projectDirectory = await verifiedProjectDirectory(
    options.projectDirectory ?? process.cwd(),
  );
  const path = join(projectDirectory, ".env.local");
  let content = "";
  try {
    content = await readFile(path, "utf8");
  } catch (error: unknown) {
    if (!(error && typeof error === "object" && "code" in error && error.code === "ENOENT")) {
      throw error;
    }
  }
  content = replaceEnvValue(content, "TXLINE_MODE", "live");
  content = replaceEnvValue(content, "TXLINE_NETWORK", "devnet");
  content = replaceEnvValue(content, "TXLINE_GUEST_JWT", guestJwt);
  content = replaceEnvValue(content, "TXLINE_API_TOKEN", apiToken);
  await atomicWrite(path, content);
  const persisted = await readFile(path, "utf8");
  if (
    readEnvValue(persisted, "TXLINE_MODE") !== "live" ||
    readEnvValue(persisted, "TXLINE_NETWORK") !== "devnet" ||
    readEnvValue(persisted, "TXLINE_GUEST_JWT") !== guestJwt ||
    readEnvValue(persisted, "TXLINE_API_TOKEN") !== apiToken
  ) {
    throw new TxLineOnboardingError(
      "The local credential file could not be verified after saving.",
      500,
      "local_persistence_failed",
    );
  }

  const receipt: ActivationReceipt = {
    version: 1,
    status: "activated",
    network: "devnet",
    ...confirmation,
    activatedAt: (options.now ?? new Date()).toISOString(),
    tokenFingerprint: createHash("sha256").update(apiToken).digest("hex").slice(0, 16),
  };
  try {
    const receiptPath = join(projectDirectory, RECEIPT_RELATIVE_PATH);
    await mkdir(join(projectDirectory, ".tmp"), { recursive: true });
    await atomicWrite(receiptPath, `${JSON.stringify(receipt, null, 2)}\n`);
  } catch {
    // Credentials are already durably verified. The non-secret receipt is best effort.
  }
  return receipt;
}

export function onboardingError(error: unknown) {
  return error instanceof TxLineOnboardingError
    ? error
    : new TxLineOnboardingError("Unexpected local onboarding error.", 500, "unexpected_error");
}
