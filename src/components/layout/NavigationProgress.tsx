"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navigating, setNavigating] = useState(false);

  // Reset indicator when route transition completes
  useEffect(() => {
    setNavigating(false);
  }, [pathname, searchParams]);

  // Trigger immediately on any internal anchor/Link click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const href = anchor.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//") || href.startsWith("/go/")) return;

      const currentUrl = `${pathname}${searchParams.toString() ? `?${searchParams.toString()}` : ""}`;
      if (href === currentUrl) return;

      setNavigating(true);
    };

    document.addEventListener("click", handleClick, true);
    return () => document.removeEventListener("click", handleClick, true);
  }, [pathname, searchParams]);

  if (!navigating) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[100]">
      <div className="h-[2.5px] w-full overflow-hidden bg-white/5">
        <div className="h-full w-2/3 animate-pulse bg-gradient-to-r from-[#D4AF37]/40 via-[#D4AF37] to-[#F5F5E9] shadow-[0_0_12px_rgba(212,175,55,0.8)]" />
      </div>
    </div>
  );
}
