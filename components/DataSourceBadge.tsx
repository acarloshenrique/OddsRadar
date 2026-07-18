import type { SourceMetadata } from "@/lib/schemas";

export function DataSourceBadge({ source }: { source: SourceMetadata | null }) {
  const live = source?.mode === "live";
  const fallback = Boolean(source?.fallback_used);
  const replay = source?.data_classification === "illustrative_replay" || !live;

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] ${
        fallback || replay
          ? "border-amber-300/25 bg-amber-300/10 text-amber-200"
          : live
            ? "border-emerald-300/25 bg-emerald-300/10 text-emerald-200"
            : "border-white/10 bg-white/5 text-emerald-100/75"
      }`}
      title={source?.warning}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          fallback || replay ? "bg-amber-300" : "live-dot bg-[#a9ff6a]"
        }`}
      />
      {fallback ? "TxLINE fallback · replay" : replay ? "Illustrative replay" : `TxLINE · ${source?.network}`}
    </div>
  );
}
