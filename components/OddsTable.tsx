import type { DecimalOdds, Outcome } from "@/lib/schemas";

type OddsTableLabels = {
  home: string;
  draw: string;
  away: string;
};

const rows: Array<{ outcome: Outcome }> = [{ outcome: "home" }, { outcome: "draw" }, { outcome: "away" }];

export function OddsTable({
  previous,
  current,
  labels,
  refreshing = false,
  onRefresh,
}: {
  previous: DecimalOdds;
  current: DecimalOdds;
  labels: OddsTableLabels;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  return (
    <section className="glass-panel rounded-2xl p-5" aria-labelledby="odds-table-title">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-100/40">
            {`Market · ${labels.home} vs ${labels.away}`}
          </p>
          <h2 id="odds-table-title" className="mt-1 text-sm font-semibold text-emerald-50">
            Decimal odds snapshot
          </h2>
        </div>
        <div className="flex items-center gap-3">
          {onRefresh ? (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="rounded-lg border border-emerald-100/10 bg-white/[0.025] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-50/60 transition hover:border-emerald-200/25 hover:text-white disabled:cursor-wait disabled:opacity-40"
            >
              {refreshing ? "Refreshing..." : "Refresh odds"}
            </button>
          ) : null}
          <span className="text-[10px] text-emerald-100/35">Previous → current</span>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-emerald-100/8">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-white/[0.025] text-[10px] uppercase tracking-[0.16em] text-emerald-100/35">
            <tr>
              <th className="px-4 py-3 font-medium">Selection</th>
              <th className="px-3 py-3 text-right font-medium">Before</th>
              <th className="px-4 py-3 text-right font-medium">Now</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ outcome }) => {
              const delta = current[outcome] - previous[outcome];
              return (
                <tr key={outcome} className="border-t border-emerald-100/8">
                  <td className="px-4 py-3.5">
                    <span className="font-medium text-emerald-50/90">{labels[outcome]}</span>
                  </td>
                  <td className="px-3 py-3.5 text-right font-mono text-emerald-100/45">
                    {previous[outcome].toFixed(2)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <span className="font-mono font-semibold text-white">{current[outcome].toFixed(2)}</span>
                    <span
                      className={`ml-2 text-[10px] ${
                        delta < 0 ? "text-[#a9ff6a]" : delta > 0 ? "text-amber-200" : "text-emerald-100/35"
                      }`}
                    >
                      {delta < 0 ? "▼" : delta > 0 ? "▲" : "—"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
