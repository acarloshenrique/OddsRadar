import type { Fixture } from "@/lib/schemas";

type MatchSelectorProps = {
  fixtures: Fixture[];
  selectedId: string;
  loading: boolean;
  onChange: (fixtureId: string) => void;
};

export function MatchSelector({ fixtures, selectedId, loading, onChange }: MatchSelectorProps) {
  return (
    <label className="block">
      <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-100/45">
        Match monitor
      </span>
      <div className="relative">
        <select
          aria-label="Select a football match"
          className="h-13 w-full appearance-none rounded-xl border border-emerald-100/10 bg-[#0a1713] px-4 pr-12 text-sm font-medium text-emerald-50 transition hover:border-emerald-200/25 disabled:cursor-wait disabled:opacity-60"
          disabled={loading || fixtures.length === 0}
          value={selectedId}
          onChange={(event) => onChange(event.target.value)}
        >
          {fixtures.map((fixture) => (
            <option key={fixture.id} value={fixture.id}>
              {fixture.home} vs {fixture.away} · {fixture.status}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-emerald-200/45">
          ↓
        </span>
      </div>
    </label>
  );
}
