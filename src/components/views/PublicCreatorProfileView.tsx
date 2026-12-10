"use client";

import { useState } from "react";
import {
  MapPin,
  Share2,
  Check,
  ChevronRight,
  User,
  ShieldCheck,
  Car,
  Sparkles,
} from "lucide-react";
import { TikTokIcon, InstagramIcon, YouTubeIcon } from "@/components/ui/social-icons";
import type { PublicCreatorProfile, PublicPromotedCampaign } from "@/app/actions/publicCreator";
import { toast } from "sonner";
import Link from "next/link";

type CampaignCategoryFilter = "all" | "UGC & Review" | "Clip & Publish" | "Shoot & Edit";

const THEME_STYLES = {
  gold: {
    accent: "#D4AF37",
    badgeBg: "bg-[#D4AF37]/15 border-[#D4AF37]/30 text-[#D4AF37]",
    pillActive: "bg-[#D4AF37] text-black border-[#D4AF37]",
    glow: "from-[#D4AF37]/15 via-transparent to-transparent",
    ring: "ring-[#D4AF37]/40",
  },
  emerald: {
    accent: "#10B981",
    badgeBg: "bg-emerald-500/15 border-emerald-500/30 text-emerald-400",
    pillActive: "bg-emerald-400 text-black border-emerald-400",
    glow: "from-emerald-500/15 via-transparent to-transparent",
    ring: "ring-emerald-400/40",
  },
  crimson: {
    accent: "#F43F5E",
    badgeBg: "bg-rose-500/15 border-rose-500/30 text-rose-400",
    pillActive: "bg-rose-500 text-white border-rose-500",
    glow: "from-rose-500/15 via-transparent to-transparent",
    ring: "ring-rose-400/40",
  },
  silver: {
    accent: "#E5E7EB",
    badgeBg: "bg-white/10 border-white/25 text-white",
    pillActive: "bg-white text-black border-white",
    glow: "from-white/10 via-transparent to-transparent",
    ring: "ring-white/30",
  },
} as const;

export function PublicCreatorProfileView({ profile }: { profile: PublicCreatorProfile }) {
  const [copied, setCopied] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<CampaignCategoryFilter>("all");

  const bioLayout = profile.bioLayout ?? {
    layout: "bento",
    theme: "gold",
    headline: "Pilih unit mobil di bawah untuk info promo & test drive via WhatsApp",
    showLocation: true,
    showSocials: true,
  };

  const theme = THEME_STYLES[bioLayout.theme || "gold"] || THEME_STYLES.gold;
  const layoutMode = bioLayout.layout || "bento";

  const displayName = profile.fullName || profile.username || "Kreator Otomotif";
  const slug = profile.referralCode || profile.username || "kreator";
  const allPromoted = profile.promotedCampaigns || [];

  const filteredPromoted =
    categoryFilter === "all"
      ? allPromoted
      : allPromoted.filter((item) => item.type === categoryFilter);

  const handleCopyProfileLink = () => {
    const url = typeof window !== "undefined" ? `${window.location.origin}/${slug}` : `https://carpaign.vercel.app/${slug}`;
    navigator.clipboard.writeText(url).catch(() => {});
    setCopied(true);
    toast.success("Tautan Bio Kreator disalin!", { description: url });
    setTimeout(() => setCopied(false), 2000);
  };

  const renderCard = (item: PublicPromotedCampaign, variant: "list" | "bento" | "featured", idx: number = 0) => {
    const href = `/${slug}/campaign/${item.id}`;
    const cardKey = `${variant}-${String(item.id)}-${idx}`;

    if (variant === "list") {
      return (
        <Link
          key={cardKey}
          href={href}
          className="group flex items-center gap-3.5 rounded-2xl border border-white/10 bg-[#17191D]/90 p-2.5 transition-all hover:border-white/25 hover:bg-[#1C1F24] active:scale-[0.99]"
        >
          <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-black/40">
            <img
              src={item.image}
              alt={item.vehicle}
              className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[9px] font-bold ${theme.badgeBg}`}>
                {item.type}
              </span>
              <span className="truncate text-[10px] text-white/45">{item.brand}</span>
            </div>
            <p className="truncate text-sm font-bold text-white">{item.vehicle}</p>
            <p className="truncate text-[11px] font-medium text-white/60 mt-0.5">{item.promoHighlight}</p>
          </div>
          <ChevronRight className="size-4 shrink-0 text-white/35 group-hover:text-white transition-colors mr-1" />
        </Link>
      );
    }

    if (variant === "bento") {
      return (
        <Link
          key={cardKey}
          href={href}
          className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#17191D]/90 transition-all hover:border-white/25 hover:bg-[#1C1F24] active:scale-[0.98]"
        >
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-black/40">
            <img
              src={item.image}
              alt={item.vehicle}
              className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
            <span className={`absolute top-2 left-2 rounded-md border px-1.5 py-0.5 text-[9px] font-bold backdrop-blur-md ${theme.badgeBg}`}>
              {item.type}
            </span>
          </div>
          <div className="flex flex-1 flex-col justify-between p-3">
            <div>
              <p className="text-[10px] text-white/45 truncate">{item.brand}</p>
              <p className="text-xs font-bold text-white line-clamp-2 mt-0.5 leading-snug">{item.vehicle}</p>
            </div>
            <div className="mt-2 pt-2 border-t border-white/[0.06] flex items-center justify-between gap-1">
              <span className="text-[10px] font-semibold text-white/75 truncate">{item.promoHighlight}</span>
              <ChevronRight className="size-3.5 shrink-0 text-white/40 group-hover:text-white" />
            </div>
          </div>
        </Link>
      );
    }

    // Featured hero card
    return (
      <Link
        key={cardKey}
        href={href}
        className="group relative flex flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#17191D] transition-all hover:border-white/30 active:scale-[0.99]"
      >
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-black/50">
          <img
            src={item.image}
            alt={item.vehicle}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#17191D] via-black/20 to-transparent" />
          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-md ${theme.badgeBg}`}>
              <Sparkles className="size-2.5" /> Sorotan Utama
            </span>
          </div>
        </div>
        <div className="p-4 pt-2">
          <p className="text-[11px] text-white/50">{item.brand} · {item.location}</p>
          <h3 className="text-base font-bold text-white mt-0.5">{item.vehicle}</h3>
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
            <span className="text-xs font-semibold text-white/90 truncate">{item.promoHighlight}</span>
            <span className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold ${theme.pillActive}`}>
              Lihat Unit
            </span>
          </div>
        </div>
      </Link>
    );
  };

  return (
    <div className="min-h-screen bg-[#090A0D] text-white font-sans antialiased relative overflow-x-hidden">
      {/* Subtle Ambient Background Glow */}
      <div className={`pointer-events-none fixed inset-x-0 top-0 h-80 bg-gradient-to-b ${theme.glow} opacity-80`} />

      {/* Mobile-First Linktree / Bento Shell */}
      <main className="relative mx-auto w-full max-w-[440px] min-h-screen px-4 pt-5 pb-16 flex flex-col gap-5 sm:border-x sm:border-white/[0.06] sm:bg-[#0D0F13]/80 sm:backdrop-blur-xl">
        {/* Top Utility Bar */}
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center">
            <img
              src="/carpaign-logo.png"
              alt="Carpaign Logo"
              className="h-7 w-auto object-contain"
            />
          </Link>
          <button
            type="button"
            onClick={handleCopyProfileLink}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-white/80 hover:bg-white/10 transition-colors cursor-pointer"
          >
            {copied ? <Check className="size-3 text-emerald-400" /> : <Share2 className="size-3" />}
            <span>{copied ? "Tersalin" : "Bagikan Bio"}</span>
          </button>
        </div>

        {/* Creator Identity Header (Linktree Style) */}
        <section className="flex flex-col items-center text-center pt-1">
          <div className={`relative size-22 rounded-full p-1 ring-2 ${theme.ring} bg-[#141619]`}>
            {profile.avatarImage ? (
              <img
                src={profile.avatarImage}
                alt={displayName}
                className="size-full rounded-full object-cover"
              />
            ) : (
              <div className="size-full rounded-full bg-white/5 flex items-center justify-center">
                <User className="size-8 text-white/40" />
              </div>
            )}
            <span
              title="Verified Automotive Creator"
              className="absolute -bottom-0.5 -right-0.5 flex size-6 items-center justify-center rounded-full bg-[#111316] border border-white/15"
            >
              <ShieldCheck className="size-3.5" style={{ color: theme.accent }} />
            </span>
          </div>

          <h1 className="mt-3 text-xl font-extrabold tracking-tight text-white">
            {displayName}
          </h1>
          <p className="text-xs font-medium text-white/45 mt-0.5">
            @{String(profile.username || slug).replace(/^@/, "")}
          </p>

          {bioLayout.showLocation !== false && profile.city && (
            <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-white/55">
              <MapPin className="size-3" style={{ color: theme.accent }} />
              <span>{profile.city}</span>
            </p>
          )}

          {profile.bio && (
            <p className="mt-2.5 text-xs leading-relaxed text-white/70 max-w-[360px]">
              {profile.bio}
            </p>
          )}

          {/* Social Pills */}
          {bioLayout.showSocials !== false && (
            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
              {profile.tiktokUsername && (
                <a
                  href={`https://www.tiktok.com/@${profile.tiktokUsername.replace(/^@/, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-white/80 hover:bg-white/10 transition-colors"
                >
                  <TikTokIcon className="size-3.5" />
                  <span>TikTok</span>
                </a>
              )}
              {profile.instagramUsername && (
                <a
                  href={`https://www.instagram.com/${profile.instagramUsername.replace(/^@/, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-white/80 hover:bg-white/10 transition-colors"
                >
                  <InstagramIcon className="size-3.5" />
                  <span>Instagram</span>
                </a>
              )}
              {profile.youtubeUsername && (
                <a
                  href={`https://www.youtube.com/@${profile.youtubeUsername.replace(/^@/, "")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-semibold text-white/80 hover:bg-white/10 transition-colors"
                >
                  <YouTubeIcon className="size-3.5" />
                  <span>YouTube</span>
                </a>
              )}
            </div>
          )}
        </section>

        {/* Headline Callout */}
        {bioLayout.headline && (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-center">
            <p className="text-[11px] font-medium text-white/80 leading-snug">
              {bioLayout.headline}
            </p>
          </div>
        )}

        {/* Filter Pills (Mobile Horizontal Scroll) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {(["all", "UGC & Review", "Clip & Publish", "Shoot & Edit"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                categoryFilter === cat
                  ? theme.pillActive
                  : "border-white/10 bg-white/[0.03] text-white/60 hover:text-white"
              }`}
            >
              {cat === "all" ? "Semua Unit" : cat}
            </button>
          ))}
        </div>

        {/* Customizable Linktree / Bento Catalog */}
        <section className="space-y-3">
          {filteredPromoted.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-8 text-center">
              <Car className="size-7 mx-auto text-white/25 mb-2" />
              <p className="text-xs text-white/50">Belum ada unit pada kategori ini.</p>
            </div>
          ) : layoutMode === "list" ? (
            <div className="flex flex-col gap-2.5">
              {filteredPromoted.map((item, idx) => renderCard(item, "list", idx))}
            </div>
          ) : layoutMode === "bento" ? (
            <div className="grid grid-cols-2 gap-2.5">
              {filteredPromoted.map((item, idx) => renderCard(item, "bento", idx))}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {renderCard(filteredPromoted[0], "featured", 0)}
              {filteredPromoted.slice(1).length > 0 && (
                <div className="flex flex-col gap-2.5">
                  {filteredPromoted.slice(1).map((item, idx) => renderCard(item, "list", idx + 1))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Footer Attribution */}
        <footer className="mt-auto pt-6 text-center space-y-1">
          <p className="text-[10px] text-white/35">
            Pelacakan prospek resmi oleh <span className="font-bold text-white/60">CARPAIGN</span>
          </p>
        </footer>
      </main>
    </div>
  );
}
