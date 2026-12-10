export default function RouteLoading() {
  return (
    <div className="flex h-[60vh] min-h-[320px] w-full flex-col items-center justify-center gap-3">
      <div className="size-8 rounded-full border-2 border-[#D4AF37]/20 border-t-[#D4AF37] animate-spin" />
      <p className="text-xs font-medium text-white/50">Memuat halaman...</p>
    </div>
  );
}
