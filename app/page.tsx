"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { DataSourceBadge } from "@/components/DataSourceBadge";
import { DemoControlPanel } from "@/components/DemoControlPanel";
import { MatchSelector } from "@/components/MatchSelector";
import { MatchStatusCard } from "@/components/MatchStatusCard";
import { MovementAlert } from "@/components/MovementAlert";
import { OddsTable } from "@/components/OddsTable";
import { ProbabilityShiftCard } from "@/components/ProbabilityShiftCard";
import { SafetyNote } from "@/components/SafetyNote";
import { TxLineDevnetOnboarding } from "@/components/TxLineDevnetOnboarding";
import { getDemoFrame, getDemoScenario } from "@/lib/demo-data";
import { deterministicInsight, insightSignature } from "@/lib/insight-deterministic";
import { calculateMovementAnalysis } from "@/lib/odds";
import type {
  Fixture,
  GenerateInsightRequest,
  MovementAnalysis,
  OddsRadarInsight,
  OddsSnapshot,
  ScoreSnapshot,
  SourceMetadata,
} from "@/lib/schemas";

type FixturesResponse = { data: Fixture[]; source: SourceMetadata };
type AnalysisResponse = { analysis: MovementAnalysis };
type InsightResponse = { insight: OddsRadarInsight };
type ScoreResponse = ScoreSnapshot;
type InsightCacheEntry = { signature: string; insight: OddsRadarInsight };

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
  const [oddsSnapshot, setOddsSnapshot] = useState<OddsSnapshot | null>(null);
  const [scoreSnapshot, setScoreSnapshot] = useState<ScoreSnapshot | null>(null);
  const [analysis, setAnalysis] = useState<MovementAnalysis | null>(null);
  const [insight, setInsight] = useState<OddsRadarInsight | null>(null);
  const [source, setSource] = useState<SourceMetadata | null>(null);
  const [loadingFixtures, setLoadingFixtures] = useState(true);
  const [loadingOdds, setLoadingOdds] = useState(false);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [loadingScore, setLoadingScore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [oddsRefreshToken, setOddsRefreshToken] = useState(0);
  const [analysisRefreshToken, setAnalysisRefreshToken] = useState(0);
  const [insightRefreshToken, setInsightRefreshToken] = useState(0);
  const [scoreRefreshToken, setScoreRefreshToken] = useState(0);
  const [demoActiveFrame, setDemoActiveFrame] = useState(0);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const oddsRequestSequence = useRef(0);
  const analysisRequestSequence = useRef(0);
  const insightRequestSequence = useRef(0);
  const scoreRequestSequence = useRef(0);
  const insightCacheRef = useRef<Map<string, InsightCacheEntry>>(new Map());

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

  const selectedFixtureStatus = useMemo(
    () =>
      scoreSnapshot?.fixture.status ??
      oddsSnapshot?.fixture.status ??
      fixtures.find((fixture) => fixture.id === selectedId)?.status ??
      null,
    [fixtures, oddsSnapshot, scoreSnapshot, selectedId],
  );

  useEffect(() => {
    if (!selectedId) return;
    const requestSequence = ++scoreRequestSequence.current;
    const isCurrentRequest = () => requestSequence === scoreRequestSequence.current;

    async function loadScore() {
      setLoadingScore(true);
      try {
        const score = await fetchJson<ScoreResponse>(`/api/scores/${encodeURIComponent(selectedId)}`);
        if (!isCurrentRequest()) return;
        setScoreSnapshot(score);
      } catch (caught) {
        if (isCurrentRequest()) {
          setError(caught instanceof Error ? caught.message : "Unable to refresh match status.");
        }
      } finally {
        if (isCurrentRequest()) setLoadingScore(false);
      }
    }

    void loadScore();
    if (selectedFixtureStatus !== "live") {
      return () => {
        if (isCurrentRequest()) scoreRequestSequence.current += 1;
      };
    }

    const intervalId = window.setInterval(() => {
      void loadScore();
    }, 10_000);

    return () => {
      window.clearInterval(intervalId);
      if (isCurrentRequest()) scoreRequestSequence.current += 1;
    };
  }, [scoreRefreshToken, selectedFixtureStatus, selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    const requestSequence = ++oddsRequestSequence.current;
    const isCurrentRequest = () => requestSequence === oddsRequestSequence.current;

    async function loadOdds() {
      setLoadingOdds(true);
      try {
        const odds = await fetchJson<OddsSnapshot>(`/api/odds/${encodeURIComponent(selectedId)}`);
        if (!isCurrentRequest()) return;
        setOddsSnapshot(odds);
        setSource(odds.source);
      } catch (caught) {
        if (isCurrentRequest()) {
          setError(caught instanceof Error ? caught.message : "Unable to refresh odds.");
        }
      } finally {
        if (isCurrentRequest()) setLoadingOdds(false);
      }
    }

    void loadOdds();
    if (selectedFixtureStatus !== "live") {
      return () => {
        if (isCurrentRequest()) oddsRequestSequence.current += 1;
      };
    }

    const intervalId = window.setInterval(() => {
      void loadOdds();
    }, 10_000);

    return () => {
      window.clearInterval(intervalId);
      if (isCurrentRequest()) oddsRequestSequence.current += 1;
    };
  }, [oddsRefreshToken, selectedFixtureStatus, selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    const requestSequence = ++analysisRequestSequence.current;
    const isCurrentRequest = () => requestSequence === analysisRequestSequence.current;

    async function loadAnalysis() {
      setLoadingAnalysis(true);
      try {
        const odds = await fetchJson<OddsSnapshot>(`/api/odds/${encodeURIComponent(selectedId)}`);
        if (!isCurrentRequest()) return;
        setSource(odds.source);

        const analysisResult = await fetchJson<AnalysisResponse>("/api/analyze-movement", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            previous_odds: odds.previous_odds,
            current_odds: odds.current_odds,
          }),
        });
        if (!isCurrentRequest()) return;
        setAnalysis(analysisResult.analysis);
      } catch (caught) {
        if (isCurrentRequest()) {
          setError(caught instanceof Error ? caught.message : "Unable to refresh normalized signal.");
        }
      } finally {
        if (isCurrentRequest()) setLoadingAnalysis(false);
      }
    }

    void loadAnalysis();
    if (selectedFixtureStatus !== "live") {
      return () => {
        if (isCurrentRequest()) analysisRequestSequence.current += 1;
      };
    }

    const intervalId = window.setInterval(() => {
      void loadAnalysis();
    }, 10_000);

    return () => {
      window.clearInterval(intervalId);
      if (isCurrentRequest()) analysisRequestSequence.current += 1;
    };
  }, [analysisRefreshToken, selectedFixtureStatus, selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    const requestSequence = ++insightRequestSequence.current;
    const isCurrentRequest = () => requestSequence === insightRequestSequence.current;

    async function loadInsight() {
      setLoadingInsight(true);
      try {
        const odds = await fetchJson<OddsSnapshot>(`/api/odds/${encodeURIComponent(selectedId)}`);
        if (!isCurrentRequest()) return;
        setSource(odds.source);

        const analysisResult = await fetchJson<AnalysisResponse>("/api/analyze-movement", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            previous_odds: odds.previous_odds,
            current_odds: odds.current_odds,
          }),
        });
        if (!isCurrentRequest()) return;

        const payload: GenerateInsightRequest = {
          fixture: odds.fixture,
          market: odds.market,
          previous_odds: odds.previous_odds,
          current_odds: odds.current_odds,
          last_event: odds.last_event,
          source: odds.source,
          analysis: analysisResult.analysis,
        };
        const signature = insightSignature(payload);
        const cached = insightCacheRef.current.get(selectedId);
        const immediateInsight = deterministicInsight(payload);
        setInsight(immediateInsight);

        if (cached?.signature === signature) {
          setInsight(cached.insight);
          return;
        }

        const insightResult = await fetchJson<InsightResponse>("/api/generate-insight", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!isCurrentRequest()) return;
        setInsight(insightResult.insight);
        insightCacheRef.current.set(selectedId, {
          signature,
          insight: insightResult.insight,
        });
      } catch (caught) {
        if (isCurrentRequest()) {
          setError(caught instanceof Error ? caught.message : "Unable to refresh agent alert.");
        }
      } finally {
        if (isCurrentRequest()) setLoadingInsight(false);
      }
    }

    void loadInsight();
    return () => {
      if (isCurrentRequest()) insightRequestSequence.current += 1;
    };
  }, [insightRefreshToken, selectedId]);

  const selectedFixture = useMemo(
    () =>
      scoreSnapshot?.fixture ??
      oddsSnapshot?.fixture ??
      fixtures.find((fixture) => fixture.id === selectedId) ??
      null,
    [fixtures, oddsSnapshot, scoreSnapshot, selectedId],
  );

  const demoScenario = useMemo(
    () => (selectedId ? getDemoScenario(selectedId) : null),
    [selectedId],
  );

  const demoFrame = useMemo(
    () => (demoScenario && selectedId ? getDemoFrame(selectedId, demoActiveFrame) : null),
    [demoActiveFrame, demoScenario, selectedId],
  );

  const demoSource = useMemo<SourceMetadata | null>(() => {
    if (!demoScenario || !demoFrame) return null;
    return {
      mode: "mock",
      provider: "Mock",
      fetched_at: new Date().toISOString(),
      fallback_used: false,
      data_classification: "illustrative_replay",
      scenario_id: demoScenario.id,
      frame_id: demoFrame.id,
      warning: "Presentation replay mode is active for this fixture.",
    };
  }, [demoFrame, demoScenario]);

  const demoAnalysis = useMemo<MovementAnalysis | null>(() => {
    if (!demoFrame) return null;
    return calculateMovementAnalysis(demoFrame.previous_odds, demoFrame.current_odds);
  }, [demoFrame]);

  const demoInsight = useMemo(() => {
    if (!demoFrame || !demoAnalysis || !demoSource) return null;
    const payload: GenerateInsightRequest = {
      fixture: demoFrame.fixture,
      market: "1x2",
      previous_odds: demoFrame.previous_odds,
      current_odds: demoFrame.current_odds,
      last_event: demoFrame.last_event,
      source: demoSource,
      analysis: demoAnalysis,
    };
    return deterministicInsight(payload);
  }, [demoAnalysis, demoFrame, demoSource]);

  const replayActive = Boolean(demoScenario && demoFrame);

  const presentedFixture = replayActive ? demoFrame?.fixture ?? null : selectedFixture;
  const presentedAnalysis = replayActive ? demoAnalysis : analysis;
  const presentedInsight = replayActive ? demoInsight : insight;
  const presentedSource = replayActive ? demoSource : source;
  const presentedOdds = replayActive
    ? demoFrame
      ? {
          previous: demoFrame.previous_odds,
          current: demoFrame.current_odds,
        }
      : null
    : oddsSnapshot
      ? {
          previous: oddsSnapshot.previous_odds,
          current: oddsSnapshot.current_odds,
        }
      : null;

  useEffect(() => {
    setDemoActiveFrame(0);
    setDemoPlaying(false);
  }, [selectedId]);

  useEffect(() => {
    if (!demoScenario || !demoPlaying) return;
    if (demoActiveFrame >= demoScenario.frames.length - 1) {
      setDemoPlaying(false);
      return;
    }

    const intervalId = window.setInterval(() => {
      setDemoActiveFrame((current) => {
        const next = current + 1;
        if (next >= demoScenario.frames.length - 1) {
          window.clearInterval(intervalId);
          setDemoPlaying(false);
        }
        return Math.min(next, demoScenario.frames.length - 1);
      });
    }, 8000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [demoActiveFrame, demoPlaying, demoScenario]);

  useEffect(() => {
    const canonicalFixture = scoreSnapshot?.fixture ?? oddsSnapshot?.fixture;
    if (!canonicalFixture) return;
    setFixtures((current) =>
      current.map((fixture) => (fixture.id === canonicalFixture.id ? { ...fixture, ...canonicalFixture } : fixture)),
    );
  }, [oddsSnapshot, scoreSnapshot]);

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
            <DataSourceBadge source={presentedSource} />
            <button
              type="button"
              onClick={() => {
                setScoreRefreshToken((value) => value + 1);
                setOddsRefreshToken((value) => value + 1);
                setAnalysisRefreshToken((value) => value + 1);
                setInsightRefreshToken((value) => value + 1);
              }}
              disabled={!selectedId}
              className="hidden rounded-lg border border-emerald-100/10 bg-white/[0.025] px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-emerald-50/60 transition hover:border-emerald-200/25 hover:text-white disabled:cursor-wait disabled:opacity-40 sm:block"
            >
              {loadingScore || loadingOdds || loadingAnalysis || loadingInsight ? "Refreshing…" : "Refresh all"}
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
              Explain World Cup market movement with deterministic probability math, evidence-bound AI, and a live-ready TxLINE adapter.
            </p>
            <div className="mt-6 grid max-w-2xl gap-2 sm:grid-cols-3">
              {[
                ["01", "Deterministic math"],
                ["02", "Evidence-bound agent"],
                ["03", "TxLINE-ready adapter"],
              ].map(([number, label]) => (
                <div
                  key={number}
                  className="flex items-center gap-2 rounded-lg border border-emerald-100/8 bg-white/[0.02] px-3 py-2"
                >
                  <span className="font-mono text-[9px] font-bold text-[#a9ff6a]">{number}</span>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-emerald-50/55">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-4">
            <MatchSelector
              fixtures={fixtures}
              selectedId={selectedId}
              loading={loadingFixtures}
              onChange={(fixtureId) => {
                setSelectedId(fixtureId);
                setOddsSnapshot(null);
                setScoreSnapshot(null);
                setAnalysis(null);
                setInsight(null);
              }}
            />
            {presentedSource?.warning && (
              <p className="mt-3 rounded-lg bg-amber-300/8 px-3 py-2 text-[10px] leading-4 text-amber-100/70">
                {presentedSource.warning}
              </p>
            )}
          </div>
        </section>

        {demoScenario ? (
          <DemoControlPanel
            scenario={demoScenario}
            activeFrame={demoActiveFrame}
            playing={demoPlaying}
            loading={false}
            onSelectFrame={(frame) => {
              setDemoPlaying(false);
              setDemoActiveFrame(frame);
            }}
            onTogglePlay={() => {
              if (demoActiveFrame >= demoScenario.frames.length - 1) {
                setDemoActiveFrame(0);
              }
              setDemoPlaying((current) => !current || demoActiveFrame >= demoScenario.frames.length - 1);
            }}
            onRestart={() => {
              setDemoPlaying(false);
              setDemoActiveFrame(0);
            }}
          />
        ) : null}

        {error && (
          <div role="alert" className="mb-5 rounded-xl border border-rose-300/20 bg-rose-300/8 px-4 py-3 text-sm text-rose-100">
            {error}
          </div>
        )}

        {presentedFixture && presentedOdds && presentedAnalysis ? (
          <div className="grid items-start gap-5 lg:grid-cols-[.9fr_1.1fr]">
            <div className="min-w-0 space-y-5">
              <MatchStatusCard
                fixture={presentedFixture}
                refreshing={!replayActive && loadingScore}
                onRefresh={
                  replayActive ? undefined : () => setScoreRefreshToken((value) => value + 1)
                }
              />
              <OddsTable
                previous={presentedOdds.previous}
                current={presentedOdds.current}
                labels={{
                  home: presentedFixture.home,
                  draw: "Draw",
                  away: presentedFixture.away,
                }}
                refreshing={!replayActive && loadingOdds}
                onRefresh={
                  replayActive ? undefined : () => setOddsRefreshToken((value) => value + 1)
                }
              />
            </div>
            <div className="min-w-0 space-y-5">
              <ProbabilityShiftCard
                analysis={presentedAnalysis}
                fixture={presentedFixture}
                refreshing={!replayActive && loadingAnalysis}
                onRefresh={
                  replayActive ? undefined : () => setAnalysisRefreshToken((value) => value + 1)
                }
              />
              <MovementAlert
                insight={presentedInsight}
                loading={!replayActive && loadingInsight}
                onRefresh={
                  replayActive ? undefined : () => setInsightRefreshToken((value) => value + 1)
                }
              />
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
