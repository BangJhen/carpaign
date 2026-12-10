import type { Metadata } from "next";
import { DealerDashboardView } from "@/components/views/dealer/DealerDashboardView";
import { db } from "@/db/db";
import { campaigns, campaignSubmissions, creatorProfiles, leadClicks, vehicles } from "@/db/schema";
import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, count, desc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard Dealer | CARPAIGN" };

export default async function DealerDashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !["dealership", "dealer"].includes(role ?? "")) {
    redirect("/login");
  }

  const dealerId = session.user.id;
  const [campaignRows, vehicleCount, clickRows, pendingSubCount] = await Promise.all([
    db
      .select({
        id: campaigns.id,
        title: campaigns.title,
        type: campaigns.type,
        budget: campaigns.budget,
        views: campaigns.views,
        status: campaigns.status,
        applicants: campaigns.applicantsCount,
      })
      .from(campaigns)
      .where(eq(campaigns.dealerId, dealerId))
      .orderBy(desc(campaigns.createdAt)),
    db.select({ total: count() }).from(vehicles).where(eq(vehicles.dealerId, dealerId)),
    db
      .select({
        id: leadClicks.id,
        campaignId: leadClicks.campaignId,
        status: leadClicks.status,
        campaignTitle: campaigns.title,
        campaignType: campaigns.type,
        creatorName: creatorProfiles.fullName,
      })
      .from(leadClicks)
      .innerJoin(campaigns, eq(leadClicks.campaignId, campaigns.id))
      .leftJoin(creatorProfiles, eq(leadClicks.creatorId, creatorProfiles.userId))
      .where(eq(leadClicks.dealerId, dealerId))
      .orderBy(desc(leadClicks.createdAt))
      .limit(500),
    db
      .select({ total: count() })
      .from(campaignSubmissions)
      .where(and(eq(campaignSubmissions.dealerId, dealerId), eq(campaignSubmissions.status, "pending"))),
  ]);

  const totalClicks = clickRows.length;
  const contactedClicks = clickRows.filter((c) => c.status === "dihubungi").length;
  const testDriveClicks = clickRows.filter((c) => c.status === "test_drive").length;
  const soldClicks = clickRows.filter((c) => c.status === "terjual").length;

  // Format breakdown & top campaign/creator insights
  const formatMap: Record<string, { label: string; campaigns: number; clicks: number }> = {
    "UGC/Review": { label: "UGC & Review", campaigns: 0, clicks: 0 },
    Clipping: { label: "Clip & Publish", campaigns: 0, clicks: 0 },
    "Videographer/Edit": { label: "Shoot & Edit", campaigns: 0, clicks: 0 },
  };
  let totalBudget = 0;
  let totalViews = 0;
  for (const c of campaignRows) {
    if (c.status === "active" || c.status === "completed") {
      totalBudget += Math.round(c.budget * 1.1);
    }
    const parsedViews = Number(String(c.views || "0").replace(/\D/g, "")) || 0;
    totalViews += parsedViews;
    if (formatMap[c.type]) formatMap[c.type].campaigns += 1;
  }

  const campaignClickCounts = new Map<string, { title: string; count: number }>();
  const creatorClickCounts = new Map<string, number>();

  for (const clk of clickRows) {
    if (formatMap[clk.campaignType]) formatMap[clk.campaignType].clicks += 1;
    const prevCamp = campaignClickCounts.get(clk.campaignId) ?? { title: clk.campaignTitle, count: 0 };
    campaignClickCounts.set(clk.campaignId, { title: clk.campaignTitle, count: prevCamp.count + 1 });
    if (clk.creatorName) {
      creatorClickCounts.set(clk.creatorName, (creatorClickCounts.get(clk.creatorName) ?? 0) + 1);
    }
  }

  const topCampaign = [...campaignClickCounts.values()].sort((a, b) => b.count - a.count)[0] ?? null;
  const topCreatorEntry = [...creatorClickCounts.entries()].sort((a, b) => b[1] - a[1])[0] ?? null;
  const avgCpl = totalClicks > 0 && totalBudget > 0 ? Math.round(totalBudget / totalClicks) : null;
  const cpv = totalViews > 0 && totalBudget > 0 ? Math.round(totalBudget / totalViews) : null;
  const estRevenue = soldClicks * 150_000_000;
  const roas = totalBudget > 0 && soldClicks > 0 ? Number((estRevenue / totalBudget).toFixed(1)) : null;
  const closingRate = totalClicks > 0 ? Number(((soldClicks / totalClicks) * 100).toFixed(1)) : 0;

  return (
    <DealerDashboardView
      dealerName={session.user.name?.split(" ")[0] || "Dealer"}
      campaigns={campaignRows.slice(0, 5).map((c) => ({
        ...c,
        clicks: campaignClickCounts.get(c.id)?.count ?? 0,
      }))}
      totalCampaigns={campaignRows.length}
      activeCampaigns={campaignRows.filter((row) => row.status === "active").length}
      draftCampaigns={campaignRows.filter((row) => row.status === "draft").length}
      totalVehicles={vehicleCount[0]?.total ?? 0}
      pendingSubmissions={pendingSubCount[0]?.total ?? 0}
      engagement={{
        totalClicks,
        contactedClicks,
        testDriveClicks,
        soldClicks,
        totalBudget,
        totalViews,
        avgCpl,
        cpv,
        roas,
        closingRate,
        topCampaign,
        topCreator: topCreatorEntry ? { name: topCreatorEntry[0], clicks: topCreatorEntry[1] } : null,
        formatStats: Object.values(formatMap),
      }}
    />
  );
}
