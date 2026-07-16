import type { SourceMetadata } from "@/lib/schemas";

export function DataSourceBadge({ source }: { source: SourceMetadata | null }) {
  const live = source?.mode === "live";
  const fallback = Boolean(source?.fallback_used);

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] ${
        fallback
          ? "border-amber-300/25 bg-amber-300/10 text-amber-200"
          : live
            ? "border-emerald-300/25 bg-emerald-300/10 text-emerald-200"
            : "border-white/10 bg-white/5 text-emerald-100/75"
      }`}
      title={source?.warning}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          fallback ? "bg-amber-300" : live ? "live-dot bg-[#a9ff6a]" : "bg-emerald-200/60"
        }`}
      />
      {fallback ? "Mock fallback" : live ? `TxLINE · ${source.network}` : "Mock mode"}
    </div>
  );
}
