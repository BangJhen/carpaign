"use server";

import { db } from "@/db/db";
import { creatorProfiles, creatorTransactions, creatorWallets } from "@/db/schema";
import { auth } from "@/lib/auth";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";

export async function requestCreatorWithdrawal(input: {
  amount: number;
  bankName: string;
  accountNumber: string;
  accountHolderName: string;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    throw new Error("Silakan login terlebih dahulu.");
  }

  const role = (session.user as { role?: string }).role;
  if (role === "dealership" || role === "dealer") {
    throw new Error("Akses kreator diperlukan.");
  }

  const amount = Math.round(Number(input.amount));
  if (!Number.isSafeInteger(amount) || amount < 50_000) {
    throw new Error("Minimal penarikan dana adalah Rp 50.000.");
  }

  const bankName = input.bankName?.trim();
  const accountNumber = input.accountNumber?.trim();
  const accountHolderName = input.accountHolderName?.trim();
  if (!bankName || !accountNumber || !accountHolderName) {
    throw new Error("Lengkapi informasi rekening bank / e-wallet terlebih dahulu.");
  }

  const creatorId = session.user.id;
  // Biaya kliring escrow kreator: 2,0% dengan plafon maksimal flat Rp 10.000
  const fee = Math.min(Math.round(amount * 0.02), 10_000);
  const netAmount = amount - fee;

  const txResult = await db.transaction(async (tx) => {
    const [wallet] = await tx
      .select()
      .from(creatorWallets)
      .where(eq(creatorWallets.creatorId, creatorId))
      .for("update");

    if (!wallet || wallet.available < amount) {
      throw new Error(
        `Saldo tidak mencukupi. Saldo tersedia: Rp ${(wallet?.available ?? 0).toLocaleString("id-ID")}.`
      );
    }

    const newAvailable = wallet.available - amount;

    await tx
      .update(creatorWallets)
      .set({ available: newAvailable, updatedAt: new Date() })
      .where(eq(creatorWallets.creatorId, creatorId));

    const id = crypto.randomUUID();
    await tx.insert(creatorTransactions).values({
      id,
      creatorId,
      kind: "withdrawal",
      title: `Penarikan Dana ke ${bankName}`,
      subtitle: `${accountNumber} a.n. ${accountHolderName} (Biaya kliring Rp ${fee.toLocaleString("id-ID")})`,
      amount,
      fee,
      netAmount,
      bankName,
      accountNumber,
      accountHolderName,
      status: "completed",
    });

    await tx
      .update(creatorProfiles)
      .set({ bankName, accountNumber, accountHolderName })
      .where(eq(creatorProfiles.userId, creatorId));

    return { id, newAvailable, fee, netAmount };
  });

  revalidatePath("/creator/pendapatan");
  revalidatePath("/creator/dashboard");
  revalidatePath("/creator/profile");

  return { success: true, ...txResult };
}
