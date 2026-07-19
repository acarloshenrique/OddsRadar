import type { OddsRadarInsight } from "@/lib/schemas";

export function MovementAlert({
  insight,
  loading,
  onRefresh,
}: {
  insight: OddsRadarInsight | null;
  loading: boolean;
  onRefresh?: () => void;
}) {
  if (loading || !insight) {
    return (
      <section className="glass-panel rounded-2xl p-5" aria-label="Generating OddsRadar insight">
        <div className="flex items-center justify-between gap-3">
          <div className="skeleton h-3 w-28 rounded-full" />
          {onRefresh ? (
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="rounded-lg border border-emerald-100/10 bg-white/[0.025] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-50/60 transition hover:border-emerald-200/25 hover:text-white disabled:cursor-wait disabled:opacity-40"
            >
              {loading ? "Refreshing..." : "Refresh alert"}
            </button>
          ) : null}
        </div>
        <div className="skeleton mt-5 h-7 w-4/5 rounded-lg" />
        <div className="skeleton mt-4 h-16 w-full rounded-xl" />
        <div className="skeleton mt-3 h-16 w-full rounded-xl" />
      </section>
    );
  }

  return (
    <section className="glass-panel relative overflow-hidden rounded-2xl p-5" aria-labelledby="agent-alert-title">
      <div className="absolute right-0 top-0 h-28 w-28 rounded-full bg-[#a9ff6a]/6 blur-3xl" />
      <div className="relative">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#a9ff6a] text-[11px] font-black text-[#07110e]">OR</span>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#a9ff6a]">
              Agent alert
            </p>
          </div>
          <div className="flex items-center gap-2">
            {onRefresh ? (
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                className="rounded-lg border border-emerald-100/10 bg-white/[0.025] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-50/60 transition hover:border-emerald-200/25 hover:text-white disabled:cursor-wait disabled:opacity-40"
              >
                {loading ? "Refreshing..." : "Refresh alert"}
              </button>
            ) : null}
            <span className="text-[9px] uppercase tracking-[0.14em] text-emerald-100/35">
              {insight.metadata.generated_by === "openai"
                ? "OpenAI composed"
                : insight.metadata.generated_by === "gemini"
                  ? "Gemini composed"
                  : "Deterministic agent"}
            </span>
          </div>
        </div>

        <h2 id="agent-alert-title" className="mt-5 text-xl font-semibold leading-snug tracking-tight text-white">
          {insight.title}
        </h2>
        <p className="mt-3 text-sm leading-6 text-emerald-50/65">{insight.summary}</p>

        <div className="mt-5 space-y-3">
          <EvidenceBlock label="What changed" text={insight.what_changed} />
          <EvidenceBlock label="Why it matters" text={insight.why_it_matters} />
        </div>

        <div className="mt-5 border-t border-emerald-100/8 pt-4">
          <div className="flex items-center justify-between">
            <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-emerald-100/35">Evidence used</p>
            <p className="text-[9px] uppercase tracking-[0.14em] text-emerald-100/30">Confidence · {insight.confidence}</p>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {insight.data_used.map((item) => (
              <span key={item} className="rounded-md border border-emerald-100/8 bg-white/[0.025] px-2 py-1 font-mono text-[9px] text-emerald-100/45">
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function EvidenceBlock({ label, text }: { label: string; text: string }) {
  return (
    <div className="rounded-xl border border-emerald-100/8 bg-[#07110e]/45 p-3.5">
      <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-emerald-100/35">{label}</p>
      <p className="mt-1.5 text-xs leading-5 text-emerald-50/70">{text}</p>
    </div>
  );
}
