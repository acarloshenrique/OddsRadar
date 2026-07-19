import type { Fixture, MovementAnalysis, Outcome } from "@/lib/schemas";

const severityStyle = {
  low: "border-emerald-200/15 bg-emerald-200/8 text-emerald-100",
  moderate: "border-sky-200/20 bg-sky-300/10 text-sky-100",
  high: "border-amber-200/20 bg-amber-300/10 text-amber-100",
  critical: "border-rose-200/20 bg-rose-300/10 text-rose-100",
};

export function ProbabilityShiftCard({
  analysis,
  fixture,
  refreshing = false,
  onRefresh,
}: {
  analysis: MovementAnalysis;
  fixture: Fixture;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  // Rótulos 1X2 com os nomes reais dos times (empate permanece "Draw").
  const outcomes: Array<{ key: Outcome; label: string }> = [
    { key: "home", label: fixture.home },
    { key: "draw", label: "Draw" },
    { key: "away", label: fixture.away },
  ];
  return (
    <section className="glass-panel rounded-2xl p-5" aria-labelledby="probability-shift-title">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-100/40">
            Normalized signal
          </p>
          <h2 id="probability-shift-title" className="mt-1 text-sm font-semibold text-emerald-50">
            Implied probability shift
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {onRefresh ? (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="rounded-lg border border-emerald-100/10 bg-white/[0.025] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-50/60 transition hover:border-emerald-200/25 hover:text-white disabled:cursor-wait disabled:opacity-40"
            >
              {refreshing ? "Refreshing..." : "Refresh signal"}
            </button>
          ) : null}
          <span
            className={`rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] ${severityStyle[analysis.movement.severity]}`}
          >
            {analysis.movement.severity}
          </span>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        {outcomes.map(({ key, label }) => {
          const current = analysis.current.normalized[key].percent;
          const previous = analysis.previous.normalized[key].percent;
          const delta = analysis.deltas[key].percent_points;
          return (
            <div key={key}>
              <div className="mb-2 flex items-baseline justify-between">
                <span className="text-xs font-medium text-emerald-50/75">{label}</span>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-sm font-semibold text-white">{current.toFixed(2)}%</span>
                  <span className={`font-mono text-[10px] ${delta >= 0 ? "text-[#a9ff6a]" : "text-rose-200"}`}>
                    {delta >= 0 ? "+" : ""}{delta.toFixed(2)} pp
                  </span>
                </div>
              </div>
              <div className="relative h-1.5 overflow-visible rounded-full bg-white/6">
                <div className="h-full rounded-full bg-gradient-to-r from-emerald-400/70 to-[#a9ff6a]" style={{ width: `${current}%` }} />
                <span
                  className="absolute top-1/2 h-3 w-px -translate-y-1/2 bg-white/65"
                  style={{ left: `${previous}%` }}
                  title={`Previous: ${previous.toFixed(2)}%`}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 border-t border-emerald-100/8 pt-4">
        <Metric label="Movement score" value={`${analysis.movement.movement_score_pp.toFixed(2)} pp`} />
        <Metric label="Market overround" value={`${analysis.current.overround.percent.toFixed(2)}%`} />
      </div>
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/[0.025] p-3">
      <p className="text-[9px] uppercase tracking-[0.16em] text-emerald-100/35">{label}</p>
      <p className="mt-1 font-mono text-sm font-semibold text-emerald-50">{value}</p>
    </div>
  );
}
