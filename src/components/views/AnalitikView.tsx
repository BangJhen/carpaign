"use client";

import { motion, type Variants } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  FileSpreadsheet,
  MousePointerClick,
  CheckCircle2,
  Calendar,
  Loader2,
  BarChart3,
  Award,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import { useMemo, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  TikTokIcon,
  InstagramIcon,
  YouTubeIcon,
} from "@/components/ui/social-icons";

export interface AnalyticsSubmissionRow {
  id: string;
  campaignId: string;
  campaignTitle: string;
  dealerName: string;
  platform: string;
  reportedViews: number;
  compensation: number;
  status: string;
  createdAt: string;
}

export interface AnalyticsClickRow {
  id: string;
  campaignId: string;
  campaignTitle: string;
  dealerName: string;
  status: string;
  createdAt: string;
}

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.05,
      duration: 0.4,
      ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
    },
  }),
};

const rangeLabels: Record<string, string> = {
  "7_days": "7 hari terakhir",
  "28_days": "28 hari terakhir",
  "90_days": "90 hari terakhir",
  this_month: "Bulan ini",
  all_time: "Semua waktu",
};

function getRangeCutoff(range: string): Date | null {
  const now = new Date();
  if (range === "all_time") return null;
  if (range === "this_month") {
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }
  const days = range === "7_days" ? 7 : range === "90_days" ? 90 : 28;
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - days);
  cutoff.setHours(0, 0, 0, 0);
  return cutoff;
}

const triggerDownload = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();

  setTimeout(() => {
    if (document.body.contains(link)) {
      document.body.removeChild(link);
    }
    URL.revokeObjectURL(url);
  }, 10000);
};

interface ChartPoint {
  date: string;
  views: number;
  clicks: number;
  growth: number;
}

const generateXlsxReport = async (
  periodLabel: string,
  formattedDate: string,
  metrics: {
    ctr: string;
    approvalRate: string;
    avgViews: string;
    closingRate: string;
  },
  chartData: ChartPoint[]
) => {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = "Carpaign Indonesia";
  wb.lastModifiedBy = "Carpaign Platform";
  wb.created = new Date();
  wb.modified = new Date();

  const ws = wb.addWorksheet("Laporan Analitik", {
    views: [{ showGridLines: true }],
    properties: { defaultRowHeight: 20 },
  });

  ws.columns = [
    { key: "colA", width: 8 },
    { key: "colB", width: 22 },
    { key: "colC", width: 24 },
    { key: "colD", width: 22 },
    { key: "colE", width: 24 },
  ];

  ws.mergeCells("A2:E2");
  const titleCell = ws.getCell("A2");
  titleCell.value = "CARPAIGN  |  LAPORAN ANALITIK EFEKTIVITAS KREATOR";
  titleCell.font = {
    name: "Segoe UI",
    size: 14,
    bold: true,
    color: { argb: "FFD4AF37" },
  };
  titleCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF111316" },
  };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(2).height = 36;

  ws.mergeCells("A3:E3");
  const subCell = ws.getCell("A3");
  subCell.value =
    "Rekapitulasi rasio efisiensi konten, klik prospek WhatsApp, dan tren harian.";
  subCell.font = {
    name: "Segoe UI",
    size: 10,
    italic: true,
    color: { argb: "FF94A3B8" },
  };
  subCell.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1A1C20" },
  };
  subCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(3).height = 22;

  const metaRow = ws.getRow(5);
  metaRow.values = [
    "",
    "Periode Laporan:",
    periodLabel,
    "Waktu Unduh:",
    `${formattedDate} WIB`,
  ];
  metaRow.height = 20;

  ws.mergeCells("A7:E7");
  const kpiHeader = ws.getCell("A7");
  kpiHeader.value = "RINGKASAN RASIO EFEKTIVITAS (KPI)";
  kpiHeader.font = {
    name: "Segoe UI",
    bold: true,
    size: 11,
    color: { argb: "FF1E293B" },
  };
  kpiHeader.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FFF1F5F9" },
  };
  kpiHeader.alignment = { vertical: "middle", indent: 1 };
  ws.getRow(7).height = 24;

  const kpis = [
    { col: "B", title: "RASIO KLIK (CTR)", val: metrics.ctr, color: "FF047857" },
    { col: "C", title: "APPROVAL RATE", val: metrics.approvalRate, color: "FF1E293B" },
    { col: "D", title: "RATA-RATA VIEWS", val: metrics.avgViews, color: "FFB45309" },
    { col: "E", title: "CLOSING RATE", val: metrics.closingRate, color: "FF047857" },
  ];

  kpis.forEach((k) => {
    const tCell = ws.getCell(`${k.col}8`);
    tCell.value = k.title;
    tCell.font = {
      name: "Segoe UI",
      size: 9,
      bold: true,
      color: { argb: "FF64748B" },
    };
    tCell.alignment = { horizontal: "center", vertical: "middle" };
    tCell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFF8FAFC" },
    };

    const vCell = ws.getCell(`${k.col}9`);
    vCell.value = k.val;
    vCell.font = {
      name: "Segoe UI",
      size: 14,
      bold: true,
      color: { argb: k.color },
    };
    vCell.alignment = { horizontal: "center", vertical: "middle" };
  });

  ws.getRow(8).height = 20;
  ws.getRow(9).height = 28;

  const tableHeaderRow = ws.getRow(12);
  tableHeaderRow.values = [
    "No",
    "Tanggal",
    "Penayangan (Views)",
    "Klik Prospek WA",
    "Pertumbuhan Views (%)",
  ];
  tableHeaderRow.height = 26;
  tableHeaderRow.eachCell((cell) => {
    cell.font = {
      name: "Segoe UI",
      bold: true,
      size: 10,
      color: { argb: "FFFFFFFF" },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1E293B" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
  });

  chartData.forEach((row, idx) => {
    const r = ws.getRow(13 + idx);
    r.values = [
      idx + 1,
      row.date,
      row.views,
      row.clicks,
      `${row.growth >= 0 ? "+" : ""}${row.growth}%`,
    ];
    r.height = 22;
  });

  const buffer = await wb.xlsx.writeBuffer();
  return buffer as ArrayBuffer;
};

export function AnalitikView({
  submissions = [],
  clicks = [],
}: {
  submissions?: AnalyticsSubmissionRow[];
  clicks?: AnalyticsClickRow[];
} = {}) {
  const [chartTab, setChartTab] = useState<"views" | "clicks" | "growth">("views");
  const [timeRange, setTimeRange] = useState("28_days");
  const [isExporting, setIsExporting] = useState(false);

  const {
    filteredSubs,
    filteredClicks,
    chartData,
    ctrStr,
    approvalRateStr,
    avgViewsNum,
    closingRateStr,
    soldCount,
    approvedCount,
    platformBreakdown,
    campaignBreakdown,
    insights,
  } = useMemo(() => {
    const cutoff = getRangeCutoff(timeRange);
    const fSubs = cutoff
      ? submissions.filter((s) => new Date(s.createdAt) >= cutoff)
      : submissions;
    const fClicks = cutoff
      ? clicks.filter((c) => new Date(c.createdAt) >= cutoff)
      : clicks;

    const totalViews = fSubs.reduce((acc, s) => acc + (s.reportedViews || 0), 0);
    const totalClicks = fClicks.length;
    const approved = fSubs.filter((s) => s.status === "approved").length;
    const sold = fClicks.filter((c) => c.status === "terjual").length;

    const ctr =
      totalViews > 0 ? `${((totalClicks / totalViews) * 100).toFixed(2)}%` : "0.00%";
    const appRate =
      fSubs.length > 0 ? `${Math.round((approved / fSubs.length) * 100)}%` : "0%";
    const avgV = fSubs.length > 0 ? Math.round(totalViews / fSubs.length) : 0;
    const closeRate =
      totalClicks > 0 ? `${((sold / totalClicks) * 100).toFixed(1)}%` : "0.0%";

    // Build daily series grouped by date
    const dayMap = new Map<string, { ts: number; date: string; views: number; clicks: number }>();

    for (const s of fSubs) {
      const d = new Date(s.createdAt);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
      const prev = dayMap.get(key);
      if (prev) {
        prev.views += s.reportedViews || 0;
      } else {
        dayMap.set(key, {
          ts: new Date(key).getTime(),
          date: label,
          views: s.reportedViews || 0,
          clicks: 0,
        });
      }
    }

    for (const c of fClicks) {
      const d = new Date(c.createdAt);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
      const prev = dayMap.get(key);
      if (prev) {
        prev.clicks += 1;
      } else {
        dayMap.set(key, {
          ts: new Date(key).getTime(),
          date: label,
          views: 0,
          clicks: 1,
        });
      }
    }

    const sortedDays = Array.from(dayMap.values()).sort((a, b) => a.ts - b.ts);
    const series: ChartPoint[] = sortedDays.map((item, idx) => {
      const prevViews = idx > 0 ? sortedDays[idx - 1].views : 0;
      const growth =
        prevViews > 0
          ? Math.round(((item.views - prevViews) / prevViews) * 100)
          : item.views > 0
          ? 100
          : 0;
      return {
        date: item.date,
        views: item.views,
        clicks: item.clicks,
        growth,
      };
    });

    // Platform breakdown
    const platMap = new Map<
      string,
      { platform: string; count: number; views: number; approved: number }
    >();
    for (const s of fSubs) {
      const norm = s.platform.toLowerCase().includes("instagram")
        ? "Instagram Reels"
        : s.platform.toLowerCase().includes("youtube")
        ? "YouTube Shorts"
        : "TikTok";
      const cur = platMap.get(norm) || { platform: norm, count: 0, views: 0, approved: 0 };
      cur.count += 1;
      cur.views += s.reportedViews || 0;
      if (s.status === "approved") cur.approved += 1;
      platMap.set(norm, cur);
    }
    const platList = Array.from(platMap.values())
      .map((p) => ({
        ...p,
        avgViews: p.count > 0 ? Math.round(p.views / p.count) : 0,
        sharePct: totalViews > 0 ? Math.round((p.views / totalViews) * 100) : 0,
      }))
      .sort((a, b) => b.views - a.views);

    // Campaign effectiveness matrix
    const campMap = new Map<
      string,
      {
        campaignId: string;
        title: string;
        dealerName: string;
        videos: number;
        views: number;
        clicks: number;
        sold: number;
      }
    >();
    for (const s of fSubs) {
      const cur = campMap.get(s.campaignId) || {
        campaignId: s.campaignId,
        title: s.campaignTitle,
        dealerName: s.dealerName,
        videos: 0,
        views: 0,
        clicks: 0,
        sold: 0,
      };
      cur.videos += 1;
      cur.views += s.reportedViews || 0;
      campMap.set(s.campaignId, cur);
    }
    for (const c of fClicks) {
      const cur = campMap.get(c.campaignId) || {
        campaignId: c.campaignId,
        title: c.campaignTitle,
        dealerName: c.dealerName,
        videos: 0,
        views: 0,
        clicks: 0,
        sold: 0,
      };
      cur.clicks += 1;
      if (c.status === "terjual") cur.sold += 1;
      campMap.set(c.campaignId, cur);
    }
    const campList = Array.from(campMap.values())
      .map((c) => ({
        ...c,
        ctr: c.views > 0 ? ((c.clicks / c.views) * 100).toFixed(2) : "0.00",
      }))
      .sort((a, b) => b.clicks - a.clicks || b.views - a.views);

    // Automated actionable insights
    const autoInsights: { title: string; detail: string; tone: "gold" | "emerald" | "neutral" }[] = [];
    if (platList.length > 0) {
      const topPlat = platList[0];
      autoInsights.push({
        title: `Platform Terkuat: ${topPlat.platform}`,
        detail: `Menyumbang ${topPlat.sharePct}% dari total tayangan (${topPlat.views.toLocaleString("id-ID")} views) dengan rata-rata ${topPlat.avgViews.toLocaleString("id-ID")} views per video.`,
        tone: "gold",
      });
    } else {
      autoInsights.push({
        title: "Belum Ada Data Konten di Periode Ini",
        detail: "Mulai submit konten kampanye Anda untuk melihat analisis performa platform terbaik.",
        tone: "neutral",
      });
    }

    if (campList.length > 0 && campList[0].clicks > 0) {
      const topCamp = campList[0];
      autoInsights.push({
        title: `Kampanye Paling Efektif: ${topCamp.title}`,
        detail: `Menghasilkan ${topCamp.clicks} klik prospek ke WhatsApp ${topCamp.dealerName} (CTR ${topCamp.ctr}%${topCamp.sold > 0 ? `, ${topCamp.sold} terjual` : ""}).`,
        tone: "emerald",
      });
    } else {
      autoInsights.push({
        title: "Optimalkan Traffic ke Link Bio Anda",
        detail:
          totalViews > 0
            ? "Konten Anda sudah mendapatkan tayangan, namun belum menghasilkan klik prospek WA pada periode ini. Arahkan audiens ke link bio di 3 detik pertama & caption."
            : "Sematkan tautan profil Carpaign di bio TikTok/IG agar penonton bisa langsung menghubungi dealer.",
        tone: "neutral",
      });
    }

    if (fSubs.length > 0) {
      const appPct = Math.round((approved / fSubs.length) * 100);
      autoInsights.push({
        title: appPct >= 80 ? "Kualitas Brief Sangat Baik" : "Perhatikan Panduan Brief Dealer",
        detail: `${appPct}% submisi (${approved} dari ${fSubs.length} video) disetujui dealer. ${
          appPct < 80
            ? "Pastikan rasio aspek, pencahayaan, dan call-to-action sesuai arahan brief agar reward cair lebih cepat."
            : "Pertahankan konsistensi visual dan durasi hook untuk menjaga tingkat approval tinggi."
        }`,
        tone: appPct >= 80 ? "emerald" : "gold",
      });
    }

    return {
      filteredSubs: fSubs,
      filteredClicks: fClicks,
      chartData: series,
      ctrStr: ctr,
      approvalRateStr: appRate,
      avgViewsNum: avgV,
      closingRateStr: closeRate,
      soldCount: sold,
      approvedCount: approved,
      platformBreakdown: platList,
      campaignBreakdown: campList,
      insights: autoInsights,
    };
  }, [submissions, clicks, timeRange]);

  const handleExportXLSX = async () => {
    setIsExporting(true);
    try {
      const now = new Date();
      const formattedDate = new Intl.DateTimeFormat("id-ID", {
        dateStyle: "long",
        timeStyle: "short",
      }).format(now);

      const periodLabel = rangeLabels[timeRange] || "28 hari terakhir";
      const dateSlug = now.toISOString().split("T")[0];

      const buffer = await generateXlsxReport(
        periodLabel,
        formattedDate,
        {
          ctr: ctrStr,
          approvalRate: approvalRateStr,
          avgViews: `${avgViewsNum.toLocaleString("id-ID")} / Video`,
          closingRate: closingRateStr,
        },
        chartData
      );

      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      triggerDownload(blob, `laporan_analitik_carpaign_${timeRange}_${dateSlug}.xlsx`);
      toast.success("Laporan Excel (.xlsx) berhasil diunduh");
    } catch (error) {
      console.error("Gagal mengekspor laporan Excel:", error);
      toast.error("Gagal membuat laporan Excel.");
    } finally {
      setIsExporting(false);
    }
  };

  const metricCards = [
    {
      label: "Rasio Klik (CTR Views → WA)",
      value: ctrStr,
      sub: `${filteredClicks.length} klik prospek pada periode ini`,
      icon: MousePointerClick,
      glowColor: "rgba(16, 185, 129, 0.08)",
      waveColor: "from-emerald-500/0 via-emerald-500/30 to-emerald-500/0",
      valueColor: "text-emerald-400",
    },
    {
      label: "Tingkat Approval Konten",
      value: approvalRateStr,
      sub: `${approvedCount} dari ${filteredSubs.length} submisi lolos`,
      icon: CheckCircle2,
      glowColor: "rgba(212, 175, 55, 0.08)",
      waveColor: "from-primary/0 via-primary/25 to-primary/0",
      valueColor: "text-foreground",
    },
    {
      label: "Rata-Rata Views / Konten",
      value: avgViewsNum.toLocaleString("id-ID"),
      sub: "Daya jangkau rata-rata per video",
      icon: BarChart3,
      glowColor: "rgba(255, 255, 255, 0.03)",
      waveColor: "from-white/0 via-white/10 to-white/0",
      valueColor: "text-foreground",
    },
    {
      label: "Konversi Klik → Closing",
      value: closingRateStr,
      sub: `${soldCount} unit terjual teratribusi`,
      icon: Award,
      glowColor: "rgba(212, 175, 55, 0.06)",
      waveColor: "from-primary/0 via-primary/20 to-primary/0",
      valueColor: "text-primary",
    },
  ];

  const activeDataKey =
    chartTab === "views" ? "views" : chartTab === "clicks" ? "clicks" : "growth";
  const activeStroke =
    chartTab === "views" ? "#D4AF37" : chartTab === "clicks" ? "#10B981" : "#60A5FA";

  return (
    <div className="flex flex-col gap-8 max-w-[1200px] mx-auto w-full pb-20 relative">
      {/* Header Section */}
      <motion.div
        initial="hidden"
        animate="show"
        variants={fadeUp}
        custom={0}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h2 className="text-2xl sm:text-[28px] font-bold text-foreground tracking-tight">
            Analitik & Insight Performa
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Evaluasi efektivitas konversi, performa per platform, dan tren tayangan vs klik prospek Anda.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="bg-[#1A1C20] border-white/10 hover:bg-white/5 text-foreground justify-between w-[180px] h-10 rounded-xl text-xs">
              <div className="flex items-center gap-2">
                <Calendar className="size-3.5 text-muted-foreground shrink-0" />
                <SelectValue placeholder="28 hari terakhir" />
              </div>
            </SelectTrigger>
            <SelectContent className="bg-[#1A1C20] border-white/10 text-white text-xs">
              <SelectItem value="7_days">7 hari terakhir</SelectItem>
              <SelectItem value="28_days">28 hari terakhir</SelectItem>
              <SelectItem value="90_days">90 hari terakhir</SelectItem>
              <SelectItem value="this_month">Bulan ini</SelectItem>
              <SelectItem value="all_time">Semua waktu</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            onClick={handleExportXLSX}
            disabled={isExporting}
            className="bg-[#1A1C20] border-white/10 hover:bg-white/10 hover:border-primary/40 text-foreground h-10 px-4 rounded-xl gap-2 text-xs font-medium transition-all"
          >
            {isExporting ? (
              <>
                <Loader2 className="size-4 animate-spin text-primary" />
                <span>Menyusun XLSX...</span>
              </>
            ) : (
              <>
                <FileSpreadsheet className="size-4 text-primary" />
                <span>Export Excel (.xlsx)</span>
              </>
            )}
          </Button>
        </div>
      </motion.div>

      {/* 4 Efficiency KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metricCards.map((card, i) => (
          <motion.div key={card.label} initial="hidden" animate="show" variants={fadeUp} custom={i + 1}>
            <Card className="relative overflow-hidden border-white/5 bg-[#111316] h-[132px] flex flex-col justify-between transition-all hover:bg-[#15181c] group">
              <div
                className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-[150%] h-12 rounded-[100%] blur-[15px] pointer-events-none transition-opacity group-hover:opacity-80 opacity-50"
                style={{ backgroundColor: card.glowColor }}
              />
              <div
                className={`absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r ${card.waveColor} pointer-events-none opacity-50 group-hover:opacity-100 transition-opacity`}
              />

              <CardContent className="p-5 h-full flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground/85">{card.label}</span>
                  <card.icon className="size-4 text-white/60 shrink-0" />
                </div>

                <div className="relative z-10">
                  <p className={`text-2xl sm:text-3xl font-bold tracking-tight leading-none ${card.valueColor}`}>
                    {card.value}
                  </p>
                  <p className="text-[11px] text-white/45 mt-1.5 truncate">{card.sub}</p>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Main Trend Chart */}
      <motion.div initial="hidden" animate="show" variants={fadeUp} custom={5}>
        <Card className="border border-white/5 bg-[#111316] overflow-hidden rounded-2xl p-5 sm:p-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-lg font-bold text-foreground tracking-tight">
                {chartTab === "views"
                  ? "Tren Tayangan Harian"
                  : chartTab === "clicks"
                  ? "Tren Klik Prospek WhatsApp"
                  : "Pertumbuhan Tayangan (%)"}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {chartTab === "views"
                  ? "Akumulasi penayangan konten berdasarkan tanggal submisi"
                  : chartTab === "clicks"
                  ? "Jumlah calon pembeli yang mengklik tautan WhatsApp dealer dari bio Anda"
                  : "Persentase perubahan tayangan dibanding hari aktif sebelumnya"}
              </p>
            </div>

            <div className="flex items-center bg-[#1A1C20] rounded-xl p-1 border border-white/5 self-start">
              <button
                onClick={() => setChartTab("views")}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  chartTab === "views"
                    ? "bg-primary text-black"
                    : "text-muted-foreground hover:text-white"
                }`}
              >
                Tayangan
              </button>
              <button
                onClick={() => setChartTab("clicks")}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  chartTab === "clicks"
                    ? "bg-emerald-500 text-black"
                    : "text-muted-foreground hover:text-white"
                }`}
              >
                Klik WA
              </button>
              <button
                onClick={() => setChartTab("growth")}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  chartTab === "growth"
                    ? "bg-blue-400 text-black"
                    : "text-muted-foreground hover:text-white"
                }`}
              >
                Pertumbuhan
              </button>
            </div>
          </div>

          {chartData.length > 0 ? (
            <div className="w-full h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="analyticAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={activeStroke} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={activeStroke} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "rgba(255,255,255,0.45)", fontSize: 11 }}
                    dy={8}
                  />
                  <YAxis
                    orientation="right"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "rgba(255,255,255,0.45)", fontSize: 11 }}
                    tickFormatter={(value) =>
                      chartTab === "growth"
                        ? `${value}%`
                        : value >= 1000
                        ? `${(value / 1000).toFixed(1)}K`
                        : `${value}`
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1A1C20",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: "10px",
                      color: "#fff",
                    }}
                    formatter={(value: unknown) => {
                      const num = Number(value) || 0;
                      if (chartTab === "views") return [`${num.toLocaleString("id-ID")} Views`, "Tayangan"];
                      if (chartTab === "clicks") return [`${num.toLocaleString("id-ID")} Klik`, "Prospek WA"];
                      return [`${num}%`, "Pertumbuhan"];
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey={activeDataKey}
                    stroke={activeStroke}
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#analyticAreaGrad)"
                    activeDot={{ r: 5, fill: activeStroke, stroke: "#fff", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-[220px] flex flex-col items-center justify-center text-center border border-dashed border-white/10 rounded-xl p-6">
              <TrendingUp className="size-8 text-white/25 mb-2" />
              <p className="text-sm font-semibold text-white/80">
                Belum ada aktivitas pada rentang waktu ini
              </p>
              <p className="text-xs text-white/45 mt-1 max-w-md">
                Ubah rentang waktu ke &ldquo;Semua waktu&rdquo; atau mulai submit konten kampanye dan bagikan link bio Anda.
              </p>
            </div>
          )}
        </Card>
      </motion.div>

      {/* Insights & Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Platform Distribution */}
        <motion.div initial="hidden" animate="show" variants={fadeUp} custom={6}>
          <Card className="border border-white/5 bg-[#111316] rounded-2xl p-5 sm:p-6 h-full flex flex-col gap-4">
            <div>
              <h3 className="text-sm font-bold text-white">Distribusi per Platform</h3>
              <p className="text-xs text-white/45 mt-0.5">
                Kontribusi tayangan & rata-rata performa tiap kanal
              </p>
            </div>

            {platformBreakdown.length > 0 ? (
              <div className="space-y-4">
                {platformBreakdown.map((p) => (
                  <div key={p.platform} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2 font-semibold text-white">
                        {p.platform === "TikTok" ? (
                          <TikTokIcon className="size-3.5" />
                        ) : p.platform === "Instagram Reels" ? (
                          <InstagramIcon className="size-3.5" />
                        ) : (
                          <YouTubeIcon className="size-3.5" />
                        )}
                        <span>{p.platform}</span>
                      </div>
                      <span className="text-white/70 font-mono">
                        {p.views.toLocaleString("id-ID")} views ({p.sharePct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${Math.max(4, p.sharePct)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-white/40">
                      {p.count} konten · rata-rata {p.avgViews.toLocaleString("id-ID")} views/video
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-white/45 my-auto py-8 text-center">
                Belum ada distribusi platform pada periode ini.
              </p>
            )}
          </Card>
        </motion.div>

        {/* Campaign Effectiveness Matrix */}
        <motion.div initial="hidden" animate="show" variants={fadeUp} custom={7} className="lg:col-span-2">
          <Card className="border border-white/5 bg-[#111316] rounded-2xl p-5 sm:p-6 h-full flex flex-col gap-4">
            <div>
              <h3 className="text-sm font-bold text-white">Efektivitas per Kampanye</h3>
              <p className="text-xs text-white/45 mt-0.5">
                Perbandingan tayangan, klik prospek WA, CTR, dan closing tiap kampanye
              </p>
            </div>

            {campaignBreakdown.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/5 text-[11px] uppercase tracking-wider text-white/40">
                      <th className="pb-2.5 font-semibold">Kampanye</th>
                      <th className="pb-2.5 font-semibold text-right">Views</th>
                      <th className="pb-2.5 font-semibold text-right">Klik WA</th>
                      <th className="pb-2.5 font-semibold text-right">CTR</th>
                      <th className="pb-2.5 font-semibold text-right">Closing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {campaignBreakdown.slice(0, 6).map((c) => (
                      <tr key={c.campaignId} className="hover:bg-white/[0.02]">
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-white truncate max-w-[220px]">{c.title}</p>
                          <p className="text-[11px] text-white/45 truncate max-w-[220px]">{c.dealerName}</p>
                        </td>
                        <td className="py-3 text-right font-mono text-white/80">
                          {c.views.toLocaleString("id-ID")}
                        </td>
                        <td className="py-3 text-right font-semibold text-emerald-400">
                          {c.clicks}
                        </td>
                        <td className="py-3 text-right font-mono text-white/70">{c.ctr}%</td>
                        <td className="py-3 text-right font-semibold text-primary">
                          {c.sold}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-white/45 my-auto py-8 text-center">
                Belum ada kampanye dengan data tayangan atau klik pada periode ini.
              </p>
            )}
          </Card>
        </motion.div>
      </div>

      {/* Actionable Insights Strip */}
      <motion.div initial="hidden" animate="show" variants={fadeUp} custom={8}>
        <Card className="border border-white/5 bg-[#111316] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="size-4 text-primary" />
            <h3 className="text-sm font-bold text-white">Insight & Rekomendasi Otomatis</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {insights.map((ins) => (
              <div
                key={ins.title}
                className={`rounded-xl p-4 border ${
                  ins.tone === "gold"
                    ? "bg-primary/5 border-primary/20"
                    : ins.tone === "emerald"
                    ? "bg-emerald-500/5 border-emerald-500/20"
                    : "bg-white/[0.02] border-white/10"
                }`}
              >
                <p className="text-xs font-bold text-white">{ins.title}</p>
                <p className="text-xs text-white/60 mt-1.5 leading-relaxed">{ins.detail}</p>
              </div>
            ))}
          </div>
        </Card>
      </motion.div>
    </div>
  );
}
