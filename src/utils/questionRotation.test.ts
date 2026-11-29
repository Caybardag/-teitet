import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ESSENTIAL_GRAMMAR_QUESTIONS,
  LISTENING_TRACKS,
  READING_PASSAGES,
  VOCABULARY_QUESTIONS,
  WRITING_PROMPTS,
} from '../data/itepBank';
import {
  appendSeenIds,
  buildMockExamSelection,
  orderPracticeQueue,
  selectBalancedPool,
} from './questionRotation';

function makeDeterministicRng(seed = 42): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

test('appendSeenIds maintains LRU order without duplicates', () => {
  const step1 = appendSeenIds([], ['a', 'b', 'c']);
  assert.deepEqual(step1, ['a', 'b', 'c']);

  const step2 = appendSeenIds(step1, ['b', 'd']);
  assert.deepEqual(step2, ['a', 'c', 'b', 'd']);
});

test('selectBalancedPool prioritizes unseen items and avoids immediate repeats across consecutive draws', () => {
  const pool = [
    { id: 'q1', cefr: 'A2' as const, topic: 'T1' },
    { id: 'q2', cefr: 'B1' as const, topic: 'T2' },
    { id: 'q3', cefr: 'B2' as const, topic: 'T3' },
    { id: 'q4', cefr: 'A2' as const, topic: 'T4' },
    { id: 'q5', cefr: 'B1' as const, topic: 'T5' },
    { id: 'q6', cefr: 'B2' as const, topic: 'T6' },
  ];

  const rng = makeDeterministicRng(7);
  const draw1 = selectBalancedPool(pool, 3, [], rng);
  assert.equal(draw1.length, 3);
  const seenAfter1 = appendSeenIds([], draw1.map((x) => x.id));

  const draw2 = selectBalancedPool(pool, 3, seenAfter1, rng);
  assert.equal(draw2.length, 3);

  const overlap = draw2.filter((x) => seenAfter1.includes(x.id));
  assert.equal(overlap.length, 0, 'Second draw should contain only unseen items');

  // After all 6 have been seen, a third draw cycles cleanly back to oldest seen items
  const seenAfter2 = appendSeenIds(seenAfter1, draw2.map((x) => x.id));
  const draw3 = selectBalancedPool(pool, 2, seenAfter2, rng);
  assert.equal(draw3.length, 2);
});

test('selectBalancedPool balances CEFR levels within draws automatically as pool scales', () => {
  const rng = makeDeterministicRng(11);
  const draw = selectBalancedPool(ESSENTIAL_GRAMMAR_QUESTIONS, 15, [], rng);
  assert.equal(draw.length, 15);

  const cefrs = new Set(draw.map((q) => q.cefr));
  assert.ok(cefrs.has('A2') && cefrs.has('B1') && cefrs.has('B2'));
});

test('orderPracticeQueue puts all unseen items before seen items', () => {
  const seen = ['v-p1-1', 'v-p1-2', 'v-p2-1'];
  const ordered = orderPracticeQueue(VOCABULARY_QUESTIONS, seen, makeDeterministicRng(3));
  assert.equal(ordered.length, VOCABULARY_QUESTIONS.length);

  const unseenCount = VOCABULARY_QUESTIONS.length - seen.length;
  const firstSlice = ordered.slice(0, unseenCount).map((q) => q.id);
  for (const id of seen) {
    assert.ok(!firstSlice.includes(id), `Expected ${id} to appear after unseen items`);
  }
});

test('buildMockExamSelection produces exact verified Essential quotas and distinct consecutive exams', () => {
  const banks = {
    essentialGrammar: ESSENTIAL_GRAMMAR_QUESTIONS,
    vocabulary: VOCABULARY_QUESTIONS,
    listening: LISTENING_TRACKS,
    reading: READING_PASSAGES,
    writing: WRITING_PROMPTS,
  };

  const rng = makeDeterministicRng(99);
  const exam1 = buildMockExamSelection(banks, 'plus', {}, rng);

  assert.equal(exam1.grammar.length, 15);
  assert.ok(exam1.grammar.every((q) => q.part === 1));
  assert.equal(exam1.vocabulary.length, 10);
  assert.equal(exam1.vocabulary.filter((q) => q.part === 1).length, 6);
  assert.equal(exam1.vocabulary.filter((q) => q.part === 2).length, 4);
  assert.equal(exam1.listening.length, 8);
  assert.equal(exam1.listening.filter((t) => t.part === 1).length, 5);
  assert.equal(exam1.listening.filter((t) => t.part === 2).length, 2);
  assert.equal(exam1.listening.filter((t) => t.part === 3).length, 1);
  assert.equal(exam1.reading.length, 3);
  assert.equal(exam1.reading.filter((p) => p.part === 1).length, 1);
  assert.equal(exam1.reading.filter((p) => p.part === 2).length, 1);
  assert.equal(exam1.reading.filter((p) => p.part === 3).length, 1);
  assert.ok(exam1.writingPrompt && exam1.writingPrompt.part === 2);

  const seenAfterExam1 = {
    grammar: exam1.grammar.map((q) => q.id),
    vocabulary: exam1.vocabulary.map((q) => q.id),
    listening: exam1.listening.map((t) => t.id),
    reading: exam1.reading.map((p) => p.id),
    writing: exam1.writingPrompt ? [exam1.writingPrompt.id] : [],
  };

  const exam2 = buildMockExamSelection(banks, 'plus', seenAfterExam1, rng);
  assert.equal(exam2.grammar.length, 15);
  const grammarOverlap = exam2.grammar.filter((q) => seenAfterExam1.grammar.includes(q.id));
  assert.equal(grammarOverlap.length, 0, 'Consecutive mock exam should draw fresh unseen grammar items');
  assert.notEqual(exam2.writingPrompt?.id, exam1.writingPrompt?.id);
  assert.notEqual(exam2.reading.find((r) => r.part === 3)?.id, exam1.reading.find((r) => r.part === 3)?.id);
});
