import { NextRequest, NextResponse } from "next/server";

import {
  activateSubscription,
  activationMessage,
  assertActivationSignature,
  assertCredentialPersistenceReady,
  assertConfirmedWalletTransaction,
  buildFreeTierTransaction,
  getOnboardingStatus,
  onboardingError,
  persistDevnetCredentials,
  startGuestSession,
  TxLineOnboardingError,
} from "@/lib/txline-onboarding";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type OnboardingRequest = {
  action?: "prepare" | "challenge" | "activate" | "retry-save";
  walletAddress?: string;
  txSig?: string;
  guestJwt?: string;
  walletSignature?: string;
};

let pendingLocalCredentials: Parameters<typeof persistDevnetCredentials>[0] | null = null;

function required(value: string | undefined, label: string) {
  if (!value?.trim()) {
    throw new TxLineOnboardingError(
      `${label} is required.`,
      400,
      "configuration_error",
    );
  }
  return value.trim();
}

export async function GET() {
  return NextResponse.json(getOnboardingStatus());
}

function applyRuntimeCredentials(credentials: Parameters<typeof persistDevnetCredentials>[0]) {
  process.env.TXLINE_MODE = "live";
  process.env.TXLINE_NETWORK = "devnet";
  process.env.TXLINE_GUEST_JWT = credentials.guestJwt;
  process.env.TXLINE_API_TOKEN = credentials.apiToken;
}

export async function POST(request: NextRequest) {
  try {
    if (process.env.NODE_ENV !== "development") {
      return NextResponse.json(
        { error: "Local onboarding is disabled outside development.", code: "configuration_error" },
        { status: 403 },
      );
    }
    const body = (await request.json()) as OnboardingRequest;

    if (body.action === "retry-save") {
      if (!pendingLocalCredentials) {
        throw new TxLineOnboardingError(
          "No activated credentials are waiting for a local save retry.",
          409,
          "local_persistence_failed",
        );
      }
      const receipt = await persistDevnetCredentials(pendingLocalCredentials);
      applyRuntimeCredentials(pendingLocalCredentials);
      pendingLocalCredentials = null;
      return NextResponse.json({ saved: true, restartRequired: true, receipt });
    }

    const walletAddress = required(body.walletAddress, "walletAddress");
    if (body.action === "prepare") {
      await assertCredentialPersistenceReady();
      return NextResponse.json(await buildFreeTierTransaction(walletAddress));
    }
    const txSig = required(body.txSig, "txSig");
    if (body.action === "challenge") {
      await assertConfirmedWalletTransaction(walletAddress, txSig);
      const guestJwt = await startGuestSession();
      return NextResponse.json({ message: activationMessage(txSig, guestJwt), guestJwt });
    }
    if (body.action === "activate") {
      const guestJwt = required(body.guestJwt, "guestJwt");
      const walletSignature = required(body.walletSignature, "walletSignature");
      const confirmation = await assertConfirmedWalletTransaction(walletAddress, txSig);
      assertActivationSignature(walletAddress, txSig, guestJwt, walletSignature);
      const apiToken = await activateSubscription(txSig, guestJwt, walletSignature);
      pendingLocalCredentials = { guestJwt, apiToken, confirmation };

      let receipt;
      try {
        receipt = await persistDevnetCredentials(pendingLocalCredentials);
      } catch (error) {
        const known = onboardingError(error);
        if (known.code === "local_persistence_failed") {
          throw new TxLineOnboardingError(
            "TxLINE activation succeeded, but the local credential save failed. Do not submit another transaction; use Retry local credential save while this server remains running.",
            500,
            "local_persistence_failed",
          );
        }
        throw error;
      }

      applyRuntimeCredentials(pendingLocalCredentials);
      pendingLocalCredentials = null;
      return NextResponse.json({ saved: true, restartRequired: true, receipt });
    }
    return NextResponse.json(
      { error: "Unsupported onboarding action.", code: "configuration_error" },
      { status: 400 },
    );
  } catch (error) {
    const known = onboardingError(error);
    return NextResponse.json(
      { error: known.message, code: known.code },
      { status: known.status },
    );
  }
}
