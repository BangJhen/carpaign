import Link from "next/link";
import {
  Car,
  Megaphone,
  MessageCircle,
  TrendingUp,
  Plus,
  Sparkles,
  ArrowUpRight,
  CheckCircle2,
  FileVideo,
  BarChart3,
} from "lucide-react";

type CampaignRow = {
  id: string;
  title: string;
  type: string;
  status: string;
  applicants: number;
  clicks: number;
};

type EngagementData = {
  totalClicks: number;
  contactedClicks: number;
  testDriveClicks: number;
  soldClicks: number;
  totalBudget: number;
  totalViews: number;
  avgCpl: number | null;
  cpv: number | null;
  roas: number | null;
  closingRate: number;
  topCampaign: { title: string; count: number } | null;
  topCreator: { name: string; clicks: number } | null;
  formatStats: { label: string; campaigns: number; clicks: number }[];
};

export function DealerDashboardView({
  dealerName,
  campaigns,
  totalCampaigns,
  activeCampaigns,
  draftCampaigns,
  totalVehicles,
  pendingSubmissions,
  engagement,
}: {
  dealerName: string;
  campaigns: CampaignRow[];
  totalCampaigns: number;
  activeCampaigns: number;
  draftCampaigns: number;
  totalVehicles: number;
  pendingSubmissions: number;
  engagement: EngagementData;
}) {
  const conversionRate =
    engagement.totalClicks > 0
      ? Math.round(((engagement.testDriveClicks + engagement.soldClicks) / engagement.totalClicks) * 100)
      : 0;

  const metrics = [
    {
      label: "Unit Terdaftar",
      value: totalVehicles,
      sub: "Stok inventaris aktif",
      href: "/dealer/inventory",
      icon: Car,
      accent: "text-sky-400 bg-sky-500/10 border-sky-500/20",
    },
    {
      label: "Kampanye Aktif",
      value: activeCampaigns,
      sub: `${draftCampaigns} draf menunggu bayar`,
      href: "/dealer/campaigns",
      icon: Megaphone,
      accent: "text-primary bg-primary/10 border-primary/25",
    },
    {
      label: "Prospek WhatsApp",
      value: engagement.totalClicks,
      sub: engagement.avgCpl ? `Est. CPL Rp ${engagement.avgCpl.toLocaleString("id-ID")}` : "Klik terhubung ke WA",
      href: "/dealer/prospek",
      icon: MessageCircle,
      accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    },
    {
      label: "Review Konten",
      value: pendingSubmissions,
      sub: "Menunggu persetujuan",
      href: "/dealer/submissions",
      icon: FileVideo,
      accent: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    },
  ];

  const funnelStages = [
    { label: "Klik Masuk WhatsApp", count: engagement.totalClicks, color: "bg-sky-400" },
    { label: "Simulasi Kredit", count: engagement.contactedClicks, color: "bg-amber-400" },
    { label: "Jadwal Test Drive", count: engagement.testDriveClicks, color: "bg-[#D4AF37]" },
    { label: "Unit Terjual (Closing)", count: engagement.soldClicks, color: "bg-emerald-400" },
  ];

  const maxFunnel = Math.max(1, engagement.totalClicks);

  return (
    <div className="mx-auto max-w-6xl space-y-7 pb-20 text-white">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/5 pb-6">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary mb-1">
            Showroom Command Center
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Selamat datang, <span className="text-primary">{dealerName}</span>
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-white/50">
            Pantau performa kampanye, analisis engagement kreator, dan konversi penjualan showroom secara real-time.
          </p>
        </div>
        <Link
          href="/dealer/campaigns/create"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-black hover:bg-primary/90 transition-colors shrink-0"
        >
          <Plus className="size-4" />
          <span>Buat Kampanye</span>
        </Link>
      </header>

      {/* KPI Cards */}
      <section aria-label="Ringkasan aktivitas" className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {metrics.map((m) => (
          <Link
            key={m.label}
            href={m.href}
            className="group rounded-2xl border border-white/10 bg-[#111316] p-4 sm:p-5 hover:border-primary/40 transition-all flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-white/55">{m.label}</span>
              <span className={`size-8 rounded-xl border flex items-center justify-center ${m.accent}`}>
                <m.icon className="size-4" />
              </span>
            </div>
            <div>
              <p className="text-2xl sm:text-3xl font-extrabold tabular-nums text-white group-hover:text-primary transition-colors">
                {m.value}
              </p>
              <p className="text-[11px] text-white/40 mt-1 truncate">{m.sub}</p>
            </div>
          </Link>
        ))}
      </section>

      {/* Marketing Attribution Metrics (ROAS, CPL, CPV, Closing Rate) */}
      <section aria-label="Metrik Pemasaran Terukur" className="rounded-2xl border border-primary/25 bg-gradient-to-br from-[#15171C] to-[#101215] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary">
              Metrik Efisiensi Pemasaran (Closed-Loop)
            </p>
            <h2 className="text-sm font-semibold text-white/85 mt-0.5">
              Indikator ROAS, CPL, CPV, &amp; tingkat konversi dari total belanja Rp {engagement.totalBudget.toLocaleString("id-ID")}
            </h2>
          </div>
          <span className="text-[11px] text-white/45">
            *Est. unit terjual rata-rata Rp 150 Jt
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-white/10 bg-black/30 p-3.5">
            <p className="text-[11px] text-white/50">Est. ROAS</p>
            <p className="mt-1 text-xl font-extrabold text-primary tabular-nums">
              {engagement.roas !== null ? `${engagement.roas}×` : "Menunggu Closing"}
            </p>
            <p className="text-[10px] text-white/40 mt-0.5">Return on Ad Spend</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/30 p-3.5">
            <p className="text-[11px] text-white/50">CPL (Cost / Lead)</p>
            <p className="mt-1 text-xl font-extrabold text-white tabular-nums">
              {engagement.avgCpl !== null ? `Rp ${engagement.avgCpl.toLocaleString("id-ID")}` : "-"}
            </p>
            <p className="text-[10px] text-white/40 mt-0.5">Biaya per prospek WA</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/30 p-3.5">
            <p className="text-[11px] text-white/50">CPV (Cost / View)</p>
            <p className="mt-1 text-xl font-extrabold text-white tabular-nums">
              {engagement.cpv !== null ? `Rp ${engagement.cpv.toLocaleString("id-ID")}` : "Rp 0 / Sync"}
            </p>
            <p className="text-[10px] text-white/40 mt-0.5">
              {engagement.totalViews.toLocaleString("id-ID")} total tayangan
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/30 p-3.5">
            <p className="text-[11px] text-white/50">Closing Rate</p>
            <p className="mt-1 text-xl font-extrabold text-emerald-400 tabular-nums">
              {engagement.closingRate}%
            </p>
            <p className="text-[10px] text-white/40 mt-0.5">
              {engagement.soldClicks} dari {engagement.totalClicks} prospek terjual
            </p>
          </div>
        </div>
      </section>

      {/* Engagement & Market Insight Section */}
      <section className="grid gap-5 lg:grid-cols-2">
        {/* Conversion Funnel */}
        <div className="rounded-2xl border border-white/10 bg-[#111316] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="size-8 rounded-lg bg-primary/10 border border-primary/25 flex items-center justify-center text-primary">
                <TrendingUp className="size-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-white">Analisis Engagement & Corong Konversi</h2>
                <p className="text-[11px] text-white/45">Dari klik video kreator hingga penjualan riil</p>
              </div>
            </div>
            <span className="rounded-full bg-primary/10 border border-primary/25 px-2.5 py-1 text-[11px] font-bold text-primary">
              {conversionRate}% Interest Rate
            </span>
          </div>

          <div className="space-y-3.5">
            {funnelStages.map((stage) => {
              const pct = Math.round((stage.count / maxFunnel) * 100);
              return (
                <div key={stage.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-white/75 font-medium">{stage.label}</span>
                    <span className="font-bold text-white tabular-nums">{stage.count}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${stage.color} transition-all`}
                      style={{ width: `${stage.count > 0 ? Math.max(6, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Market & Format Insights */}
        <div className="rounded-2xl border border-white/10 bg-[#111316] p-5 sm:p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-lg bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400">
              <BarChart3 className="size-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Insight Pasar & Performa Format</h2>
              <p className="text-[11px] text-white/45">Bantu showroom menentukan format kampanye paling efektif</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {engagement.formatStats.map((f) => (
              <div
                key={f.label}
                className="rounded-xl border border-white/[0.08] bg-[#16181C] p-3 space-y-1"
              >
                <p className="text-[10px] font-semibold text-white/50 truncate">{f.label}</p>
                <p className="text-lg font-extrabold text-white tabular-nums">{f.clicks} <span className="text-[10px] font-normal text-white/45">klik</span></p>
                <p className="text-[10px] text-white/40">{f.campaigns} kampanye</p>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="rounded-xl border border-white/[0.08] bg-[#16181C] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="text-white/55 flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-primary" /> Kampanye Teratas
              </span>
              <span className="font-semibold text-white truncate">
                {engagement.topCampaign ? `${engagement.topCampaign.title} (${engagement.topCampaign.count} klik)` : "Belum ada klik tercatat"}
              </span>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#16181C] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="text-white/55 flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-emerald-400" /> Kreator Paling Produktif
              </span>
              <span className="font-semibold text-primary truncate">
                {engagement.topCreator ? `${engagement.topCreator.name} (${engagement.topCreator.clicks} prospek)` : "Menunggu rujukan kreator"}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Row: Campaigns + Quick Actions */}
      <div className="grid gap-5 lg:grid-cols-[1.5fr_0.9fr]">
        <section className="rounded-2xl border border-white/10 bg-[#111316] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-white">Kampanye Terbaru</h2>
            <Link href="/dealer/campaigns" className="text-xs font-semibold text-primary hover:underline flex items-center gap-1">
              <span>Lihat semua ({totalCampaigns})</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          {campaigns.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 py-8 text-center text-xs text-white/45">
              Belum ada kampanye. Mulai dengan memilih unit dari inventaris.
            </div>
          ) : (
            <div className="space-y-2.5">
              {campaigns.map((c) => (
                <Link
                  key={c.id}
                  href="/dealer/campaigns"
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#16181C] px-4 py-3 hover:border-primary/35 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{c.title}</p>
                    <p className="text-[11px] text-white/45 mt-0.5">
                      {c.applicants} submisi · {c.clicks} klik WhatsApp
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                      c.status === "active"
                        ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                        : c.status === "draft"
                        ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
                        : "bg-white/5 border-white/10 text-white/50"
                    }`}
                  >
                    {c.status === "draft" ? "Draf" : c.status === "active" ? "Aktif" : c.status === "cancelled" ? "Dibatalkan" : "Selesai"}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        <aside className="rounded-2xl border border-white/10 bg-[#111316] p-5 space-y-4">
          <h2 className="text-sm font-bold text-white">Aksi Cepat Operasional</h2>
          <p className="text-xs leading-relaxed text-white/50">
            Kelola stok kendaraan mengendap &gt;30 hari, tinjau konten kreator, dan pantau prospek WhatsApp dalam satu alur.
          </p>
          <div className="space-y-2">
            {[
              { label: "Kelola Inventaris Unit", href: "/dealer/inventory", desc: "Cek usia stok & aging alert" },
              { label: "Review Konten Kreator", href: "/dealer/submissions", desc: `${pendingSubmissions} kiriman menunggu` },
              { label: "Buka Mini CRM Prospek", href: "/dealer/prospek", desc: `${engagement.totalClicks} klik WhatsApp tercatat` },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#16181C] px-3.5 py-2.5 hover:border-primary/40 transition-colors group"
              >
                <div>
                  <p className="text-xs font-semibold text-white group-hover:text-primary">{item.label}</p>
                  <p className="text-[10px] text-white/45">{item.desc}</p>
                </div>
                <ArrowUpRight className="size-4 text-white/35 group-hover:text-primary" />
              </Link>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
