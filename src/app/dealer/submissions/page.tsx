import type { Metadata } from "next";
import { SubmissionsView, type SubmissionItem } from "@/components/views/dealer/SubmissionsView";
import { db } from "@/db/db";
import { campaigns, campaignSubmissions, creatorProfiles } from "@/db/schema";
import { user } from "@/db/auth-schema";
import { auth } from "@/lib/auth";
import { desc, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Review Konten - Dealer Dashboard | Carpaign",
};

function mapCampaignTypeToBadge(type: string): SubmissionItem["type"] {
  if (type === "Videographer/Edit") return "Cinematic";
  if (type === "Clipping") return "Edit";
  return "UGC";
}

export default async function SubmissionsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !["dealership", "dealer"].includes(role ?? "")) {
    redirect("/login");
  }

  let items: SubmissionItem[] = [];

  try {
    const rows = await db
      .select({
        id: campaignSubmissions.id,
        platform: campaignSubmissions.platform,
        videoUrl: campaignSubmissions.videoUrl,
        caption: campaignSubmissions.caption,
        notes: campaignSubmissions.notes,
        reportedViews: campaignSubmissions.reportedViews,
        compensation: campaignSubmissions.compensation,
        status: campaignSubmissions.status,
        dealerFeedback: campaignSubmissions.dealerFeedback,
        createdAt: campaignSubmissions.createdAt,
        autoApproveAt: campaignSubmissions.autoApproveAt,
        campaignTitle: campaigns.title,
        campaignType: campaigns.type,
        campaignThumbnail: campaigns.thumbnail,
        creatorFullName: creatorProfiles.fullName,
        creatorUserName: user.name,
      })
      .from(campaignSubmissions)
      .innerJoin(campaigns, eq(campaignSubmissions.campaignId, campaigns.id))
      .leftJoin(creatorProfiles, eq(campaignSubmissions.creatorId, creatorProfiles.userId))
      .leftJoin(user, eq(campaignSubmissions.creatorId, user.id))
      .where(eq(campaignSubmissions.dealerId, session.user.id))
      .orderBy(desc(campaignSubmissions.createdAt))
      .limit(100);

    items = rows.map((row) => ({
      id: row.id,
      creator: row.creatorFullName || row.creatorUserName || "Kreator CARPAIGN",
      creatorRole: "Verified Creator",
      campaign: row.campaignTitle,
      type: mapCampaignTypeToBadge(row.campaignType),
      platform: row.platform,
      duration: `${row.reportedViews.toLocaleString("id-ID")} views`,
      compensation: `Rp${row.compensation.toLocaleString("id-ID")}`,
      submittedAt: `${new Date(row.createdAt).toLocaleString("id-ID", {
        timeZone: "Asia/Jakarta",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })} WIB`,
      thumbnail:
        row.campaignThumbnail ||
        "https://images.unsplash.com/photo-1541899481282-d53bffe3c35d?w=800&auto=format&fit=crop&q=80",
      videoUrl: row.videoUrl,
      status: row.status,
      note: row.dealerFeedback || row.notes || "",
      caption: row.caption || "Konten kiriman kreator untuk kampanye ini.",
      guidelinesChecklist: [
        { label: "Tautan video valid & dapat diakses publik", checked: true },
        { label: "Terhubung ke link pelacakan WhatsApp kampanye", checked: true },
        { label: "Proteksi auto-approval 3×24 jam aktif", checked: true },
      ],
    }));
  } catch (error) {
    console.error("Failed to fetch dealer submissions:", error);
  }

  return <SubmissionsView initialSubmissions={items} />;
}
