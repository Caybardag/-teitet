import type {
  CEFRDifficulty,
  CEFRLevelInfo,
  MockExamResult,
  PracticeAttempt,
  SkillKey,
} from '../types/itep';

export const SKILL_LABELS: Record<SkillKey, string> = {
  grammar: 'Grammar',
  vocabulary: 'Vocabulary',
  listening: 'Listening',
  reading: 'Reading',
  writing: 'Writing',
  speaking: 'Speaking',
};

export function clampItepScore(score: number): number {
  if (!Number.isFinite(score)) return 0;
  const clamped = Math.max(0, Math.min(6, score));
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
      description: 'Foundational everyday words and simple present-tense sentences.',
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
  if (score <= 4.0) {
    return {
      code: 'B2',
      label: 'B2 Standard Pass',
      turkishLabel: 'B2 Orta-Üstü (Geçer)',
      range: '3.5 – 4.0',
      description: 'iTEP Essential target benchmark: clear argument, steady fluency, and academic comprehension.',
    };
  }
  if (score <= 4.4) {
    return {
      code: 'B2+',
      label: 'B2 Pass with Distinction',
      turkishLabel: 'B2 Üstün Başarı',
      range: '4.1 – 4.4',
      description: 'Strong control of complex structures, nuanced vocabulary, and natural articulation.',
    };
  }
  return {
    code: 'C1',
    label: 'C1 Advanced Stretch',
    turkishLabel: 'C1 İleri Düzey',
    range: '4.5 – 6.0',
    description: 'Exceeds standard iTEP Essential ceiling with fluent, idiomatic academic command.',
  };
}

export function accuracyToItepScore(
  correct: number,
  total: number,
  difficulty: CEFRDifficulty = 'B1'
): number {
  if (total <= 0) return 0;
  const ratio = Math.max(0, Math.min(1, correct / total));

  // Calibrated to iTEP Essential A2-B2 scale (0.0 - 6.0)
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

export function calculateOverallItepScore(
  skillScores: Partial<Record<SkillKey, number>>,
  mode: 'core' | 'plus' = 'plus'
): number {
  const weights: Record<SkillKey, number> =
    mode === 'core'
      ? {
          grammar: 0.2,
          vocabulary: 0.15,
          listening: 0.325,
          reading: 0.325,
          writing: 0,
          speaking: 0,
        }
      : {
          grammar: 0.15,
          vocabulary: 0.1,
          listening: 0.2,
          reading: 0.2,
          writing: 0.175,
          speaking: 0.175,
        };

  let weightedSum = 0;
  let activeWeight = 0;

  (Object.keys(weights) as SkillKey[]).forEach((skill) => {
    const w = weights[skill];
    const score = skillScores[skill];
    if (w > 0 && typeof score === 'number' && Number.isFinite(score)) {
      weightedSum += clampItepScore(score) * w;
      activeWeight += w;
    }
  });

  if (activeWeight === 0) return 0;
  return clampItepScore(weightedSum / activeWeight);
}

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

export function analyzeWeakSpots(
  attempts: PracticeAttempt[],
  skillScores: Record<SkillKey, number>,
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

  // Also ensure skills below target with no topic attempts still appear
  (Object.keys(skillScores) as SkillKey[]).forEach((skill) => {
    const hasTopic = results.some((r) => r.skill === skill);
    const score = skillScores[skill];
    const gap = Math.max(0, Math.round((targetScore - score) * 10) / 10);
    if (!hasTopic && gap > 0) {
      results.push({
        skill,
        topic: `${SKILL_LABELS[skill]} Fundamentals`,
        currentScore: score,
        gapToTarget: gap,
        errorRate: Math.round(Math.min(80, gap * 25)),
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
