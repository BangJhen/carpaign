import { PendapatanView, type CreatorTransactionItem } from "@/components/views/PendapatanView";
import { db } from "@/db/db";
import { creatorProfiles, creatorTransactions, creatorWallets } from "@/db/schema";
import { auth } from "@/lib/auth";
import { desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Pendapatan dan Saldo Kreator Carpaign",
  description: "Kelola saldo reward kampanye, riwayat penarikan dana, dan rekening bank.",
};

export default async function CreatorPendapatanPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    redirect("/login");
  }

  let balance = 0;
  let totalEarned = 0;
  let transactions: CreatorTransactionItem[] = [];
  let savedBank: {
    bankName?: string | null;
    accountNumber?: string | null;
    accountHolderName?: string | null;
  } = {};

  try {
    const [walletRows, txRows, profileRows] = await Promise.all([
      db
        .select()
        .from(creatorWallets)
        .where(eq(creatorWallets.creatorId, session.user.id))
        .limit(1),
      db
        .select()
        .from(creatorTransactions)
        .where(eq(creatorTransactions.creatorId, session.user.id))
        .orderBy(desc(creatorTransactions.createdAt))
        .limit(50),
      db
        .select({
          bankName: creatorProfiles.bankName,
          accountNumber: creatorProfiles.accountNumber,
          accountHolderName: creatorProfiles.accountHolderName,
        })
        .from(creatorProfiles)
        .where(eq(creatorProfiles.userId, session.user.id))
        .limit(1),
    ]);

    balance = walletRows[0]?.available ?? 0;
    totalEarned = walletRows[0]?.totalEarned ?? 0;
    savedBank = profileRows[0] ?? {};

    transactions = txRows.map((tx) => {
      const isPositive = tx.kind === "earning";
      return {
        id: `TRX-${tx.id.slice(0, 6).toUpperCase()}`,
        vehicle: tx.title,
        type: tx.subtitle || (isPositive ? "Honor Kampanye" : "Penarikan Dana"),
        dealer: isPositive ? "Escrow CARPAIGN" : tx.bankName || "Transfer Bank",
        amount: `${isPositive ? "+" : "-"} Rp${tx.amount.toLocaleString("id-ID")}`,
        rawAmount: isPositive ? tx.amount : -tx.amount,
        status: tx.status === "completed" ? (isPositive ? "Selesai" : "Berhasil") : "Diproses",
        date: new Date(tx.createdAt).toLocaleDateString("id-ID", {
          timeZone: "Asia/Jakarta",
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
        isPositive,
      };
    });
  } catch (error) {
    console.error("Failed to fetch creator earnings:", error);
  }

  return (
    <PendapatanView
      initialBalance={balance}
      initialTotalEarned={totalEarned}
      initialTransactionsList={transactions}
      savedBank={savedBank}
    />
  );
}
