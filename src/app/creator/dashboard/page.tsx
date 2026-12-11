import { DashboardView, type CreatorVideoItem } from "@/components/views/DashboardView";
import type { Metadata } from "next";
import { db } from "@/db/db";
import {
  campaigns as campaignsTable,
  campaignSubmissions,
  creatorWallets,
  dealerProfiles,
  leadClicks,
} from "@/db/schema";
import { user } from "@/db/auth-schema";
import { auth } from "@/lib/auth";
import { eq, desc } from "drizzle-orm";
import { headers } from "next/headers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard Kreator Carpaign",
  description: "Overview performa konten, statistik view, dan estimasi reward kreator.",
};

function mapPlatform(platform: string): "tiktok" | "instagram" | "youtube" {
  const lower = platform.toLowerCase();
  if (lower.includes("instagram")) return "instagram";
  if (lower.includes("youtube")) return "youtube";
  return "tiktok";
}

function mapSubmissionStatus(status: string): {
  status: "active" | "pending" | "rejected";
  label: string;
} {
  if (status === "approved") return { status: "active", label: "Disetujui" };
  if (status === "revision" || status === "rejected") {
    return { status: "rejected", label: status === "revision" ? "Perlu Revisi" : "Ditolak" };
  }
  return { status: "pending", label: "Menunggu Review" };
}

export default async function CreatorDashboardPage() {
  let mappedCampaigns: any[] = [];
  let mappedSubmissions: CreatorVideoItem[] | undefined = undefined;
  let walletStats = {
    availableBalance: 0,
    totalEarnings: 0,
    totalVideos: 0,
    totalViews: 0,
    approvedCount: 0,
    pendingCount: 0,
    revisionCount: 0,
    totalClicks: 0,
    contactedLeads: 0,
    testDriveLeads: 0,
    soldLeads: 0,
    topClickedCampaigns: [] as {
      campaignId: string;
      title: string;
      dealerName: string;
      clicks: number;
      sold: number;
    }[],
  };

  try {
    const [dbRows, session] = await Promise.all([
      db
        .select({
          id: campaignsTable.id,
          title: campaignsTable.title,
          type: campaignsTable.type,
          budget: campaignsTable.budget,
          status: campaignsTable.status,
          views: campaignsTable.views,
          deadline: campaignsTable.deadline,
          applicantsCount: campaignsTable.applicantsCount,
          promotionalFocus: campaignsTable.promotionalFocus,
          thumbnail: campaignsTable.thumbnail,
          details: campaignsTable.details,
          dealerName: dealerProfiles.dealerName,
          userDealerName: user.name,
          coverImage: dealerProfiles.coverImage,
        })
        .from(campaignsTable)
        .leftJoin(dealerProfiles, eq(campaignsTable.dealerId, dealerProfiles.userId))
        .leftJoin(user, eq(campaignsTable.dealerId, user.id))
        .where(eq(campaignsTable.status, "active"))
        .orderBy(desc(campaignsTable.createdAt))
        .limit(6),
      auth.api.getSession({ headers: await headers() }),
    ]);

    mappedCampaigns = dbRows.map((row) => ({
      id: row.id,
      title: row.title,
      category: row.type,
      brand: row.dealerName || row.userDealerName || "Dealer Rekanan",
      reward: `Rp${row.budget.toLocaleString("id-ID")}`,
      image:
        row.thumbnail ||
        (row.details as any)?.thumbnail ||
        row.coverImage ||
        "https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&q=80&w=600",
      type: row.type,
      views: Number(row.views || 0).toLocaleString("id-ID"),
      socials: ["tiktok", "instagram"],
      categoryTag: "OTOMOTIF",
    }));

    if (session?.user?.id) {
      const [subRows, walletRows, clickRows] = await Promise.all([
        db
          .select({
            id: campaignSubmissions.id,
            campaignId: campaignSubmissions.campaignId,
            platform: campaignSubmissions.platform,
            videoUrl: campaignSubmissions.videoUrl,
            caption: campaignSubmissions.caption,
            reportedViews: campaignSubmissions.reportedViews,
            compensation: campaignSubmissions.compensation,
            status: campaignSubmissions.status,
            dealerFeedback: campaignSubmissions.dealerFeedback,
            createdAt: campaignSubmissions.createdAt,
            campaignTitle: campaignsTable.title,
            dealerName: dealerProfiles.dealerName,
            dealerUserName: user.name,
          })
          .from(campaignSubmissions)
          .innerJoin(campaignsTable, eq(campaignSubmissions.campaignId, campaignsTable.id))
          .leftJoin(dealerProfiles, eq(campaignSubmissions.dealerId, dealerProfiles.userId))
          .leftJoin(user, eq(campaignSubmissions.dealerId, user.id))
          .where(eq(campaignSubmissions.creatorId, session.user.id))
          .orderBy(desc(campaignSubmissions.createdAt))
          .limit(50),
        db
          .select()
          .from(creatorWallets)
          .where(eq(creatorWallets.creatorId, session.user.id))
          .limit(1),
        db
          .select({
            id: leadClicks.id,
            campaignId: leadClicks.campaignId,
            status: leadClicks.status,
            campaignTitle: campaignsTable.title,
            dealerName: dealerProfiles.dealerName,
            dealerUserName: user.name,
          })
          .from(leadClicks)
          .innerJoin(campaignsTable, eq(leadClicks.campaignId, campaignsTable.id))
          .leftJoin(dealerProfiles, eq(leadClicks.dealerId, dealerProfiles.userId))
          .leftJoin(user, eq(leadClicks.dealerId, user.id))
          .where(eq(leadClicks.creatorId, session.user.id)),
      ]);

      mappedSubmissions = subRows.map((row) => {
        const mappedStatus = mapSubmissionStatus(row.status);
        const isApproved = row.status === "approved";
        const isPending = row.status === "pending";
        return {
          id: row.id,
          title: row.caption || row.campaignTitle,
          campaignName: row.dealerName || row.dealerUserName || "Dealer CARPAIGN",
          campaignId: row.campaignId,
          platform: mapPlatform(row.platform),
          views: row.reportedViews.toLocaleString("id-ID"),
          rawViews: row.reportedViews,
          earnings: isApproved
            ? `Rp${row.compensation.toLocaleString("id-ID")}`
            : isPending
            ? "Dalam Review"
            : "Rp0",
          rawEarnings: isApproved ? row.compensation : 0,
          date: new Date(row.createdAt).toLocaleDateString("id-ID", {
            timeZone: "Asia/Jakarta",
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
          status: mappedStatus.status,
          statusLabel: mappedStatus.label,
          rejectReason: row.dealerFeedback || undefined,
          url: row.videoUrl,
        };
      });

      const totalViewsSum = subRows.reduce((acc, r) => acc + (r.reportedViews || 0), 0);
      const approvedCount = subRows.filter((r) => r.status === "approved").length;
      const pendingCount = subRows.filter((r) => r.status === "pending").length;
      const revisionCount = subRows.filter((r) => r.status === "revision" || r.status === "rejected").length;

      const campaignClickMap = new Map<
        string,
        { campaignId: string; title: string; dealerName: string; clicks: number; sold: number }
      >();
      let contactedLeads = 0;
      let testDriveLeads = 0;
      let soldLeads = 0;

      for (const click of clickRows) {
        if (click.status === "dihubungi") contactedLeads += 1;
        if (click.status === "test_drive") testDriveLeads += 1;
        if (click.status === "terjual") soldLeads += 1;

        const existing = campaignClickMap.get(click.campaignId);
        if (existing) {
          existing.clicks += 1;
          if (click.status === "terjual") existing.sold += 1;
        } else {
          campaignClickMap.set(click.campaignId, {
            campaignId: click.campaignId,
            title: click.campaignTitle,
            dealerName: click.dealerName || click.dealerUserName || "Dealer CARPAIGN",
            clicks: 1,
            sold: click.status === "terjual" ? 1 : 0,
          });
        }
      }

      const topClickedCampaigns = Array.from(campaignClickMap.values())
        .sort((a, b) => b.clicks - a.clicks)
        .slice(0, 4);

      walletStats = {
        availableBalance: walletRows[0]?.available ?? 0,
        totalEarnings: walletRows[0]?.totalEarned ?? 0,
        totalVideos: subRows.length,
        totalViews: totalViewsSum,
        approvedCount,
        pendingCount,
        revisionCount,
        totalClicks: clickRows.length,
        contactedLeads,
        testDriveLeads,
        soldLeads,
        topClickedCampaigns,
      };
    }
  } catch (error) {
    console.error("Failed to query creator dashboard from DB:", error);
  }

  return (
    <DashboardView
      initialCampaigns={mappedCampaigns}
      initialSubmissions={mappedSubmissions}
      userStats={walletStats}
    />
  );
}
