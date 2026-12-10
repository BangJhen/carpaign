import { CampaignsView } from "@/components/views/CampaignsView";
import { getCachedActiveCampaigns } from "@/lib/campaign-cache";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Eksplorasi Kampanye Carpaign",
  description: "Daftar job dan kampanye promosi mobil yang tersedia untuk kreator.",
};

export default async function CreatorCampaignsPage() {
  const allCampaigns = await getCachedActiveCampaigns();
  return <CampaignsView initialCampaigns={allCampaigns} />;
}
