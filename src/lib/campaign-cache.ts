import { unstable_cache } from "next/cache";
import { db } from "@/db/db";
import { campaigns as campaignsTable, dealerProfiles } from "@/db/schema";
import { user } from "@/db/auth-schema";
import { desc, eq } from "drizzle-orm";
import { mapDbRowToCampaign, type Campaign } from "@/lib/campaigns-data";

export const getCachedActiveCampaigns = unstable_cache(
  async (): Promise<Campaign[]> => {
    try {
      const dbRows = await db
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
        .orderBy(desc(campaignsTable.createdAt));

      return dbRows.map((row, index) => mapDbRowToCampaign(row, index));
    } catch (error) {
      console.error("Failed to query campaigns from DB:", error);
      return [];
    }
  },
  ["active-campaigns-list"],
  { revalidate: 60, tags: ["campaigns"] }
);

export async function getCachedCampaignById(id: string): Promise<Campaign | null> {
  return unstable_cache(
    async () => {
      try {
        const dbRows = await db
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
          .where(eq(campaignsTable.id, id))
          .limit(1);

        if (dbRows.length === 0) return null;
        return mapDbRowToCampaign(dbRows[0]);
      } catch (error) {
        console.error("Failed to query campaign by ID from DB:", error);
        return null;
      }
    },
    [`campaign-detail-${id}`],
    { revalidate: 120, tags: ["campaigns", `campaign-${id}`] }
  )();
}
