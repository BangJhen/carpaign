"use client";

import { useState, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  Wallet,
  Banknote,
  Eye,
  Video,
  Check,
  Clock,
  Zap,
  ArrowUpRight,
  Filter,
  RotateCcw,
  ExternalLink,
  ChevronRight,
  RefreshCw,
  Copy,
  CheckCheck,
  MousePointerClick,
  TrendingUp,
} from "lucide-react";
import { motion, type Variants } from "framer-motion";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import {
  TikTokIcon,
  InstagramIcon,
  YouTubeIcon,
} from "@/components/ui/social-icons";
import { formatCampaignType } from "@/lib/utils";
import { toast } from "sonner";

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.45,
      delay: i * 0.05,
      ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
    },
  }),
};

export interface CreatorVideoItem {
  id: string;
  title: string;
  campaignName: string;
  campaignId: string;
  platform: "tiktok" | "instagram" | "youtube";
  views: string;
  rawViews: number;
  earnings: string;
  rawEarnings: number;
  date: string;
  status: "active" | "pending" | "rejected";
  statusLabel: string;
  rejectReason?: string;
  url: string;
}

const initialCreatorVideos: CreatorVideoItem[] = [
  {
    id: "vid-1",
    title: "Review Singkat All New HRV Tipe RS",
    campaignName: "Honda Jakarta Center",
    campaignId: "honda",
    platform: "tiktok",
    views: "18.420",
    rawViews: 18420,
    earnings: "Rp92.100",
    rawEarnings: 92100,
    date: "14 Sep 2026",
    status: "active",
    statusLabel: "Disetujui",
    url: "https://tiktok.com/@kreator/video/73918231",
  },
  {
    id: "vid-2",
    title: "Promo Akhir Tahun Avanza Veloz",
    campaignName: "Toyota Auto2000",
    campaignId: "toyota",
    platform: "instagram",
    views: "12.890",
    rawViews: 12890,
    earnings: "Rp38.670",
    rawEarnings: 38670,
    date: "12 Sep 2026",
    status: "active",
    statusLabel: "Disetujui",
    url: "https://instagram.com/reel/C8_veloz",
  },
  {
    id: "vid-3",
    title: "Test Drive Hyundai Ioniq 5 UGC Contest",
    campaignName: "Hyundai Motors ID",
    campaignId: "hyundai",
    platform: "youtube",
    views: "0",
    rawViews: 0,
    earnings: "Dalam Review",
    rawEarnings: 0,
    date: "15 Sep 2026",
    status: "pending",
    statusLabel: "Menunggu Review",
    url: "https://youtube.com/shorts/ioniq5_rev",
  },
  {
    id: "vid-4",
    title: "Footage B-Roll Pajero Sport Dakar",
    campaignName: "Mitsubishi Dipo",
    campaignId: "mitsubishi",
    platform: "tiktok",
    views: "0",
    rawViews: 0,
    earnings: "Rp0",
    rawEarnings: 0,
    date: "08 Sep 2026",
    status: "rejected",
    statusLabel: "Perlu Revisi",
    rejectReason:
      "Kualitas audio kurang jernih, silakan re-upload dengan mic eksternal atau ganti audio jingle kampanye.",
    url: "https://tiktok.com/@kreator/video/7390192",
  },
];

export function DashboardView({
  initialCampaigns,
  initialSubmissions,
  userStats,
}: {
  initialCampaigns?: any[];
  initialSubmissions?: CreatorVideoItem[];
  userStats?: {
    totalViews?: number | string;
    totalVideos?: number | string;
    availableBalance?: number | string;
    totalEarnings?: number | string;
    approvedCount?: number;
    pendingCount?: number;
    revisionCount?: number;
    totalClicks?: number;
    contactedLeads?: number;
    testDriveLeads?: number;
    soldLeads?: number;
    topClickedCampaigns?: {
      campaignId: string;
      title: string;
      dealerName: string;
      clicks: number;
      sold: number;
    }[];
  };
} = {}) {
  const creatorVideos = initialSubmissions ?? [];
  const router = useRouter();
  const { data: session } = useSession();

  const userName = session?.user?.name?.split(" ")[0] || "Kreator";

  // Video Submissions state
  const [activeVideoTab, setActiveVideoTab] = useState<string>("all");
  const [videoCampaignFilter, setVideoCampaignFilter] = useState<string>("all");
  const [videoSortFilter, setVideoSortFilter] = useState<string>("newest");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const totalViewsNum = Number(userStats?.totalViews ?? 0);
  const totalVideosNum = Number(userStats?.totalVideos ?? creatorVideos.length);
  const approvedNum = Number(userStats?.approvedCount ?? creatorVideos.filter((v) => v.status === "active").length);
  const pendingNum = Number(userStats?.pendingCount ?? creatorVideos.filter((v) => v.status === "pending").length);
  const revisionNum = Number(userStats?.revisionCount ?? creatorVideos.filter((v) => v.status === "rejected").length);
  const totalClicksNum = Number(userStats?.totalClicks ?? 0);
  const contactedLeadsNum = Number(userStats?.contactedLeads ?? 0);
  const testDriveLeadsNum = Number(userStats?.testDriveLeads ?? 0);
  const soldLeadsNum = Number(userStats?.soldLeads ?? 0);
  const inProgressLeads = contactedLeadsNum + testDriveLeadsNum;
  const ctrPercent = totalViewsNum > 0 ? ((totalClicksNum / totalViewsNum) * 100).toFixed(2) : "0.00";
  const topClickedCampaigns = userStats?.topClickedCampaigns ?? [];

  const statCards = [
    {
      label: "Saldo Siap Tarik",
      value: `Rp${Number(userStats?.availableBalance ?? 0).toLocaleString("id-ID")}`,
      sub: `Total reward: Rp${Number(userStats?.totalEarnings ?? 0).toLocaleString("id-ID")}`,
      icon: Banknote,
      glowColor: "rgba(212, 175, 55, 0.08)",
      waveColor: "from-primary/0 via-primary/30 to-primary/0",
      isGold: true,
    },
    {
      label: "Total Tayangan",
      value: totalViewsNum.toLocaleString("id-ID"),
      sub: `${approvedNum} konten terverifikasi`,
      icon: Eye,
      glowColor: "rgba(255, 255, 255, 0.03)",
      waveColor: "from-white/0 via-white/10 to-white/0",
      isGold: false,
    },
    {
      label: "Klik Prospek WA",
      value: totalClicksNum.toLocaleString("id-ID"),
      sub: `${ctrPercent}% CTR · ${soldLeadsNum} Unit Terjual`,
      icon: MousePointerClick,
      glowColor: "rgba(16, 185, 129, 0.06)",
      waveColor: "from-emerald-500/0 via-emerald-500/25 to-emerald-500/0",
      isGold: false,
    },
    {
      label: "Konten & Submisi",
      value: `${totalVideosNum} Video`,
      sub: `${approvedNum} Disetujui · ${pendingNum} Review · ${revisionNum} Revisi`,
      icon: Video,
      glowColor: "rgba(255, 255, 255, 0.03)",
      waveColor: "from-white/0 via-white/10 to-white/0",
      isGold: false,
    },
  ];

  // Filtered Video Submissions
  const filteredVideos = useMemo(() => {
    return creatorVideos
      .filter((v) => {
        if (activeVideoTab !== "all" && v.status !== activeVideoTab) return false;
        if (videoCampaignFilter !== "all" && v.campaignId !== videoCampaignFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (videoSortFilter === "highest_pay") return b.rawEarnings - a.rawEarnings;
        if (videoSortFilter === "views") return b.rawViews - a.rawViews;
        if (videoSortFilter === "oldest") return a.id.localeCompare(b.id);
        return b.id.localeCompare(a.id); // newest
      });
  }, [creatorVideos, activeVideoTab, videoCampaignFilter, videoSortFilter]);

  const handleCopyLink = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast.success("Tautan konten disalin ke clipboard");
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto w-full pb-20 relative">
      {/* 1. Header Hero Section */}
      <motion.div
        initial="hidden"
        animate="show"
        variants={fadeUp}
        custom={0}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-6"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1">
            Kreator Studio
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Selamat datang, <span className="text-primary">{userName}</span>
          </h1>
          <p className="text-sm text-white/50 mt-1">
            Pantau metrik tayangan konten, verifikasi submisi video, saldo reward, dan jelajahi kampanye terbaru.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <Link href="/creator/pendapatan">
            <Button
              variant="outline"
              size="sm"
              className="h-10 px-4 rounded-xl gap-2 text-xs font-semibold border-white/10 bg-[#111316] text-white hover:bg-white/5 hover:border-white/20 transition-all cursor-pointer"
            >
              <Wallet className="size-4 text-primary" />
              <span>Tarik Saldo</span>
            </Button>
          </Link>
          <Link href="/creator/campaigns">
            <Button
              size="sm"
              className="h-10 px-5 rounded-xl gap-2 text-xs font-bold bg-primary text-black hover:bg-primary/90 transition-all cursor-pointer shadow-none"
            >
              <span>Jelajahi Kampanye</span>
              <ArrowUpRight className="size-4" />
            </Button>
          </Link>
        </div>
      </motion.div>

      {/* 2. Four Primary Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial="hidden"
              animate="show"
              variants={fadeUp}
              custom={i + 1}
            >
              <Card className="relative overflow-hidden border-white/5 bg-[#111316] hover:border-white/10 transition-all h-full p-4 sm:p-5 flex flex-col justify-between group">
                <div
                  className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-[150%] h-12 rounded-[100%] blur-[16px] pointer-events-none transition-opacity group-hover:opacity-100 opacity-70"
                  style={{ backgroundColor: stat.glowColor }}
                />
                <div
                  className={`absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r ${stat.waveColor} pointer-events-none`}
                />

                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs sm:text-[13px] font-medium text-white/70">
                    {stat.label}
                  </span>
                  <div
                    className={`size-8 rounded-lg flex items-center justify-center ${
                      stat.isGold
                        ? "bg-primary/10 text-primary border border-primary/20"
                        : "bg-white/5 text-white/70 border border-white/10"
                    }`}
                  >
                    <Icon className="size-4" />
                  </div>
                </div>

                <div className="relative z-10">
                  <div
                    className={`text-xl sm:text-2xl font-bold tracking-tight ${
                      stat.isGold ? "text-primary" : "text-white"
                    }`}
                  >
                    {stat.value}
                  </div>
                  <p className="text-[11px] sm:text-xs text-white/40 mt-1 truncate">
                    {stat.sub}
                  </p>
                </div>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* 3. Analisis Klik & Atribusi Bio Kreator */}
      <motion.div
        initial="hidden"
        animate="show"
        variants={fadeUp}
        custom={5}
        className="w-full"
      >
        <Card className="border-white/5 bg-[#111316] p-5 sm:p-6 rounded-2xl shadow-none">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">
                  KPI & Analisis Klik Bio Kreator
                </h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Live Atribusi WA
                </span>
              </div>
              <p className="text-xs text-white/50 mt-0.5">
                Pelacakan calon pembeli dari profil bio Anda menuju WhatsApp dealer hingga status closing
              </p>
            </div>

            <Link href="/creator/analitik">
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-3.5 rounded-xl gap-1.5 text-xs font-semibold border-white/10 bg-[#0a0a0c] text-white/80 hover:text-white hover:border-primary/40 transition-all cursor-pointer"
              >
                <TrendingUp className="size-3.5 text-primary" />
                <span>Analitik Mendalam</span>
                <ChevronRight className="size-3.5" />
              </Button>
            </Link>
          </div>

          {/* Click Funnel Mini KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
            <div className="rounded-xl bg-[#0a0a0c] border border-white/5 p-3.5">
              <p className="text-[11px] text-white/45 font-medium">Klik Bio → WA</p>
              <p className="text-xl font-bold text-white mt-1">
                {totalClicksNum.toLocaleString("id-ID")}
              </p>
              <p className="text-[11px] text-emerald-400/90 mt-0.5">
                CTR {ctrPercent}% dari views
              </p>
            </div>
            <div className="rounded-xl bg-[#0a0a0c] border border-white/5 p-3.5">
              <p className="text-[11px] text-white/45 font-medium">Diproses Dealer</p>
              <p className="text-xl font-bold text-amber-300 mt-1">
                {inProgressLeads.toLocaleString("id-ID")}
              </p>
              <p className="text-[11px] text-white/40 mt-0.5">
                {contactedLeadsNum} Simulasi · {testDriveLeadsNum} Test Drive
              </p>
            </div>
            <div className="rounded-xl bg-[#0a0a0c] border border-white/5 p-3.5">
              <p className="text-[11px] text-white/45 font-medium">Unit Terjual</p>
              <p className="text-xl font-bold text-primary mt-1">
                {soldLeadsNum.toLocaleString("id-ID")}
              </p>
              <p className="text-[11px] text-white/40 mt-0.5">
                {totalClicksNum > 0
                  ? `${((soldLeadsNum / totalClicksNum) * 100).toFixed(1)}% closing rate`
                  : "Menunggu konversi"}
              </p>
            </div>
            <div className="rounded-xl bg-[#0a0a0c] border border-white/5 p-3.5">
              <p className="text-[11px] text-white/45 font-medium">Menunggu Tindak Lanjut</p>
              <p className="text-xl font-bold text-white/90 mt-1">
                {Math.max(0, totalClicksNum - inProgressLeads - soldLeadsNum).toLocaleString("id-ID")}
              </p>
              <p className="text-[11px] text-white/40 mt-0.5">
                Klik baru belum di-update
              </p>
            </div>
          </div>

          {/* Top Campaigns by Bio Clicks */}
          {topClickedCampaigns.length > 0 ? (
            <div className="rounded-xl bg-[#0a0a0c] border border-white/5 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white/80">
                  Kampanye Penyumbang Klik Terbanyak
                </span>
                <span className="text-[11px] text-white/40">
                  Sumber: Link Bio & Tiket WA
                </span>
              </div>
              <div className="space-y-2.5">
                {topClickedCampaigns.map((item) => {
                  const sharePct =
                    totalClicksNum > 0
                      ? Math.round((item.clicks / totalClicksNum) * 100)
                      : 0;
                  return (
                    <div
                      key={item.campaignId}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2 border-t border-white/5 first:border-t-0 first:pt-0"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-white/45 truncate">
                          {item.dealerName}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 shrink-0 text-xs">
                        <div className="w-24 h-1.5 bg-white/5 rounded-full overflow-hidden hidden sm:block">
                          <div
                            className="h-full bg-emerald-400 rounded-full"
                            style={{ width: `${sharePct}%` }}
                          />
                        </div>
                        <span className="font-semibold text-white tabular-nums">
                          {item.clicks} Klik ({sharePct}%)
                        </span>
                        {item.sold > 0 && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-primary/15 text-primary">
                            {item.sold} Terjual
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-[#0a0a0c] border border-dashed border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-white/55">
                Belum ada klik prospek dari profil bio Anda. Bagikan tautan bio di caption TikTok/Reels agar calon pembeli diarahkan ke WhatsApp dealer secara terlacak.
              </p>
              <Link href="/creator/profile" className="shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs border-white/10 bg-white/5 text-white hover:bg-white/10 cursor-pointer"
                >
                  Atur Profil Bio
                </Button>
              </Link>
            </div>
          )}
        </Card>
      </motion.div>

      {/* 4. Submisi Video Saya (Creator Content Management) */}
      <motion.div initial="hidden" animate="show" variants={fadeUp} custom={7}>
        <Card className="border-white/5 bg-[#111316] rounded-2xl overflow-hidden shadow-none">
          <CardContent className="p-0">
            {/* Section Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-5 sm:p-6 pb-4 gap-4 border-b border-white/5">
              <div>
                <h3 className="text-lg font-bold text-white">Submisi Video Saya</h3>
                <p className="text-xs text-white/50 mt-0.5">
                  Status verifikasi konten, penghitungan views otomatis, dan perolehan reward
                </p>
              </div>

              <div className="flex items-center gap-2.5 text-xs text-white/60 bg-[#0a0a0c] border border-white/5 px-3.5 py-1.5 rounded-full self-start sm:self-auto">
                <RefreshCw className="size-3.5 text-primary" />
                <span>Sinkronisasi Views dalam <strong className="text-white font-mono font-semibold">09:29:32</strong></span>
              </div>
            </div>

            {/* Unified Filter Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 sm:p-6 pb-4 border-b border-white/5 bg-[#0d0f12]">
              {/* Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {[
                  { id: "all", label: "Semua Konten", count: creatorVideos.length },
                  { id: "active", label: "Disetujui", count: creatorVideos.filter((v) => v.status === "active").length },
                  { id: "pending", label: "Menunggu Review", count: creatorVideos.filter((v) => v.status === "pending").length },
                  { id: "rejected", label: "Perlu Revisi", count: creatorVideos.filter((v) => v.status === "rejected").length },
                ].map((tab) => {
                  const isActive = activeVideoTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveVideoTab(tab.id)}
                      className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                        isActive
                          ? "bg-white/10 text-white border border-white/15 shadow-sm"
                          : "text-white/40 hover:text-white/80 hover:bg-white/5 border border-transparent"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono ${
                          isActive
                            ? "bg-primary/20 text-primary font-bold"
                            : "bg-white/5 text-white/40"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Dropdown Filters */}
              <div className="flex items-center gap-2.5 shrink-0">
                <Select
                  value={videoCampaignFilter}
                  onValueChange={setVideoCampaignFilter}
                >
                  <SelectTrigger className="w-[180px] h-9 text-xs bg-[#0a0a0c] border-white/10 hover:border-white/20 transition-colors rounded-xl text-white font-medium">
                    <SelectValue placeholder="Semua Kampanye" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#111316] border-white/10 text-white">
                    <SelectItem value="all">Semua Kampanye</SelectItem>
                    <SelectItem value="honda">Honda Jakarta Center</SelectItem>
                    <SelectItem value="toyota">Toyota Auto2000</SelectItem>
                    <SelectItem value="hyundai">Hyundai Motors ID</SelectItem>
                    <SelectItem value="mitsubishi">Mitsubishi Dipo</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={videoSortFilter}
                  onValueChange={setVideoSortFilter}
                >
                  <SelectTrigger className="w-[155px] h-9 text-xs bg-[#0a0a0c] border-white/10 hover:border-white/20 transition-colors rounded-xl text-white font-medium">
                    <SelectValue placeholder="Urutkan" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#111316] border-white/10 text-white">
                    <SelectItem value="newest">Submisi Terbaru</SelectItem>
                    <SelectItem value="views">Views Tertinggi</SelectItem>
                    <SelectItem value="highest_pay">Reward Tertinggi</SelectItem>
                    <SelectItem value="oldest">Submisi Terlama</SelectItem>
                  </SelectContent>
                </Select>

                {(videoCampaignFilter !== "all" ||
                  videoSortFilter !== "newest" ||
                  activeVideoTab !== "all") && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setActiveVideoTab("all");
                      setVideoCampaignFilter("all");
                      setVideoSortFilter("newest");
                    }}
                    className="text-xs text-white/50 hover:text-white h-9 px-2.5 gap-1 rounded-xl"
                  >
                    <RotateCcw className="size-3.5" />
                    Reset
                  </Button>
                )}
              </div>
            </div>

            {/* Submissions Grid */}
            <div className="p-5 sm:p-6">
              {filteredVideos.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredVideos.map((vid) => (
                    <div
                      key={vid.id}
                      className="rounded-2xl border border-white/5 bg-[#0e1013] p-4 sm:p-5 flex flex-col justify-between gap-3 hover:border-white/15 transition-all"
                    >
                      {/* Top Row: Icon + Title + Status */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="size-10 rounded-xl bg-white/5 flex items-center justify-center shrink-0 mt-0.5 border border-white/10 text-white">
                            {vid.platform === "tiktok" && <TikTokIcon className="size-4" />}
                            {vid.platform === "instagram" && <InstagramIcon className="size-4" />}
                            {vid.platform === "youtube" && <YouTubeIcon className="size-4" />}
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-sm font-bold text-white truncate leading-snug">
                              {vid.title}
                            </h4>
                            <p className="text-xs text-white/40 mt-0.5 truncate">
                              {vid.campaignName} · <span className="font-mono text-[11px] text-white/50">{vid.date}</span>
                            </p>
                          </div>
                        </div>

                        <Badge
                          variant="outline"
                          className={`text-[10px] px-2.5 py-0.5 rounded-full shrink-0 font-semibold ${
                            vid.status === "active"
                              ? "border-primary/30 text-primary bg-primary/10"
                              : vid.status === "pending"
                              ? "border-amber-500/30 text-amber-400 bg-amber-500/10"
                              : "border-rose-500/30 text-rose-400 bg-rose-500/10"
                          }`}
                        >
                          {vid.statusLabel}
                        </Badge>
                      </div>

                      {/* Middle Row: Structured Context Box */}
                      {vid.status === "rejected" ? (
                        <div className="my-1 text-xs text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 flex items-start gap-2.5 leading-relaxed">
                          <div className="size-1.5 rounded-full bg-rose-400 mt-1.5 shrink-0" />
                          <div>
                            <span className="font-semibold text-rose-200 block mb-0.5">Catatan Reviewer:</span>
                            {vid.rejectReason}
                          </div>
                        </div>
                      ) : vid.status === "pending" ? (
                        <div className="my-1 text-xs text-amber-300/80 bg-amber-500/5 border border-amber-500/10 rounded-xl p-3 flex items-start gap-2.5 leading-relaxed">
                          <Clock className="size-3.5 text-amber-400 mt-0.5 shrink-0" />
                          <div>
                            <span className="font-semibold text-amber-300 block mb-0.5">Dalam Proses Validasi:</span>
                            Estimasi waktu review 1x24 jam oleh tim showroom mitra.
                          </div>
                        </div>
                      ) : (
                        <div className="my-1 text-xs text-white/60 bg-white/[0.02] border border-white/5 rounded-xl p-3 flex items-start gap-2.5 leading-relaxed">
                          <Zap className="size-3.5 text-primary mt-0.5 shrink-0" />
                          <div>
                            <span className="font-semibold text-white/90 block mb-0.5">Konten Terverifikasi:</span>
                            Views disinkronkan otomatis setiap 24 jam untuk perhitungan reward.
                          </div>
                        </div>
                      )}

                      {/* Bottom Row: Metrics & Actions */}
                      <div className="flex items-center justify-between pt-3 border-t border-white/5 text-xs">
                        <div className="flex items-center gap-4">
                          <span className="text-white/50">
                            Views: <strong className="text-white font-semibold">{vid.views}</strong>
                          </span>
                          <span className="text-white/50">
                            Reward: <strong className="text-primary font-semibold">{vid.earnings}</strong>
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCopyLink(vid.url, vid.id)}
                            className="h-7 text-[11px] text-white/50 hover:text-white hover:bg-white/5 px-2.5 gap-1 rounded-lg"
                          >
                            {copiedId === vid.id ? (
                              <>
                                <CheckCheck className="size-3 text-primary" />
                                <span className="text-primary">Tersalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="size-3" />
                                <span>Salin</span>
                              </>
                            )}
                          </Button>
                          <a
                            href={vid.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-7 text-[11px] text-white/70 hover:text-white bg-white/5 hover:bg-white/10 px-2.5 rounded-lg flex items-center gap-1 transition-colors"
                          >
                            <ExternalLink className="size-3" />
                            <span>Lihat</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-transparent py-14 text-center">
                  <p className="text-xs text-white/40 mb-3">
                    Belum ada submisi konten yang sesuai dengan filter ini.
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setActiveVideoTab("all");
                      setVideoCampaignFilter("all");
                      setVideoSortFilter("newest");
                    }}
                    className="text-xs border-white/10 text-white hover:bg-white/5 rounded-xl"
                  >
                    Reset Filter
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
