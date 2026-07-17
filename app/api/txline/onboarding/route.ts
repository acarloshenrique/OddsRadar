import { NextRequest, NextResponse } from "next/server";

import {
  activateSubscription,
  activationMessage,
  assertActivationSignature,
  assertConfirmedWalletTransaction,
  buildFreeTierTransaction,
  getOnboardingStatus,
  onboardingError,
  persistDevnetCredentials,
  startGuestSession,
} from "@/lib/txline-onboarding";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type OnboardingRequest = {
  action?: "prepare" | "challenge" | "activate";
  walletAddress?: string;
  txSig?: string;
  guestJwt?: string;
  walletSignature?: string;
};

function required(value: string | undefined, label: string) {
  if (!value?.trim()) throw new Error(`${label} is required.`);
  return value.trim();
}

export async function GET() {
  return NextResponse.json(getOnboardingStatus());
}

export async function POST(request: NextRequest) {
  try {
    if (process.env.NODE_ENV !== "development") {
      return NextResponse.json({ error: "Local onboarding is disabled outside development." }, { status: 403 });
    }
    const body = (await request.json()) as OnboardingRequest;
    const walletAddress = required(body.walletAddress, "walletAddress");
    if (body.action === "prepare") {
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
      await assertConfirmedWalletTransaction(walletAddress, txSig);
      assertActivationSignature(walletAddress, txSig, guestJwt, walletSignature);
      const apiToken = await activateSubscription(txSig, guestJwt, walletSignature);
      await persistDevnetCredentials(guestJwt, apiToken);
      return NextResponse.json({ saved: true, restartRequired: true });
    }
    return NextResponse.json({ error: "Unsupported onboarding action." }, { status: 400 });
  } catch (error) {
    const known = onboardingError(error);
    return NextResponse.json({ error: known.message }, { status: known.status });
  }
}
