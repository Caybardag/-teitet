import { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Clock, Play, Square } from 'lucide-react';
import {
  ESSENTIAL_GRAMMAR_QUESTIONS,
  LISTENING_TRACKS,
  READING_PASSAGES,
  VOCABULARY_QUESTIONS,
  WRITING_PROMPTS,
} from '../data/itepBank';
import type { MockExamResult, SkillKey } from '../types/itep';
import { playBase64Wav, speakViaWebSpeech } from '../utils/audioPlayer';
import {
  calculateOverallItepScore,
  estimatePracticeScoreFromAccuracy,
  estimatePracticeWritingScoreFromWordCount,
  getCEFRFromScore,
  SKILL_LABELS,
} from '../utils/itepScoring';
import { buildMockExamSelection, type MockExamBundle } from '../utils/questionRotation';

interface MockExamSimulatorProps {
  targetScore: number;
  turkishSupport: boolean;
  seenIds?: Partial<Record<SkillKey, string[]>>;
  onMarkSeen?: (updates: Partial<Record<SkillKey, string[]>>) => void;
  onCompleteExam: (result: MockExamResult) => void;
}

type ExamMode = 'mini' | 'core' | 'plus';
type ExamSection = 'grammar' | 'vocabulary' | 'listening' | 'reading' | 'writing';

export function MockExamSimulator({
  targetScore,
  turkishSupport,
  seenIds,
  onMarkSeen,
  onCompleteExam,
}: MockExamSimulatorProps) {
  const [mode, setMode] = useState<ExamMode>('core');
  const [status, setStatus] = useState<'setup' | 'running' | 'completed'>('setup');
  const [section, setSection] = useState<ExamSection>('grammar');
  const [secondsLeft, setSecondsLeft] = useState(1800);
  const [startEpoch, setStartEpoch] = useState(0);

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [writingResponse, setWritingResponse] = useState('');
  const [playedTracks, setPlayedTracks] = useState<Record<string, boolean>>({});
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const [result, setResult] = useState<MockExamResult | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stopSpeechRef = useRef<(() => void) | null>(null);

  const [examData, setExamData] = useState<MockExamBundle>(() =>
    buildMockExamSelection(
      {
        essentialGrammar: ESSENTIAL_GRAMMAR_QUESTIONS,
        vocabulary: VOCABULARY_QUESTIONS,
        listening: LISTENING_TRACKS,
        reading: READING_PASSAGES,
        writing: WRITING_PROMPTS,
      },
      'core',
      seenIds
    )
  );

  const activeSections: ExamSection[] = useMemo(() => {
    if (mode === 'plus') {
      return ['grammar', 'vocabulary', 'listening', 'reading', 'writing'];
    }
    return ['grammar', 'vocabulary', 'listening', 'reading'];
  }, [mode]);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      stopSpeechRef.current?.();
    };
  }, []);

  useEffect(() => {
    if (status !== 'running') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          finishExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status, answers, writingResponse]);

  const stopAudio = () => {
    audioRef.current?.pause();
    stopSpeechRef.current?.();
    setPlayingTrackId(null);
  };

  const startExam = (selectedMode: ExamMode) => {
    stopAudio();
    const freshBundle = buildMockExamSelection(
      {
        essentialGrammar: ESSENTIAL_GRAMMAR_QUESTIONS,
        vocabulary: VOCABULARY_QUESTIONS,
        listening: LISTENING_TRACKS,
        reading: READING_PASSAGES,
        writing: WRITING_PROMPTS,
      },
      selectedMode,
      seenIds
    );
    setExamData(freshBundle);
    onMarkSeen?.({
      grammar: freshBundle.grammar.map((q) => q.id),
      vocabulary: freshBundle.vocabulary.map((q) => q.id),
      listening: freshBundle.listening.map((t) => t.id),
      reading: freshBundle.reading.map((p) => p.id),
      writing: freshBundle.writingPrompt ? [freshBundle.writingPrompt.id] : undefined,
    });
    setMode(selectedMode);
    setAnswers({});
    setWritingResponse('');
    setPlayedTracks({});
    setResult(null);
    setSection('grammar');
    const duration = selectedMode === 'mini' ? 720 : selectedMode === 'core' ? 3000 : 4800;
    setSecondsLeft(duration);
    setStartEpoch(Date.now());
    setStatus('running');
  };

  const playExamTrackOnce = async (trackId: string) => {
    if (playingTrackId === trackId) {
      stopAudio();
      return;
    }
    if (playedTracks[trackId]) return;

    const track = examData.listening.find((t) => t.id === trackId);
    if (!track) return;

    setPlayedTracks((prev) => ({ ...prev, [trackId]: true }));
    setPlayingTrackId(trackId);

    try {
      const res = await fetch('/api/tts/listening', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dialogue: track.dialogue }),
      });
      const data = await res.json();
      if (!res.ok || !data.audioBase64) throw new Error('TTS fallback');
      const audio = playBase64Wav(data.audioBase64);
      audioRef.current = audio;
      audio.onended = () => setPlayingTrackId(null);
      await audio.play();
    } catch {
      stopSpeechRef.current = speakViaWebSpeech(track.dialogue, () => {
        setPlayingTrackId(null);
      });
    }
  };

  const finishExam = () => {
    stopAudio();

    let gCorrect = 0;
    examData.grammar.forEach((q) => {
      if (answers[q.id] === q.correctIndex) gCorrect += 1;
    });

    let vCorrect = 0;
    examData.vocabulary.forEach((q) => {
      if (answers[q.id] === q.correctIndex) vCorrect += 1;
    });

    let lTotal = 0;
    let lCorrect = 0;
    examData.listening.forEach((t) => {
      t.questions.forEach((q) => {
        lTotal += 1;
        if (answers[q.id] === q.correctIndex) lCorrect += 1;
      });
    });

    let rTotal = 0;
    let rCorrect = 0;
    examData.reading.forEach((p) => {
      p.questions.forEach((q) => {
        rTotal += 1;
        if (answers[q.id] === q.correctIndex) rCorrect += 1;
      });
    });

    const sectionScores: Partial<Record<SkillKey, number>> = {
      grammar: estimatePracticeScoreFromAccuracy(gCorrect, examData.grammar.length, 'B1'),
      vocabulary: estimatePracticeScoreFromAccuracy(vCorrect, examData.vocabulary.length, 'B2'),
      listening: estimatePracticeScoreFromAccuracy(lCorrect, lTotal, 'B1'),
      reading: estimatePracticeScoreFromAccuracy(rCorrect, rTotal, 'B2'),
    };

    const sectionAccuracy: Partial<Record<SkillKey, { correct: number; total: number }>> = {
      grammar: { correct: gCorrect, total: examData.grammar.length },
      vocabulary: { correct: vCorrect, total: examData.vocabulary.length },
      listening: { correct: lCorrect, total: lTotal },
      reading: { correct: rCorrect, total: rTotal },
    };

    if (mode === 'plus') {
      const wc = writingResponse.trim() ? writingResponse.trim().split(/\s+/).length : 0;
      sectionScores.writing = estimatePracticeWritingScoreFromWordCount(wc);
    }

    const overallScore = calculateOverallItepScore(
      sectionScores,
      mode === 'plus' ? 'plus' : 'core'
    );
    const cefr = getCEFRFromScore(overallScore);

    const totalObjective =
      examData.grammar.length + examData.vocabulary.length + lTotal + rTotal;
    const totalCorrect = gCorrect + vCorrect + lCorrect + rCorrect;
    const elapsed = Math.max(10, Math.round((Date.now() - startEpoch) / 1000));

    const examResult: MockExamResult = {
      id: `mock-${Date.now()}`,
      timestamp: new Date().toISOString(),
      mode,
      overallScore,
      cefrLevel: cefr.label,
      durationSeconds: elapsed,
      sectionScores,
      sectionAccuracy,
      correctCount: totalCorrect,
      totalObjectiveCount: totalObjective,
    };

    setResult(examResult);
    setStatus('completed');
    onCompleteExam(examResult);
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (status === 'setup') {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-2">
          <div className="text-xs text-slate-500">
            iTEP-style / Unofficial Practice · Verified Exam Format
          </div>
          <h1 className="font-display text-xl font-semibold text-slate-900">
            iTEP-style Essential Timed Practice Simulator
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Simulate timed section transitions, single-play Listening rules, and receive an{' '}
            <strong>Estimated Practice Score</strong> (equal-weighted 0.0–6.0 average rounded to 1 decimal).
            Grammar uses the verified 15-question fill-in-the-blank Essential format.
          </p>
          {turkishSupport && (
            <p className="text-xs text-blue-900 bg-blue-50 border border-blue-100 rounded-md px-3 py-2 mt-2">
              TR Destek: Bu simülasyondaki sorular iTEP tarzında resmi olmayan (unofficial) pratik
              içerikleridir; sınav yapısı doğrulanmış Essential formatına uygundur. Dinleme parçaları
              yalnızca 1 kez çalınır ve genel puan, beceri puanlarının eşit ağırlıklı ortalamasıyla
              Tahmini Pratik Puanı olarak hesaplanır (gerçek iTEP sınav sonucu değildir).
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              id: 'mini' as ExamMode,
              title: 'Quick Diagnostic Mini-Mock',
              duration: '12 min',
              detail: 'Fast benchmark across Grammar, Vocabulary, Listening, and Reading.',
              cta: 'Start Mini Diagnostic',
            },
            {
              id: 'core' as ExamMode,
              title: 'iTEP-style Essential Core',
              duration: '50 min',
              detail: 'Unofficial practice test covering Grammar (15 fill-in-the-blank), Vocabulary, Listening, and Reading.',
              cta: 'Start Essential Core',
            },
            {
              id: 'plus' as ExamMode,
              title: 'iTEP-style Essential-Plus Full',
              duration: '80 min',
              detail: 'Full comprehension practice suite plus timed Part 2 Opinion Essay estimate.',
              cta: 'Start Essential-Plus',
            },
          ].map((card) => (
            <div
              key={card.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-6"
            >
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-display text-base font-semibold text-slate-900">
                    {card.title}
                  </h2>
                  <span className="font-mono-tabular text-xs font-semibold text-blue-700">
                    {card.duration}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{card.detail}</p>
              </div>
              <button
                type="button"
                onClick={() => startExam(card.id)}
                className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors cursor-pointer"
              >
                {card.cta}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (status === 'completed' && result) {
    const gap = Math.max(0, Math.round((targetScore - result.overallScore) * 10) / 10);
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 mb-1">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Practice Mock Completed &amp; Logged</span>
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Estimated Practice Score: {result.cefrLevel}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Objective Accuracy: {result.correctCount} / {result.totalObjectiveCount} correct ·
              Duration {Math.round(result.durationSeconds / 60)} min · Equal-weighted skill average (0.0–6.0)
            </p>
          </div>

          <div className="text-right">
            <div className="text-[11px] font-medium text-slate-500">Estimated Practice Score</div>
            <div className="font-mono-tabular text-4xl font-bold text-slate-900">
              {result.overallScore.toFixed(1)}{' '}
              <span className="text-base font-normal text-slate-400">/ 6.0</span>
            </div>
            <div className="text-xs text-slate-600 mt-1">
              {gap > 0
                ? `${gap.toFixed(1)} points to reach ${targetScore.toFixed(1)} target`
                : `Meets ${targetScore.toFixed(1)} target benchmark`}
            </div>
          </div>
        </div>

        <div className="border border-slate-200 bg-slate-50 rounded-lg p-4 text-xs text-slate-700 space-y-1">
          <p className="font-semibold text-slate-900">
            Estimated Practice Score vs. Official iTEP Exam Results
          </p>
          <p>
            Overall score averages each section’s 0.0–6.0 estimate equally (1 decimal place). Because iTEP’s internal raw-to-scale conversion and official human examiner calibration are proprietary, this <strong>Estimated Practice Score</strong> is for self-study only and is not equivalent to an official iTEP score report.
          </p>
          {turkishSupport && (
            <p className="text-blue-900 pt-1">
              TR Not: Genel puan, her becerinin eşit ağırlıklı ortalamasıyla 1 ondalık basamağa göre hesaplanır. Gerçek iTEP sınavının iç dönüştürme formülü kamuya açık olmadığından bu sonuç resmi bir iTEP puanı değil, yalnızca çalışma amaçlı Tahmini Pratik Puanıdır.
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {(Object.keys(result.sectionScores) as SkillKey[]).map((sk) => {
            const val = result.sectionScores[sk] ?? 0;
            const raw = result.sectionAccuracy?.[sk];
            const pct = raw && raw.total > 0 ? Math.round((raw.correct / raw.total) * 100) : null;
            return (
              <div key={sk} className="border border-slate-200 rounded-lg p-4">
                <div className="text-xs text-slate-500">
                  {SKILL_LABELS[sk]} {sk === 'writing' ? '(Word-Count Est.)' : ''}
                </div>
                <div className="font-mono-tabular text-xl font-bold text-slate-900 mt-1">
                  {val.toFixed(1)}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {getCEFRFromScore(val).code} · Estimated Practice Score
                </div>
                {raw && pct !== null && (
                  <div className="text-[11px] font-mono-tabular text-slate-600 mt-1">
                    Raw: {raw.correct}/{raw.total} ({pct}%)
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => setStatus('setup')}
            className="px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            Return to Mock Exam Lobby
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Running Exam Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {activeSections.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => {
                stopAudio();
                setSection(sec);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize cursor-pointer ${
                section === sec
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {sec}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-mono-tabular text-sm font-semibold text-slate-900">
            <Clock className="w-4 h-4 text-slate-500" aria-hidden="true" />
            {formatTimer(secondsLeft)}
          </span>
          <button
            type="button"
            onClick={finishExam}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            Submit Mock Exam
          </button>
        </div>
      </div>

      {/* Section Content */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        {section === 'grammar' && (
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Section 1 · Essential Grammar ({examData.grammar.length} Fill-in-the-Blank Questions)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Verified Format · iTEP-style / Unofficial Practice Items
              </p>
            </div>
            {examData.grammar.map((q, idx) => (
              <div key={q.id} className="border border-slate-200 rounded-lg p-4 space-y-3">
                <p className="text-sm font-medium text-slate-900">
                  {idx + 1}. {q.prompt}
                </p>
                {q.segments && (
                  <p className="text-sm text-slate-700 bg-slate-50 rounded p-3">
                    {q.segments.map((seg) => `[${seg.key}] ${seg.text}`).join(' ')}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, [q.id]: oIdx }))}
                      className={`text-left px-3 py-2 rounded-md border text-xs cursor-pointer ${
                        answers[q.id] === oIdx
                          ? 'border-blue-700 bg-blue-50 text-blue-950 font-semibold'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {String.fromCharCode(65 + oIdx)}. {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {section === 'vocabulary' && (
          <div className="space-y-6">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Section 2 · Vocabulary ({examData.vocabulary.length} Questions)
            </h2>
            {examData.vocabulary.map((q, idx) => (
              <div key={q.id} className="border border-slate-200 rounded-lg p-4 space-y-3">
                <p className="text-sm font-medium text-slate-900">
                  {idx + 1}. {q.prompt}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, oIdx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setAnswers((p) => ({ ...p, [q.id]: oIdx }))}
                      className={`text-left px-3 py-2 rounded-md border text-xs cursor-pointer ${
                        answers[q.id] === oIdx
                          ? 'border-blue-700 bg-blue-50 text-blue-950 font-semibold'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {String.fromCharCode(65 + oIdx)}. {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {section === 'listening' && (
          <div className="space-y-6">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Section 3 · Listening (Single-Play Exam Rule)
            </h2>
            {examData.listening.map((track) => {
              const alreadyPlayed = Boolean(playedTracks[track.id]);
              const isPlaying = playingTrackId === track.id;
              return (
                <div key={track.id} className="border border-slate-200 rounded-lg p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{track.title}</h3>
                      <p className="text-xs text-slate-500">{track.context}</p>
                    </div>
                    <button
                      type="button"
                      disabled={alreadyPlayed && !isPlaying}
                      onClick={() => playExamTrackOnce(track.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-40 cursor-pointer"
                    >
                      {isPlaying ? (
                        <Square className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {isPlaying
                          ? 'Stop'
                          : alreadyPlayed
                            ? 'Played (1/1 Used)'
                            : 'Play Audio (1x)'}
                      </span>
                    </button>
                  </div>

                  {track.questions.map((q, qIdx) => (
                    <div key={q.id} className="space-y-2 pt-2 border-t border-slate-100">
                      <p className="text-xs sm:text-sm font-medium text-slate-900">
                        {qIdx + 1}. {q.prompt}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oIdx) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setAnswers((p) => ({ ...p, [q.id]: oIdx }))}
                            className={`text-left px-3 py-2 rounded-md border text-xs cursor-pointer ${
                              answers[q.id] === oIdx
                                ? 'border-blue-700 bg-blue-50 text-blue-950 font-semibold'
                                : 'border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {String.fromCharCode(65 + oIdx)}. {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}

        {section === 'reading' && (
          <div className="space-y-6">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Section 4 · Reading Comprehension
            </h2>
            {examData.reading.map((passage) => (
              <div key={passage.id} className="border border-slate-200 rounded-lg p-5 space-y-4">
                <h3 className="font-display text-base font-semibold text-slate-900">
                  {passage.title}
                </h3>
                <div className="font-serif-passage text-sm text-slate-800 leading-relaxed space-y-3 bg-slate-50 p-4 rounded-lg">
                  {passage.paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
                <div className="space-y-4">
                  {passage.questions.map((q, qIdx) => (
                    <div key={q.id} className="space-y-2">
                      <p className="text-xs sm:text-sm font-medium text-slate-900">
                        {qIdx + 1}. {q.prompt}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt, oIdx) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => setAnswers((p) => ({ ...p, [q.id]: oIdx }))}
                            className={`text-left px-3 py-2 rounded-md border text-xs cursor-pointer ${
                              answers[q.id] === oIdx
                                ? 'border-blue-700 bg-blue-50 text-blue-950 font-semibold'
                                : 'border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            {String.fromCharCode(65 + oIdx)}. {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {section === 'writing' && (
          <div className="space-y-4">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Section 5 · {examData.writingPrompt?.title ?? 'Essential-Plus Essay (175–225 words)'}
            </h2>
            <p className="text-sm text-slate-700">
              {examData.writingPrompt?.prompt ??
                'Many employers now allow employees to choose flexible work schedules rather than fixed 9-to-5 office hours. Do you believe flexible scheduling improves productivity? Explain your viewpoint with clear reasons and examples.'}
            </p>
            <textarea
              rows={8}
              value={writingResponse}
              onChange={(e) => setWritingResponse(e.target.value)}
              placeholder="Write your essay here..."
              className="w-full rounded-lg border border-slate-300 p-4 text-sm text-slate-900 focus:outline-2 focus:outline-blue-700"
            />
          </div>
        )}
      </div>
    </div>
  );
}
