import type {
  CEFRDifficulty,
  GrammarQuestion,
  ListeningTrack,
  ReadingPassage,
  SkillKey,
  VocabularyQuestion,
  WritingPrompt,
} from '../types/itep';

export interface RotatableItem {
  id: string;
  cefr?: CEFRDifficulty;
  part?: number;
  topic?: string;
}

/**
 * Maintains an LRU-ordered list of seen question IDs (oldest at index 0, most recent at tail).
 * Re-visiting an ID moves it to the tail so rotation always prioritizes unseen items first,
 * and falls back to least-recently-seen items once a pool has been completely exhausted.
 */
export function appendSeenIds(
  existing: string[] | undefined,
  newIds: string[],
  maxCap = 400
): string[] {
  const cleanNew = newIds.filter((id) => typeof id === 'string' && id.length > 0);
  if (cleanNew.length === 0) return existing ?? [];

  const newSet = new Set(cleanNew);
  const retained = (existing ?? []).filter((id) => !newSet.has(id));
  const combined = [...retained, ...Array.from(newSet)];
  if (combined.length > maxCap) {
    return combined.slice(combined.length - maxCap);
  }
  return combined;
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Picks items in a balanced order across CEFR tiers and distinct topics within a shuffled pool.
 * Scales automatically as the pool grows.
 */
function pickStratifiedBalanced<T extends RotatableItem>(
  candidates: T[],
  count: number,
  rng: () => number
): T[] {
  if (candidates.length === 0 || count <= 0) return [];
  const shuffled = shuffleWithRng(candidates, rng);
  const selected: T[] = [];
  const usedIds = new Set<string>();
  const cefrCounts: Record<string, number> = {};
  const topicCounts: Record<string, number> = {};

  while (selected.length < count && selected.length < shuffled.length) {
    let bestItem: T | null = null;
    let bestPenalty = Number.POSITIVE_INFINITY;

    for (const item of shuffled) {
      if (usedIds.has(item.id)) continue;
      const cefrKey = item.cefr ?? 'ANY';
      const topicKey = item.topic ?? item.id;
      // Strongly prefer topics and CEFR tiers that are least represented in the current draw
      const penalty = (topicCounts[topicKey] ?? 0) * 10 + (cefrCounts[cefrKey] ?? 0) * 3;
      if (penalty < bestPenalty) {
        bestPenalty = penalty;
        bestItem = item;
        if (penalty === 0) break;
      }
    }

    if (!bestItem) break;
    usedIds.add(bestItem.id);
    selected.push(bestItem);
    const cKey = bestItem.cefr ?? 'ANY';
    const tKey = bestItem.topic ?? bestItem.id;
    cefrCounts[cKey] = (cefrCounts[cKey] ?? 0) + 1;
    topicCounts[tKey] = (topicCounts[tKey] ?? 0) + 1;
  }

  return selected;
}

/**
 * Selects `count` items from `pool`, prioritizing unseen items first and stratifying
 * across CEFR levels and topics. Once unseen items are depleted, fills remaining slots
 * from least-recently-seen items so pools cycle smoothly without immediate repeats.
 */
export function selectBalancedPool<T extends RotatableItem>(
  pool: T[],
  count: number,
  seenIds: string[] = [],
  rng: () => number = Math.random
): T[] {
  if (pool.length === 0 || count <= 0) return [];
  const targetCount = Math.min(count, pool.length);

  const seenOrder = new Map<string, number>();
  seenIds.forEach((id, idx) => seenOrder.set(id, idx));

  const unseen = pool.filter((item) => !seenOrder.has(item.id));
  const seen = pool
    .filter((item) => seenOrder.has(item.id))
    .sort((a, b) => (seenOrder.get(a.id) ?? 0) - (seenOrder.get(b.id) ?? 0));

  if (unseen.length >= targetCount) {
    return pickStratifiedBalanced(unseen, targetCount, rng);
  }

  const firstBatch = pickStratifiedBalanced(unseen, unseen.length, rng);
  const remaining = targetCount - firstBatch.length;

  // Take the oldest-seen slice (slightly widened by 1 tier for variety when large) and balance it
  const candidateWindow = seen.slice(0, Math.min(seen.length, remaining + 2));
  const fallbackBatch = pickStratifiedBalanced(candidateWindow, remaining, rng);

  return [...firstBatch, ...fallbackBatch];
}

/**
 * Orders an entire practice queue with balanced unseen items first, followed by
 * oldest-seen items so consecutive sessions surface fresh questions automatically.
 */
export function orderPracticeQueue<T extends RotatableItem>(
  pool: T[],
  seenIds: string[] = [],
  rng: () => number = Math.random
): T[] {
  return selectBalancedPool(pool, pool.length, seenIds, rng);
}

export interface MockExamBanks {
  essentialGrammar: GrammarQuestion[];
  vocabulary: VocabularyQuestion[];
  listening: ListeningTrack[];
  reading: ReadingPassage[];
  writing: WritingPrompt[];
}

export interface MockExamBundle {
  grammar: GrammarQuestion[];
  vocabulary: VocabularyQuestion[];
  listening: ListeningTrack[];
  reading: ReadingPassage[];
  writingPrompt: WritingPrompt | null;
}

/**
 * Builds a fresh, balanced Mock Exam set adhering strictly to verified Essential quotas:
 * - Mini: 5 Essential Grammar, 4 Vocab (2 P1 + 2 P2), 2 Listening (1 P1 + 1 P2), 1 Reading (P1/P2)
 * - Core / Plus: 15 Essential Grammar (fill-in-the-blank only), 10 Vocab (6 P1 + 4 P2),
 *   8 Listening (5 P1 + 2 P2 + 1 P3), 3 Reading (1 P1 + 1 P2 + 1 P3), plus 1 Part 2 Writing for Plus.
 */
export function buildMockExamSelection(
  banks: MockExamBanks,
  mode: 'mini' | 'core' | 'plus',
  seenIdsBySkill: Partial<Record<SkillKey, string[]>> = {},
  rng: () => number = Math.random
): MockExamBundle {
  const gPool = banks.essentialGrammar.filter((q) => q.part === 1);
  const vP1 = banks.vocabulary.filter((q) => q.part === 1);
  const vP2 = banks.vocabulary.filter((q) => q.part === 2);
  const lP1 = banks.listening.filter((t) => t.part === 1);
  const lP2 = banks.listening.filter((t) => t.part === 2);
  const lP3 = banks.listening.filter((t) => t.part === 3);
  const rP1 = banks.reading.filter((p) => p.part === 1);
  const rP2 = banks.reading.filter((p) => p.part === 2);
  const rP3 = banks.reading.filter((p) => p.part === 3);
  const wP2 = banks.writing.filter((w) => w.part === 2);

  if (mode === 'mini') {
    const miniReadingPool = [...rP1, ...rP2];
    return {
      grammar: selectBalancedPool(gPool, 5, seenIdsBySkill.grammar, rng),
      vocabulary: [
        ...selectBalancedPool(vP1, 2, seenIdsBySkill.vocabulary, rng),
        ...selectBalancedPool(vP2, 2, seenIdsBySkill.vocabulary, rng),
      ],
      listening: [
        ...selectBalancedPool(lP1, 1, seenIdsBySkill.listening, rng),
        ...selectBalancedPool(lP2, 1, seenIdsBySkill.listening, rng),
      ],
      reading: selectBalancedPool(
        miniReadingPool.length > 0 ? miniReadingPool : banks.reading,
        1,
        seenIdsBySkill.reading,
        rng
      ),
      writingPrompt: null,
    };
  }

  return {
    grammar: selectBalancedPool(gPool, 15, seenIdsBySkill.grammar, rng),
    vocabulary: [
      ...selectBalancedPool(vP1, 6, seenIdsBySkill.vocabulary, rng),
      ...selectBalancedPool(vP2, 4, seenIdsBySkill.vocabulary, rng),
    ],
    listening: [
      ...selectBalancedPool(lP1, 5, seenIdsBySkill.listening, rng),
      ...selectBalancedPool(lP2, 2, seenIdsBySkill.listening, rng),
      ...selectBalancedPool(lP3, 1, seenIdsBySkill.listening, rng),
    ],
    reading: [
      ...selectBalancedPool(rP1, 1, seenIdsBySkill.reading, rng),
      ...selectBalancedPool(rP2, 1, seenIdsBySkill.reading, rng),
      ...selectBalancedPool(rP3, 1, seenIdsBySkill.reading, rng),
    ],
    writingPrompt:
      mode === 'plus'
        ? (selectBalancedPool(wP2.length > 0 ? wP2 : banks.writing, 1, seenIdsBySkill.writing, rng)[0] ?? null)
        : null,
  };
}
