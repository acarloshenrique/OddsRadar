"use client";

import { Transaction } from "@solana/web3.js";
import { useEffect, useState } from "react";

type PhantomProvider = {
  isPhantom?: boolean;
  connect: () => Promise<{ publicKey: { toString(): string } }>;
  signAndSendTransaction: (transaction: Transaction) => Promise<{ signature: string }>;
  signMessage: (message: Uint8Array) => Promise<{ signature: Uint8Array }>;
};

declare global {
  interface Window {
    phantom?: { solana?: PhantomProvider };
  }
}

type Status = {
  enabled: boolean;
  canSubscribe: boolean;
  liveCredentialsPresent: boolean;
  network: string | null;
  developmentOnly: boolean;
};
type Prepared = { transaction: string; createsTokenAccount: boolean };
type Challenge = { message: string; guestJwt: string };
type ActivationResponse = {
  saved: boolean;
  restartRequired: boolean;
  receipt: { transactionSignature: string; tokenFingerprint: string };
};

class OnboardingRequestError extends Error {
  constructor(message: string, public readonly code?: string) {
    super(message);
  }
}

function decodeBase64(value: string) {
  const binary = window.atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

function encodeBase64(bytes: Uint8Array) {
  return window.btoa(String.fromCharCode(...bytes));
}

async function request<T>(body?: object): Promise<T> {
  const response = await fetch("/api/txline/onboarding", {
    method: body ? "POST" : "GET",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = (await response.json()) as T & { error?: string; code?: string };
  if (!response.ok) {
    throw new OnboardingRequestError(
      payload.error ?? "Local TxLINE onboarding failed.",
      payload.code,
    );
  }
  return payload;
}

function delay(milliseconds: number) {
  return new Promise<void>((resolve) => window.setTimeout(resolve, milliseconds));
}

async function waitForConfirmation(
  walletAddress: string,
  txSig: string,
  onPending: (attempt: number) => void,
): Promise<Challenge> {
  const maximumAttempts = 12;
  for (let attempt = 1; attempt <= maximumAttempts; attempt += 1) {
    try {
      return await request<Challenge>({ action: "challenge", walletAddress, txSig });
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Unable to confirm the subscription transaction.";
      const pending =
        caught instanceof OnboardingRequestError && caught.code === "transaction_pending";
      if (!pending || attempt === maximumAttempts) {
        throw pending
          ? new Error("Devnet did not confirm the subscription within one minute. Check Phantom Activity before trying again.")
          : caught;
      }
      onPending(attempt);
      await delay(5_000);
    }
  }
  throw new Error("Unable to confirm the subscription transaction.");
}

export function TxLineDevnetOnboarding() {
  const [status, setStatus] = useState<Status | null>(null);
  const [wallet, setWallet] = useState<string | null>(null);
  const [phase, setPhase] = useState("Checking local setup");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedTxSig, setSubmittedTxSig] = useState<string | null>(null);
  const [canRetryLocalSave, setCanRetryLocalSave] = useState(false);

  useEffect(() => {
    const previousTransaction = window.sessionStorage.getItem(
      "oddsradar.txline.submittedTxSig",
    );
    if (previousTransaction) setSubmittedTxSig(previousTransaction);
    void request<Status>()
      .then((found) => {
        setStatus(found);
        if (found.liveCredentialsPresent) {
          setPhase("TxLINE live credentials are configured");
        } else if (found.enabled && !found.canSubscribe) {
          setPhase("New subscriptions are safety-locked while TxLINE support reviews the activation");
        }
      })
      .catch((caught: unknown) =>
        setError(caught instanceof Error ? caught.message : "Unable to check setup."),
      );
  }, []);

  async function connectWallet() {
    const provider = window.phantom?.solana;
    if (!provider?.isPhantom) {
      setError("Phantom was not detected. Open this page in the browser profile where Phantom is installed.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const result = await provider.connect();
      setWallet(result.publicKey.toString());
      setPhase("Phantom connected on Solana Devnet");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Phantom connection was cancelled.");
    } finally {
      setBusy(false);
    }
  }

  async function subscribeAndActivate() {
    const provider = window.phantom?.solana;
    if (!provider || !wallet) return;
    setBusy(true);
    setError(null);
    try {
      setPhase("Preparing the free TxLINE Devnet subscription");
      const prepared = await request<Prepared>({ action: "prepare", walletAddress: wallet });
      const transaction = Transaction.from(decodeBase64(prepared.transaction));
      setPhase(prepared.createsTokenAccount ? "Approve the token-account and free subscription transaction in Phantom" : "Approve the free subscription transaction in Phantom");
      const sent = await provider.signAndSendTransaction(transaction);
      setSubmittedTxSig(sent.signature);
      window.sessionStorage.setItem("oddsradar.txline.submittedTxSig", sent.signature);
      setPhase("Waiting for Devnet confirmation");
      const challenge = await waitForConfirmation(wallet, sent.signature, (attempt) => {
        setPhase(`Waiting for Devnet confirmation (${attempt}/12)`);
      });
      setPhase("Approve the TxLINE access message in Phantom (this does not spend SOL)");
      const signed = await provider.signMessage(new TextEncoder().encode(challenge.message));
      setPhase("Activating server-side API access");
      const activated = await request<ActivationResponse>({
        action: "activate",
        walletAddress: wallet,
        txSig: sent.signature,
        guestJwt: challenge.guestJwt,
        walletSignature: encodeBase64(signed.signature),
      });
      setCanRetryLocalSave(false);
      setStatus((current) =>
        current ? { ...current, canSubscribe: false, liveCredentialsPresent: true } : current,
      );
      setPhase(
        `Credentials saved and verified locally (receipt ${activated.receipt.tokenFingerprint}). Restart npm run dev, then run npm run txline:validate.`,
      );
    } catch (caught) {
      if (
        caught instanceof OnboardingRequestError &&
        caught.code === "local_persistence_failed"
      ) {
        setCanRetryLocalSave(true);
      }
      setError(caught instanceof Error ? caught.message : "TxLINE onboarding did not complete.");
      setPhase("Onboarding stopped safely; do not submit another subscription transaction");
    } finally {
      setBusy(false);
    }
  }

  async function retryLocalCredentialSave() {
    setBusy(true);
    setError(null);
    try {
      setPhase("Retrying only the local credential save");
      const activated = await request<ActivationResponse>({ action: "retry-save" });
      setCanRetryLocalSave(false);
      setStatus((current) =>
        current ? { ...current, canSubscribe: false, liveCredentialsPresent: true } : current,
      );
      setPhase(
        `Credentials saved and verified locally (receipt ${activated.receipt.tokenFingerprint}). Restart npm run dev, then run npm run txline:validate.`,
      );
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The local credential save retry did not complete.",
      );
      setPhase("Local save retry stopped; do not submit another transaction");
    } finally {
      setBusy(false);
    }
  }

  const configured = status?.enabled;
  const liveReady = Boolean(status?.liveCredentialsPresent);
  const activationLabel = liveReady
    ? "Connected"
    : configured && !status?.canSubscribe
      ? "Support pending"
      : status?.canSubscribe
        ? "Devnet optional"
        : "Needs RPC";

  return (
    <section className="glass-panel mt-5 rounded-2xl p-4" aria-label="TxLINE integration status">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-white">TxLINE integration</p>
          <p className="mt-1 text-xs leading-5 text-emerald-50/55">
            Typed snapshot adapter with an explicit, reproducible replay path.
          </p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${liveReady ? "bg-emerald-300/10 text-emerald-100" : "bg-sky-300/10 text-sky-100"}`}>
          {liveReady ? "Provider live" : "Replay ready"}
        </span>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <StatusItem label="Adapter" value="Ready" tone="green" />
        <StatusItem
          label="Data path"
          value={liveReady ? "TxLINE snapshots" : "Illustrative replay"}
          tone={liveReady ? "green" : "blue"}
        />
        <StatusItem
          label="Devnet activation"
          value={activationLabel}
          tone={liveReady ? "green" : "neutral"}
        />
      </div>

      <details className="mt-4 rounded-xl border border-emerald-100/10 bg-black/10">
        <summary className="cursor-pointer px-3 py-2.5 text-xs font-semibold text-emerald-50/70">
          Developer onboarding controls
        </summary>
        <div className="border-t border-emerald-100/8 px-3 pb-3">
          <p className="mt-3 text-xs leading-5 text-emerald-50/55">
            Local-only. Phantom signs; this app never receives your recovery phrase or private key.
          </p>
          {!configured && (
            <p className="mt-3 text-xs leading-5 text-amber-100/75">
              Add the Devnet RPC settings to .env.local, then restart npm run dev.
            </p>
          )}
          {configured && !liveReady && !status?.canSubscribe && (
            <p className="mt-3 rounded-lg bg-amber-300/8 px-3 py-2 text-xs leading-5 text-amber-100">
              The confirmed activation is under TxLINE support review. New subscription
              transactions remain safety-locked.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => void connectWallet()} disabled={!configured || busy} className="rounded-lg bg-[#a9ff6a] px-3 py-2 text-xs font-bold text-[#07110e] disabled:cursor-not-allowed disabled:opacity-40">
              {wallet ? "Phantom connected" : "Connect Phantom"}
            </button>
            <button type="button" onClick={() => void subscribeAndActivate()} disabled={!status?.canSubscribe || !wallet || busy || Boolean(submittedTxSig)} className="rounded-lg border border-emerald-100/20 px-3 py-2 text-xs font-bold text-emerald-50 disabled:cursor-not-allowed disabled:opacity-40">
              Activate free Devnet access
            </button>
          </div>
          {canRetryLocalSave && (
            <button type="button" onClick={() => void retryLocalCredentialSave()} disabled={busy} className="mt-3 rounded-lg border border-amber-200/25 px-3 py-2 text-xs font-bold text-amber-100 disabled:cursor-not-allowed disabled:opacity-40">
              Retry local credential save
            </button>
          )}
          {submittedTxSig && (
            <p className="mt-3 text-[11px] leading-4 text-amber-100/75">
              Subscription transaction submitted: {submittedTxSig.slice(0, 5)}...
              {submittedTxSig.slice(-5)}. Do not submit another transaction.
            </p>
          )}
          <p className="mt-3 text-xs text-emerald-50/55">
            {phase}{wallet ? ` | ${wallet.slice(0, 4)}...${wallet.slice(-4)}` : ""}
          </p>
          {error && (
            <p role="alert" className="mt-3 rounded-lg bg-rose-300/8 px-3 py-2 text-xs leading-5 text-rose-100">
              {error}
            </p>
          )}
        </div>
      </details>
    </section>
  );
}

function StatusItem({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "green" | "blue" | "neutral";
}) {
  const valueColor =
    tone === "green"
      ? "text-[#a9ff6a]"
      : tone === "blue"
        ? "text-sky-200"
        : "text-emerald-50/70";

  return (
    <div className="rounded-xl border border-emerald-100/8 bg-black/10 px-3 py-2.5">
      <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-emerald-100/35">
        {label}
      </p>
      <p className={`mt-1 text-xs font-semibold ${valueColor}`}>{value}</p>
    </div>
  );
}
