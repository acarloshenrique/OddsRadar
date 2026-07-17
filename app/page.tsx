"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { DataSourceBadge } from "@/components/DataSourceBadge";
import { MatchSelector } from "@/components/MatchSelector";
import { MatchStatusCard } from "@/components/MatchStatusCard";
import { MovementAlert } from "@/components/MovementAlert";
import { OddsTable } from "@/components/OddsTable";
import { ProbabilityShiftCard } from "@/components/ProbabilityShiftCard";
import { SafetyNote } from "@/components/SafetyNote";
import { TxLineDevnetOnboarding } from "@/components/TxLineDevnetOnboarding";
import type {
  Fixture,
  MovementAnalysis,
  OddsRadarInsight,
  OddsSnapshot,
  ScoreSnapshot,
  SourceMetadata,
} from "@/lib/schemas";

type FixturesResponse = { data: Fixture[]; source: SourceMetadata };
type AnalysisResponse = { analysis: MovementAnalysis };
type InsightResponse = { insight: OddsRadarInsight };

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  const body = (await response.json()) as T & { error?: { message?: string } };
  if (!response.ok) {
    throw new Error(body.error?.message ?? `Request failed with HTTP ${response.status}`);
  }
  return body;
}

export default function HomePage() {
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [snapshot, setSnapshot] = useState<OddsSnapshot | null>(null);
  const [analysis, setAnalysis] = useState<MovementAnalysis | null>(null);
  const [insight, setInsight] = useState<OddsRadarInsight | null>(null);
  const [source, setSource] = useState<SourceMetadata | null>(null);
  const [loadingFixtures, setLoadingFixtures] = useState(true);
  const [loadingMatch, setLoadingMatch] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);
  const matchRequestSequence = useRef(0);

  useEffect(() => {
    let active = true;
    setLoadingFixtures(true);
    fetchJson<FixturesResponse>("/api/fixtures")
      .then((result) => {
        if (!active) return;
        setFixtures(result.data);
        setSource(result.source);
        setSelectedId((current) => current || result.data[0]?.id || "");
        setError(null);
      })
      .catch((caught: unknown) => {
        if (active) {
          setError(caught instanceof Error ? caught.message : "Unable to load fixtures.");
        }
      })
      .finally(() => {
        if (active) setLoadingFixtures(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const requestSequence = ++matchRequestSequence.current;
    const isCurrentRequest = () => requestSequence === matchRequestSequence.current;

    async function loadMatch() {
      setLoadingMatch(true);
      setError(null);
      setInsight(null);
      try {
        const [odds, score] = await Promise.all([
          fetchJson<OddsSnapshot>(`/api/odds/${encodeURIComponent(selectedId)}`),
          fetchJson<ScoreSnapshot>(`/api/scores/${encodeURIComponent(selectedId)}`),
        ]);
        if (!isCurrentRequest()) return;
        const merged: OddsSnapshot = {
          ...odds,
          fixture: score.fixture,
          last_event: score.last_event ?? odds.last_event,
          source: odds.source,
        };
        setSnapshot(merged);
        setSource(merged.source);

        const analysisResult = await fetchJson<AnalysisResponse>("/api/analyze-movement", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            previous_odds: merged.previous_odds,
            current_odds: merged.current_odds,
          }),
        });
        if (!isCurrentRequest()) return;
        setAnalysis(analysisResult.analysis);

        const insightResult = await fetchJson<InsightResponse>("/api/generate-insight", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fixture: merged.fixture,
            market: merged.market,
            previous_odds: merged.previous_odds,
            current_odds: merged.current_odds,
            last_event: merged.last_event,
            source: merged.source,
            analysis: analysisResult.analysis,
          }),
        });
        if (!isCurrentRequest()) return;
        setInsight(insightResult.insight);
      } catch (caught) {
        if (isCurrentRequest()) {
          setError(caught instanceof Error ? caught.message : "Unable to analyze this match.");
        }
      } finally {
        if (isCurrentRequest()) setLoadingMatch(false);
      }
    }

    void loadMatch();
    return () => {
      if (isCurrentRequest()) matchRequestSequence.current += 1;
    };
  }, [selectedId, refreshToken]);

  const selectedFixture = useMemo(
    () => snapshot?.fixture ?? fixtures.find((fixture) => fixture.id === selectedId) ?? null,
    [fixtures, selectedId, snapshot],
  );

  return (
    <main className="grid-noise min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <header className="flex items-center justify-between border-b border-emerald-100/8 pb-5">
          <a href="#top" className="flex items-center gap-3" aria-label="OddsRadar Agent home">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#a9ff6a] text-xs font-black tracking-tight text-[#07110e]">OR</span>
            <div>
              <p className="text-sm font-bold tracking-tight text-white">OddsRadar</p>
              <p className="text-[9px] uppercase tracking-[0.2em] text-emerald-100/40">Agent intelligence</p>
            </div>
          </a>
          <div className="flex items-center gap-3">
            <DataSourceBadge source={source} />
            <button
              type="button"
              onClick={() => setRefreshToken((value) => value + 1)}
              disabled={loadingMatch || !selectedId}
              className="hidden rounded-lg border border-emerald-100/10 bg-white/[0.025] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-50/60 transition hover:border-emerald-200/25 hover:text-white disabled:cursor-wait disabled:opacity-40 sm:block"
            >
              {loadingMatch ? "Scanning…" : "Refresh snapshot"}
            </button>
          </div>
        </header>

        <section id="top" className="grid gap-8 py-10 lg:grid-cols-[1.3fr_.7fr] lg:items-end lg:py-14">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-200/10 bg-emerald-200/[0.035] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-100/55">
              <span className="h-1.5 w-1.5 rounded-full bg-[#a9ff6a]" />
              World Cup 2026 - Finals weekend
            </div>
            <h1 className="max-w-3xl text-4xl font-semibold leading-[1.08] tracking-[-0.04em] text-white sm:text-5xl lg:text-6xl">
              See the match behind <span className="text-[#a9ff6a]">the movement.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-sm leading-6 text-emerald-50/55 sm:text-base">
              Monitor the FIFA World Cup Final and bronze match through concise, evidence-backed price intelligence powered by TxLINE.
            </p>
          </div>

          <div className="glass-panel rounded-2xl p-4">
            <MatchSelector
              fixtures={fixtures}
              selectedId={selectedId}
              loading={loadingFixtures}
              onChange={(fixtureId) => {
                setSelectedId(fixtureId);
                setSnapshot(null);
                setAnalysis(null);
              }}
            />
            {source?.warning && (
              <p className="mt-3 rounded-lg bg-amber-300/8 px-3 py-2 text-[10px] leading-4 text-amber-100/70">
                {source.warning}
              </p>
            )}
          </div>
        </section>

        {error && (
          <div role="alert" className="mb-5 rounded-xl border border-rose-300/20 bg-rose-300/8 px-4 py-3 text-sm text-rose-100">
            {error}
          </div>
        )}

        {selectedFixture && snapshot && analysis ? (
          <div className="grid items-start gap-5 lg:grid-cols-[.9fr_1.1fr]">
            <div className="space-y-5">
              <MatchStatusCard fixture={selectedFixture} />
              <OddsTable previous={snapshot.previous_odds} current={snapshot.current_odds} />
            </div>
            <div className="space-y-5">
              <ProbabilityShiftCard analysis={analysis} />
              <MovementAlert insight={insight} loading={loadingMatch} />
            </div>
          </div>
        ) : (
          <DashboardSkeleton />
        )}

        <TxLineDevnetOnboarding />
        <footer className="mt-8 border-t border-emerald-100/8 pt-6">
          <SafetyNote />
          <div className="mt-5 flex flex-col justify-between gap-2 text-[10px] uppercase tracking-[0.14em] text-emerald-100/25 sm:flex-row">
            <span>OddsRadar Agent · World Cup Hackathon 2026</span>
            <span>Calculation engine v1 · Prompt v1</span>
          </div>
        </footer>
      </div>
    </main>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-5 lg:grid-cols-2" aria-label="Loading match intelligence">
      {[0, 1].map((item) => (
        <div key={item} className="glass-panel rounded-2xl p-5">
          <div className="skeleton h-3 w-32 rounded-full" />
          <div className="skeleton mt-6 h-40 w-full rounded-xl" />
        </div>
      ))}
    </div>
  );
}
