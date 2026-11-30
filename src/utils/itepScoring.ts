import type {
  CEFRDifficulty,
  CEFRLevelInfo,
  MockExamResult,
  PracticeAttempt,
  SkillKey,
  UserStudyState,
} from '../types/itep';

export const SKILL_LABELS: Record<SkillKey, string> = {
  grammar: 'Grammar',
  vocabulary: 'Vocabulary',
  listening: 'Listening',
  reading: 'Reading',
  writing: 'Writing',
  speaking: 'Speaking',
};

// ============================================================================
// PART 1: VERIFIED PUBLIC iTEP SCALE, CEFR MAPPING & EQUAL-WEIGHT AVERAGING
// ============================================================================
// Based on publicly documented iTEP scoring guidelines:
// 1. Scale range is 0.0 to 6.0 in 0.1 increments.
// 2. Evaluated skill sections are weighted equally; the Overall Score is their
//    arithmetic mean rounded to 1 decimal place.
// 3. Official CEFR alignment spans A1 (0.0-1.9), A2 (2.0-2.4), B1 (2.5-3.4),
//    B2 (3.5-4.4; lower 3.5-3.9 / upper 4.0-4.4), C1 (4.5-5.4), and C2 (5.5-6.0).

export const OFFICIAL_ITEP_SCALE = {
  min: 0.0,
  max: 6.0,
  increment: 0.1,
} as const;

export function clampItepScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  const clamped = Math.max(OFFICIAL_ITEP_SCALE.min, Math.min(OFFICIAL_ITEP_SCALE.max, score));
  return Math.round(clamped * 10) / 10;
}

export function getCEFRFromScore(rawScore: number): CEFRLevelInfo {
  const score = clampItepScore(rawScore);

  if (score < 2.0) {
    return {
      code: 'A1',
      label: 'A1 Beginner',
      turkishLabel: 'A1 Başlangıç',
      range: '0.0 – 1.9',
      description: 'Understands and uses basic everyday words and simple familiar phrases.',
    };
  }
  if (score < 2.5) {
    return {
      code: 'A2',
      label: 'A2 Elementary',
      turkishLabel: 'A2 Temel Düzey',
      range: '2.0 – 2.4',
      description: 'Understands routine expressions, direct exchanges, and short familiar texts.',
    };
  }
  if (score < 3.5) {
    return {
      code: 'B1',
      label: 'B1 Intermediate',
      turkishLabel: 'B1 Orta Düzey',
      range: '2.5 – 3.4',
      description: 'Handles main points of work, school, and travel topics with connected prose.',
    };
  }
  if (score < 4.0) {
    return {
      code: 'B2',
      label: 'B2 Upper-Intermediate (Lower)',
      turkishLabel: 'B2 Orta-Üstü (Temel)',
      range: '3.5 – 3.9',
      description: 'Estimated B2 threshold tier: clear argument, steady fluency, and academic comprehension (unofficial practice estimate).',
    };
  }
  if (score < 4.5) {
    return {
      code: 'B2+',
      label: 'B2 Upper-Intermediate (Upper)',
      turkishLabel: 'B2 Orta-Üstü (İleri)',
      range: '4.0 – 4.4',
      description: 'Strong control of complex structures, nuanced vocabulary, and natural articulation.',
    };
  }
  if (score < 5.5) {
    return {
      code: 'C1',
      label: 'C1 Advanced',
      turkishLabel: 'C1 İleri Düzey',
      range: '4.5 – 5.4',
      description: 'Effective operational proficiency across demanding academic and professional discourse.',
    };
  }
  return {
    code: 'C2',
    label: 'C2 Mastery',
    turkishLabel: 'C2 Uzmanlık Düzeyi',
    range: '5.5 – 6.0',
    description: 'Near-native command across nuanced, fast-paced academic and idiomatic English.',
  };
}

/**
 * Equal-weighted arithmetic mean of active 0.0–6.0 skill scores rounded to 0.1 increments.
 * Mirrors the published official iTEP rule that evaluated sections carry equal weight.
 * Note: Official iTEP tests 5 core sections (Grammar, Listening, Reading, Writing, Speaking);
 * this practice studio also tracks standalone Vocabulary drills when present.
 * Individual section scores passed here remain Estimated Practice Scores unless verified externally.
 */
export function calculateOverallItepScore(
  skillScores: Partial<Record<SkillKey, number>>,
  mode: 'core' | 'plus' = 'plus'
): number {
  const includedSkills: SkillKey[] =
    mode === 'core'
      ? ['grammar', 'vocabulary', 'listening', 'reading']
      : ['grammar', 'vocabulary', 'listening', 'reading', 'writing', 'speaking'];

  let sum = 0;
  let count = 0;

  for (const skill of includedSkills) {
    const score = skillScores[skill];
    if (typeof score === 'number' && Number.isFinite(score)) {
      sum += clampItepScore(score);
      count += 1;
    }
  }

  if (count === 0) return 0;
  return clampItepScore(sum / count);
}

// ============================================================================
// PART 2: UNOFFICIAL PRACTICE ESTIMATION HEURISTICS (NOT REAL iTEP SCORING)
// ============================================================================
// IMPORTANT — WHY THIS IS NOT REAL iTEP SCALING:
// 1. iTEP International does NOT publish a raw-percentage-to-0.0–6.0 formula.
//    Official objective sections (Grammar, Listening, Reading) use proprietary
//    psychometric scaling/item calibration, and Writing/Speaking are scored by
//    certified human ESL raters using confidential analytic rubrics.
// 2. Mapping raw accuracy (correct / total) linearly between difficulty floors
//    and ceilings (A2: 1.2–3.0, B1: 1.8–4.0, B2: 2.3–4.8) is an arbitrary
//    educational heuristic created solely to keep single-tier practice drills
//    within plausible CEFR neighborhoods without wild 0.0-to-6.0 jumps.
// 3. Callers must ALWAYS display outputs from these helpers as
//    "Estimated Practice Score" — NEVER as an "Official iTEP Score".

export function estimatePracticeScoreFromAccuracy(
  correct: number,
  total: number,
  difficulty: CEFRDifficulty = 'B1'
): number {
  if (total <= 0) return 0;
  const ratio = Math.max(0, Math.min(1, correct / total));

  // Unofficial CEFR-bounded linear heuristic (NOT psychometric iTEP equating)
  const ceilingByDifficulty: Record<CEFRDifficulty, number> = {
    A2: 3.0,
    B1: 4.0,
    B2: 4.8,
  };
  const floorByDifficulty: Record<CEFRDifficulty, number> = {
    A2: 1.2,
    B1: 1.8,
    B2: 2.3,
  };

  const floor = floorByDifficulty[difficulty];
  const ceiling = ceilingByDifficulty[difficulty];
  return clampItepScore(floor + ratio * (ceiling - floor));
}

/**
 * Unofficial word-count fallback heuristic for timed Mock Exam Writing when no
 * live AI or human rubric grading is invoked. Word count alone does NOT measure
 * coherence, grammar, or task achievement and is NOT an official iTEP score.
 */
export function estimatePracticeWritingScoreFromWordCount(wordCount: number): number {
  const safeCount = Math.max(0, wordCount);
  if (safeCount >= 50) {
    return clampItepScore(Math.min(4.4, 2.8 + (safeCount / 180) * 1.4));
  }
  return safeCount > 0 ? 2.1 : 1.5;
}

/**
 * @deprecated Prefer `estimatePracticeScoreFromAccuracy` so call sites explicitly
 * signal that raw-accuracy conversion is an unofficial practice estimate.
 */
export const accuracyToItepScore = estimatePracticeScoreFromAccuracy;

export function updateRollingSkillScore(
  currentScore: number,
  newObservation: number,
  weight = 0.3
): number {
  const safeWeight = Math.max(0.05, Math.min(1, weight));
  return clampItepScore(currentScore * (1 - safeWeight) + newObservation * safeWeight);
}

export interface WeakSpotItem {
  skill: SkillKey;
  topic: string;
  currentScore: number;
  gapToTarget: number;
  errorRate: number;
  attemptsCount: number;
  priority: 'high' | 'medium' | 'low';
}

export function hasSkillActivity(
  state: Pick<UserStudyState, 'attempts' | 'mockHistory' | 'speakingHistory' | 'writingHistory'>,
  skill: SkillKey
): boolean {
  if (state.attempts.some((a) => a.skill === skill)) return true;
  if (state.mockHistory.some((m) => typeof m.sectionScores?.[skill] === 'number')) return true;
  if (skill === 'speaking' && state.speakingHistory.length > 0) return true;
  if (skill === 'writing' && state.writingHistory.length > 0) return true;
  return false;
}

export function getAssessedSkillScores(
  state: Pick<
    UserStudyState,
    'skillScores' | 'attempts' | 'mockHistory' | 'speakingHistory' | 'writingHistory'
  >
): Partial<Record<SkillKey, number>> {
  const assessed: Partial<Record<SkillKey, number>> = {};
  (Object.keys(state.skillScores) as SkillKey[]).forEach((sk) => {
    if (hasSkillActivity(state, sk)) {
      assessed[sk] = state.skillScores[sk];
    }
  });
  return assessed;
}

export function analyzeWeakSpots(
  attempts: PracticeAttempt[],
  skillScores: Partial<Record<SkillKey, number>>,
  targetScore: number
): WeakSpotItem[] {
  const topicBuckets = new Map<
    string,
    { skill: SkillKey; topic: string; total: number; incorrect: number }
  >();

  for (const attempt of attempts) {
    const key = `${attempt.skill}::${attempt.topic}`;
    const existing = topicBuckets.get(key) ?? {
      skill: attempt.skill,
      topic: attempt.topic,
      total: 0,
      incorrect: 0,
    };
    existing.total += 1;
    if (!attempt.correct) existing.incorrect += 1;
    topicBuckets.set(key, existing);
  }

  const results: WeakSpotItem[] = [];

  for (const bucket of topicBuckets.values()) {
    const skillScore = skillScores[bucket.skill] ?? 0;
    const gapToTarget = Math.max(0, Math.round((targetScore - skillScore) * 10) / 10);
    const errorRate = Math.round((bucket.incorrect / bucket.total) * 100);
    const priorityScore = gapToTarget * 25 + errorRate * 0.6;
    const priority: 'high' | 'medium' | 'low' =
      priorityScore >= 45 || errorRate >= 50
        ? 'high'
        : priorityScore >= 25 || errorRate >= 25
          ? 'medium'
          : 'low';

    results.push({
      skill: bucket.skill,
      topic: bucket.topic,
      currentScore: skillScore,
      gapToTarget,
      errorRate,
      attemptsCount: bucket.total,
      priority,
    });
  }

  // Only include skills that actually have an assessed score (> 0 / present in skillScores)
  // and remain below target, without inventing a synthetic error rate.
  (Object.keys(skillScores) as SkillKey[]).forEach((skill) => {
    const score = skillScores[skill];
    if (typeof score !== 'number' || !Number.isFinite(score) || score <= 0) return;
    const hasTopic = results.some((r) => r.skill === skill);
    const gap = Math.max(0, Math.round((targetScore - score) * 10) / 10);
    if (!hasTopic && gap > 0) {
      results.push({
        skill,
        topic: `${SKILL_LABELS[skill]} Overview`,
        currentScore: score,
        gapToTarget: gap,
        errorRate: 0,
        attemptsCount: 0,
        priority: gap >= 0.7 ? 'high' : gap >= 0.3 ? 'medium' : 'low',
      });
    }
  });

  return results.sort((a, b) => {
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    if (priorityOrder[b.priority] !== priorityOrder[a.priority]) {
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    }
    if (b.gapToTarget !== a.gapToTarget) {
      return b.gapToTarget - a.gapToTarget;
    }
    return b.errorRate - a.errorRate;
  });
}

export interface TrendPoint {
  label: string;
  score: number;
  date: string;
}

export function computeScoreTrend(
  mockHistory: MockExamResult[],
  attempts: PracticeAttempt[]
): TrendPoint[] {
  if (mockHistory.length >= 2) {
    return mockHistory
      .slice(-8)
      .map((m, idx) => ({
        label: `Mock ${idx + 1}`,
        score: clampItepScore(m.overallScore),
        date: m.timestamp.slice(0, 10),
      }));
  }

  if (attempts.length === 0) {
    return [];
  }

  // Group attempts into sequential windows of 4 to visualize progression
  const sorted = [...attempts].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const chunkSize = Math.max(1, Math.ceil(sorted.length / 6));
  const points: TrendPoint[] = [];

  for (let i = 0; i < sorted.length; i += chunkSize) {
    const slice = sorted.slice(i, i + chunkSize);
    const avg = slice.reduce((acc, item) => acc + item.score, 0) / slice.length;
    points.push({
      label: `Session ${points.length + 1}`,
      score: clampItepScore(avg),
      date: slice[slice.length - 1].timestamp.slice(0, 10),
    });
  }

  return points;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
