import { INITIAL_STUDY_STATE } from '../data/itepBank';
import type { UserStudyState } from '../types/itep';

const STORAGE_KEY = 'itep_essential_studio_v1';

export function loadStudyState(): UserStudyState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STUDY_STATE;
    const parsed = JSON.parse(raw) as Partial<UserStudyState>;
    return {
      ...INITIAL_STUDY_STATE,
      ...parsed,
      skillScores: {
        ...INITIAL_STUDY_STATE.skillScores,
        ...(parsed.skillScores ?? {}),
      },
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : INITIAL_STUDY_STATE.attempts,
      speakingHistory: Array.isArray(parsed.speakingHistory)
        ? parsed.speakingHistory
        : INITIAL_STUDY_STATE.speakingHistory,
      writingHistory: Array.isArray(parsed.writingHistory)
        ? parsed.writingHistory
        : INITIAL_STUDY_STATE.writingHistory,
      mockHistory: Array.isArray(parsed.mockHistory)
        ? parsed.mockHistory
        : INITIAL_STUDY_STATE.mockHistory,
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
