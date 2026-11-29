import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  Play,
  Shuffle,
  Sparkles,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  GRAMMAR_QUESTIONS,
  LISTENING_TRACKS,
  READING_PASSAGES,
  VOCABULARY_QUESTIONS,
  WRITING_PROMPTS,
} from '../data/itepBank';
import type {
  CEFRDifficulty,
  GrammarQuestion,
  ListeningTrack,
  PracticeAttempt,
  ReadingPassage,
  SkillKey,
  VocabularyQuestion,
  WritingEvaluationResult,
} from '../types/itep';
import { playBase64Wav, speakViaWebSpeech } from '../utils/audioPlayer';
import { countWords, estimatePracticeScoreFromAccuracy } from '../utils/itepScoring';
import { orderPracticeQueue } from '../utils/questionRotation';

type PracticeSkill = Exclude<SkillKey, 'speaking'>;

interface PracticeHubProps {
  initialSkill: PracticeSkill;
  targetScore: number;
  turkishSupport: boolean;
  seenIds?: Partial<Record<SkillKey, string[]>>;
  onMarkSeen?: (updates: Partial<Record<SkillKey, string[]>>) => void;
  onRecordAttempt: (attempt: PracticeAttempt) => void;
  onSaveWritingEvaluation: (result: WritingEvaluationResult) => void;
}

const PRACTICE_SKILLS: Array<{ id: PracticeSkill; label: string }> = [
  { id: 'grammar', label: 'Grammar' },
  { id: 'vocabulary', label: 'Vocabulary' },
  { id: 'listening', label: 'Listening' },
  { id: 'reading', label: 'Reading' },
  { id: 'writing', label: 'Writing' },
];

export function PracticeHub({
  initialSkill,
  targetScore,
  turkishSupport,
  seenIds,
  onMarkSeen,
  onRecordAttempt,
  onSaveWritingEvaluation,
}: PracticeHubProps) {
  const [skill, setSkill] = useState<PracticeSkill>(initialSkill);
  const [cefrFilter, setCefrFilter] = useState<'ALL' | CEFRDifficulty>('ALL');
  const [partFilter, setPartFilter] = useState<'ALL' | 1 | 2 | 3>(
    initialSkill === 'grammar' ? 1 : 'ALL'
  );
  const [rotationEpoch, setRotationEpoch] = useState(0);
  const seenIdsRef = useRef(seenIds);
  seenIdsRef.current = seenIds;

  // Dynamic AI-appended banks
  const [grammarBank, setGrammarBank] = useState<GrammarQuestion[]>(GRAMMAR_QUESTIONS);
  const [vocabBank, setVocabBank] = useState<VocabularyQuestion[]>(VOCABULARY_QUESTIONS);
  const [readingBank, setReadingBank] = useState<ReadingPassage[]>(READING_PASSAGES);
  const [generatingDrill, setGeneratingDrill] = useState(false);
  const [drillError, setDrillError] = useState<string | null>(null);

  // Objective question state
  const [gIndex, setGIndex] = useState(0);
  const [vIndex, setVIndex] = useState(0);
  const [lIndex, setLIndex] = useState(0);
  const [rIndex, setRIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [submittedIds, setSubmittedIds] = useState<Record<string, boolean>>({});

  // Listening playback state
  const [examPlayOnceMode, setExamPlayOnceMode] = useState(false);
  const [playCounts, setPlayCounts] = useState<Record<string, number>>({});
  const [audioLoading, setAudioLoading] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [showTranscript, setShowTranscript] = useState<Record<string, boolean>>({});
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const stopWebSpeechRef = useRef<(() => void) | null>(null);

  // Writing state
  const [wIndex, setWIndex] = useState(0);
  const [essayText, setEssayText] = useState('');
  const [writingTimerSec, setWritingTimerSec] = useState(WRITING_PROMPTS[0].timeLimitSeconds);
  const [writingTimerActive, setWritingTimerActive] = useState(false);
  const [evaluatingWriting, setEvaluatingWriting] = useState(false);
  const [writingError, setWritingError] = useState<string | null>(null);
  const [writingResult, setWritingResult] = useState<WritingEvaluationResult | null>(null);

  useEffect(() => {
    setSkill(initialSkill);
    setPartFilter(initialSkill === 'grammar' ? 1 : 'ALL');
  }, [initialSkill]);

  useEffect(() => {
    return () => {
      activeAudioRef.current?.pause();
      stopWebSpeechRef.current?.();
    };
  }, []);

  useEffect(() => {
    if (!writingTimerActive) return;
    const timer = window.setInterval(() => {
      setWritingTimerSec((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [writingTimerActive]);

  const stopAnyAudio = () => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    if (stopWebSpeechRef.current) {
      stopWebSpeechRef.current();
      stopWebSpeechRef.current = null;
    }
    setIsPlayingAudio(false);
  };

  const filteredGrammar = useMemo(() => {
    const base = grammarBank.filter(
      (q) => (cefrFilter === 'ALL' || q.cefr === cefrFilter) && (partFilter === 'ALL' || q.part === partFilter)
    );
    return orderPracticeQueue(base, seenIdsRef.current?.grammar);
  }, [grammarBank, cefrFilter, partFilter, rotationEpoch]);

  const filteredVocab = useMemo(() => {
    const base = vocabBank.filter(
      (q) => (cefrFilter === 'ALL' || q.cefr === cefrFilter) && (partFilter === 'ALL' || q.part === partFilter)
    );
    return orderPracticeQueue(base, seenIdsRef.current?.vocabulary);
  }, [vocabBank, cefrFilter, partFilter, rotationEpoch]);

  const filteredListening = useMemo(() => {
    const base = LISTENING_TRACKS.filter(
      (t) => (cefrFilter === 'ALL' || t.cefr === cefrFilter) && (partFilter === 'ALL' || t.part === partFilter)
    );
    return orderPracticeQueue(base, seenIdsRef.current?.listening);
  }, [cefrFilter, partFilter, rotationEpoch]);

  const filteredReading = useMemo(() => {
    const base = readingBank.filter(
      (p) => (cefrFilter === 'ALL' || p.cefr === cefrFilter) && (partFilter === 'ALL' || p.part === partFilter)
    );
    return orderPracticeQueue(base, seenIdsRef.current?.reading);
  }, [readingBank, cefrFilter, partFilter, rotationEpoch]);

  const orderedWriting = useMemo(
    () => orderPracticeQueue(WRITING_PROMPTS, seenIdsRef.current?.writing),
    [rotationEpoch]
  );

  const currentGrammar = filteredGrammar.length > 0 ? filteredGrammar[gIndex % filteredGrammar.length] : undefined;
  const currentVocab = filteredVocab.length > 0 ? filteredVocab[vIndex % filteredVocab.length] : undefined;
  const currentTrack = filteredListening.length > 0 ? filteredListening[lIndex % filteredListening.length] : undefined;
  const currentPassage = filteredReading.length > 0 ? filteredReading[rIndex % filteredReading.length] : undefined;
  const currentWriting = orderedWriting[wIndex % orderedWriting.length];

  const unseenInActivePool = useMemo(() => {
    const seenSet = new Set(seenIds?.[skill] ?? []);
    if (skill === 'grammar') return filteredGrammar.filter((item) => !seenSet.has(item.id)).length;
    if (skill === 'vocabulary') return filteredVocab.filter((item) => !seenSet.has(item.id)).length;
    if (skill === 'listening') return filteredListening.filter((item) => !seenSet.has(item.id)).length;
    if (skill === 'reading') return filteredReading.filter((item) => !seenSet.has(item.id)).length;
    return orderedWriting.filter((item) => !seenSet.has(item.id)).length;
  }, [skill, seenIds, filteredGrammar, filteredVocab, filteredListening, filteredReading, orderedWriting]);

  const triggerFreshRotation = () => {
    stopAnyAudio();
    setRotationEpoch((prev) => prev + 1);
    setGIndex(0);
    setVIndex(0);
    setLIndex(0);
    setRIndex(0);
    setWIndex(0);
  };

  const resetFilters = () => {
    setCefrFilter('ALL');
    setPartFilter(skill === 'grammar' ? 1 : 'ALL');
    setRotationEpoch((prev) => prev + 1);
    setGIndex(0);
    setVIndex(0);
    setLIndex(0);
    setRIndex(0);
  };

  const partOptionsBySkill: Partial<Record<PracticeSkill, Array<{ value: 'ALL' | 1 | 2 | 3; label: string }>>> = {
    grammar: [
      { value: 1, label: `Essential Grammar (Verified Format) · ${grammarBank.filter((q) => q.part === 1).length} Fill-in-the-Blank` },
      { value: 2, label: `Legacy / Academic Practice · ${grammarBank.filter((q) => q.part === 2).length} Error ID` },
    ],
    vocabulary: [
      { value: 'ALL', label: `All Parts (${vocabBank.length})` },
      { value: 1, label: `Part 1 · ${vocabBank.filter((q) => q.part === 1).length} Blank` },
      { value: 2, label: `Part 2 · ${vocabBank.filter((q) => q.part === 2).length} Synonym` },
    ],
    listening: [
      { value: 'ALL', label: `All Parts (${LISTENING_TRACKS.length})` },
      { value: 1, label: `Part 1 · ${LISTENING_TRACKS.filter((t) => t.part === 1).length} Short` },
      { value: 2, label: `Part 2 · ${LISTENING_TRACKS.filter((t) => t.part === 2).length} Longer` },
      { value: 3, label: `Part 3 · ${LISTENING_TRACKS.filter((t) => t.part === 3).length} Lecture (2–4m)` },
    ],
    reading: [
      { value: 'ALL', label: `All Parts (${readingBank.length})` },
      { value: 1, label: `Part 1 · ${readingBank.filter((p) => p.part === 1).length} Passages (4 Qs)` },
      { value: 2, label: `Part 2 · ${readingBank.filter((p) => p.part === 2).length} Passages (4 Qs)` },
      { value: 3, label: `Part 3 · ${readingBank.filter((p) => p.part === 3).length} Passages (6 Qs)` },
    ],
  };
  const activePartOptions = partOptionsBySkill[skill];

  const handleSelectWritingPrompt = (idx: number) => {
    const safeIdx = ((idx % orderedWriting.length) + orderedWriting.length) % orderedWriting.length;
    setWIndex(safeIdx);
    setEssayText('');
    setWritingResult(null);
    setWritingError(null);
    setWritingTimerActive(false);
    setWritingTimerSec(orderedWriting[safeIdx].timeLimitSeconds);
  };

  const handleSubmitObjective = (
    questionId: string,
    correctIndex: number,
    meta: { skill: SkillKey; topic: string; cefr: CEFRDifficulty; itemId?: string }
  ) => {
    const picked = selectedAnswers[questionId];
    if (typeof picked !== 'number') return;
    if (submittedIds[questionId]) return;

    const isCorrect = picked === correctIndex;
    setSubmittedIds((prev) => ({ ...prev, [questionId]: true }));
    onMarkSeen?.({ [meta.skill]: [meta.itemId ?? questionId] });
    onRecordAttempt({
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      skill: meta.skill,
      topic: meta.topic,
      cefr: meta.cefr,
      correct: isCorrect,
      score: estimatePracticeScoreFromAccuracy(isCorrect ? 1 : 0, 1, meta.cefr),
    });
  };

  const targetCefr: CEFRDifficulty = targetScore <= 2.4 ? 'A2' : targetScore <= 3.4 ? 'B1' : 'B2';

  const handleGenerateFreshDrill = async () => {
    if (skill !== 'grammar' && skill !== 'vocabulary' && skill !== 'reading') return;
    setGeneratingDrill(true);
    setDrillError(null);
    const diff: CEFRDifficulty = cefrFilter === 'ALL' ? targetCefr : cefrFilter;

    try {
      const res = await fetch('/api/drill/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ skill, difficulty: diff }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate AI questions.');
      }

      if (skill === 'grammar' && Array.isArray(data.items) && data.items.length > 0) {
        setGrammarBank((prev) => [...data.items, ...prev]);
        setGIndex(0);
      } else if (skill === 'vocabulary' && Array.isArray(data.items) && data.items.length > 0) {
        setVocabBank((prev) => [...data.items, ...prev]);
        setVIndex(0);
      } else if (skill === 'reading' && Array.isArray(data.items) && data.items.length > 0) {
        setReadingBank((prev) => [...data.items, ...prev]);
        setRIndex(0);
      }
    } catch (err) {
      setDrillError(err instanceof Error ? err.message : 'Unable to generate questions.');
    } finally {
      setGeneratingDrill(false);
    }
  };

  const handlePlayListening = async (track: ListeningTrack) => {
    if (isPlayingAudio) {
      stopAnyAudio();
      return;
    }

    const playedCount = playCounts[track.id] ?? 0;
    if (examPlayOnceMode && playedCount >= 1) {
      return;
    }

    setAudioLoading(true);
    setPlayCounts((prev) => ({ ...prev, [track.id]: playedCount + 1 }));

    try {
      const res = await fetch('/api/tts/listening', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dialogue: track.dialogue }),
      });
      const data = await res.json();
      if (!res.ok || !data.audioBase64) {
        throw new Error(data.error || 'TTS unavailable');
      }
      const audio = playBase64Wav(data.audioBase64);
      activeAudioRef.current = audio;
      setIsPlayingAudio(true);
      audio.onended = () => {
        setIsPlayingAudio(false);
        activeAudioRef.current = null;
      };
      await audio.play();
    } catch {
      // Fallback to crisp browser speechSynthesis so Listening always works
      setIsPlayingAudio(true);
      stopWebSpeechRef.current = speakViaWebSpeech(track.dialogue, () => {
        setIsPlayingAudio(false);
      });
    } finally {
      setAudioLoading(false);
    }
  };

  const handleEvaluateWriting = async () => {
    const wc = countWords(essayText);
    if (wc < 15) {
      setWritingError('Please write at least 15 words before requesting AI grading.');
      return;
    }

    setEvaluatingWriting(true);
    setWritingError(null);
    setWritingTimerActive(false);

    try {
      const res = await fetch('/api/writing/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          essay: essayText,
          promptText: currentWriting.prompt,
          part: currentWriting.part,
          minWords: currentWriting.minWords,
          maxWords: currentWriting.maxWords,
          targetScore,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Writing evaluation failed.');
      }

      const fullResult: WritingEvaluationResult = {
        id: `wr-${Date.now()}`,
        timestamp: new Date().toISOString(),
        promptId: currentWriting.id,
        promptTitle: currentWriting.title,
        part: currentWriting.part,
        essay: essayText,
        ...data,
      };
      setWritingResult(fullResult);
      onSaveWritingEvaluation(fullResult);
    } catch (err) {
      setWritingError(err instanceof Error ? err.message : 'Unable to evaluate writing.');
    } finally {
      setEvaluatingWriting(false);
    }
  };

  const formatClock = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Practice Module Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg" role="tablist" aria-label="Practice skill modules">
            {PRACTICE_SKILLS.map((item) => {
              const active = skill === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    stopAnyAudio();
                    setSkill(item.id);
                    setPartFilter(item.id === 'grammar' ? 1 : 'ALL');
                  }}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {skill !== 'writing' && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label htmlFor="cefr-filter-select" className="text-slate-500">
                  Level:
                </label>
                <select
                  id="cefr-filter-select"
                  value={cefrFilter}
                  onChange={(e) => {
                    setCefrFilter(e.target.value as 'ALL' | CEFRDifficulty);
                    setGIndex(0);
                    setVIndex(0);
                    setLIndex(0);
                    setRIndex(0);
                  }}
                  className="bg-white border border-slate-300 rounded-md px-2.5 py-1 text-xs font-medium text-slate-800"
                >
                  <option value="ALL">All (A2–B2)</option>
                  <option value="A2">A2 Elementary</option>
                  <option value="B1">B1 Intermediate</option>
                  <option value="B2">B2 Upper-Int</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    setCefrFilter((prev) => (prev === targetCefr ? 'ALL' : targetCefr));
                    setGIndex(0);
                    setVIndex(0);
                    setLIndex(0);
                    setRIndex(0);
                  }}
                  className={`px-2.5 py-1 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    cefrFilter === targetCefr
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {cefrFilter === targetCefr ? `Matched: ${targetCefr}` : `Match Target (${targetCefr})`}
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={triggerFreshRotation}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Reorder queue with unseen items first"
            >
              <Shuffle className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>Shuffle Unseen ({unseenInActivePool})</span>
            </button>

            {(skill === 'grammar' || skill === 'vocabulary' || skill === 'reading') && (
              <button
                type="button"
                onClick={handleGenerateFreshDrill}
                disabled={generatingDrill}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {generatingDrill ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {generatingDrill
                    ? 'Generating...'
                    : `Generate ${cefrFilter === 'ALL' ? targetCefr : cefrFilter} Questions`}
                </span>
              </button>
            )}
          </div>
        </div>

        {activePartOptions && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100" role="group" aria-label="Section part filter">
            <span className="text-xs text-slate-500 mr-1">Exam Part:</span>
            {activePartOptions.map((opt) => {
              const selected = partFilter === opt.value;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  onClick={() => {
                    stopAnyAudio();
                    setPartFilter(opt.value);
                    setGIndex(0);
                    setVIndex(0);
                    setLIndex(0);
                    setRIndex(0);
                  }}
                  className={`px-3 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {drillError && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 text-xs text-rose-800">
          {drillError}
        </div>
      )}

      {((skill === 'grammar' && !currentGrammar) ||
        (skill === 'vocabulary' && !currentVocab) ||
        (skill === 'listening' && !currentTrack) ||
        (skill === 'reading' && !currentPassage)) && (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
          <p className="text-sm font-medium text-slate-800">
            No items match the current Level + Exam Part filter combination.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500">
        <span>
          Question Bank: <strong className="font-medium text-slate-700">iTEP-style / Unofficial Practice</strong> (original study items, not official iTEP exam questions)
        </span>
        <span>Section layout: Verified Format</span>
      </div>

      {/* GRAMMAR MODULE */}
      {skill === 'grammar' && currentGrammar && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-900">
                {currentGrammar.part === 1
                  ? 'Essential Grammar · Fill-in-the-Blank (Verified Format)'
                  : 'Legacy / Academic Practice · Error Identification (Not in Essential-Plus)'}
              </span>
              <span aria-hidden="true">·</span>
              <span>CEFR {currentGrammar.cefr}</span>
              <span aria-hidden="true">·</span>
              <span>{currentGrammar.topic}</span>
              <span aria-hidden="true">·</span>
              <span>iTEP-style Practice</span>
            </div>
            <span className="font-mono-tabular text-xs text-slate-500">
              Item {(gIndex % filteredGrammar.length) + 1} of {filteredGrammar.length}
            </span>
          </div>

          <div className="space-y-4">
            <p className="text-base sm:text-lg font-medium text-slate-900 leading-relaxed">
              {currentGrammar.prompt}
            </p>

            {currentGrammar.part === 2 && currentGrammar.segments && (
              <p className="text-base sm:text-lg leading-relaxed text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-4">
                {currentGrammar.segments.map((seg, i) => (
                  <span key={seg.key}>
                    <span className="underline decoration-blue-700/60 underline-offset-4 font-medium">
                      [{seg.key}] {seg.text}
                    </span>
                    {i < currentGrammar.segments!.length - 1 ? ' ' : ''}
                  </span>
                ))}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Grammar answer choices">
            {currentGrammar.options.map((opt, idx) => {
              const selected = selectedAnswers[currentGrammar.id] === idx;
              const isSubmitted = Boolean(submittedIds[currentGrammar.id]);
              const isCorrectOption = idx === currentGrammar.correctIndex;

              let styleClass = 'border-slate-200 bg-white text-slate-800 hover:border-slate-300';
              if (isSubmitted) {
                if (isCorrectOption) {
                  styleClass = 'border-emerald-600 bg-emerald-50 text-emerald-950';
                } else if (selected && !isCorrectOption) {
                  styleClass = 'border-rose-600 bg-rose-50 text-rose-950';
                }
              } else if (selected) {
                styleClass = 'border-blue-700 bg-blue-50 text-blue-950';
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isSubmitted}
                  onClick={() =>
                    setSelectedAnswers((prev) => ({ ...prev, [currentGrammar.id]: idx }))
                  }
                  className={`text-left px-4 py-3 rounded-lg border text-sm font-medium transition-colors cursor-pointer disabled:cursor-default ${styleClass}`}
                >
                  <span className="font-mono-tabular text-xs text-slate-500 mr-2">
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  {opt}
                </button>
              );
            })}
          </div>

          {submittedIds[currentGrammar.id] && (
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                {selectedAnswers[currentGrammar.id] === currentGrammar.correctIndex ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Correct Answer
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-rose-700">
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    Incorrect — Correct option is {String.fromCharCode(65 + currentGrammar.correctIndex)}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{currentGrammar.explanation}</p>
              {turkishSupport && (
                <p className="text-xs text-blue-900 bg-blue-50 border border-blue-100 rounded px-3 py-2">
                  TR Açıklama: {currentGrammar.turkishExplanation}
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setGIndex((prev) => (prev - 1 + filteredGrammar.length) % filteredGrammar.length)}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Previous
            </button>
            <div className="flex items-center gap-3">
              {!submittedIds[currentGrammar.id] ? (
                <button
                  type="button"
                  disabled={typeof selectedAnswers[currentGrammar.id] !== 'number'}
                  onClick={() =>
                    handleSubmitObjective(currentGrammar.id, currentGrammar.correctIndex, {
                      skill: 'grammar',
                      topic: currentGrammar.topic,
                      cefr: currentGrammar.cefr,
                    })
                  }
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-40 cursor-pointer"
                >
                  Check Answer
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setGIndex((prev) => (prev + 1) % filteredGrammar.length)}
                  className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  Next Question
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VOCABULARY MODULE */}
      {skill === 'vocabulary' && currentVocab && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-900">
                Vocabulary · Part {currentVocab.part} ({currentVocab.part === 1 ? 'Contextual Blank' : 'Meaning in Context'})
              </span>
              <span aria-hidden="true">·</span>
              <span>CEFR {currentVocab.cefr}</span>
              <span aria-hidden="true">·</span>
              <span>{currentVocab.topic}</span>
            </div>
            <span className="font-mono-tabular text-xs text-slate-500">
              Item {(vIndex % filteredVocab.length) + 1} of {filteredVocab.length}
            </span>
          </div>

          <p className="text-base sm:text-lg font-medium text-slate-900 leading-relaxed">
            {currentVocab.prompt}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Vocabulary choices">
            {currentVocab.options.map((opt, idx) => {
              const selected = selectedAnswers[currentVocab.id] === idx;
              const isSubmitted = Boolean(submittedIds[currentVocab.id]);
              const isCorrectOption = idx === currentVocab.correctIndex;

              let styleClass = 'border-slate-200 bg-white text-slate-800 hover:border-slate-300';
              if (isSubmitted) {
                if (isCorrectOption) {
                  styleClass = 'border-emerald-600 bg-emerald-50 text-emerald-950';
                } else if (selected && !isCorrectOption) {
                  styleClass = 'border-rose-600 bg-rose-50 text-rose-950';
                }
              } else if (selected) {
                styleClass = 'border-blue-700 bg-blue-50 text-blue-950';
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isSubmitted}
                  onClick={() =>
                    setSelectedAnswers((prev) => ({ ...prev, [currentVocab.id]: idx }))
                  }
                  className={`text-left px-4 py-3 rounded-lg border text-sm font-medium transition-colors cursor-pointer disabled:cursor-default ${styleClass}`}
                >
                  <span className="font-mono-tabular text-xs text-slate-500 mr-2">
                    {String.fromCharCode(65 + idx)}.
                  </span>
                  {opt}
                </button>
              );
            })}
          </div>

          {submittedIds[currentVocab.id] && (
            <div className="border border-slate-200 bg-slate-50 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold">
                {selectedAnswers[currentVocab.id] === currentVocab.correctIndex ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Correct Answer
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-rose-700">
                    <XCircle className="w-4 h-4" aria-hidden="true" />
                    Incorrect — Correct option is {String.fromCharCode(65 + currentVocab.correctIndex)}
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{currentVocab.explanation}</p>
              {turkishSupport && (
                <p className="text-xs text-blue-900 bg-blue-50 border border-blue-100 rounded px-3 py-2">
                  TR Açıklama: {currentVocab.turkishExplanation}
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setVIndex((prev) => (prev - 1 + filteredVocab.length) % filteredVocab.length)}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Previous
            </button>
            <div className="flex items-center gap-3">
              {!submittedIds[currentVocab.id] ? (
                <button
                  type="button"
                  disabled={typeof selectedAnswers[currentVocab.id] !== 'number'}
                  onClick={() =>
                    handleSubmitObjective(currentVocab.id, currentVocab.correctIndex, {
                      skill: 'vocabulary',
                      topic: currentVocab.topic,
                      cefr: currentVocab.cefr,
                    })
                  }
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-40 cursor-pointer"
                >
                  Check Answer
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setVIndex((prev) => (prev + 1) % filteredVocab.length)}
                  className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  Next Question
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* LISTENING MODULE */}
      {skill === 'listening' && currentTrack && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                {currentTrack.title}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {currentTrack.context} · CEFR {currentTrack.cefr} ·{' '}
                {currentTrack.part === 1
                  ? 'Short conversation · 1 question'
                  : currentTrack.part === 2
                    ? 'Longer dialogue/announcement · 3 questions'
                    : '2–4 minute academic lecture · 5 questions'}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={examPlayOnceMode}
                onClick={() => setExamPlayOnceMode((v) => !v)}
                className={`px-3 py-1.5 rounded-md border text-xs font-medium cursor-pointer ${
                  examPlayOnceMode
                    ? 'bg-amber-50 border-amber-200 text-amber-900'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                {examPlayOnceMode ? 'Exam Mode: Play Once' : 'Practice Mode: Unlimited Replay'}
              </button>
              <span className="font-mono-tabular text-xs text-slate-500">
                Track {(lIndex % filteredListening.length) + 1} / {filteredListening.length}
              </span>
            </div>
          </div>

          {/* Audio Player Strip */}
          <div className="border border-slate-200 bg-slate-50 rounded-lg p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handlePlayListening(currentTrack)}
                disabled={
                  audioLoading ||
                  (examPlayOnceMode && (playCounts[currentTrack.id] ?? 0) >= 1 && !isPlayingAudio)
                }
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-40 cursor-pointer"
              >
                {audioLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : isPlayingAudio ? (
                  <Square className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {audioLoading
                    ? 'Synthesizing Audio...'
                    : isPlayingAudio
                      ? 'Stop Audio'
                      : 'Play Track'}
                </span>
              </button>

              <div className="text-xs text-slate-600 flex items-center gap-1.5">
                <Volume2 className="w-4 h-4 text-slate-400" aria-hidden="true" />
                <span>
                  Plays recorded: <strong className="font-mono-tabular">{playCounts[currentTrack.id] ?? 0}</strong>
                  {examPlayOnceMode ? ' / 1 max' : ''}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                setShowTranscript((prev) => ({
                  ...prev,
                  [currentTrack.id]: !prev[currentTrack.id],
                }))
              }
              className="text-xs font-medium text-slate-700 hover:text-blue-700 cursor-pointer"
            >
              {showTranscript[currentTrack.id] ? 'Hide Transcript' : 'Show Transcript'}
            </button>
          </div>

          {showTranscript[currentTrack.id] && (
            <div className="border border-slate-200 rounded-lg p-4 bg-white space-y-2 text-sm text-slate-700">
              {currentTrack.dialogue.map((line, i) => (
                <p key={i} className="leading-relaxed">
                  <span className="font-semibold text-slate-900">{line.speaker}:</span> {line.text}
                </p>
              ))}
            </div>
          )}

          {/* Track Questions */}
          <div className="space-y-6">
            {currentTrack.questions.map((q, qIdx) => {
              const isSubmitted = Boolean(submittedIds[q.id]);
              return (
                <div key={q.id} className="border border-slate-200 rounded-lg p-5 space-y-4">
                  <p className="text-sm font-semibold text-slate-900">
                    Question {qIdx + 1}. {q.prompt}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {q.options.map((opt, oIdx) => {
                      const selected = selectedAnswers[q.id] === oIdx;
                      const isCorrect = oIdx === q.correctIndex;
                      let cls = 'border-slate-200 bg-white text-slate-800 hover:border-slate-300';
                      if (isSubmitted) {
                        if (isCorrect) cls = 'border-emerald-600 bg-emerald-50 text-emerald-950';
                        else if (selected) cls = 'border-rose-600 bg-rose-50 text-rose-950';
                      } else if (selected) {
                        cls = 'border-blue-700 bg-blue-50 text-blue-950';
                      }

                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={isSubmitted}
                          onClick={() =>
                            setSelectedAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                          }
                          className={`text-left px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                        >
                          <span className="font-mono-tabular text-xs text-slate-500 mr-2">
                            {String.fromCharCode(65 + oIdx)}.
                          </span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>

                  {!isSubmitted ? (
                    <button
                      type="button"
                      disabled={typeof selectedAnswers[q.id] !== 'number'}
                      onClick={() =>
                        handleSubmitObjective(q.id, q.correctIndex, {
                          skill: 'listening',
                          topic: `Listening Part ${currentTrack.part}`,
                          cefr: currentTrack.cefr,
                          itemId: currentTrack.id,
                        })
                      }
                      className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-40 cursor-pointer"
                    >
                      Submit Question {qIdx + 1}
                    </button>
                  ) : (
                    <div className="text-xs text-slate-700 bg-slate-50 rounded-md p-3 space-y-1.5">
                      <p className="font-semibold">
                        {selectedAnswers[q.id] === q.correctIndex
                          ? 'Correct'
                          : `Incorrect · Answer: ${String.fromCharCode(65 + q.correctIndex)}`}
                      </p>
                      <p>{q.explanation}</p>
                      {turkishSupport && (
                        <p className="text-blue-900 bg-blue-50 rounded px-2 py-1">
                          TR Açıklama: {q.turkishExplanation}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => {
                stopAnyAudio();
                setLIndex((prev) => (prev - 1 + filteredListening.length) % filteredListening.length);
              }}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Previous Track
            </button>
            <button
              type="button"
              onClick={() => {
                stopAnyAudio();
                setLIndex((prev) => (prev + 1) % filteredListening.length);
              }}
              className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              Next Track
            </button>
          </div>
        </div>
      )}

      {/* READING MODULE */}
      {skill === 'reading' && currentPassage && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-900">
                Reading · Part {currentPassage.part}
              </span>
              <span aria-hidden="true">·</span>
              <span>CEFR {currentPassage.cefr}</span>
              <span aria-hidden="true">·</span>
              <span>{currentPassage.topic}</span>
            </div>
            <span className="font-mono-tabular text-xs text-slate-500">
              Passage {(rIndex % filteredReading.length) + 1} of {filteredReading.length}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Editorial Passage Column */}
            <article className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {currentPassage.title}
              </h2>
              <div className="font-serif-passage text-[15px] text-slate-800 leading-relaxed space-y-4">
                {currentPassage.paragraphs.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
            </article>

            {/* Questions Column */}
            <div className="lg:col-span-6 space-y-5">
              {currentPassage.questions.map((q, qIdx) => {
                const isSubmitted = Boolean(submittedIds[q.id]);
                return (
                  <div key={q.id} className="border border-slate-200 rounded-lg p-4 space-y-3">
                    <p className="text-sm font-semibold text-slate-900">
                      {qIdx + 1}. {q.prompt}
                    </p>
                    <div className="space-y-2">
                      {q.options.map((opt, oIdx) => {
                        const selected = selectedAnswers[q.id] === oIdx;
                        const isCorrect = oIdx === q.correctIndex;
                        let cls = 'border-slate-200 bg-white text-slate-800 hover:border-slate-300';
                        if (isSubmitted) {
                          if (isCorrect) cls = 'border-emerald-600 bg-emerald-50 text-emerald-950';
                          else if (selected) cls = 'border-rose-600 bg-rose-50 text-rose-950';
                        } else if (selected) {
                          cls = 'border-blue-700 bg-blue-50 text-blue-950';
                        }

                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={isSubmitted}
                            onClick={() =>
                              setSelectedAnswers((prev) => ({ ...prev, [q.id]: oIdx }))
                            }
                            className={`w-full text-left px-3.5 py-2 rounded-lg border text-xs sm:text-sm transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                          >
                            <span className="font-mono-tabular text-xs text-slate-500 mr-2">
                              {String.fromCharCode(65 + oIdx)}.
                            </span>
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {!isSubmitted ? (
                      <button
                        type="button"
                        disabled={typeof selectedAnswers[q.id] !== 'number'}
                        onClick={() =>
                          handleSubmitObjective(q.id, q.correctIndex, {
                            skill: 'reading',
                            topic: currentPassage.topic,
                            cefr: currentPassage.cefr,
                            itemId: currentPassage.id,
                          })
                        }
                        className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-40 cursor-pointer"
                      >
                        Check Answer
                      </button>
                    ) : (
                      <div className="text-xs text-slate-700 bg-slate-50 rounded-md p-3 space-y-1.5">
                        <p className="font-semibold">
                          {selectedAnswers[q.id] === q.correctIndex
                            ? 'Correct'
                            : `Incorrect · Answer: ${String.fromCharCode(65 + q.correctIndex)}`}
                        </p>
                        <p>{q.explanation}</p>
                        {turkishSupport && (
                          <p className="text-blue-900 bg-blue-50 rounded px-2 py-1">
                            TR Açıklama: {q.turkishExplanation}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setRIndex((prev) => (prev - 1 + filteredReading.length) % filteredReading.length)}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Previous Passage
            </button>
            <button
              type="button"
              onClick={() => setRIndex((prev) => (prev + 1) % filteredReading.length)}
              className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
            >
              Next Passage
            </button>
          </div>
        </div>
      )}

      {/* WRITING MODULE */}
      {skill === 'writing' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="writing-prompt-select" className="text-xs font-medium text-slate-600">
                  Prompt:
                </label>
                <select
                  id="writing-prompt-select"
                  value={wIndex % orderedWriting.length}
                  onChange={(e) => handleSelectWritingPrompt(Number(e.target.value))}
                  className="bg-white border border-slate-300 rounded-md px-3 py-1.5 text-xs font-medium text-slate-800 max-w-full sm:max-w-md"
                >
                  {orderedWriting.map((wp, idx) => {
                    const isSeen = (seenIds?.writing ?? []).includes(wp.id);
                    return (
                      <option key={wp.id} value={idx}>
                        {wp.title} ({wp.minWords}–{wp.maxWords}w){isSeen ? ' · Seen' : ' · Unseen'}
                      </option>
                    );
                  })}
                </select>
                <button
                  type="button"
                  onClick={() => handleSelectWritingPrompt((wIndex + 1) % orderedWriting.length)}
                  className="px-3 py-1.5 rounded-md text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Next Prompt
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <span className="font-mono-tabular font-semibold text-slate-900">
                  Time Remaining: {formatClock(writingTimerSec)}
                </span>
                <button
                  type="button"
                  onClick={() => setWritingTimerActive((v) => !v)}
                  className="px-2.5 py-1 border border-slate-300 rounded-md text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {writingTimerActive ? 'Pause Timer' : 'Start Timer'}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-base font-semibold text-slate-900">
                {currentWriting.title}
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed">{currentWriting.prompt}</p>
              {turkishSupport && (
                <p className="text-xs text-blue-900 bg-blue-50 border border-blue-100 rounded-md px-3 py-2">
                  {currentWriting.turkishHint}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="writing-response-input" className="sr-only">
                Your written response
              </label>
              <textarea
                id="writing-response-input"
                rows={9}
                value={essayText}
                onChange={(e) => setEssayText(e.target.value)}
                placeholder={`Write your ${currentWriting.minWords}–${currentWriting.maxWords} word response here...`}
                className="w-full rounded-lg border border-slate-300 p-4 text-sm text-slate-900 leading-relaxed focus:outline-2 focus:outline-blue-700"
              />
              <div className="flex flex-wrap items-center justify-between gap-4 text-xs">
                <span className="font-mono-tabular text-slate-600">
                  Word Count:{' '}
                  <strong
                    className={
                      countWords(essayText) >= currentWriting.minWords &&
                      countWords(essayText) <= currentWriting.maxWords
                        ? 'text-emerald-700'
                        : 'text-slate-900'
                    }
                  >
                    {countWords(essayText)}
                  </strong>{' '}
                  / {currentWriting.minWords}–{currentWriting.maxWords} recommended
                </span>

                <button
                  type="button"
                  onClick={handleEvaluateWriting}
                  disabled={evaluatingWriting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                >
                  {evaluatingWriting && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                  <span>{evaluatingWriting ? 'Evaluating Essay...' : 'Evaluate Writing with AI'}</span>
                </button>
              </div>
            </div>

            {writingError && (
              <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 text-xs text-rose-800">
                {writingError}
              </div>
            )}
          </div>

          {writingResult && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    Writing Practice Report · AI Estimated Score
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {writingResult.cefrLevel} · {writingResult.wordCount} words · Educational AI estimate (not an official iTEP examiner score)
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-medium text-slate-500">AI Estimated Score</div>
                  <div className="font-mono-tabular text-3xl font-bold text-slate-900">
                    {writingResult.itepScore.toFixed(1)}{' '}
                    <span className="text-sm font-normal text-slate-400">/ 6.0</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { label: 'Task Achievement', val: writingResult.subScores.taskAchievement },
                  { label: 'Coherence', val: writingResult.subScores.coherence },
                  { label: 'Grammar Accuracy', val: writingResult.subScores.grammarAccuracy },
                  { label: 'Lexical Range', val: writingResult.subScores.lexicalRange },
                ].map((m) => (
                  <div key={m.label} className="border border-slate-200 rounded-lg p-3.5">
                    <div className="text-xs text-slate-500">{m.label}</div>
                    <div className="font-mono-tabular text-lg font-bold text-slate-900 mt-1">
                      {m.val.toFixed(1)}
                    </div>
                  </div>
                ))}
              </div>

              {writingResult.inlineCorrections.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-slate-900">Inline Corrections</h4>
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                    {writingResult.inlineCorrections.map((c, idx) => (
                      <div key={idx} className="p-4 space-y-1.5 text-xs">
                        <div className="text-slate-500">{c.category}</div>
                        <p className="text-rose-700 line-through">{c.original}</p>
                        <p className="text-emerald-800 font-semibold">{c.corrected}</p>
                        <p className="text-slate-700">{c.explanation}</p>
                        {turkishSupport && (
                          <p className="text-blue-900 bg-blue-50 rounded px-2.5 py-1.5">
                            TR: {c.turkishExplanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="border border-slate-200 rounded-lg p-4 space-y-2">
                  <h4 className="font-semibold text-slate-900">Strengths</h4>
                  <ul className="list-disc pl-4 space-y-1 text-slate-700">
                    {writingResult.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div className="border border-slate-200 rounded-lg p-4 space-y-2">
                  <h4 className="font-semibold text-slate-900">Priority Fixes</h4>
                  <ul className="list-disc pl-4 space-y-1 text-slate-700">
                    {writingResult.weaknesses.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="border border-slate-200 bg-slate-50 rounded-lg p-4 space-y-2">
                <h4 className="text-xs font-semibold text-slate-900">B2 Distinction Model Rewrite</h4>
                <p className="text-sm text-slate-800 leading-relaxed">{writingResult.upgradedSample}</p>
              </div>

              {turkishSupport && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-xs text-blue-950">
                  <strong>TR Değerlendirme Özeti:</strong> {writingResult.turkishSummary}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
