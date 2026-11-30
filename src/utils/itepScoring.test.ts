import test from 'node:test';
import assert from 'node:assert/strict';
import {
  accuracyToItepScore,
  analyzeWeakSpots,
  calculateOverallItepScore,
  clampItepScore,
  computeScoreTrend,
  countWords,
  estimatePracticeScoreFromAccuracy,
  estimatePracticeWritingScoreFromWordCount,
  getAssessedSkillScores,
  getCEFRFromScore,
  hasSkillActivity,
  updateRollingSkillScore,
} from './itepScoring';

test('getCEFRFromScore maps verified 0.0-6.0 iTEP CEFR bands accurately', () => {
  assert.equal(getCEFRFromScore(1.4).code, 'A1');
  assert.equal(getCEFRFromScore(2.2).code, 'A2');
  assert.equal(getCEFRFromScore(3.1).code, 'B1');
  assert.equal(getCEFRFromScore(3.8).code, 'B2');
  assert.equal(getCEFRFromScore(4.2).code, 'B2+');
  assert.equal(getCEFRFromScore(5.1).code, 'C1');
  assert.equal(getCEFRFromScore(5.7).code, 'C2');
});

test('clampItepScore bounds and rounds to 0.1 increments', () => {
  assert.equal(clampItepScore(-1.2), 0);
  assert.equal(clampItepScore(7.5), 6);
  assert.equal(clampItepScore(3.456), 3.5);
});

test('calculateOverallItepScore computes equal-weighted skill average to 1 decimal', () => {
  const scores = {
    grammar: 3.6,
    vocabulary: 3.4,
    listening: 3.8,
    reading: 4.0,
    writing: 3.2,
    speaking: 3.0,
  };
  const core = calculateOverallItepScore(scores, 'core');
  const plus = calculateOverallItepScore(scores, 'plus');
  assert.equal(core, 3.7);
  assert.equal(plus, 3.5);
});

test('estimatePracticeScoreFromAccuracy provides bounded unofficial CEFR practice estimates', () => {
  assert.equal(estimatePracticeScoreFromAccuracy(10, 10, 'B1'), 4.0);
  assert.equal(estimatePracticeScoreFromAccuracy(0, 10, 'B1'), 1.8);
  assert.equal(estimatePracticeScoreFromAccuracy(10, 10, 'B2'), 4.8);
  assert.equal(accuracyToItepScore(10, 10, 'B1'), 4.0);
  assert.equal(estimatePracticeWritingScoreFromWordCount(0), 1.5);
  assert.equal(estimatePracticeWritingScoreFromWordCount(180), 4.2);
});

test('updateRollingSkillScore smoothly incorporates new performance', () => {
  assert.equal(updateRollingSkillScore(3.0, 4.0, 0.3), 3.3);
});

test('analyzeWeakSpots ranks largest gap and highest error rate first', () => {
  const weakSpots = analyzeWeakSpots(
    [
      {
        id: '1',
        timestamp: '2026-11-28T10:00:00Z',
        skill: 'grammar',
        topic: 'Conditionals',
        cefr: 'B2',
        correct: false,
        score: 2.3,
      },
      {
        id: '2',
        timestamp: '2026-11-28T10:05:00Z',
        skill: 'grammar',
        topic: 'Conditionals',
        cefr: 'B2',
        correct: false,
        score: 2.3,
      },
      {
        id: '3',
        timestamp: '2026-11-28T10:10:00Z',
        skill: 'reading',
        topic: 'Main Idea',
        cefr: 'B1',
        correct: true,
        score: 4.0,
      },
    ],
    {
      grammar: 2.8,
      vocabulary: 3.5,
      listening: 3.4,
      reading: 4.0,
      writing: 3.6,
      speaking: 3.1,
    },
    3.8
  );

  assert.equal(weakSpots[0].skill, 'grammar');
  assert.equal(weakSpots[0].topic, 'Conditionals');
  assert.equal(weakSpots[0].priority, 'high');
  assert.equal(weakSpots[0].errorRate, 100);
});

test('computeScoreTrend builds trend series from mock exams or attempts', () => {
  const fromMocks = computeScoreTrend(
    [
      {
        id: 'm1',
        timestamp: '2026-11-20T10:00:00Z',
        mode: 'core',
        overallScore: 3.1,
        cefrLevel: 'B1 Intermediate',
        durationSeconds: 1800,
        sectionScores: { grammar: 3.0, reading: 3.2 },
        correctCount: 18,
        totalObjectiveCount: 25,
      },
      {
        id: 'm2',
        timestamp: '2026-11-25T10:00:00Z',
        mode: 'plus',
        overallScore: 3.6,
        cefrLevel: 'B2 Standard Pass',
        durationSeconds: 2900,
        sectionScores: { grammar: 3.5, reading: 3.8 },
        correctCount: 21,
        totalObjectiveCount: 25,
      },
    ],
    []
  );
  assert.equal(fromMocks.length, 2);
  assert.equal(fromMocks[1].score, 3.6);
});

test('countWords accurately counts words ignoring extra whitespace', () => {
  assert.equal(countWords(''), 0);
  assert.equal(countWords('   one   two\nthree  '), 3);
});

test('verified 2026 structure separates Essential Grammar fill-in-the-blank from Legacy Error ID across expanded bank', async () => {
  const bank = await import('../data/itepBank');
  assert.ok(bank.ESSENTIAL_GRAMMAR_QUESTIONS.length >= 45);
  assert.ok(bank.ESSENTIAL_GRAMMAR_QUESTIONS.every((q) => q.part === 1));
  assert.ok(bank.LEGACY_GRAMMAR_QUESTIONS.length >= 18);
  assert.ok(bank.LEGACY_GRAMMAR_QUESTIONS.every((q) => q.part === 2));
  assert.ok(bank.VOCABULARY_QUESTIONS.filter((q) => q.part === 1).length >= 18);
  assert.ok(bank.VOCABULARY_QUESTIONS.filter((q) => q.part === 2).length >= 12);

  const lP1 = bank.LISTENING_TRACKS.filter((t) => t.part === 1);
  const lP2 = bank.LISTENING_TRACKS.filter((t) => t.part === 2);
  const lP3 = bank.LISTENING_TRACKS.filter((t) => t.part === 3);
  assert.ok(lP1.length >= 10);
  assert.ok(lP2.length >= 5);
  assert.ok(lP3.length >= 3);
  assert.ok(lP3.every((lecture) => lecture.questions.length === 5));

  for (const lecture of lP3) {
    const lectureWords = countWords(lecture.dialogue.map((d) => d.text).join(' '));
    assert.ok(
      lectureWords >= 300,
      `Expected lecture ${lecture.id} >= 300 words for 2-4 min audio, got ${lectureWords}`
    );
  }

  const rP1 = bank.READING_PASSAGES.filter((p) => p.part === 1);
  const rP2 = bank.READING_PASSAGES.filter((p) => p.part === 2);
  const rP3 = bank.READING_PASSAGES.filter((p) => p.part === 3);
  assert.ok(rP1.length >= 3);
  assert.ok(rP2.length >= 3);
  assert.ok(rP3.length >= 3);
  assert.ok(rP1.every((p) => p.questions.length === 4));
  assert.ok(rP2.every((p) => p.questions.length === 4));
  assert.ok(rP3.every((p) => p.questions.length === 6));
  assert.ok(bank.WRITING_PROMPTS.length >= 10);
  assert.ok(bank.SPEAKING_PROMPTS.length >= 10);
});

test('INITIAL_STUDY_STATE contains zero sample/seed data and empty weak spots', async () => {
  const bank = await import('../data/itepBank');
  const init = bank.INITIAL_STUDY_STATE;

  assert.equal(init.attempts.length, 0);
  assert.equal(init.mockHistory.length, 0);
  assert.equal(init.speakingHistory.length, 0);
  assert.equal(init.writingHistory.length, 0);
  assert.deepEqual(getAssessedSkillScores(init), {});
  assert.equal(analyzeWeakSpots(init.attempts, getAssessedSkillScores(init), init.targetScore).length, 0);
  assert.equal(computeScoreTrend(init.mockHistory, init.attempts).length, 0);
  assert.equal(hasSkillActivity(init, 'grammar'), false);

  const partial = {
    ...init,
    skillScores: { ...init.skillScores, grammar: 3.6 },
    attempts: [
      {
        id: 'real-1',
        timestamp: '2026-11-30T10:00:00Z',
        skill: 'grammar' as const,
        topic: 'Conditionals',
        cefr: 'B1' as const,
        correct: true,
        score: 3.6,
      },
    ],
  };
  const assessed = getAssessedSkillScores(partial);
  assert.deepEqual(assessed, { grammar: 3.6 });
  assert.equal(calculateOverallItepScore(assessed, 'plus'), 3.6);
});

test('question banks avoid broken grammar distractors and balance A/B/C/D answer positions', async () => {
  const bank = await import('../data/itepBank');

  const forbidden = ['must not to', 'need not to', 'did reviewed', 'Having inspecting', 'Regardless for'];
  for (const q of bank.GRAMMAR_QUESTIONS) {
    for (const opt of q.options) {
      for (const bad of forbidden) {
        assert.equal(opt.includes(bad), false, `Forbidden broken option "${opt}" in ${q.id}`);
      }
    }
  }

  const checkBalanced = (label: string, indices: number[]) => {
    const counts = [0, 0, 0, 0];
    for (const idx of indices) counts[idx] = (counts[idx] ?? 0) + 1;
    for (let i = 0; i < 4; i++) {
      assert.ok(counts[i] > 0, `${label} missing correctIndex=${i}`);
      assert.ok(
        counts[i] / indices.length <= 0.45,
        `${label} over-skewed at index ${i}: ${counts[i]}/${indices.length}`
      );
    }
  };

  checkBalanced(
    'Essential Grammar',
    bank.ESSENTIAL_GRAMMAR_QUESTIONS.map((q) => q.correctIndex)
  );
  checkBalanced(
    'Vocabulary',
    bank.VOCABULARY_QUESTIONS.map((q) => q.correctIndex)
  );
  checkBalanced(
    'Listening',
    bank.LISTENING_TRACKS.flatMap((t) => t.questions.map((q) => q.correctIndex))
  );
  checkBalanced(
    'Reading',
    bank.READING_PASSAGES.flatMap((p) => p.questions.map((q) => q.correctIndex))
  );

  const part2Targets = bank.VOCABULARY_QUESTIONS.filter((q) => q.part === 2 && q.targetWord).map(
    (q) => q.targetWord!.toLowerCase()
  );
  assert.equal(new Set(part2Targets).size, part2Targets.length, 'Duplicate Vocabulary Part 2 targetWord found');
});


