import { INITIAL_STUDY_STATE } from '../data/itepBank';
import type { UserStudyState } from '../types/itep';

const STORAGE_KEY = 'itep_essential_studio_v1';

const ALL_SKILLS: Array<keyof UserStudyState['skillScores']> = [
  'grammar',
  'vocabulary',
  'listening',
  'reading',
  'writing',
  'speaking',
];

function isSeedId(id: string | undefined): boolean {
  return typeof id === 'string' && id.startsWith('seed-');
}

export function loadStudyState(): UserStudyState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STUDY_STATE;
    const parsed = JSON.parse(raw) as Partial<UserStudyState>;

    const rawAttempts = Array.isArray(parsed.attempts) ? parsed.attempts : [];
    const attempts = rawAttempts.filter((a) => !isSeedId(a?.id));

    const speakingHistory = Array.isArray(parsed.speakingHistory) ? parsed.speakingHistory : [];
    const writingHistory = Array.isArray(parsed.writingHistory) ? parsed.writingHistory : [];

    const rawMocks = Array.isArray(parsed.mockHistory) ? parsed.mockHistory : [];
    const mockHistory = rawMocks.filter((m) => !isSeedId(m?.id));

    const skillScores = {
      ...INITIAL_STUDY_STATE.skillScores,
      ...(parsed.skillScores ?? {}),
    };

    // Strip any previously persisted seeded baseline scores for skills that have zero real user activity
    for (const sk of ALL_SKILLS) {
      const hasRealAttempt = attempts.some((a) => a.skill === sk);
      const hasRealMock = mockHistory.some((m) => typeof m.sectionScores?.[sk] === 'number');
      const hasRealSpeaking = sk === 'speaking' && speakingHistory.length > 0;
      const hasRealWriting = sk === 'writing' && writingHistory.length > 0;
      if (!hasRealAttempt && !hasRealMock && !hasRealSpeaking && !hasRealWriting) {
        skillScores[sk] = 0;
      }
    }

    return {
      ...INITIAL_STUDY_STATE,
      ...parsed,
      skillScores,
      attempts,
      speakingHistory,
      writingHistory,
      mockHistory,
      seenIds: {
        ...(INITIAL_STUDY_STATE.seenIds ?? {}),
        ...(parsed.seenIds ?? {}),
      },
    };
  } catch {
    return INITIAL_STUDY_STATE;
  }
}

export function saveStudyState(state: UserStudyState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetStudyState(): UserStudyState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return INITIAL_STUDY_STATE;
}
