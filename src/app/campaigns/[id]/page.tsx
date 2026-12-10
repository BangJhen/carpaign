import { redirect } from "next/navigation";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function CampaignDetailRedirectPage({ params }: Props) {
  const { id } = await params;
  redirect(`/creator/campaigns/${id}`);
}
