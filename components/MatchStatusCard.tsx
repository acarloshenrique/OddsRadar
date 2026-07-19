import type { Fixture } from "@/lib/schemas";

export function MatchStatusCard({
  fixture,
  refreshing = false,
  onRefresh,
}: {
  fixture: Fixture;
  refreshing?: boolean;
  onRefresh?: () => void;
}) {
  const live = fixture.status === "live";
  const kickoffLabel = fixture.kickoff_at
    ? new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Sao_Paulo",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(fixture.kickoff_at))
    : null;
  const statusLabel = live
    ? `${fixture.minute}' LIVE`
    : fixture.status === "final"
      ? "FULL TIME"
      : fixture.status.toUpperCase();

  return (
    <section className="glass-panel overflow-hidden rounded-2xl" aria-labelledby="match-status-title">
      <div className="flex items-center justify-between border-b border-emerald-100/8 px-5 py-4">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-100/40">
            {fixture.competition ?? "Football"}
          </p>
          <h2 id="match-status-title" className="mt-1 text-sm font-semibold text-emerald-50">
            Match status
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
              {refreshing ? "Refreshing..." : "Refresh status"}
            </button>
          ) : null}
          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.12em] ${
              live ? "bg-[#a9ff6a] text-[#07110e]" : "bg-white/8 text-emerald-100/70"
            }`}
          >
            {statusLabel}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-5 py-7">
        <TeamMonogram name={fixture.home} alignment="right" />
        <div className="min-w-28 text-center">
          <p className="font-mono text-4xl font-semibold tracking-tight text-white">{fixture.score}</p>
          <p className="mt-2 text-[10px] uppercase tracking-[0.18em] text-emerald-100/35">
            {fixture.status === "scheduled" && kickoffLabel
              ? `Kickoff ${kickoffLabel} BRT`
              : "Score snapshot"}
          </p>
        </div>
        <TeamMonogram name={fixture.away} alignment="left" />
      </div>
    </section>
  );
}

function TeamMonogram({ name, alignment }: { name: string; alignment: "left" | "right" }) {
  return (
    <div className={`flex items-center gap-3 ${alignment === "right" ? "justify-end" : "justify-start"}`}>
      {alignment === "right" && (
        <span className="max-w-28 text-right text-sm font-semibold leading-tight text-emerald-50">{name}</span>
      )}
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-emerald-200/15 bg-emerald-200/5 text-xs font-bold tracking-wide text-[#a9ff6a]">
        {name.slice(0, 3).toUpperCase()}
      </div>
      {alignment === "left" && (
        <span className="max-w-28 text-left text-sm font-semibold leading-tight text-emerald-50">{name}</span>
      )}
    </div>
  );
}
