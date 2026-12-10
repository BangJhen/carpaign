import { AnalitikView, type AnalyticsSubmissionRow, type AnalyticsClickRow } from "@/components/views/AnalitikView";
import type { Metadata } from "next";
import { db } from "@/db/db";
import {
  campaigns as campaignsTable,
  campaignSubmissions,
  dealerProfiles,
  leadClicks,
} from "@/db/schema";
import { user } from "@/db/auth-schema";
import { auth } from "@/lib/auth";
import { desc, eq } from "drizzle-orm";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Analitik Performa Kreator Carpaign",
  description: "Rasio efisiensi, tren tayangan & klik prospek WA, distribusi platform, dan insight performa kreator.",
};

export default async function CreatorAnalitikPage() {
  let submissions: AnalyticsSubmissionRow[] = [];
  let clicks: AnalyticsClickRow[] = [];

  try {
    const session = await auth.api.getSession({ headers: await headers() });
    if (session?.user?.id) {
      const [subRows, clickRows] = await Promise.all([
        db
          .select({
            id: campaignSubmissions.id,
            campaignId: campaignSubmissions.campaignId,
            campaignTitle: campaignsTable.title,
            dealerName: dealerProfiles.dealerName,
            dealerUserName: user.name,
            platform: campaignSubmissions.platform,
            reportedViews: campaignSubmissions.reportedViews,
            compensation: campaignSubmissions.compensation,
            status: campaignSubmissions.status,
            createdAt: campaignSubmissions.createdAt,
          })
          .from(campaignSubmissions)
          .innerJoin(campaignsTable, eq(campaignSubmissions.campaignId, campaignsTable.id))
          .leftJoin(dealerProfiles, eq(campaignSubmissions.dealerId, dealerProfiles.userId))
          .leftJoin(user, eq(campaignSubmissions.dealerId, user.id))
          .where(eq(campaignSubmissions.creatorId, session.user.id))
          .orderBy(desc(campaignSubmissions.createdAt)),
        db
          .select({
            id: leadClicks.id,
            campaignId: leadClicks.campaignId,
            campaignTitle: campaignsTable.title,
            dealerName: dealerProfiles.dealerName,
            dealerUserName: user.name,
            status: leadClicks.status,
            createdAt: leadClicks.createdAt,
          })
          .from(leadClicks)
          .innerJoin(campaignsTable, eq(leadClicks.campaignId, campaignsTable.id))
          .leftJoin(dealerProfiles, eq(leadClicks.dealerId, dealerProfiles.userId))
          .leftJoin(user, eq(leadClicks.dealerId, user.id))
          .where(eq(leadClicks.creatorId, session.user.id))
          .orderBy(desc(leadClicks.createdAt)),
      ]);

      submissions = subRows.map((r) => ({
        id: r.id,
        campaignId: r.campaignId,
        campaignTitle: r.campaignTitle,
        dealerName: r.dealerName || r.dealerUserName || "Dealer CARPAIGN",
        platform: r.platform,
        reportedViews: r.reportedViews || 0,
        compensation: r.compensation || 0,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      }));

      clicks = clickRows.map((c) => ({
        id: c.id,
        campaignId: c.campaignId,
        campaignTitle: c.campaignTitle,
        dealerName: c.dealerName || c.dealerUserName || "Dealer CARPAIGN",
        status: c.status,
        createdAt: c.createdAt.toISOString(),
      }));
    }
  } catch (error) {
    console.error("Failed to query creator analytics from DB:", error);
  }

  return <AnalitikView submissions={submissions} clicks={clicks} />;
}
