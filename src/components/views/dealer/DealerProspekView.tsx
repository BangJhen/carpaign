"use client";

import { useState, useTransition } from "react";
import {
  MessageCircle,
  UserCheck,
  Car,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Link2,
  Loader2,
  Sparkles,
} from "lucide-react";
import { updateLeadStatus } from "@/app/actions/leads";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export type LeadStatusValue = "baru" | "dihubungi" | "test_drive" | "terjual";

export interface ProspekClickItem {
  id: string;
  leadCode: string;
  campaignTitle: string;
  creatorName: string | null;
  status: LeadStatusValue;
  createdAtLabel: string;
}

export interface ActiveCampaignLinkItem {
  id: string;
  title: string;
}

const STATUS_META: Record<
  LeadStatusValue,
  { label: string; badgeClass: string }
> = {
  baru: {
    label: "Baru",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  },
  dihubungi: {
    label: "Simulasi Kredit",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  test_drive: {
    label: "Test Drive",
    badgeClass: "bg-primary/15 text-primary border-primary/35",
  },
  terjual: {
    label: "Terjual",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
};

export function DealerProspekView({
  hasWhatsApp,
  activeCampaigns,
  initialClicks,
}: {
  hasWhatsApp: boolean;
  activeCampaigns: ActiveCampaignLinkItem[];
  initialClicks: ProspekClickItem[];
}) {
  const [clicks, setClicks] = useState<ProspekClickItem[]>(initialClicks);
  const [draftStatuses, setDraftStatuses] = useState<Record<string, LeadStatusValue>>(() =>
    Object.fromEntries(initialClicks.map((c) => [c.id, c.status]))
  );
  const [filterTab, setFilterTab] = useState<LeadStatusValue | "all">("all");
  const [searchCode, setSearchCode] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const totalClicks = clicks.length;
  const totalContacted = clicks.filter((c) => c.status === "dihubungi").length;
  const totalTestDrive = clicks.filter((c) => c.status === "test_drive").length;
  const totalSold = clicks.filter((c) => c.status === "terjual").length;

  const filteredClicks = clicks.filter((c) => {
    if (filterTab !== "all" && c.status !== filterTab) return false;
    if (searchCode.trim()) {
      const q = searchCode.trim().toLowerCase().replace(/^#/, "");
      return (
        c.leadCode.toLowerCase().includes(q) ||
        c.campaignTitle.toLowerCase().includes(q) ||
        (c.creatorName || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleCopyLink = async (campaignId: string) => {
    const url = `${window.location.origin}/go/${campaignId}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(campaignId);
    toast.success("Tautan WhatsApp disalin!", { description: url });
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSaveStatus = (clickId: string) => {
    const nextStatus = draftStatuses[clickId] || "baru";
    setSavingId(clickId);
    startTransition(async () => {
      try {
        const fd = new FormData();
        fd.set("status", nextStatus);
        await updateLeadStatus(clickId, fd);
        setClicks((prev) =>
          prev.map((c) => (c.id === clickId ? { ...c, status: nextStatus } : c))
        );
        toast.success(`Status prospek diperbarui ke "${STATUS_META[nextStatus].label}"`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Gagal memperbarui status.");
      } finally {
        setSavingId(null);
      }
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-20 text-white">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/5 pb-6">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary mb-1">
            Closed-Loop Attribution
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Prospek WhatsApp & Mini CRM
          </h1>
          <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-white/50">
            Pantau setiap klik calon pembeli dari konten kreator hingga konversi penjualan showroom.
          </p>
        </div>
      </header>

      {/* KPI Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {[
          {
            label: "Total Klik Masuk",
            value: totalClicks,
            sub: "Sinyal minat WhatsApp",
            icon: MessageCircle,
            accent: "text-sky-400 bg-sky-500/10 border-sky-500/20",
          },
          {
            label: "Simulasi Kredit",
            value: totalContacted,
            sub: "Sedang negosiasi WA",
            icon: Clock,
            accent: "text-amber-400 bg-amber-500/10 border-amber-500/20",
          },
          {
            label: "Jadwal Test Drive",
            value: totalTestDrive,
            sub: "Siap datang ke showroom",
            icon: Car,
            accent: "text-primary bg-primary/10 border-primary/25",
          },
          {
            label: "Unit Terjual",
            value: totalSold,
            sub: "Terkonfirmasi Closing",
            icon: CheckCircle2,
            accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-white/10 bg-[#111316] p-4 sm:p-5 flex flex-col justify-between gap-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-white/55">{kpi.label}</span>
              <span className={`size-8 rounded-xl border flex items-center justify-center ${kpi.accent}`}>
                <kpi.icon className="size-4" />
              </span>
            </div>
            <div>
              <p className="text-2xl font-extrabold text-white tabular-nums">{kpi.value}</p>
              <p className="text-[11px] text-white/40 mt-0.5">{kpi.sub}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Active Campaign Links */}
      <section className="rounded-2xl border border-white/10 bg-[#111316] p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-lg bg-primary/10 border border-primary/25 flex items-center justify-center text-primary">
              <Link2 className="size-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Tautan Pelacakan Kampanye Aktif</h2>
              <p className="text-[11px] text-white/45">
                Bagikan tautan ini jika dealer ingin mempromosikan langsung di luar tautan unik kreator.
              </p>
            </div>
          </div>
        </div>

        {!hasWhatsApp && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-300">
            Nomor WhatsApp dealer belum diisi. Lengkapi di menu <strong>Profil Dealer</strong> agar tautan `/go/` dapat mengarah ke WhatsApp Anda.
          </div>
        )}

        {activeCampaigns.length === 0 ? (
          <p className="text-xs text-white/45 py-2">Belum ada kampanye aktif.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {activeCampaigns.map((campaign) => (
              <div
                key={campaign.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#16181C] px-3.5 py-2.5"
              >
                <span className="text-xs font-semibold text-white truncate">{campaign.title}</span>
                {hasWhatsApp && (
                  <button
                    type="button"
                    onClick={() => handleCopyLink(campaign.id)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                      copiedId === campaign.id
                        ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                        : "bg-white/[0.04] border-white/10 text-white/80 hover:bg-white/10"
                    }`}
                  >
                    {copiedId === campaign.id ? (
                      <>
                        <Check className="size-3" /> Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="size-3" /> Salin Link
                      </>
                    )}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Mini CRM Pipeline List */}
      <section className="rounded-2xl border border-white/10 bg-[#111316] overflow-hidden">
        <div className="p-5 border-b border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-white">Aktivitas Prospek & Atribusi Kreator</h2>
            <p className="text-xs text-white/45 mt-0.5">
              Perbarui tahap prospek pelanggan berdasarkan percakapan di WhatsApp Anda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
              placeholder="Cari #Kode / Kreator..."
              className="h-8 w-44 rounded-lg border border-white/10 bg-[#0F1115] px-2.5 text-xs text-white placeholder:text-white/35 outline-none focus:border-primary/50"
            />
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {(
                [
                  { id: "all", label: "Semua" },
                  { id: "baru", label: "Baru" },
                  { id: "dihubungi", label: "Simulasi Kredit" },
                  { id: "test_drive", label: "Test Drive" },
                  { id: "terjual", label: "Terjual" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold border transition-all cursor-pointer ${
                    filterTab === tab.id
                      ? "bg-primary/15 border-primary/40 text-primary"
                      : "bg-white/[0.02] border-white/5 text-white/55 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-3">
          {filteredClicks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 py-12 text-center">
              <MessageCircle className="size-7 mx-auto text-white/20 mb-2" />
              <p className="text-xs text-white/45">
                Belum ada prospek tercatat pada filter ini.
              </p>
            </div>
          ) : (
            filteredClicks.map((click) => {
              const currentMeta = STATUS_META[click.status];
              const selectedDraft = draftStatuses[click.id] || click.status;
              const isSaving = savingId === click.id;
              const isDirty = selectedDraft !== click.status;

              return (
                <div
                  key={click.id}
                  className="rounded-xl border border-white/[0.08] bg-[#16181C] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-white/15 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-white/10 border border-white/15 px-2 py-0.5 font-mono text-[11px] font-bold text-primary">
                        #{click.leadCode}
                      </span>
                      <p className="text-sm font-bold text-white truncate">{click.campaignTitle}</p>
                      <span
                        className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-bold ${currentMeta.badgeClass}`}
                      >
                        {currentMeta.label}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 text-xs text-white/50">
                      <span>{click.createdAtLabel}</span>
                      <span>·</span>
                      {click.creatorName ? (
                        <span className="inline-flex items-center gap-1 text-primary font-semibold">
                          <Sparkles className="size-3" /> Rujukan {click.creatorName}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-white/45">
                          <UserCheck className="size-3" /> Tautan langsung dealer
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      aria-label="Status prospek"
                      value={selectedDraft}
                      onChange={(e) =>
                        setDraftStatuses((prev) => ({
                          ...prev,
                          [click.id]: e.target.value as LeadStatusValue,
                        }))
                      }
                      className="h-9 rounded-lg border border-white/15 bg-[#0F1115] px-3 text-xs text-white outline-none focus:border-primary/60"
                    >
                      <option value="baru">Baru</option>
                      <option value="dihubungi">Sudah dihubungi / Simulasi kredit</option>
                      <option value="test_drive">Jadwal uji kendaraan (Test drive)</option>
                      <option value="terjual">Terjual</option>
                    </select>
                    <Button
                      type="button"
                      size="sm"
                      disabled={isSaving || !isDirty}
                      onClick={() => handleSaveStatus(click.id)}
                      className={`h-9 px-3.5 rounded-lg text-xs font-bold transition-all ${
                        isDirty
                          ? "bg-primary text-black hover:bg-primary/90"
                          : "bg-white/5 text-white/40 border border-white/10"
                      }`}
                    >
                      {isSaving ? <Loader2 className="size-3.5 animate-spin" /> : "Simpan"}
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
