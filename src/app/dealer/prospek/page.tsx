import { db } from "@/db/db";
import { campaigns, creatorProfiles, dealerProfiles, leadClicks } from "@/db/schema";
import { auth } from "@/lib/auth";
import { DealerProspekView, type ProspekClickItem } from "@/components/views/dealer/DealerProspekView";
import { and, desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function DealerLeadsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user || !["dealership", "dealer"].includes(session.user.role ?? "")) {
    redirect("/login");
  }
  const dealerId = session.user.id;
  const [profile] = await db
    .select({ phone: dealerProfiles.phone })
    .from(dealerProfiles)
    .where(eq(dealerProfiles.userId, dealerId))
    .limit(1);

  const hasWhatsApp = Boolean(
    profile?.phone &&
      /^62\d{8,13}$/.test(profile.phone.replace(/\D/g, "").replace(/^0/, "62"))
  );

  const [activeCampaigns, clicks] = await Promise.all([
    db
      .select({ id: campaigns.id, title: campaigns.title })
      .from(campaigns)
      .where(and(eq(campaigns.dealerId, dealerId), eq(campaigns.status, "active")))
      .orderBy(desc(campaigns.createdAt)),
    db
      .select({
        id: leadClicks.id,
        createdAt: leadClicks.createdAt,
        status: leadClicks.status,
        campaignTitle: campaigns.title,
        creatorName: creatorProfiles.fullName,
      })
      .from(leadClicks)
      .innerJoin(campaigns, eq(leadClicks.campaignId, campaigns.id))
      .leftJoin(creatorProfiles, eq(leadClicks.creatorId, creatorProfiles.userId))
      .where(eq(leadClicks.dealerId, dealerId))
      .orderBy(desc(leadClicks.createdAt))
      .limit(100),
  ]);

  const mappedClicks: ProspekClickItem[] = clicks.map((click) => ({
    id: click.id,
    leadCode: click.id.slice(0, 6).toUpperCase(),
    campaignTitle: click.campaignTitle,
    creatorName: click.creatorName,
    status: click.status,
    createdAtLabel: `${click.createdAt.toLocaleString("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })} WIB`,
  }));

  return (
    <DealerProspekView
      hasWhatsApp={hasWhatsApp}
      activeCampaigns={activeCampaigns}
      initialClicks={mappedClicks}
    />
  );
}
