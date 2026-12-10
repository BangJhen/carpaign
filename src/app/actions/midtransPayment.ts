"use server";

import { db } from "@/db/db";
import { campaignPayments, campaigns } from "@/db/schema";
import { auth } from "@/lib/auth";
import { campaignTotalWithFee } from "@/lib/demo-finance";
import { createSnapTransaction, midtransConfigured } from "@/lib/midtrans";
import { and, desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";

export async function simulateMidtransFallbackPayment(
  campaignId: string,
  paymentChannel: "bca_va" | "qris" | "mandiri_va" = "qris"
) {
  const session = await auth.api.getSession({ headers: await headers() });
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !["dealer", "dealership"].includes(role ?? "")) {
    throw new Error("Akses dealer diperlukan.");
  }

  const dealerId = session.user.id;
  const result = await db.transaction(async (tx) => {
    const [campaign] = await tx
      .select()
      .from(campaigns)
      .where(and(eq(campaigns.id, campaignId), eq(campaigns.dealerId, dealerId)))
      .for("update");

    if (!campaign) throw new Error("Kampanye tidak ditemukan.");
    if (campaign.status !== "draft") {
      throw new Error("Hanya kampanye berstatus draf yang dapat dibayar.");
    }

    const platformFee = Math.round(campaign.budget * 0.1);
    const gatewayFee = Math.round(campaign.budget * 0.0128);
    const totalAmount = campaign.budget + platformFee + gatewayFee;
    const orderId = `midtrans-sim-${paymentChannel}-${crypto.randomUUID().slice(0, 8)}`;

    await tx.insert(campaignPayments).values({
      orderId,
      campaignId,
      dealerId,
      amount: totalAmount,
      status: "settlement",
      paidAt: new Date(),
    });

    await tx
      .update(campaigns)
      .set({ status: "active" })
      .where(eq(campaigns.id, campaignId));

    return { orderId, totalAmount, platformFee, gatewayFee };
  });

  revalidatePath("/dealer/campaigns");
  revalidatePath("/dealer/dashboard");
  revalidatePath("/dealer/billing");
  revalidatePath("/campaigns");
  revalidatePath("/creator/campaigns");
  revalidateTag("campaigns", "max");

  return { success: true, ...result };
}

export async function startMidtransPayment(campaignId: string) {
  const session = await auth.api.getSession({ headers: await headers() });
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !["dealer", "dealership"].includes(role ?? "")) throw new Error("Akses ditolak.");
  if (!midtransConfigured()) throw new Error("Pembayaran Midtrans belum dikonfigurasi.");

  const dealerId = session.user.id;
  const prepared = await db.transaction(async (tx) => {
    const [campaign] = await tx.select().from(campaigns)
      .where(and(eq(campaigns.id, campaignId), eq(campaigns.dealerId, dealerId))).for("update");
    if (!campaign || campaign.status !== "draft") throw new Error("Kampanye draf tidak ditemukan.");

    const [latest] = await tx.select().from(campaignPayments)
      .where(eq(campaignPayments.campaignId, campaignId))
      .orderBy(desc(campaignPayments.createdAt)).limit(1);
    if (latest?.status === "pending" && latest.redirectUrl) return { redirectUrl: latest.redirectUrl };
    if (latest && ["initiating", "pending", "settlement", "capture"].includes(latest.status)) {
      throw new Error("Pembayaran sebelumnya masih diproses. Muat ulang halaman sebentar lagi.");
    }

    const orderId = `carpaign-${crypto.randomUUID()}`;
    const amount = campaignTotalWithFee(campaign.budget);
    await tx.insert(campaignPayments).values({ orderId, campaignId, dealerId, amount });
    return { orderId, amount, title: campaign.title };
  });

  if ("redirectUrl" in prepared) return { redirectUrl: prepared.redirectUrl as string };
  try {
    const redirectUrl = await createSnapTransaction(prepared.orderId, prepared.amount, prepared.title);
    await db.update(campaignPayments).set({ redirectUrl, status: "pending", updatedAt: new Date() })
      .where(and(eq(campaignPayments.orderId, prepared.orderId), eq(campaignPayments.status, "initiating")));
    return { redirectUrl };
  } catch (error) {
    await db.update(campaignPayments).set({ status: "failed", updatedAt: new Date() })
      .where(and(eq(campaignPayments.orderId, prepared.orderId), eq(campaignPayments.status, "initiating")));
    throw error;
  }
}
