import { useState } from 'react';
import { Loader2, RotateCcw, Sparkles } from 'lucide-react';
import type { AIStudyInsights, NavTab, SkillKey, UserStudyState } from '../types/itep';
import {
  analyzeWeakSpots,
  calculateOverallItepScore,
  computeScoreTrend,
  getAssessedSkillScores,
  getCEFRFromScore,
  SKILL_LABELS,
} from '../utils/itepScoring';
import { ScoreTrendChart } from './ScoreTrendChart';

interface AnalyticsViewProps {
  state: UserStudyState;
  onSaveInsights: (insights: AIStudyInsights) => void;
  onResetProgress: () => void;
  onOpenPracticeSkill: (skill: Exclude<SkillKey, 'speaking'>) => void;
  onNavigateTab: (tab: NavTab) => void;
}

const ALL_SKILLS: SkillKey[] = [
  'grammar',
  'vocabulary',
  'listening',
  'reading',
  'writing',
  'speaking',
];

export function AnalyticsView({
  state,
  onSaveInsights,
  onResetProgress,
  onOpenPracticeSkill,
  onNavigateTab,
}: AnalyticsViewProps) {
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [insightsError, setInsightsError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const assessedScores = getAssessedSkillScores(state);
  const hasAnyScore = Object.keys(assessedScores).length > 0;
  const weakSpots = analyzeWeakSpots(state.attempts, assessedScores, state.targetScore);
  const trendPoints = computeScoreTrend(state.mockHistory, state.attempts);
  const overall = calculateOverallItepScore(assessedScores, 'plus');
  const cefr = getCEFRFromScore(overall);

  const recentMistakes = state.attempts
    .filter((a) => !a.correct)
    .slice(-8)
    .map((a) => `${SKILL_LABELS[a.skill]}: ${a.topic} (${a.cefr})`);

  const handleGenerateInsights = async () => {
    setLoadingInsights(true);
    setInsightsError(null);

    try {
      const res = await fetch('/api/analytics/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skillScores: assessedScores,
          weakSpots: weakSpots.slice(0, 5),
          targetScore: state.targetScore,
          recentMistakes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate AI diagnostic insights.');
      }
      onSaveInsights(data as AIStudyInsights);
    } catch (err) {
      setInsightsError(err instanceof Error ? err.message : 'Unable to analyze profile.');
    } finally {
      setLoadingInsights(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Action & AI Diagnostic Panel */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-xl font-semibold text-slate-900">
              Performance Analytics &amp; Personalized Diagnostics
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {hasAnyScore
                ? `Estimated Practice Score (Equal-Weighted Skill Average): ${overall.toFixed(1)} / 6.0 (${cefr.label}) · Target ${state.targetScore.toFixed(1)} · Not an official iTEP score`
                : `No sessions logged yet · Target ${state.targetScore.toFixed(1)} · Complete a practice drill, speaking check, or mock exam to begin tracking`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleGenerateInsights}
              disabled={loadingInsights || !hasAnyScore}
              title={!hasAnyScore ? 'Complete at least one practice or mock session first' : undefined}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {loadingInsights ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{loadingInsights ? 'Analyzing Errors...' : 'Analyze Weak Spots with AI'}</span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-2 text-xs font-semibold text-white bg-rose-700 rounded-lg hover:bg-rose-800 cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-2 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {insightsError && (
          <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 text-xs text-rose-800">
            {insightsError}
          </div>
        )}

        {state.latestInsights && (
          <div className="border border-slate-200 bg-slate-50 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                AI Error-Minimization Study Plan
              </h2>
              <span className="text-xs font-mono-tabular text-slate-500">
                Updated {state.latestInsights.generatedAt.slice(0, 10)}
              </span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{state.latestInsights.summary}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
                <h3 className="font-semibold text-slate-900">Identified Root Causes</h3>
                {state.latestInsights.rootCauses.map((rc, i) => (
                  <div key={i} className="space-y-0.5 pb-2 border-b border-slate-100 last:border-b-0 last:pb-0">
                    <div className="font-semibold text-slate-800">{rc.area}</div>
                    <p className="text-slate-600">{rc.diagnosis}</p>
                    <p className="text-blue-700 font-medium">Action: {rc.action}</p>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5">
                <h3 className="font-semibold text-slate-900">Today’s Focused Micro-Plan</h3>
                {state.latestInsights.dailyPlan.map((step, i) => (
                  <div key={i} className="flex items-start justify-between gap-3 pb-2 border-b border-slate-100 last:border-b-0 last:pb-0">
                    <span className="text-slate-700">
                      {i + 1}. {step.step}
                    </span>
                    <span className="font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                      {step.durationMinutes} min
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {state.turkishSupport && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3.5 text-xs text-blue-950">
                <strong>TR Analiz Özeti:</strong> {state.latestInsights.turkishInsight}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Visualizations Row: Trend Chart + Skill Gap Matrix */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Progression Over Time
          </h2>
          <ScoreTrendChart points={trendPoints} targetScore={state.targetScore} />
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Skill Score vs Target ({state.targetScore.toFixed(1)})
          </h2>
          <div className="space-y-3.5 pt-1">
            {ALL_SKILLS.map((sk) => {
              const assessedVal = assessedScores[sk];
              const isAssessed = typeof assessedVal === 'number';
              const val = isAssessed ? assessedVal : 0;
              const pct = isAssessed ? Math.min(100, Math.round((val / 6) * 100)) : 0;
              const targetPct = Math.min(100, Math.round((state.targetScore / 6) * 100));
              const met = isAssessed && val >= state.targetScore;
              return (
                <div key={sk} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{SKILL_LABELS[sk]}</span>
                    <span className="font-mono-tabular text-slate-900 font-semibold">
                      {isAssessed ? `${val.toFixed(1)} / 6.0` : 'Not assessed'}
                    </span>
                  </div>
                  <div className="relative h-2.5 bg-slate-100 rounded-full">
                    <div
                      className={`h-full rounded-full ${met ? 'bg-emerald-600' : 'bg-blue-700'}`}
                      style={{ width: `${pct}%` }}
                    />
                    <div
                      className="absolute -top-0.5 w-0.5 h-3.5 bg-slate-900"
                      style={{ left: `${targetPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Weak-Spot Diagnostic Table */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Topic-Level Error &amp; Gap Matrix
        </h2>
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-2.5 px-4 font-medium">Skill</th>
                <th className="py-2.5 px-4 font-medium">Sub-Topic</th>
                <th className="py-2.5 px-4 font-medium text-right">Current</th>
                <th className="py-2.5 px-4 font-medium text-right">Error Rate</th>
                <th className="py-2.5 px-4 font-medium">Priority</th>
                <th className="py-2.5 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {weakSpots.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-slate-500">
                    {hasAnyScore
                      ? 'No weak spots detected across your assessed sessions.'
                      : 'No real attempt data recorded yet. Solve practice items or take a mock exam to populate topic diagnostics.'}
                  </td>
                </tr>
              ) : (
                weakSpots.map((ws) => (
                  <tr key={`${ws.skill}-${ws.topic}`} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-semibold text-slate-900">
                      {SKILL_LABELS[ws.skill]}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">{ws.topic}</td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-900">
                      {ws.currentScore.toFixed(1)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-tabular text-slate-700">
                      {ws.attemptsCount > 0 ? `${ws.errorRate}%` : '—'}
                    </td>
                    <td className="py-2.5 px-4 font-medium">
                      <span
                        className={
                          ws.priority === 'high'
                            ? 'text-rose-700'
                            : ws.priority === 'medium'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }
                      >
                        {ws.priority === 'high'
                          ? 'High Priority'
                          : ws.priority === 'medium'
                            ? 'Medium Focus'
                            : 'Maintain'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          ws.skill === 'speaking'
                            ? onNavigateTab('speaking')
                            : onOpenPracticeSkill(ws.skill)
                        }
                        className="text-blue-700 font-semibold hover:underline cursor-pointer"
                      >
                        Drill
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
