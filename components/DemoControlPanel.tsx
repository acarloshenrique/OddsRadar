import type { DemoScenario } from "@/lib/schemas";

type DemoControlPanelProps = {
  scenario: DemoScenario;
  activeFrame: number;
  playing: boolean;
  loading: boolean;
  onSelectFrame: (frame: number) => void;
  onTogglePlay: () => void;
  onRestart: () => void;
};

export function DemoControlPanel({
  scenario,
  activeFrame,
  playing,
  loading,
  onSelectFrame,
  onTogglePlay,
  onRestart,
}: DemoControlPanelProps) {
  const current = scenario.frames[activeFrame] ?? scenario.frames[0];

  return (
    <section
      className="glass-panel mb-5 overflow-hidden rounded-2xl border-amber-200/15"
      aria-labelledby="demo-replay-title"
    >
      <div className="flex flex-col gap-4 border-b border-emerald-100/8 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-300/12 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-amber-100">
              Demo replay
            </span>
            <span className="text-[9px] uppercase tracking-[0.14em] text-emerald-100/35">
              Deterministic and reproducible
            </span>
          </div>
          <h2 id="demo-replay-title" className="mt-2 text-sm font-semibold text-white">
            {scenario.title}
          </h2>
          <p className="mt-1 text-xs leading-5 text-emerald-50/50">{scenario.disclaimer}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={onRestart}
            disabled={loading || activeFrame === 0}
            className="rounded-lg border border-emerald-100/12 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.12em] text-emerald-50/65 transition hover:border-emerald-200/30 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
          >
            Restart
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            disabled={loading}
            className="rounded-lg bg-[#a9ff6a] px-3 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-[#07110e] transition hover:bg-[#bcff8b] disabled:cursor-wait disabled:opacity-45"
          >
            {playing ? "Pause replay" : activeFrame === scenario.frames.length - 1 ? "Replay again" : "Run replay"}
          </button>
        </div>
      </div>

      <div className="px-5 py-4">
        <div className="grid gap-2 sm:grid-cols-4">
          {scenario.frames.map((frame, index) => {
            const active = index === activeFrame;
            const visited = index <= activeFrame;
            return (
              <button
                type="button"
                key={frame.id}
                onClick={() => onSelectFrame(index)}
                disabled={loading}
                aria-current={active ? "step" : undefined}
                className={`group rounded-xl border p-3 text-left transition ${
                  active
                    ? "border-[#a9ff6a]/45 bg-[#a9ff6a]/9"
                    : visited
                      ? "border-emerald-200/15 bg-emerald-200/[0.035] hover:border-emerald-200/30"
                      : "border-white/7 bg-white/[0.015] hover:border-white/15"
                } disabled:cursor-wait`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`grid h-5 w-5 place-items-center rounded-full text-[9px] font-black ${
                      active ? "bg-[#a9ff6a] text-[#07110e]" : "bg-white/7 text-emerald-100/45"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span className="font-mono text-[9px] uppercase text-emerald-100/35">
                    {frame.clock}
                  </span>
                </div>
                <p className={`mt-2 text-xs font-semibold ${active ? "text-white" : "text-emerald-50/65"}`}>
                  {frame.label}
                </p>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-[#07110e]/45 px-3 py-2.5">
          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#a9ff6a]" />
          <p className="text-[11px] leading-5 text-emerald-50/55">
            <span className="font-semibold text-emerald-50/80">{current.clock}:</span>{" "}
            {current.narrative}
          </p>
        </div>
      </div>
    </section>
  );
}
