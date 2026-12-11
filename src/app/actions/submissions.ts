"use server";

import { db } from "@/db/db";
import {
  campaigns,
  campaignSubmissions,
  creatorTransactions,
  creatorWallets,
  type SubmissionPlatform,
  type SubmissionStatus,
} from "@/db/schema";
import { auth } from "@/lib/auth";
import { and, eq, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath, revalidateTag } from "next/cache";

export type SubmitContentInput = {
  campaignId: string;
  platform: SubmissionPlatform;
  videoUrl: string;
  reportedViews?: number;
  caption?: string;
  notes?: string;
};

function computeCreatorCompensation(
  campaign: {
    budget: number;
    type: string;
    details: unknown;
  },
  reportedViews: number
): number {
  const details = (campaign.details ?? {}) as Record<string, unknown>;

  if (campaign.type === "Clipping") {
    const cpm = Number(details.cpm ?? details.ratePer1k ?? 0);
    const effectiveCpm = Number.isFinite(cpm) && cpm > 0 ? cpm : 15_000;
    const maxViews = Number(details.maxViewsPerClipper ?? 0);
    const billableViews =
      Number.isFinite(maxViews) && maxViews > 0
        ? Math.min(reportedViews, maxViews)
        : reportedViews;
    const calculated = Math.floor((billableViews / 1000) * effectiveCpm);
    return Math.min(Math.max(0, calculated), campaign.budget);
  }

  const feePerCreator = Number(details.feePerCreator ?? details.fee ?? details.reward ?? 0);
  if (Number.isFinite(feePerCreator) && feePerCreator >= 50_000) {
    return Math.min(Math.round(feePerCreator), campaign.budget);
  }
  return campaign.budget;
}

export async function submitCampaignContent(input: SubmitContentInput) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) {
    throw new Error("Silakan login terlebih dahulu.");
  }

  const role = (session.user as { role?: string }).role;
  if (role === "dealership" || role === "dealer") {
    throw new Error("Hanya akun kreator yang dapat mengirimkan konten.");
  }

  const trimmedUrl = input.videoUrl?.trim();
  if (!trimmedUrl || !/^https?:\/\/.+/i.test(trimmedUrl)) {
    throw new Error("Masukkan tautan video yang valid (diawali https://).");
  }

  const allowedPlatforms: SubmissionPlatform[] = [
    "TikTok",
    "Instagram Reels",
    "YouTube Shorts",
  ];
  const platform: SubmissionPlatform = allowedPlatforms.includes(input.platform)
    ? input.platform
    : "TikTok";

  const creatorId = session.user.id;
  const reportedViews = Math.max(0, Math.round(Number(input.reportedViews || 0))) || 0;

  const submissionId = await db.transaction(async (tx) => {
    const [campaign] = await tx
      .select()
      .from(campaigns)
      .where(and(eq(campaigns.id, input.campaignId), eq(campaigns.status, "active")))
      .limit(1);

    if (!campaign) {
      throw new Error("Kampanye tidak ditemukan atau belum aktif.");
    }

    const compensation = computeCreatorCompensation(campaign, reportedViews);
    const autoApproveAt = new Date(Date.now() + 72 * 60 * 60 * 1000); // 3x24 jam
    const id = crypto.randomUUID();

    await tx.insert(campaignSubmissions).values({
      id,
      campaignId: campaign.id,
      dealerId: campaign.dealerId,
      creatorId,
      platform,
      videoUrl: trimmedUrl,
      caption: input.caption?.trim() || null,
      notes: input.notes?.trim() || null,
      reportedViews,
      compensation,
      status: "pending",
      autoApproveAt,
    });

    await tx
      .update(campaigns)
      .set({ applicantsCount: sql`${campaigns.applicantsCount} + 1` })
      .where(eq(campaigns.id, campaign.id));

    return id;
  });

  revalidatePath("/dealer/submissions");
  revalidatePath("/dealer/dashboard");
  revalidatePath("/creator/campaigns");
  revalidatePath(`/creator/campaigns/${input.campaignId}`);
  revalidatePath("/creator/dashboard");
  revalidateTag("campaigns", "max");

  return { success: true, submissionId };
}

export async function reviewSubmission(input: {
  submissionId: string;
  decision: Exclude<SubmissionStatus, "pending">;
  feedback?: string;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !["dealer", "dealership"].includes(role ?? "")) {
    throw new Error("Akses dealer diperlukan.");
  }

  const dealerId = session.user.id;
  const feedback = input.feedback?.trim() || null;

  await db.transaction(async (tx) => {
    const [sub] = await tx
      .select()
      .from(campaignSubmissions)
      .where(
        and(
          eq(campaignSubmissions.id, input.submissionId),
          eq(campaignSubmissions.dealerId, dealerId)
        )
      )
      .for("update");

    if (!sub) {
      throw new Error("Kiriman konten tidak ditemukan.");
    }
    if (sub.status === "approved") {
      throw new Error("Konten ini sudah disetujui dan honor sudah dirilis ke kreator.");
    }

    const [campaign] = await tx
      .select({ title: campaigns.title, type: campaigns.type, views: campaigns.views })
      .from(campaigns)
      .where(eq(campaigns.id, sub.campaignId))
      .limit(1);

    await tx
      .update(campaignSubmissions)
      .set({
        status: input.decision,
        dealerFeedback: feedback,
        reviewedAt: new Date(),
      })
      .where(eq(campaignSubmissions.id, sub.id));

    if (input.decision === "approved") {
      if (sub.reportedViews > 0) {
        const currentViews = Number(String(campaign?.views || "0").replace(/\D/g, "")) || 0;
        await tx
          .update(campaigns)
          .set({ views: String(currentViews + sub.reportedViews) })
          .where(eq(campaigns.id, sub.campaignId));
      }
      await tx
        .insert(creatorWallets)
        .values({ creatorId: sub.creatorId, available: 0, totalEarned: 0 })
        .onConflictDoNothing();

      const [wallet] = await tx
        .select()
        .from(creatorWallets)
        .where(eq(creatorWallets.creatorId, sub.creatorId))
        .for("update");

      if (!wallet) throw new Error("Dompet kreator tidak ditemukan.");

      await tx
        .update(creatorWallets)
        .set({
          available: wallet.available + sub.compensation,
          totalEarned: wallet.totalEarned + sub.compensation,
          updatedAt: new Date(),
        })
        .where(eq(creatorWallets.creatorId, sub.creatorId));

      await tx.insert(creatorTransactions).values({
        creatorId: sub.creatorId,
        submissionId: sub.id,
        campaignId: sub.campaignId,
        kind: "earning",
        title: campaign?.title || "Honor Kampanye CARPAIGN",
        subtitle: `${campaign?.type || "Konten"} · ${sub.platform}`,
        amount: sub.compensation,
        fee: 0,
        netAmount: sub.compensation,
        status: "completed",
      });
    }
  });

  revalidatePath("/dealer/submissions");
  revalidatePath("/dealer/dashboard");
  revalidatePath("/creator/pendapatan");
  revalidatePath("/creator/dashboard");

  return { success: true };
}
