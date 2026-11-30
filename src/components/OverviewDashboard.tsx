import { ArrowRight, CheckCircle2, AlertTriangle, Target } from 'lucide-react';
import type { NavTab, SkillKey, UserStudyState } from '../types/itep';
import {
  analyzeWeakSpots,
  calculateOverallItepScore,
  computeScoreTrend,
  getAssessedSkillScores,
  getCEFRFromScore,
  SKILL_LABELS,
} from '../utils/itepScoring';
import { ScoreTrendChart } from './ScoreTrendChart';

interface OverviewDashboardProps {
  state: UserStudyState;
  onNavigateTab: (tab: NavTab) => void;
  onOpenPracticeSkill: (skill: Exclude<SkillKey, 'speaking'>) => void;
}

const ALL_SKILLS: SkillKey[] = [
  'grammar',
  'vocabulary',
  'listening',
  'reading',
  'writing',
  'speaking',
];

export function OverviewDashboard({
  state,
  onNavigateTab,
  onOpenPracticeSkill,
}: OverviewDashboardProps) {
  const assessedScores = getAssessedSkillScores(state);
  const hasAnyScore = Object.keys(assessedScores).length > 0;
  const overallPlus = calculateOverallItepScore(assessedScores, 'plus');
  const overallCore = calculateOverallItepScore(assessedScores, 'core');
  const hasCoreScore = (['grammar', 'vocabulary', 'listening', 'reading'] as SkillKey[]).some(
    (sk) => typeof assessedScores[sk] === 'number'
  );
  const cefrInfo = getCEFRFromScore(overallPlus);
  const gap = Math.max(0, Math.round((state.targetScore - overallPlus) * 10) / 10);

  const weakSpots = analyzeWeakSpots(state.attempts, assessedScores, state.targetScore);
  const topWeakSpots = weakSpots.slice(0, 3);
  const assessedSkillKeys = ALL_SKILLS.filter((s) => typeof assessedScores[s] === 'number');
  const focusSkill =
    assessedSkillKeys.length > 0
      ? assessedSkillKeys.reduce((minSkill, s) =>
          (assessedScores[s] ?? 0) < (assessedScores[minSkill] ?? 0) ? s : minSkill
        , assessedSkillKeys[0])
      : 'grammar';

  const trendPoints = computeScoreTrend(state.mockHistory, state.attempts);
  const totalSessions =
    state.attempts.length +
    state.speakingHistory.length +
    state.writingHistory.length +
    state.mockHistory.length;

  const handleOpenFocus = () => {
    if (focusSkill === 'speaking') {
      onNavigateTab('speaking');
    } else {
      onOpenPracticeSkill(focusSkill);
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Summary Band */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>Estimated Practice Score</span>
              <span aria-hidden="true">·</span>
              <span>Equal-Weighted Skill Average (0.0–6.0)</span>
              <span aria-hidden="true">·</span>
              <span>{totalSessions} logged sessions</span>
            </div>

            <div className="flex flex-wrap items-baseline gap-4">
              <span className="font-mono-tabular text-4xl sm:text-5xl font-bold tracking-tight text-slate-900">
                {hasAnyScore ? overallPlus.toFixed(1) : '—'}
              </span>
              <span className="text-lg text-slate-400 font-mono-tabular">/ 6.0</span>
              <div className="text-sm font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-md px-3 py-1">
                {hasAnyScore ? cefrInfo.label : 'No Data Yet'}
              </div>
            </div>

            {hasAnyScore ? (
              <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
                {cefrInfo.description}{' '}
                {hasCoreScore && (
                  <>
                    Core practice average (Grammar, Vocabulary, Listening, Reading) is{' '}
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {overallCore.toFixed(1)}
                    </span>
                    .{' '}
                  </>
                )}
                {gap > 0 ? (
                  <>
                    You are{' '}
                    <span className="font-mono-tabular font-semibold text-slate-900">
                      {gap.toFixed(1)}
                    </span>{' '}
                    points below your {state.targetScore.toFixed(1)} target.
                  </>
                ) : (
                  <span className="text-emerald-700 font-medium">
                    You have reached your {state.targetScore.toFixed(1)} target benchmark.
                  </span>
                )}
              </p>
            ) : (
              <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
                Complete your first practice drill, Speaking AI session, or mock exam to record your real baseline score against your {state.targetScore.toFixed(1)} target.
              </p>
            )}

            <p className="text-xs text-slate-500 max-w-2xl">
              Practice estimates only — calculated strictly from your completed sessions as an equal-weighted average of assessed 0.0–6.0 skill estimates (1 decimal place). Not an official iTEP exam score.
            </p>

            {state.turkishSupport && (
              <p className="text-xs text-blue-900 bg-blue-50/70 border border-blue-100 rounded-lg px-3.5 py-2.5">
                {hasAnyScore
                  ? `TR Destek: Bu puan yalnızca sizin çözdüğünüz oturumlardan hesaplanan Tahmini Pratik Puanıdır (${overallPlus.toFixed(1)}). En hızlı gelişim için öncelikle ${SKILL_LABELS[focusSkill]} bölümüne odaklanmanız önerilir.`
                  : 'TR Destek: Henüz kayıtlı oturumunuz yok. İlk pratik sorusu, konuşma analizi veya deneme sınavını tamamladığınızda gerçek performans puanınız burada görünecektir.'}
              </p>
            )}
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3 lg:items-end">
            <button
              type="button"
              onClick={handleOpenFocus}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>
                {hasAnyScore
                  ? `Practice Weakest Skill: ${SKILL_LABELS[focusSkill]}`
                  : 'Start Practice: Grammar'}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('speaking')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open AI Speaking Coach</span>
            </button>
          </div>
        </div>
      </section>

      {/* 6-Skill Matrix */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Skill Readiness Breakdown
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Estimated iTEP-style practice sub-scores compared against your {state.targetScore.toFixed(1)} target (educational estimate)
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('analytics')}
            className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            View full analytics
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {ALL_SKILLS.map((skill) => {
            const assessedScore = assessedScores[skill];
            const isAssessed = typeof assessedScore === 'number';
            const score = isAssessed ? assessedScore : 0;
            const onTarget = isAssessed && score >= state.targetScore;
            const pct = isAssessed ? Math.min(100, Math.round((score / 6) * 100)) : 0;
            const targetPct = Math.min(100, Math.round((state.targetScore / 6) * 100));
            const cefr = getCEFRFromScore(score);

            return (
              <div
                key={skill}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-semibold text-slate-900">
                        {SKILL_LABELS[skill]}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {isAssessed ? `${cefr.code} · ${cefr.label}` : 'Not yet assessed'}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="font-mono-tabular text-xl font-bold text-slate-900">
                        {isAssessed ? score.toFixed(1) : '—'}
                      </span>
                      <span className="text-xs text-slate-400 font-mono-tabular"> / 6.0</span>
                    </div>
                  </div>

                  {/* Progress bar with target marker */}
                  <div className="relative h-2 bg-slate-100 rounded-full overflow-visible">
                    <div
                      className={`h-full rounded-full transition-all ${
                        onTarget ? 'bg-emerald-600' : 'bg-blue-700'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                    <div
                      title={`Target ${state.targetScore.toFixed(1)}`}
                      className="absolute -top-1 w-0.5 h-4 bg-slate-800"
                      style={{ left: `${targetPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  {!isAssessed ? (
                    <span className="text-xs text-slate-500">No sessions yet</span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                        onTarget ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {onTarget ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>On target</span>
                        </>
                      ) : (
                        <>
                          <Target className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Gap -{(state.targetScore - score).toFixed(1)}</span>
                        </>
                      )}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      skill === 'speaking'
                        ? onNavigateTab('speaking')
                        : onOpenPracticeSkill(skill)
                    }
                    className="text-xs font-semibold text-blue-700 hover:text-blue-900 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {isAssessed ? `Drill ${SKILL_LABELS[skill]}` : `Start ${SKILL_LABELS[skill]}`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Split: Trend Chart + Top Weak Spots */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Score Progression
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Estimated practice score trajectory vs target benchmark
              </p>
            </div>
            <span className="text-xs font-mono-tabular text-slate-500">
              {state.mockHistory.length} mocks logged
            </span>
          </div>
          <ScoreTrendChart points={trendPoints} targetScore={state.targetScore} />
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Priority Weak Spots
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Topics with the highest score gap or recent error rate
            </p>
          </div>

          {topWeakSpots.length === 0 ? (
            <div className="h-44 flex items-center justify-center text-center border border-dashed border-slate-200 rounded-lg bg-slate-50/50 px-4 text-xs text-slate-500">
              {hasAnyScore
                ? 'All assessed areas currently meet your target benchmark with zero logged errors.'
                : 'No weak spots logged yet. Complete practice items or a mock exam to see your real error analysis.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {topWeakSpots.map((spot) => (
                <div key={`${spot.skill}-${spot.topic}`} className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-slate-900">{SKILL_LABELS[spot.skill]}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-600">{spot.topic}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          spot.priority === 'high' ? 'text-rose-700' : 'text-amber-700'
                        }`}
                      >
                        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                        <span>{spot.priority === 'high' ? 'High priority' : 'Medium focus'}</span>
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-mono-tabular text-slate-500">
                        {spot.attemptsCount > 0
                          ? `Error rate ${spot.errorRate}%`
                          : `Gap -${spot.gapToTarget.toFixed(1)}`}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      spot.skill === 'speaking'
                        ? onNavigateTab('speaking')
                        : onOpenPracticeSkill(spot.skill)
                    }
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Practice
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
