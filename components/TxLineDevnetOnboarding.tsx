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

type Status = { enabled: boolean; network: string | null; developmentOnly: boolean };
type Prepared = { transaction: string; createsTokenAccount: boolean };
type Challenge = { message: string; guestJwt: string };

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
  const payload = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(payload.error ?? "Local TxLINE onboarding failed.");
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
      const pending = message.includes("not confirmed yet");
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
  const [existingTxSig, setExistingTxSig] = useState("");

  useEffect(() => {
    void request<Status>().then(setStatus).catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "Unable to check setup."));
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
      setPhase("Waiting for Devnet confirmation");
      const challenge = await waitForConfirmation(wallet, sent.signature, (attempt) => {
        setPhase(`Waiting for Devnet confirmation (${attempt}/12)`);
      });
      setPhase("Approve the TxLINE access message in Phantom (this does not spend SOL)");
      const signed = await provider.signMessage(new TextEncoder().encode(challenge.message));
      setPhase("Activating server-side API access");
      await request({
        action: "activate",
        walletAddress: wallet,
        txSig: sent.signature,
        guestJwt: challenge.guestJwt,
        walletSignature: encodeBase64(signed.signature),
      });
      setPhase("Credentials saved locally. Restart npm run dev, then run npm run txline:validate.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "TxLINE onboarding did not complete.");
      setPhase("Onboarding stopped safely");
    } finally {
      setBusy(false);
    }
  }

  async function recoverExistingSubscription() {
    const provider = window.phantom?.solana;
    if (!provider || !wallet || !existingTxSig.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const txSig = existingTxSig.trim();
      setPhase("Checking the existing Devnet subscription");
      const challenge = await request<Challenge>({ action: "challenge", walletAddress: wallet, txSig });
      setPhase("Approve the TxLINE access message in Phantom (this does not spend SOL)");
      const signed = await provider.signMessage(new TextEncoder().encode(challenge.message));
      setPhase("Activating server-side API access");
      await request({
        action: "activate",
        walletAddress: wallet,
        txSig,
        guestJwt: challenge.guestJwt,
        walletSignature: encodeBase64(signed.signature),
      });
      setPhase("Credentials saved locally. Restart npm run dev, then run npm run txline:validate.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Subscription recovery did not complete.");
      setPhase("Recovery stopped safely");
    } finally {
      setBusy(false);
    }
  }

  const configured = status?.enabled;
  return (
    <section className="glass-panel mt-5 rounded-2xl p-4" aria-label="TxLINE Devnet onboarding">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-white">TxLINE Devnet setup</p>
          <p className="mt-1 text-xs leading-5 text-emerald-50/55">Local-only. Phantom signs; this app never receives your recovery phrase or private key.</p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] ${configured ? "bg-emerald-300/10 text-emerald-100" : "bg-amber-300/10 text-amber-100"}`}>
          {configured ? "Ready" : "Needs RPC"}
        </span>
      </div>
      {!configured && <p className="mt-3 text-xs leading-5 text-amber-100/75">Add TXLINE_NETWORK=devnet and your QuickNode Devnet HTTP URL as TXLINE_SOLANA_RPC_URL in .env.local, then restart npm run dev.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => void connectWallet()} disabled={!configured || busy} className="rounded-lg bg-[#a9ff6a] px-3 py-2 text-xs font-bold text-[#07110e] disabled:cursor-not-allowed disabled:opacity-40">{wallet ? "Phantom connected" : "Connect Phantom"}</button>
        <button type="button" onClick={() => void subscribeAndActivate()} disabled={!configured || !wallet || busy} className="rounded-lg border border-emerald-100/20 px-3 py-2 text-xs font-bold text-emerald-50 disabled:cursor-not-allowed disabled:opacity-40">Activate free Devnet access</button>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto]">
        <input aria-label="Existing confirmed Devnet transaction signature" value={existingTxSig} onChange={(event) => setExistingTxSig(event.target.value)} placeholder="Paste existing confirmed Devnet transaction signature" disabled={!configured || busy} className="min-w-0 rounded-lg border border-emerald-100/15 bg-black/15 px-3 py-2 text-xs text-emerald-50 placeholder:text-emerald-100/35 disabled:opacity-40" />
        <button type="button" onClick={() => void recoverExistingSubscription()} disabled={!configured || !wallet || !existingTxSig.trim() || busy} className="rounded-lg border border-amber-200/25 px-3 py-2 text-xs font-bold text-amber-100 disabled:cursor-not-allowed disabled:opacity-40">Recover existing subscription</button>
      </div>
      <p className="mt-2 text-[11px] leading-4 text-emerald-50/45">Recovery signs only an activation message for a confirmed Devnet subscription; it does not submit another transaction.</p>
      <p className="mt-3 text-xs text-emerald-50/55">{phase}{wallet ? ` ? ${wallet.slice(0, 4)}?${wallet.slice(-4)}` : ""}</p>
      {error && <p role="alert" className="mt-3 rounded-lg bg-rose-300/8 px-3 py-2 text-xs leading-5 text-rose-100">{error}</p>}
    </section>
  );
}
