import { useEffect, useState } from 'react';
import { AnalyticsView } from './components/AnalyticsView';
import { ExamFormatModal } from './components/ExamFormatModal';
import { HeaderBar } from './components/HeaderBar';
import { MockExamSimulator } from './components/MockExamSimulator';
import { OverviewDashboard } from './components/OverviewDashboard';
import { PracticeHub } from './components/PracticeHub';
import { SpeakingStudio } from './components/SpeakingStudio';
import { WorkspaceToolbar } from './components/WorkspaceToolbar';
import type {
  AIStudyInsights,
  MockExamResult,
  NavTab,
  PracticeAttempt,
  SkillKey,
  SpeakingAnalysisResult,
  UserStudyState,
  WritingEvaluationResult,
} from './types/itep';
import { hasSkillActivity, updateRollingSkillScore } from './utils/itepScoring';
import { appendSeenIds } from './utils/questionRotation';
import { loadStudyState, resetStudyState, saveStudyState } from './utils/storage';

export default function App() {
  const [state, setState] = useState<UserStudyState>(() => loadStudyState());
  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab');
    if (
      tabParam === 'overview' ||
      tabParam === 'practice' ||
      tabParam === 'speaking' ||
      tabParam === 'mock' ||
      tabParam === 'analytics'
    ) {
      return tabParam;
    }
    return 'overview';
  });
  const [practiceSkill, setPracticeSkill] = useState<Exclude<SkillKey, 'speaking'>>('grammar');
  const [formatModalOpen, setFormatModalOpen] = useState(false);

  useEffect(() => {
    saveStudyState(state);
  }, [state]);

  const handleOpenPracticeSkill = (skill: Exclude<SkillKey, 'speaking'>) => {
    setPracticeSkill(skill);
    setActiveTab('practice');
  };

  const handleRecordAttempt = (attempt: PracticeAttempt) => {
    setState((prev) => {
      const hasPrior = hasSkillActivity(prev, attempt.skill);
      return {
        ...prev,
        attempts: [...prev.attempts, attempt],
        skillScores: {
          ...prev.skillScores,
          [attempt.skill]: updateRollingSkillScore(
            prev.skillScores[attempt.skill],
            attempt.score,
            hasPrior ? 0.25 : 1
          ),
        },
      };
    });
  };

  const handleMarkSeen = (updates: Partial<Record<SkillKey, string[]>>) => {
    setState((prev) => {
      const nextSeen = { ...(prev.seenIds ?? {}) };
      (Object.keys(updates) as SkillKey[]).forEach((sk) => {
        const ids = updates[sk];
        if (ids && ids.length > 0) {
          nextSeen[sk] = appendSeenIds(nextSeen[sk], ids);
        }
      });
      return {
        ...prev,
        seenIds: nextSeen,
      };
    });
  };

  const handleSaveSpeakingAnalysis = (result: SpeakingAnalysisResult) => {
    setState((prev) => {
      const hasPrior = hasSkillActivity(prev, 'speaking');
      return {
        ...prev,
        speakingHistory: [result, ...prev.speakingHistory],
        skillScores: {
          ...prev.skillScores,
          speaking: updateRollingSkillScore(
            prev.skillScores.speaking,
            result.itepScore,
            hasPrior ? 0.45 : 1
          ),
        },
        seenIds: {
          ...(prev.seenIds ?? {}),
          speaking: appendSeenIds(prev.seenIds?.speaking, [result.promptId]),
        },
      };
    });
  };

  const handleSaveWritingEvaluation = (result: WritingEvaluationResult) => {
    setState((prev) => {
      const hasPrior = hasSkillActivity(prev, 'writing');
      return {
        ...prev,
        writingHistory: [result, ...prev.writingHistory],
        skillScores: {
          ...prev.skillScores,
          writing: updateRollingSkillScore(
            prev.skillScores.writing,
            result.itepScore,
            hasPrior ? 0.45 : 1
          ),
        },
        seenIds: {
          ...(prev.seenIds ?? {}),
          writing: appendSeenIds(prev.seenIds?.writing, [result.promptId]),
        },
      };
    });
  };

  const handleCompleteMockExam = (result: MockExamResult) => {
    setState((prev) => {
      const updatedScores = { ...prev.skillScores };
      (Object.keys(result.sectionScores) as SkillKey[]).forEach((sk) => {
        const val = result.sectionScores[sk];
        if (typeof val === 'number') {
          const hasPrior = hasSkillActivity(prev, sk);
          updatedScores[sk] = updateRollingSkillScore(
            updatedScores[sk],
            val,
            hasPrior ? 0.5 : 1
          );
        }
      });
      return {
        ...prev,
        skillScores: updatedScores,
        mockHistory: [...prev.mockHistory, result],
      };
    });
  };

  const handleSaveInsights = (insights: AIStudyInsights) => {
    setState((prev) => ({
      ...prev,
      latestInsights: insights,
    }));
  };

  const handleResetProgress = () => {
    const fresh = resetStudyState();
    setState(fresh);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <HeaderBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onStartMock={() => setActiveTab('mock')}
      />

      <WorkspaceToolbar
        targetScore={state.targetScore}
        onChangeTargetScore={(score) => setState((prev) => ({ ...prev, targetScore: score }))}
        turkishSupport={state.turkishSupport}
        onToggleTurkishSupport={() =>
          setState((prev) => ({ ...prev, turkishSupport: !prev.turkishSupport }))
        }
        onOpenFormatGuide={() => setFormatModalOpen(true)}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-8">
        {activeTab === 'overview' && (
          <OverviewDashboard
            state={state}
            onNavigateTab={setActiveTab}
            onOpenPracticeSkill={handleOpenPracticeSkill}
          />
        )}

        {activeTab === 'practice' && (
          <PracticeHub
            initialSkill={practiceSkill}
            targetScore={state.targetScore}
            turkishSupport={state.turkishSupport}
            seenIds={state.seenIds}
            onMarkSeen={handleMarkSeen}
            onRecordAttempt={handleRecordAttempt}
            onSaveWritingEvaluation={handleSaveWritingEvaluation}
          />
        )}

        {activeTab === 'speaking' && (
          <SpeakingStudio
            targetScore={state.targetScore}
            turkishSupport={state.turkishSupport}
            history={state.speakingHistory}
            seenIds={state.seenIds?.speaking}
            onMarkSeen={(ids) => handleMarkSeen({ speaking: ids })}
            onSaveAnalysis={handleSaveSpeakingAnalysis}
          />
        )}

        {activeTab === 'mock' && (
          <MockExamSimulator
            targetScore={state.targetScore}
            turkishSupport={state.turkishSupport}
            seenIds={state.seenIds}
            onMarkSeen={handleMarkSeen}
            onCompleteExam={handleCompleteMockExam}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            state={state}
            onSaveInsights={handleSaveInsights}
            onResetProgress={handleResetProgress}
            onOpenPracticeSkill={handleOpenPracticeSkill}
            onNavigateTab={setActiveTab}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>iTEP Essential Prep Studio · iTEP-style / Unofficial Practice Workspace</span>
          <span>Verified Exam Format · Estimated Practice Score (0.0–6.0 Educational Estimate)</span>
        </div>
      </footer>

      <ExamFormatModal
        open={formatModalOpen}
        onClose={() => setFormatModalOpen(false)}
        turkishSupport={state.turkishSupport}
      />
    </div>
  );
}
