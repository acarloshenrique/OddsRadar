import { z } from "zod";

const TxLineNetworkSchema = z.enum(["mainnet", "devnet"]);

export type TxLineNetwork = z.infer<typeof TxLineNetworkSchema>;
export type TxLineEnvironment = Record<string, string | undefined>;

export const TXLINE_OFFICIAL_CONFIG = {
  mainnet: {
    apiOrigin: "https://txline.txodds.com",
    apiBaseUrl: "https://txline.txodds.com/api",
    programId: "9ExbZjAapQww1vfcisDmrngPinHTEfpjYRWMunJgcKaA",
    txlTokenMint: "Zhw9TVKp68a1QrftncMSd6ELXKDtpVMNuMGr1jNwdeL",
  },
  devnet: {
    apiOrigin: "https://txline-dev.txodds.com",
    apiBaseUrl: "https://txline-dev.txodds.com/api",
    programId: "6pW64gN1s2uqjHkn1unFeEjAwJkPGHoppGvS715wyP2J",
    txlTokenMint: "4Zao8ocPhmMgq7PdsYWyxvqySMGx7xb9cMftPMkEokRG",
  },
} as const satisfies Record<
  TxLineNetwork,
  { apiOrigin: string; apiBaseUrl: string; programId: string; txlTokenMint: string }
>;

export class TxLineConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TxLineConfigurationError";
  }
}

export function resolveTxLineNetwork(
  env: TxLineEnvironment = process.env,
  requireExplicit = false,
): TxLineNetwork {
  const configured = env.TXLINE_NETWORK?.trim().toLowerCase();
  if (!configured) {
    if (requireExplicit) {
      throw new TxLineConfigurationError(
        "TXLINE_NETWORK must be explicitly set to mainnet or devnet for live validation.",
      );
    }
    return "mainnet";
  }

  const parsed = TxLineNetworkSchema.safeParse(configured);
  if (!parsed.success) {
    throw new TxLineConfigurationError("TXLINE_NETWORK must be mainnet or devnet.");
  }
  return parsed.data;
}

export function resolveTxLineApiBaseUrl(
  env: TxLineEnvironment = process.env,
  network = resolveTxLineNetwork(env),
  allowCustomHost = true,
): string {
  const configured = env.TXLINE_API_BASE_URL?.trim();
  const raw = configured || TXLINE_OFFICIAL_CONFIG[network].apiBaseUrl;

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new TxLineConfigurationError("TXLINE_API_BASE_URL must be a valid absolute URL.");
  }

  if (url.protocol !== "https:") {
    throw new TxLineConfigurationError("TXLINE_API_BASE_URL must use HTTPS.");
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new TxLineConfigurationError(
      "TXLINE_API_BASE_URL must not contain credentials, query parameters, or fragments.",
    );
  }

  const otherNetwork: TxLineNetwork = network === "mainnet" ? "devnet" : "mainnet";
  const otherHost = new URL(TXLINE_OFFICIAL_CONFIG[otherNetwork].apiBaseUrl).host;
  if (url.host === otherHost) {
    throw new TxLineConfigurationError(
      "TXLINE_API_BASE_URL points to " +
        otherNetwork +
        " while TXLINE_NETWORK is " +
        network +
        ".",
    );
  }
  const expectedHost = new URL(TXLINE_OFFICIAL_CONFIG[network].apiBaseUrl).host;
  if (!allowCustomHost && url.host !== expectedHost) {
    throw new TxLineConfigurationError(
      "Live validation must use the official API host for the selected network.",
    );
  }

  const pathname = url.pathname.replace(/\/+$/, "");
  if (!pathname.endsWith("/api")) {
    throw new TxLineConfigurationError("TXLINE_API_BASE_URL must end with /api.");
  }
  return url.origin + pathname;
}

export function parseBoundedInteger(
  value: string | undefined,
  fallback: number,
  name: string,
  minimum: number,
  maximum: number,
): number {
  if (!value?.trim()) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < minimum || parsed > maximum) {
    throw new TxLineConfigurationError(
      name + " must be an integer between " + minimum + " and " + maximum + ".",
    );
  }
  return parsed;
}
