import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  createAssociatedTokenAccountInstruction,
  getAssociatedTokenAddressSync,
} from "@solana/spl-token";
import { Keypair, PublicKey, SystemProgram, Transaction, TransactionInstruction } from "@solana/web3.js";
import nacl from "tweetnacl";
import { describe, expect, it } from "vitest";

import { TXLINE_OFFICIAL_CONFIG } from "@/lib/txline-config";
import {
  activationMessage,
  assertActivationSignature,
  assertCredentialPersistenceReady,
  persistDevnetCredentials,
  validateFreeTierTransaction,
  type ConfirmedTransactionLike,
} from "@/lib/txline-onboarding";

const subscribeDiscriminator = [254, 28, 191, 138, 156, 179, 183, 53];
const recentBlockhash = "11111111111111111111111111111111";

function confirmedSubscription(
  durationWeeks = 4,
  auxiliaryInstruction?: "ata" | "transfer",
) {
  const user = Keypair.generate().publicKey;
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
  const [pricingMatrix] = PublicKey.findProgramAddressSync(
    [Buffer.from("pricing_matrix")],
    programId,
  );
  const [treasuryPda] = PublicKey.findProgramAddressSync(
    [Buffer.from("token_treasury_v2")],
    programId,
  );
  const treasuryVault = getAssociatedTokenAddressSync(
    mint,
    treasuryPda,
    true,
    TOKEN_2022_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID,
  );
  const transaction = new Transaction({ feePayer: user, recentBlockhash });
  if (auxiliaryInstruction === "ata") {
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
  if (auxiliaryInstruction === "transfer") {
    transaction.add(
      SystemProgram.transfer({
        fromPubkey: user,
        toPubkey: Keypair.generate().publicKey,
        lamports: 1,
      }),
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
      data: Buffer.from([...subscribeDiscriminator, 1, 0, durationWeeks]),
    }),
  );
  const signature = "1".repeat(64);
  const result: ConfirmedTransactionLike = {
    slot: 476_907_248,
    blockTime: 1_784_294_796,
    transaction: {
      message: transaction.compileMessage(),
      signatures: [signature],
    },
    meta: { err: null },
  };
  return { user, signature, result };
}

describe("TxLINE onboarding security", () => {
  it("accepts only the exact wallet-signed activation challenge", () => {
    const signer = Keypair.generate();
    const transactionSignature = "1".repeat(64);
    const guestJwt = "guest.jwt.value";
    const signature = nacl.sign.detached(
      new TextEncoder().encode(activationMessage(transactionSignature, guestJwt)),
      signer.secretKey,
    );

    expect(() =>
      assertActivationSignature(
        signer.publicKey.toBase58(),
        transactionSignature,
        guestJwt,
        Buffer.from(signature).toString("base64"),
      ),
    ).not.toThrow();
    expect(() =>
      assertActivationSignature(
        signer.publicKey.toBase58(),
        transactionSignature,
        guestJwt + "-tampered",
        Buffer.from(signature).toString("base64"),
      ),
    ).toThrow(/does not match/);
  });

  it("validates the exact Devnet free-tier transaction contract", () => {
    const { user, signature, result } = confirmedSubscription();

    expect(validateFreeTierTransaction(result, user.toBase58(), signature)).toEqual({
      transactionSignature: signature,
      walletAddress: user.toBase58(),
      slot: result.slot,
      blockTime: result.blockTime,
    });
  });

  it("accepts the exact associated-token-account creation when it is required", () => {
    const { user, signature, result } = confirmedSubscription(4, "ata");

    expect(validateFreeTierTransaction(result, user.toBase58(), signature)).toMatchObject({
      transactionSignature: signature,
      walletAddress: user.toBase58(),
    });
  });

  it("rejects a TxLINE instruction with a changed duration", () => {
    const { user, signature, result } = confirmedSubscription(8);

    expect(() =>
      validateFreeTierTransaction(result, user.toBase58(), signature),
    ).toThrow(/expected free four-week subscription/);
  });

  it("rejects an additional System Program transfer", () => {
    const { user, signature, result } = confirmedSubscription(4, "transfer");

    expect(() => validateFreeTierTransaction(result, user.toBase58(), signature)).toThrow(
      /unexpected program instruction/,
    );
  });

  it("preflights and atomically verifies local credentials without leaking them into the receipt", async () => {
    const projectDirectory = await mkdtemp(join(tmpdir(), "oddsradar-txline-"));
    const guestJwt = "test.guest.jwt";
    const apiToken = "test-api-token-secret";
    try {
      await writeFile(
        join(projectDirectory, "package.json"),
        JSON.stringify({ name: "oddsradar-agent" }),
      );
      await writeFile(
        join(projectDirectory, ".env.local"),
        "TXLINE_MODE=mock\nTXLINE_NETWORK=devnet\n",
      );
      const options = {
        env: { NODE_ENV: "development" },
        projectDirectory,
        now: new Date("2026-07-17T15:30:00.000Z"),
      };

      await assertCredentialPersistenceReady(options);
      const receipt = await persistDevnetCredentials(
        {
          guestJwt,
          apiToken,
          confirmation: {
            transactionSignature: "1".repeat(64),
            walletAddress: Keypair.generate().publicKey.toBase58(),
            slot: 123,
            blockTime: 456,
          },
        },
        options,
      );

      const savedEnvironment = await readFile(join(projectDirectory, ".env.local"), "utf8");
      const savedReceipt = await readFile(
        join(projectDirectory, ".tmp", "txline-activation-receipt.json"),
        "utf8",
      );
      expect(savedEnvironment).toContain("TXLINE_MODE=live");
      expect(savedEnvironment).toContain("TXLINE_GUEST_JWT=" + guestJwt);
      expect(savedEnvironment).toContain("TXLINE_API_TOKEN=" + apiToken);
      expect(savedReceipt).not.toContain(guestJwt);
      expect(savedReceipt).not.toContain(apiToken);
      expect(receipt.tokenFingerprint).toBe(
        createHash("sha256").update(apiToken).digest("hex").slice(0, 16),
      );
    } finally {
      await rm(projectDirectory, { recursive: true, force: true });
    }
  });

  it("refuses to persist outside the verified project root", async () => {
    const projectDirectory = await mkdtemp(join(tmpdir(), "wrong-project-"));
    try {
      await writeFile(join(projectDirectory, "package.json"), JSON.stringify({ name: "other" }));
      await expect(
        assertCredentialPersistenceReady({
          env: { NODE_ENV: "development" },
          projectDirectory,
        }),
      ).rejects.toMatchObject({ code: "local_persistence_failed" });
    } finally {
      await rm(projectDirectory, { recursive: true, force: true });
    }
  });
});
