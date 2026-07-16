import type { DecimalOdds, Outcome } from "@/lib/schemas";

const rows: Array<{ outcome: Outcome; label: string; code: string }> = [
  { outcome: "home", label: "Home win", code: "1" },
  { outcome: "draw", label: "Draw", code: "X" },
  { outcome: "away", label: "Away win", code: "2" },
];

export function OddsTable({ previous, current }: { previous: DecimalOdds; current: DecimalOdds }) {
  return (
    <section className="glass-panel rounded-2xl p-5" aria-labelledby="odds-table-title">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-100/40">
            Market · 1X2
          </p>
          <h2 id="odds-table-title" className="mt-1 text-sm font-semibold text-emerald-50">
            Decimal odds snapshot
          </h2>
        </div>
        <span className="text-[10px] text-emerald-100/35">Previous → current</span>
      </div>

      <div className="overflow-hidden rounded-xl border border-emerald-100/8">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-white/[0.025] text-[10px] uppercase tracking-[0.16em] text-emerald-100/35">
            <tr>
              <th className="px-4 py-3 font-medium">Outcome</th>
              <th className="px-3 py-3 text-right font-medium">Before</th>
              <th className="px-4 py-3 text-right font-medium">Now</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ outcome, label, code }) => {
              const delta = current[outcome] - previous[outcome];
              return (
                <tr key={outcome} className="border-t border-emerald-100/8">
                  <td className="px-4 py-3.5">
                    <span className="mr-3 inline-grid h-7 w-7 place-items-center rounded-lg bg-white/5 font-mono text-xs text-emerald-100/55">
                      {code}
                    </span>
                    <span className="font-medium text-emerald-50/90">{label}</span>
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
