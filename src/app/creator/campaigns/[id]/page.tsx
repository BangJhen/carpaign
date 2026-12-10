import { JobDetailView } from "@/components/views/JobDetailView";
import { getCachedCampaignById } from "@/lib/campaign-cache";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

export const revalidate = 120;

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const campaign = await getCachedCampaignById(id);
  if (!campaign) {
    return { title: "Kampanye Tidak Ditemukan" };
  }
  return {
    title: `${campaign.vehicle} (${campaign.brand}) Detail Kampanye Carpaign`,
    description: `Arahan pengerjaan konten dan reward untuk kampanye unit ${campaign.vehicle}.`,
  };
}

export default async function CreatorJobDetailPage({ params }: Props) {
  const { id } = await params;
  const campaign = await getCachedCampaignById(id);
  if (!campaign) notFound();

  return <JobDetailView campaign={campaign} />;
}
