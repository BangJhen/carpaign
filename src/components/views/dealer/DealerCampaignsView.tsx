"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { 
  ArrowUpRight, 
  MoreHorizontal, 
  Plus, 
  ExternalLink, 
  AlertTriangle, 
  Clock, 
  CircleDollarSign, 
  Users, 
  Eye, 
  XCircle,
  Loader2,
  CreditCard,
  Wallet,
  CheckCircle2,
  AlertCircle,
  ChevronDown
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cancelCampaign, payCampaign } from "@/app/actions/campaigns";
import { startMidtransPayment, simulateMidtransFallbackPayment } from "@/app/actions/midtransPayment";
import { formatCampaignType } from "@/lib/utils";
import { toast } from "sonner";

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, delay: i * 0.07, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] },
  }),
};

export type CampaignStatus = "active" | "draft" | "completed" | "cancelled";

export type Campaign = {
  id: string;
  title: string;
  focus: string;
  type: string;
  budget: string;
  rawBudget?: number;
  deadline: string;
  startDate?: string;
  applicants: number;
  views: string;
  status: CampaignStatus;
  details?: any;
  createdAt?: string;
};

const statusConfig: Record<
  CampaignStatus,
  { label: string; bg: string; text: string; dot: string; border: string }
> = {
  active: {
    label: "Aktif",
    bg: "bg-primary/[0.08]",
    text: "text-primary",
    dot: "bg-primary",
    border: "border-primary/25",
  },
  draft: {
    label: "Draf",
    bg: "bg-amber-500/[0.08]",
    text: "text-amber-400",
    dot: "bg-amber-400 animate-pulse",
    border: "border-amber-500/20",
  },
  completed: {
    label: "Selesai",
    bg: "bg-white/[0.04]",
    text: "text-white/60",
    dot: "bg-white/40",
    border: "border-white/10",
  },
  cancelled: {
    label: "Dibatalkan",
    bg: "bg-rose-500/[0.08]",
    text: "text-rose-400",
    dot: "bg-rose-400",
    border: "border-rose-500/20",
  },
};

export function StatusBadge({ status }: { status: CampaignStatus }) {
  const config = statusConfig[status] ?? statusConfig.draft;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium ${config.bg} ${config.text} border ${config.border} whitespace-nowrap shadow-xs`}
    >
      <span>{config.label}</span>
    </span>
  );
}

const filterTabs = ["Semua", "Aktif", "Draft (Menunggu Bayar)", "Selesai", "Dibatalkan"];

export function DealerCampaignsView({ campaigns, demoEnabled, midtransEnabled }: { campaigns: Campaign[]; demoEnabled: boolean; midtransEnabled: boolean }) {
  const searchParams = useSearchParams();
  const payCampaignId = searchParams.get("payCampaignId");

  const [campaignList, setCampaignList] = useState<Campaign[]>(campaigns);
  const [activeFilter, setActiveFilter] = useState("Semua");
  const [selectedDetail, setSelectedDetail] = useState<Campaign | null>(null);
  const [selectedCancel, setSelectedCancel] = useState<Campaign | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<Campaign | null>(null);
  const [paymentChannel, setPaymentChannel] = useState<"qris" | "bca_va" | "mandiri_va">("qris");
  const [cancelling, setCancelling] = useState(false);
  const [paying, setPaying] = useState(false);

  // Auto-open payment dialog if redirected with payCampaignId
  useEffect(() => {
    if (payCampaignId) {
      const target = campaignList.find((c) => c.id === payCampaignId && c.status === "draft");
      if (target) {
        setSelectedPayment(target);
      }
    }
  }, [payCampaignId, campaignList]);

  const draftCampaigns = campaignList.filter((c) => c.status === "draft");

  const filtered = campaignList.filter((c) => {
    if (activeFilter === "Semua") return true;
    if (activeFilter === "Aktif") return c.status === "active";
    if (activeFilter === "Draft (Menunggu Bayar)") return c.status === "draft";
    if (activeFilter === "Selesai") return c.status === "completed";
    if (activeFilter === "Dibatalkan") return c.status === "cancelled";
    return true;
  });

  const handleCancelCampaign = async () => {
    if (!selectedCancel) return;
    setCancelling(true);
    try {
      const res = await cancelCampaign(selectedCancel.id);
      if (res?.success) {
        setCampaignList((prev) =>
          prev.map((c) =>
            c.id === selectedCancel.id ? { ...c, status: "cancelled" } : c
          )
        );
        if (selectedDetail?.id === selectedCancel.id) {
          setSelectedDetail((prev) => (prev ? { ...prev, status: "cancelled" } : null));
        }
        toast.success("Kampanye berhasil dibatalkan.");
        setSelectedCancel(null);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal membatalkan kampanye.");
    } finally {
      setCancelling(false);
    }
  };

  const handlePayCampaign = async () => {
    if (!selectedPayment) return;
    setPaying(true);
    try {
      const res = await payCampaign(selectedPayment.id, "demo");
      if (res?.success) {
        setCampaignList((prev) =>
          prev.map((c) =>
            c.id === selectedPayment.id ? { ...c, status: "active" } : c
          )
        );
        if (selectedDetail?.id === selectedPayment.id) {
          setSelectedDetail((prev) => (prev ? { ...prev, status: "active" } : null));
        }
        toast.success("Alokasi dana simulasi tercatat. Kampanye kini aktif untuk uji MVP.");
        setSelectedPayment(null);
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal mencadangkan kredit uji.");
    } finally {
      setPaying(false);
    }
  };

  const handleMidtransPayment = async () => {
    if (!selectedPayment) return;
    setPaying(true);
    try {
      const result = await startMidtransPayment(selectedPayment.id);
      window.location.assign(result.redirectUrl);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal membuka pembayaran Midtrans.");
      setPaying(false);
    }
  };

  const handleMidtransFallbackPayment = async () => {
    if (!selectedPayment) return;
    setPaying(true);
    try {
      const result = await simulateMidtransFallbackPayment(selectedPayment.id, paymentChannel);
      if (result?.success) {
        setCampaignList((prev) =>
          prev.map((c) =>
            c.id === selectedPayment.id ? { ...c, status: "active" } : c
          )
        );
        if (selectedDetail?.id === selectedPayment.id) {
          setSelectedDetail((prev) => (prev ? { ...prev, status: "active" } : null));
        }
        toast.success(`Settlement Midtrans berhasil (${result.orderId}). Kampanye kini aktif!`);
        setSelectedPayment(null);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Gagal memproses simulasi pembayaran Midtrans.");
    } finally {
      setPaying(false);
    }
  };

  const getSourceUrl = (details: any): string | null => {
    if (!details) return null;
    return details.sourceMaterial || details.sourceMaterialUrl || details.references || details.visualReferences || null;
  };

  return (
    <div className="flex flex-col gap-8 max-w-[1200px] mx-auto w-full pb-20">
      {/* Header */}
      <motion.div
        initial="hidden" animate="show" variants={fadeUp} custom={0}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
      >
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/25 mb-1">Manajemen</p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">Kampanye</h1>
          <p className="text-sm text-white/40 mt-1">
            {campaignList.filter((c) => c.status === "active").length} aktif dari {campaignList.length} total
          </p>
        </div>
        <Link href="/dealer/campaigns/create">
          <Button
            size="sm"
            className="h-9 px-5 rounded-lg text-[12px] font-semibold gap-2 bg-primary/10 border border-primary/25 text-primary hover:bg-primary/15 transition-colors"
          >
            <Plus className="size-3.5" /> Buat Kampanye
          </Button>
        </Link>
      </motion.div>

      {/* PENGINGAT PEMBAYARAN NOTIFIKASI */}
      {draftCampaigns.length > 0 && (
        <motion.div initial="hidden" animate="show" variants={fadeUp} custom={0.5}>
          <div className="p-4 sm:p-5 rounded-2xl bg-[#121417] border border-white/10 border-l-2 border-l-primary flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xl">
            <div className="flex items-start gap-3.5">
              <div className="size-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shrink-0 mt-0.5 sm:mt-0">
                <CreditCard className="size-4.5" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <p className="text-[13px] font-semibold text-white">
                    {draftCampaigns.length} Kampanye Menunggu Kredit Uji
                  </p>
                  <span className="text-[10px] font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/25 px-2 py-0.5 rounded-md">
                    Belum Aktif
                  </span>
                </div>
                <p className="text-xs text-white/50 leading-relaxed max-w-2xl">
                  Dalam simulasi MVP, kampanye aktif setelah kredit uji dicadangkan. Belum ada pembayaran sungguhan.
                </p>
              </div>
            </div>
            <Button
              onClick={() => setSelectedPayment(draftCampaigns[0])}
              className="bg-primary text-black hover:bg-primary/90 font-bold text-xs h-9 px-5 rounded-xl shadow-md transition-all shrink-0 w-full sm:w-auto"
            >
              Bayar Sekarang
            </Button>
          </div>
        </motion.div>
      )}

      {/* Filter Tabs */}
      <motion.div initial="hidden" animate="show" variants={fadeUp} custom={1}>
        <div className="flex gap-1.5 p-1 rounded-xl w-fit bg-white/[0.03] border border-white/[0.06] flex-wrap">
          {[
            { key: "Semua", label: "Semua", count: campaignList.length },
            { key: "Aktif", label: "Aktif", count: campaignList.filter((c) => c.status === "active").length },
            { key: "Draft (Menunggu Bayar)", label: "Menunggu Bayar", count: draftCampaigns.length },
            { key: "Selesai", label: "Selesai", count: campaignList.filter((c) => c.status === "completed").length },
            { key: "Dibatalkan", label: "Dibatalkan", count: campaignList.filter((c) => c.status === "cancelled").length },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-lg text-[12px] font-medium transition-all flex items-center gap-2 ${
                activeFilter === tab.key
                  ? "bg-white/10 text-white font-semibold shadow-sm border border-white/10"
                  : "text-white/40 hover:text-white/70 hover:bg-white/[0.03]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-md tabular-nums ${
                  activeFilter === tab.key
                    ? "bg-primary/20 text-primary font-bold"
                    : "bg-white/5 text-white/30"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </motion.div>

      {/* Campaign List Table / Card View */}
      <motion.div initial="hidden" animate="show" variants={fadeUp} custom={2}>
        <Card className="bg-[#111316] border-white/[0.07] overflow-hidden rounded-2xl shadow-xl">
          {filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center px-4">
              <p className="text-[13px] text-white/30">Belum ada kampanye pada kategori ini</p>
              <p className="text-[11px] text-white/20 mt-1">Buat kampanye pertama Anda untuk mulai menarik kreator</p>
              <Link href="/dealer/campaigns/create" className="mt-4">
                <Button size="sm" className="h-8 px-4 rounded-lg text-[12px] gap-2 bg-primary/10 border border-primary/25 text-primary hover:bg-primary/15">
                  <Plus className="size-3.5" /> Buat Sekarang
                </Button>
              </Link>
            </div>
          ) : (
            <div>
              {/* DESKTOP & TABLET VIEW: Strictly Aligned HTML Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.06] bg-white/[0.02] text-[10px] font-bold uppercase tracking-wider text-white/35">
                      <th className="pl-6 py-3.5 min-w-[240px]">Kampanye</th>
                      <th className="text-center py-3.5 w-[90px]">Kreator</th>
                      <th className="text-center py-3.5 w-[90px]">Views</th>
                      <th className="text-right py-3.5 w-[140px]">Alokasi Budget</th>
                      <th className="text-center py-3.5 w-[120px]">Deadline</th>
                      <th className="text-center py-3.5 w-[150px]">Status</th>
                      <th className="text-right pr-6 py-3.5 w-[110px]">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.04]">
                    {filtered.map((campaign) => {
                      return (
                        <tr
                          key={campaign.id}
                          onClick={() => setSelectedDetail(campaign)}
                          className="hover:bg-white/[0.025] transition-colors cursor-pointer group"
                        >
                          {/* 1. Kampanye */}
                          <td className="pl-6 py-4">
                            <p className="text-[13px] font-semibold text-white group-hover:text-primary transition-colors line-clamp-1">
                              {campaign.title}
                            </p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[10px] font-semibold text-white/60 bg-white/5 border border-white/10 px-2 py-0.5 rounded">
                                {formatCampaignType(campaign.type)}
                              </span>
                            </div>
                          </td>

                          {/* 2. Kreator */}
                          <td className="text-center py-4">
                            <span className="text-[13px] font-semibold text-white tracking-tight tabular-nums">{campaign.applicants}</span>
                            <span className="block text-[10px] text-white/35 font-normal">kreator</span>
                          </td>

                          {/* 3. Views */}
                          <td className="text-center py-4">
                            <span className="text-[13px] font-semibold text-white tracking-tight tabular-nums">{campaign.views}</span>
                            <span className="block text-[10px] text-white/35 font-normal">views</span>
                          </td>

                          {/* 4. Budget */}
                          <td className="text-right py-4">
                            <span className="text-[13px] font-semibold text-primary tracking-tight tabular-nums whitespace-nowrap">{campaign.budget}</span>
                            <span className="block text-[10px] text-white/35 font-normal">budget</span>
                          </td>

                          {/* 5. Deadline */}
                          <td className="text-center py-4">
                            <span className="text-[12px] font-medium text-white/80 tracking-tight tabular-nums whitespace-nowrap">{campaign.deadline}</span>
                            <span className="block text-[10px] text-white/35 font-normal">deadline</span>
                          </td>

                          {/* 6. Status */}
                          <td className="text-center py-4">
                            <StatusBadge status={campaign.status} />
                          </td>

                          {/* 7. Aksi */}
                          <td className="text-right pr-6 py-4" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {campaign.status === "draft" && (
                                <Button
                                  size="sm"
                                  onClick={() => setSelectedPayment(campaign)}
                                  className="h-7 px-3 rounded-lg text-[11px] font-semibold bg-primary text-black hover:bg-primary/90 shadow-sm transition-all whitespace-nowrap"
                                >
                                  Bayar
                                </Button>
                              )}

                              <DropdownMenu>
                                <DropdownMenuTrigger>
                                  <div className="flex items-center justify-center size-7 rounded-md text-white/40 hover:text-white hover:bg-white/10 transition-all cursor-pointer">
                                    <MoreHorizontal className="size-4" />
                                  </div>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="bg-[#1a1c20] border-white/10 text-white min-w-[160px] shadow-2xl">
                                  <DropdownMenuItem 
                                    onClick={() => setSelectedDetail(campaign)}
                                    className="gap-2 text-[13px] hover:bg-white/5 cursor-pointer text-white/90 hover:text-white"
                                  >
                                    <ArrowUpRight className="size-3.5 text-primary" /> Lihat Detail
                                  </DropdownMenuItem>
                                  {campaign.status === "draft" && (
                                    <DropdownMenuItem 
                                      onClick={() => setSelectedPayment(campaign)}
                                      className="gap-2 text-[13px] text-primary hover:bg-primary/10 cursor-pointer font-semibold"
                                    >
                                      <CreditCard className="size-3.5 text-primary" /> Selesaikan Bayar
                                    </DropdownMenuItem>
                                  )}
                                  {campaign.status !== "cancelled" && campaign.status !== "completed" && (
                                    <DropdownMenuItem 
                                      onClick={() => setSelectedCancel(campaign)}
                                      className="gap-2 text-[13px] text-red-400 hover:bg-red-500/10 cursor-pointer"
                                    >
                                      <XCircle className="size-3.5 text-red-400" /> Batalkan
                                    </DropdownMenuItem>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* MOBILE VIEW: High-Taste Cards */}
              <div className="block md:hidden divide-y divide-white/[0.05]">
                {filtered.map((campaign) => {
                  return (
                    <div
                      key={campaign.id}
                      onClick={() => setSelectedDetail(campaign)}
                      className="p-4 hover:bg-white/[0.02] transition-colors cursor-pointer space-y-3"
                    >
                      {/* Top Bar: Badges + Action Menu */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-semibold text-white/60 bg-white/5 border border-white/10 px-2 py-0.5 rounded">
                            {formatCampaignType(campaign.type)}
                          </span>
                          <StatusBadge status={campaign.status} />
                        </div>

                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger>
                              <div className="flex items-center justify-center size-7 rounded-md text-white/40 hover:text-white hover:bg-white/10 transition-all cursor-pointer">
                                <MoreHorizontal className="size-4" />
                              </div>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="bg-[#1a1c20] border-white/10 text-white min-w-[160px] shadow-2xl">
                              <DropdownMenuItem 
                                onClick={() => setSelectedDetail(campaign)}
                                className="gap-2 text-[13px] hover:bg-white/5 cursor-pointer text-white/90"
                              >
                                <ArrowUpRight className="size-3.5 text-primary" /> Lihat Detail
                              </DropdownMenuItem>
                              {campaign.status === "draft" && (
                                <DropdownMenuItem 
                                  onClick={() => setSelectedPayment(campaign)}
                                  className="gap-2 text-[13px] text-primary hover:bg-primary/10 cursor-pointer font-semibold"
                                >
                                  <CreditCard className="size-3.5 text-primary" /> Selesaikan Bayar
                                </DropdownMenuItem>
                              )}
                              {campaign.status !== "cancelled" && campaign.status !== "completed" && (
                                <DropdownMenuItem 
                                  onClick={() => setSelectedCancel(campaign)}
                                  className="gap-2 text-[13px] text-red-400 hover:bg-red-500/10 cursor-pointer"
                                >
                                  <XCircle className="size-3.5 text-red-400" /> Batalkan
                                </DropdownMenuItem>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>

                      {/* Title */}
                      <div>
                        <h4 className="text-[14px] font-bold text-white leading-snug">
                          {campaign.title}
                        </h4>
                      </div>

                      {/* 4 Stat Pills */}
                      <div className="grid grid-cols-2 gap-2 bg-[#16181c] p-2.5 rounded-xl border border-white/5">
                        <div>
                          <span className="text-[9px] text-white/35 uppercase tracking-wider block">Budget</span>
                          <span className="text-xs font-semibold text-primary tabular-nums">{campaign.budget}</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-white/35 uppercase tracking-wider block">Deadline</span>
                          <span className="text-xs font-medium text-white/90 tabular-nums">{campaign.deadline}</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-white/35 uppercase tracking-wider block">Kreator</span>
                          <span className="text-xs font-semibold text-white tabular-nums">{campaign.applicants} kreator</span>
                        </div>
                        <div>
                          <span className="text-[9px] text-white/35 uppercase tracking-wider block">Total Views</span>
                          <span className="text-xs font-semibold text-white tabular-nums">{campaign.views} views</span>
                        </div>
                      </div>

                      {/* Quick Pay CTA if Draft */}
                      {campaign.status === "draft" && (
                        <div onClick={(e) => e.stopPropagation()} className="pt-1">
                          <Button
                            size="sm"
                            onClick={() => setSelectedPayment(campaign)}
                            className="w-full h-8 rounded-xl text-xs font-bold bg-primary text-black hover:bg-primary/90 shadow-md transition-all"
                          >
                            <CreditCard className="size-3.5 mr-1.5" /> Selesaikan Pembayaran
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
      </motion.div>

      {/* DETAIL MODAL */}
      <Dialog open={!!selectedDetail} onOpenChange={(open) => !open && setSelectedDetail(null)}>
        <DialogContent className="sm:max-w-[620px] w-full bg-[#141619] border border-white/10 text-white p-6 sm:p-7 rounded-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
          {selectedDetail && (
            <div className="space-y-6">
              <DialogHeader className="space-y-3 text-left">
                <div className="flex items-center gap-2">
                  <Badge className="bg-primary/10 text-primary border border-primary/25 text-[10px] font-bold tracking-wider px-2.5 py-0.5">
                    {formatCampaignType(selectedDetail.type)}
                  </Badge>
                  <StatusBadge status={selectedDetail.status} />
                </div>
                <DialogTitle className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug break-words">
                  {selectedDetail.title}
                </DialogTitle>
                <DialogDescription className="text-xs text-white/45">
                  Dibuat pada {selectedDetail.createdAt || "-"}
                </DialogDescription>
              </DialogHeader>

              {/* Notice if Draft */}
              {selectedDetail.status === "draft" && (
                <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3 text-xs text-amber-200/90 leading-relaxed">
                  <AlertCircle className="size-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-amber-400 block mb-0.5">Kampanye Menunggu Kredit Uji</span>
                    Kampanye ini belum aktif dan belum dapat dilihat oleh kreator. Cadangkan kredit simulasi dari buku besar sebelum mengaktifkannya.
                  </div>
                </div>
              )}

              {/* 4 Stat Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
                <div className="p-3.5 sm:p-4 rounded-xl bg-[#1a1c20] border border-white/5 flex flex-col justify-between">
                  <span className="text-[11px] font-medium text-white/40 flex items-center gap-1.5 mb-2">
                    <Eye className="size-3.5 text-white/50" /> Total Views
                  </span>
                  <p className="text-base sm:text-lg font-bold text-white tabular-nums">{selectedDetail.views}</p>
                </div>
                <div className="p-3.5 sm:p-4 rounded-xl bg-[#1a1c20] border border-white/5 flex flex-col justify-between">
                  <span className="text-[11px] font-medium text-white/40 flex items-center gap-1.5 mb-2">
                    <Users className="size-3.5 text-white/50" /> Pelamar
                  </span>
                  <p className="text-base sm:text-lg font-bold text-white tabular-nums">{selectedDetail.applicants}</p>
                </div>
                <div className="p-3.5 sm:p-4 rounded-xl bg-[#1a1c20] border border-white/5 flex flex-col justify-between min-w-0">
                  <span className="text-[11px] font-medium text-white/40 flex items-center gap-1.5 mb-2">
                    <CircleDollarSign className="size-3.5 text-primary" /> Alokasi Budget
                  </span>
                  <p className="text-sm sm:text-base font-bold text-primary tabular-nums truncate" title={selectedDetail.budget}>
                    {selectedDetail.budget}
                  </p>
                </div>
                <div className="p-3.5 sm:p-4 rounded-xl bg-[#1a1c20] border border-white/5 flex flex-col justify-between min-w-0">
                  <span className="text-[11px] font-medium text-white/40 flex items-center gap-1.5 mb-2">
                    <Clock className="size-3.5 text-white/50" /> Deadline
                  </span>
                  <p className="text-xs sm:text-[13px] font-semibold text-white tabular-nums truncate" title={selectedDetail.deadline}>
                    {selectedDetail.deadline}
                  </p>
                </div>
              </div>

              {/* Materi Sumber Link */}
              {getSourceUrl(selectedDetail.details) && (
                <div className="p-3.5 rounded-xl bg-primary/[0.04] border border-primary/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-white/50 font-medium mb-0.5">Folder Materi Sumber</p>
                    <p className="text-xs text-white/80 truncate">{getSourceUrl(selectedDetail.details)}</p>
                  </div>
                  <a
                    href={
                      getSourceUrl(selectedDetail.details)?.startsWith("http://") || getSourceUrl(selectedDetail.details)?.startsWith("https://")
                        ? getSourceUrl(selectedDetail.details)!
                        : `https://${getSourceUrl(selectedDetail.details)}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-primary hover:text-primary/90 bg-primary/10 hover:bg-primary/20 px-3.5 py-2 rounded-lg border border-primary/30 transition-colors shrink-0"
                  >
                    <ExternalLink className="size-3.5" />
                    <span>Buka Link Materi</span>
                  </a>
                </div>
              )}

              {/* Arahan Konten */}
              {selectedDetail.details?.contentGuidelines && (
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-white/50 block">Arahan Konten & Ketentuan Video:</span>
                  <p className="text-xs text-white/80 leading-relaxed bg-[#1a1c20] p-3.5 rounded-xl border border-white/5 whitespace-pre-line">
                    {selectedDetail.details.contentGuidelines}
                  </p>
                </div>
              )}

              {/* Parameter Details List */}
              <div className="rounded-xl bg-[#1a1c20] border border-white/5 divide-y divide-white/[0.04] text-xs">
                <div className="flex items-center justify-between p-3 sm:px-4">
                  <span className="text-white/40 font-medium">Tipe Kampanye</span>
                  <span className="text-white font-semibold">{formatCampaignType(selectedDetail.type)}</span>
                </div>
                <div className="flex items-center justify-between p-3 sm:px-4">
                  <span className="text-white/40 font-medium">Fokus Promosi</span>
                  <span className="text-white font-semibold">{selectedDetail.focus}</span>
                </div>
                {selectedDetail.details?.audienceRegion && (
                  <div className="flex items-center justify-between p-3 sm:px-4">
                    <span className="text-white/40 font-medium">Target Wilayah</span>
                    <span className="text-white font-semibold">{selectedDetail.details.audienceRegion}</span>
                  </div>
                )}
                {selectedDetail.details?.cpm && (
                  <div className="flex items-center justify-between p-3 sm:px-4">
                    <span className="text-white/40 font-medium">Tarif CPM (per 1.000 views)</span>
                    <span className="text-primary font-semibold tabular-nums">Rp {Number(selectedDetail.details.cpm).toLocaleString("id-ID")}</span>
                  </div>
                )}
                {selectedDetail.details?.feePerCreator && (
                  <div className="flex items-center justify-between p-3 sm:px-4">
                    <span className="text-white/40 font-medium">Fee per Kreator</span>
                    <span className="text-primary font-semibold tabular-nums">Rp {Number(selectedDetail.details.feePerCreator).toLocaleString("id-ID")}</span>
                  </div>
                )}
                {selectedDetail.details?.viewsCalculationPeriod && (
                  <div className="flex items-center justify-between p-3 sm:px-4">
                    <span className="text-white/40 font-medium">Periode Hitung Views</span>
                    <span className="text-white font-semibold">{selectedDetail.details.viewsCalculationPeriod} Hari Kalender</span>
                  </div>
                )}
                {selectedDetail.details?.usageRights && (
                  <div className="flex items-center justify-between p-3 sm:px-4">
                    <span className="text-white/40 font-medium">Hak Penggunaan</span>
                    <span className="text-white font-medium text-right max-w-[280px]">{selectedDetail.details.usageRights}</span>
                  </div>
                )}
                {selectedDetail.startDate && selectedDetail.startDate !== "-" && (
                  <div className="flex items-center justify-between p-3 sm:px-4">
                    <span className="text-white/40 font-medium">Tanggal Mulai</span>
                    <span className="text-white font-semibold">{selectedDetail.startDate}</span>
                  </div>
                )}
              </div>

              {/* Action Footer */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-white/[0.06]">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  {selectedDetail.status !== "cancelled" && selectedDetail.status !== "completed" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedCancel(selectedDetail)}
                      className="border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-300 w-full sm:w-auto text-xs h-9 rounded-xl"
                    >
                      <XCircle className="size-3.5 mr-1.5" /> Batalkan Kampanye
                    </Button>
                  )}
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <Button
                    size="sm"
                    onClick={() => setSelectedDetail(null)}
                    className="bg-white/10 hover:bg-white/20 text-white font-semibold px-5 w-full sm:w-auto text-xs h-9 rounded-xl"
                  >
                    Tutup
                  </Button>
                  {selectedDetail.status === "draft" && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setSelectedPayment(selectedDetail);
                      }}
                      className="bg-primary text-black hover:bg-primary/90 font-bold text-xs h-9 px-5 rounded-xl shadow-md w-full sm:w-auto"
                    >
                      <CreditCard className="size-3.5 mr-1.5" /> Bayar & Aktifkan
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* MODAL PEMBAYARAN KAMPANYE */}
      <Dialog open={!!selectedPayment} onOpenChange={(open) => !open && setSelectedPayment(null)}>
        <DialogContent className="sm:max-w-[520px] w-full bg-[#141619] border border-white/10 text-white p-6 sm:p-7 rounded-2xl shadow-2xl">
          {selectedPayment && (() => {
            const parseMoney = (val: any): number => {
              if (typeof val === "number") return val;
              if (!val) return 0;
              return parseInt(String(val).replace(/[^0-9]/g, ""), 10) || 0;
            };

            const rawBudget = selectedPayment.rawBudget || parseMoney(selectedPayment.budget);
            const platformFee = Math.round(rawBudget * 0.1);
            const gatewayFee = Math.round(rawBudget * 0.0128);
            const totalAmount = rawBudget + platformFee + gatewayFee;

            return (
              <div className="space-y-5">
                <DialogHeader className="space-y-2 text-left">
                  <div className="flex items-center justify-between">
                    <div className="size-11 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary">
                      <CreditCard className="size-5" />
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-primary/10 border border-primary/25 text-primary">
                      {midtransEnabled ? "Midtrans Snap" : "Midtrans Sandbox (Simulasi)"}
                    </span>
                  </div>
                  <DialogTitle className="text-xl font-bold text-white tracking-tight">
                    Pembayaran Escrow Kampanye
                  </DialogTitle>
                  <DialogDescription className="text-xs text-white/50 leading-relaxed">
                    Dana kampanye <span className="text-white font-semibold">&ldquo;{selectedPayment.title}&rdquo;</span> akan dikunci di escrow dan kampanye langsung tampil di sisi kreator setelah settlement.
                  </DialogDescription>
                </DialogHeader>

                {/* Rincian Biaya */}
                <div className="p-4 rounded-xl bg-[#1a1c20] border border-white/5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between text-white/60">
                    <span>Alokasi Budget Konten Kreator</span>
                    <span className="font-semibold text-white tabular-nums">
                      Rp {rawBudget.toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-white/60">
                    <div className="flex items-center gap-1.5">
                      <span>Biaya Layanan Platform</span>
                      <span className="text-[10px] font-semibold text-primary bg-primary/10 border border-primary/25 px-1.5 py-0.2 rounded">
                        10%
                      </span>
                    </div>
                    <span className="font-semibold text-primary tabular-nums">
                      Rp {platformFee.toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-white/60">
                    <div className="flex items-center gap-1.5">
                      <span>Biaya Payment Gateway (Midtrans)</span>
                      <span className="text-[10px] font-semibold text-white/70 bg-white/5 border border-white/10 px-1.5 py-0.2 rounded">
                        1,28%
                      </span>
                    </div>
                    <span className="font-semibold text-white/80 tabular-nums">
                      Rp {gatewayFee.toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-[13px] font-bold">
                    <span className="text-white">Total Pembayaran</span>
                    <span className="text-primary text-base tabular-nums font-bold">
                      Rp {totalAmount.toLocaleString("id-ID")}
                    </span>
                  </div>
                </div>

                {/* Pilih Kanal Pembayaran Midtrans Fallback */}
                {!midtransEnabled && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-white/45">
                      Pilih Metode Pembayaran (Midtrans)
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "qris" as const, label: "QRIS", desc: "Instan" },
                        { id: "bca_va" as const, label: "BCA VA", desc: "Virtual Account" },
                        { id: "mandiri_va" as const, label: "Mandiri VA", desc: "Virtual Account" },
                      ].map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => setPaymentChannel(ch.id)}
                          className={`p-3 rounded-xl border text-left transition-all ${
                            paymentChannel === ch.id
                              ? "bg-primary/15 border-primary/50 text-white shadow-[0_0_15px_rgba(212,175,55,0.12)]"
                              : "bg-white/[0.02] border-white/10 text-white/60 hover:border-white/25"
                          }`}
                        >
                          <p className="text-xs font-bold">{ch.label}</p>
                          <p className="text-[10px] text-white/45 mt-0.5">{ch.desc}</p>
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-white/40 leading-relaxed pt-1">
                      Mode prototipe: pembayaran disimulasikan langsung berstatus <span className="text-emerald-400 font-medium">Settlement</span> untuk menguji alur dealer → kreator secara end-to-end.
                    </p>
                  </div>
                )}

                {midtransEnabled && <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-xs text-white/60">
                  <p className="font-semibold text-white">Bayar melalui Midtrans Snap</p>
                  <p className="mt-1.5">Anda akan diarahkan ke halaman pembayaran Midtrans berizin BI. Kampanye aktif otomatis setelah settlement.</p>
                </div>}

                {/* Action Footer */}
                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/[0.06]">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={paying}
                    onClick={() => setSelectedPayment(null)}
                    className="border-white/10 text-white hover:bg-white/5 text-xs h-9 rounded-xl"
                  >
                    Batal
                  </Button>
                  {demoEnabled && <Button size="sm" variant="outline" disabled={paying} onClick={handlePayCampaign}
                    className="border-white/10 text-white hover:bg-white/5 text-xs h-9 rounded-xl">
                    Kredit Uji
                  </Button>}
                  {midtransEnabled ? (
                    <Button size="sm" disabled={paying} onClick={handleMidtransPayment}
                      className="bg-primary text-black hover:bg-primary/90 font-bold text-xs h-9 px-5 rounded-xl">
                      {paying ? <><Loader2 className="size-3.5 mr-2 animate-spin" /> Memproses...</> : "Bayar via Midtrans"}
                    </Button>
                  ) : (
                    <Button size="sm" disabled={paying} onClick={handleMidtransFallbackPayment}
                      className="bg-primary text-black hover:bg-primary/90 font-bold text-xs h-9 px-5 rounded-xl">
                      {paying ? <><Loader2 className="size-3.5 mr-2 animate-spin" /> Memproses Settlement...</> : "Bayar via Midtrans (Simulasi)"}
                    </Button>
                  )}
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* CANCEL CONFIRMATION MODAL */}
      <Dialog open={!!selectedCancel} onOpenChange={(open) => !open && setSelectedCancel(null)}>
        <DialogContent className="sm:max-w-md w-full bg-[#141619] border border-white/10 text-white p-6 rounded-2xl shadow-2xl">
          {selectedCancel && (
            <div className="space-y-5">
              <DialogHeader className="space-y-3 text-left">
                <div className="size-11 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400">
                  <AlertTriangle className="size-5" />
                </div>
                <DialogTitle className="text-lg font-bold text-white tracking-tight">
                  Batalkan Kampanye?
                </DialogTitle>
                <DialogDescription className="text-[13px] text-white/60 leading-relaxed">
                  Apakah Anda yakin ingin membatalkan kampanye <span className="text-white font-semibold">&ldquo;{selectedCancel.title}&rdquo;</span>? 
                  Kreator tidak akan dapat lagi mengajukan submisi baru untuk kampanye ini.
                </DialogDescription>
              </DialogHeader>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/[0.06]">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={cancelling}
                  onClick={() => setSelectedCancel(null)}
                  className="border-white/10 text-white hover:bg-white/5 text-xs h-9 rounded-xl"
                >
                  Kembali
                </Button>
                <Button
                  size="sm"
                  disabled={cancelling}
                  onClick={handleCancelCampaign}
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold shadow-lg shadow-red-950/40 text-xs h-9 rounded-xl"
                >
                  {cancelling ? (
                    <><Loader2 className="size-3.5 mr-2 animate-spin" /> Membatalkan...</>
                  ) : (
                    "Ya, Batalkan Kampanye"
                  )}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
