import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Mic,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Square,
  Volume2,
} from 'lucide-react';
import { SPEAKING_PROMPTS } from '../data/itepBank';
import type { SpeakingAnalysisResult } from '../types/itep';
import { blobToBase64, playBase64Wav, speakViaWebSpeech } from '../utils/audioPlayer';
import { postJson } from '../utils/apiClient';
import { orderPracticeQueue } from '../utils/questionRotation';

interface SpeakingStudioProps {
  targetScore: number;
  turkishSupport: boolean;
  history: SpeakingAnalysisResult[];
  seenIds?: string[];
  onMarkSeen?: (ids: string[]) => void;
  onSaveAnalysis: (result: SpeakingAnalysisResult) => void;
}

type Stage = 'idle' | 'prep' | 'recording' | 'recorded';

const IDLE_WAVEFORM = [
  18, 26, 34, 22, 40, 28, 18, 36, 48, 30, 22, 42, 32, 20, 38, 46, 26, 20, 34, 24, 30, 22, 26, 18,
];

export function SpeakingStudio({
  targetScore,
  turkishSupport,
  history,
  seenIds,
  onMarkSeen,
  onSaveAnalysis,
}: SpeakingStudioProps) {
  const [partFilter, setPartFilter] = useState<'ALL' | 1 | 2>('ALL');
  const [rotationEpoch, setRotationEpoch] = useState(0);
  const seenIdsRef = useRef(seenIds);
  seenIdsRef.current = seenIds;

  const orderedPrompts = useMemo(() => {
    const pool =
      partFilter === 'ALL'
        ? SPEAKING_PROMPTS
        : SPEAKING_PROMPTS.filter((sp) => sp.part === partFilter);
    return orderPracticeQueue(pool, seenIdsRef.current);
  }, [partFilter, rotationEpoch]);

  const [promptIdx, setPromptIdx] = useState(0);
  const currentPrompt = orderedPrompts[promptIdx % orderedPrompts.length] ?? SPEAKING_PROMPTS[0];
  const unseenSpeakingCount = useMemo(() => {
    const seenSet = new Set(seenIds ?? []);
    return orderedPrompts.filter((sp) => !seenSet.has(sp.id)).length;
  }, [orderedPrompts, seenIds]);

  const [stage, setStage] = useState<Stage>('idle');
  const [secondsLeft, setSecondsLeft] = useState(currentPrompt.prepSeconds);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [autoAnalyze, setAutoAnalyze] = useState(true);
  const [showManualInput, setShowManualInput] = useState(false);
  const [transcriptInput, setTranscriptInput] = useState('');
  const [micError, setMicError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<SpeakingAnalysisResult | null>(
    history[0] ?? null
  );

  const [waveform, setWaveform] = useState<number[]>(IDLE_WAVEFORM);
  const [playingModel, setPlayingModel] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const modelAudioRef = useRef<HTMLAudioElement | null>(null);
  const stopSpeechRef = useRef<(() => void) | null>(null);
  const reportSectionRef = useRef<HTMLElement | null>(null);
  const autoAnalyzeRef = useRef(autoAnalyze);
  autoAnalyzeRef.current = autoAnalyze;
  const currentPromptRef = useRef(currentPrompt);
  currentPromptRef.current = currentPrompt;

  useEffect(() => {
    return () => {
      cleanupAudioCapture();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      modelAudioRef.current?.pause();
      stopSpeechRef.current?.();
    };
  }, []);

  const cleanupAudioCapture = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setWaveform(IDLE_WAVEFORM);
  };

  // Countdown timer for prep -> auto recording -> auto stop
  useEffect(() => {
    if (stage !== 'prep' && stage !== 'recording') return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (stage === 'prep') {
            startMicrophoneRecording();
            return currentPrompt.speakSeconds;
          }
          if (stage === 'recording') {
            stopMicrophoneRecording();
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [stage, currentPrompt.speakSeconds]);

  const runSpeakingAnalysis = async (blobOverride?: Blob | null, transcriptText?: string) => {
    const targetBlob = blobOverride !== undefined ? blobOverride : audioBlob;
    const manualText = (transcriptText !== undefined ? transcriptText : transcriptInput).trim();

    if (!targetBlob && !manualText) {
      setAnalysisError('Record your voice or enter a spoken transcript before running analysis.');
      return;
    }

    setAnalyzing(true);
    setAnalysisError(null);

    try {
      let audioBase64: string | undefined;
      let mimeType: string | undefined;
      if (targetBlob && targetBlob.size > 0) {
        audioBase64 = await blobToBase64(targetBlob);
        const rawType = (targetBlob.type || 'audio/webm').split(';')[0].trim();
        mimeType = rawType.startsWith('video/')
          ? rawType.replace(/^video\//, 'audio/')
          : rawType.startsWith('audio/')
            ? rawType
            : 'audio/webm';
      }

      const promptSnapshot = currentPromptRef.current;
      const data = await postJson<Omit<SpeakingAnalysisResult, 'id' | 'timestamp' | 'promptId' | 'promptTitle' | 'part'>>(
        '/api/speaking/analyze',
        {
          audioBase64,
          mimeType,
          transcriptOverride: manualText || undefined,
          promptText: promptSnapshot.prompt,
          part: promptSnapshot.part,
          targetScore,
        },
        {
          timeoutMs: 55_000,
          fallbackError: 'AI speaking evaluation failed.',
        }
      );

      const report: SpeakingAnalysisResult = {
        id: `sp-${Date.now()}`,
        timestamp: new Date().toISOString(),
        promptId: promptSnapshot.id,
        promptTitle: promptSnapshot.title,
        part: promptSnapshot.part,
        ...data,
      };
      setActiveReport(report);
      onSaveAnalysis(report);
      window.setTimeout(() => {
        reportSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Unable to analyze speaking response.');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSelectPrompt = (idx: number, overridePrepSec?: number) => {
    stopMicrophoneRecording();
    const safeIdx = orderedPrompts.length > 0 ? ((idx % orderedPrompts.length) + orderedPrompts.length) % orderedPrompts.length : 0;
    const picked = orderedPrompts[safeIdx] ?? SPEAKING_PROMPTS[0];
    setPromptIdx(safeIdx);
    setStage('idle');
    setSecondsLeft(overridePrepSec ?? picked.prepSeconds);
    setAudioBlob(null);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setMicError(null);
    setAnalysisError(null);
  };

  const startExamSequence = () => {
    setMicError(null);
    setAnalysisError(null);
    setAudioBlob(null);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setSecondsLeft(currentPrompt.prepSeconds);
    setStage('prep');
  };

  const startMicrophoneRecording = async () => {
    setMicError(null);
    setAnalysisError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError(
        'Microphone capture is not supported in this browser context. Open "Type transcript instead" below to test AI evaluation.'
      );
      setShowManualInput(true);
      setStage('idle');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioCtx();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const dataArray = new Uint8Array(analyser.frequencyBinCount);

      const tickWaveform = () => {
        analyser.getByteFrequencyData(dataArray);
        const bars = Array.from({ length: 24 }, (_, idx) => {
          const val = dataArray[idx % dataArray.length] ?? 0;
          return Math.max(12, Math.round((val / 255) * 100));
        });
        setWaveform(bars);
        animFrameRef.current = requestAnimationFrame(tickWaveform);
      };
      tickWaveform();

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      let recorder: MediaRecorder;
      try {
        recorder = preferredMime
          ? new MediaRecorder(stream, { mimeType: preferredMime, audioBitsPerSecond: 32000 })
          : new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      } catch {
        recorder = preferredMime
          ? new MediaRecorder(stream, { mimeType: preferredMime })
          : new MediaRecorder(stream);
      }

      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const mime = recorder.mimeType || preferredMime || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        cleanupAudioCapture();
        setStage('recorded');

        if (autoAnalyzeRef.current && blob.size > 0) {
          void runSpeakingAnalysis(blob, '');
        }
      };

      recorder.start(250);
      setSecondsLeft(currentPrompt.speakSeconds);
      setStage('recording');
    } catch {
      cleanupAudioCapture();
      setMicError(
        'Microphone permission was denied or unavailable. Grant mic access in browser settings or use "Type transcript instead" below.'
      );
      setShowManualInput(true);
      setStage('idle');
    }
  };

  const stopMicrophoneRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      cleanupAudioCapture();
      if (stage === 'prep' || stage === 'recording') {
        setStage('idle');
      }
    }
  };

  const handlePlayModelAnswer = async (text: string) => {
    if (playingModel) {
      modelAudioRef.current?.pause();
      stopSpeechRef.current?.();
      setPlayingModel(false);
      return;
    }
    setPlayingModel(true);
    try {
      const data = await postJson<{ audioBase64?: string }>('/api/tts/listening', {
        text,
        voice: 'Kore',
        style: 'Clear, natural B2 distinction English pronunciation model',
      });
      if (!data.audioBase64) throw new Error('TTS fallback');
      const audio = playBase64Wav(data.audioBase64);
      modelAudioRef.current = audio;
      audio.onended = () => setPlayingModel(false);
      await audio.play();
    } catch {
      stopSpeechRef.current = speakViaWebSpeech(
        [{ speaker: 'Coach', text, voice: 'Kore', style: 'Clear English' }],
        () => setPlayingModel(false)
      );
    }
  };

  return (
    <div className="space-y-8">
      {/* Recorder & Prompt Workspace */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex flex-wrap items-center gap-2 w-full min-w-0 sm:w-auto">
            {(['ALL', 1, 2] as const).map((p) => (
              <button
                key={String(p)}
                type="button"
                onClick={() => {
                  setPartFilter(p);
                  handleSelectPrompt(0);
                }}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium border whitespace-nowrap shrink-0 cursor-pointer ${
                  partFilter === p
                    ? 'bg-blue-700 text-white border-blue-700'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                {p === 'ALL' ? `All (${SPEAKING_PROMPTS.length})` : `Part ${p}`}
              </button>
            ))}

            <select
              aria-label="Select speaking prompt"
              value={promptIdx % orderedPrompts.length}
              onChange={(e) => handleSelectPrompt(Number(e.target.value))}
              className="bg-white border border-slate-300 rounded-md px-3 py-1.5 text-xs font-medium text-slate-800 w-full min-w-0 sm:w-auto sm:max-w-xs"
            >
              {orderedPrompts.map((sp, idx) => {
                const isSeen = (seenIds ?? []).includes(sp.id);
                return (
                  <option key={sp.id} value={idx}>
                    {sp.title} ({sp.prepSeconds}s/{sp.speakSeconds}s){isSeen ? ' · Seen' : ' · Unseen'}
                  </option>
                );
              })}
            </select>

            <button
              type="button"
              onClick={() => {
                onMarkSeen?.([currentPrompt.id]);
                handleSelectPrompt((promptIdx + 1) % orderedPrompts.length);
              }}
              className="px-2.5 py-1.5 rounded-md text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Next Prompt
            </button>

            <button
              type="button"
              onClick={() => {
                setRotationEpoch((prev) => prev + 1);
                handleSelectPrompt(0);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              <span>Unseen ({unseenSpeakingCount})</span>
            </button>
          </div>

          <div className="font-mono-tabular text-xs text-slate-600">
            {stage === 'prep' && (
              <span className="text-amber-700 font-semibold">Prep Time: {secondsLeft}s</span>
            )}
            {stage === 'recording' && (
              <span className="text-rose-700 font-semibold">Recording: {secondsLeft}s left</span>
            )}
            {(stage === 'idle' || stage === 'recorded') && (
              <span>
                CEFR {currentPrompt.cefr} · Target {targetScore.toFixed(1)}
              </span>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-lg font-semibold text-slate-900">
            {currentPrompt.title}
          </h1>
          <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-3xl">
            {currentPrompt.prompt}
          </p>
          {turkishSupport && (
            <div className="text-xs text-blue-900 bg-blue-50 border border-blue-100 rounded-md px-3.5 py-2.5 space-y-1">
              <p>{currentPrompt.turkishHint}</p>
              <p className="text-blue-800">
                Nasıl çalışır: Sesinizi kaydedip durdurduğunuzda yapay zekâ kaydınızı doğrudan dinler,
                konuşmanızı metne döker ve telaffuz / kelime vurgusu / gramer hatalarınızı hemen aşağıda raporlar.
              </p>
            </div>
          )}
        </div>

        {/* Live Audio Waveform & Controls */}
        <div className="border border-slate-200 bg-slate-50 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-700">
              {analyzing
                ? 'Analyzing your voice recording, pronunciation, and grammar...'
                : stage === 'recording'
                  ? 'Microphone active — speak your English response clearly'
                  : stage === 'prep'
                    ? 'Preparation countdown running — outline your main point and 2 reasons'
                    : audioUrl
                      ? 'Recording captured — listen back or inspect your pronunciation report below'
                      : 'Record your spoken response for instant AI pronunciation & grammar feedback'}
            </span>

            {stage === 'prep' ? (
              <button
                type="button"
                onClick={startMicrophoneRecording}
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                Skip Prep &amp; Record Now
              </button>
            ) : (
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoAnalyze}
                  onChange={(e) => setAutoAnalyze(e.target.checked)}
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-700"
                />
                <span>Auto-analyze on stop</span>
              </label>
            )}
          </div>

          {/* SVG Audio Visualizer */}
          <div className="h-14 flex items-center justify-center gap-1.5 px-2 bg-white border border-slate-200 rounded-lg">
            {waveform.map((h, i) => (
              <div
                key={i}
                className={`w-1.5 rounded-full transition-all duration-75 ${
                  stage === 'recording' ? 'bg-blue-700' : 'bg-slate-300'
                }`}
                style={{ height: `${Math.max(12, Math.min(92, h))}%` }}
              />
            ))}
          </div>

          {/* Primary Controls — always visible above the fold */}
          <div className="flex flex-wrap items-center gap-3">
            {stage === 'idle' || stage === 'recorded' ? (
              <>
                <button
                  type="button"
                  onClick={startExamSequence}
                  disabled={analyzing}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                >
                  <Mic className="w-4 h-4" aria-hidden="true" />
                  <span>Start Timed Speaking ({currentPrompt.prepSeconds}s Prep)</span>
                </button>
                <button
                  type="button"
                  onClick={startMicrophoneRecording}
                  disabled={analyzing}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                >
                  <span>Record Immediately</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={stopMicrophoneRecording}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-rose-700 rounded-lg hover:bg-rose-800 cursor-pointer"
              >
                <Square className="w-4 h-4" aria-hidden="true" />
                <span>Stop &amp; Analyze Recording</span>
              </button>
            )}
          </div>

          {/* Captured Audio Playback + Immediate Analyze CTA */}
          {audioUrl && (
            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <audio
                  controls
                  src={audioUrl}
                  className="h-9 max-w-[260px] sm:max-w-xs"
                  aria-label="Recorded speaking playback"
                />
                <button
                  type="button"
                  onClick={() => handleSelectPrompt(promptIdx)}
                  disabled={analyzing}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => runSpeakingAnalysis()}
                disabled={analyzing}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {analyzing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {analyzing ? 'Analyzing Voice...' : 'Analyze Pronunciation & Grammar'}
                </span>
              </button>
            </div>
          )}

          {analyzing && !audioUrl && (
            <div className="flex items-center gap-2 text-xs font-medium text-blue-800 bg-blue-50 border border-blue-200 rounded-lg px-3.5 py-2.5">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Transcribing your audio and detecting pronunciation &amp; grammar errors...</span>
            </div>
          )}

          {micError && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
              {micError}
            </p>
          )}

          {analysisError && (
            <div className="bg-rose-50 border border-rose-200 rounded-lg px-4 py-3 text-xs text-rose-800">
              {analysisError}
            </div>
          )}
        </div>

        {/* Collapsible Fallback for Non-Mic Testing */}
        <div className="border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={() => setShowManualInput((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            {showManualInput ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>No microphone? Type or test with a sample transcript instead</span>
          </button>

          {showManualInput && (
            <div className="mt-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="speaking-transcript-box" className="text-xs text-slate-600">
                  Spoken Response Text
                </label>
                <button
                  type="button"
                  onClick={() => setTranscriptInput(currentPrompt.sampleAnswer)}
                  className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                >
                  Load B2 Sample Response
                </button>
              </div>
              <textarea
                id="speaking-transcript-box"
                rows={3}
                value={transcriptInput}
                onChange={(e) => setTranscriptInput(e.target.value)}
                placeholder="Type what you spoke or load a sample response to test the evaluator..."
                className="w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900 focus:outline-2 focus:outline-blue-700"
              />
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => runSpeakingAnalysis(null, transcriptInput)}
                  disabled={analyzing || !transcriptInput.trim()}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
                >
                  {analyzing && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                  <span>Analyze Transcript</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* AI Pronunciation & Speaking Diagnostic Report OR Clear Empty State */}
      {!activeReport ? (
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-3">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Your Voice &amp; Pronunciation Report Will Appear Here
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
            Press <strong>Record Immediately</strong> (or <strong>Start Timed Speaking</strong>),
            answer the prompt in English, and tap <strong>Stop &amp; Analyze Recording</strong>. The
            system transcribes your exact speech, generates an <strong>AI Estimated Score</strong> (0.0–6.0, not an official iTEP examiner score), flags mispronounced
            words with IPA phonetic guides, and corrects grammatical mistakes.
          </p>
          {turkishSupport && (
            <p className="text-xs text-blue-900 bg-blue-50 border border-blue-100 rounded-md px-3.5 py-2.5">
              TR Destek: Henüz kayıtlı bir konuşma analizin yok. Yukarıdan &ldquo;Record Immediately&rdquo; ile
              İngilizce konuşup kaydı durdurduğunda sesin analiz edilir ve gerçek değerlendirici puanı yerine eğitim amaçlı <strong>AI Estimated Score</strong> (yapay zekâ tahmini puanı) üretilir.
            </p>
          )}
        </section>
      ) : (
        <section
          ref={reportSectionRef}
          className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                AI Speaking &amp; Pronunciation Diagnostic Report
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeReport.promptTitle} · {activeReport.cefrLevel} · AI Estimated Score (not an official iTEP examiner score)
              </p>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-medium text-slate-500">AI Estimated Score</div>
              <div className="font-mono-tabular text-3xl font-bold text-slate-900">
                {activeReport.itepScore.toFixed(1)}{' '}
                <span className="text-sm font-normal text-slate-400">/ 6.0</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Pronunciation', val: activeReport.subScores.pronunciation },
              { label: 'Fluency', val: activeReport.subScores.fluency },
              { label: 'Grammar', val: activeReport.subScores.grammar },
              { label: 'Vocabulary', val: activeReport.subScores.vocabulary },
              { label: 'Task Relevance', val: activeReport.subScores.taskRelevance },
            ].map((s) => (
              <div key={s.label} className="border border-slate-200 rounded-lg p-3.5">
                <div className="text-xs text-slate-500">{s.label}</div>
                <div className="font-mono-tabular text-lg font-bold text-slate-900 mt-1">
                  {s.val.toFixed(1)}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-4 border border-slate-200 rounded-lg p-4 space-y-3 text-xs">
              <h3 className="font-semibold text-slate-900">Delivery Telemetry</h3>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Speech Rate</span>
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {activeReport.speechMetrics.estimatedWpm} WPM
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Filler Words</span>
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {activeReport.speechMetrics.fillerWordsCount}
                </span>
              </div>
              <div className="pt-1 space-y-1">
                <span className="text-slate-500 block">Pause &amp; Rhythm Control</span>
                <p className="text-slate-800 leading-relaxed">
                  {activeReport.speechMetrics.pauseControl}
                </p>
              </div>
            </div>

            <div className="lg:col-span-8 border border-slate-200 bg-slate-50 rounded-lg p-4 space-y-2">
              <h3 className="text-xs font-semibold text-slate-900">Verbatim Speech Transcript</h3>
              <p className="text-sm text-slate-800 leading-relaxed">“{activeReport.transcript}”</p>
            </div>
          </div>

          {activeReport.pronunciationIssues.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Pronunciation &amp; Articulation Recommendations
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeReport.pronunciationIssues.map((pi, idx) => (
                  <div key={idx} className="border border-slate-200 rounded-lg p-4 space-y-2 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{pi.targetWord}</span>
                      <span className="font-mono-tabular text-blue-700">{pi.phoneticGuide}</span>
                    </div>
                    <p className="text-slate-600">{pi.issue}</p>
                    <p className="text-slate-900 font-medium">Fix: {pi.fixTip}</p>
                    {turkishSupport && (
                      <p className="text-blue-900 bg-blue-50 rounded px-2.5 py-1.5">
                        TR Telaffuz: {pi.turkishTip}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeReport.grammarCorrections.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Grammar &amp; Phrasing Fixes</h3>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                {activeReport.grammarCorrections.map((gc, idx) => (
                  <div key={idx} className="p-4 space-y-1.5 text-xs">
                    <p className="text-rose-700 line-through">{gc.original}</p>
                    <p className="text-emerald-800 font-semibold">{gc.corrected}</p>
                    <p className="text-slate-600">{gc.rule}</p>
                    {turkishSupport && (
                      <p className="text-blue-900 bg-blue-50 rounded px-2.5 py-1.5">
                        TR Kural: {gc.turkishRule}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="border border-slate-200 rounded-lg p-4 space-y-2">
              <h3 className="font-semibold text-slate-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                <span>What Worked Well</span>
              </h3>
              <ul className="list-disc pl-4 space-y-1 text-slate-700">
                {activeReport.strengths.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="border border-slate-200 rounded-lg p-4 space-y-2">
              <h3 className="font-semibold text-slate-900">Next-Attempt Focus</h3>
              <ul className="list-disc pl-4 space-y-1 text-slate-700">
                {activeReport.priorityFixes.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="border border-slate-200 bg-slate-50 rounded-lg p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xs font-semibold text-slate-900">
                B2 Distinction Model Response
              </h3>
              <button
                type="button"
                onClick={() => handlePlayModelAnswer(activeReport.improvedModelAnswer)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-white border border-blue-200 rounded-md hover:bg-blue-50 cursor-pointer"
              >
                {playingModel ? (
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{playingModel ? 'Stop Model Audio' : 'Listen to Model Pronunciation'}</span>
              </button>
            </div>
            <p className="text-sm text-slate-800 leading-relaxed">
              {activeReport.improvedModelAnswer}
            </p>
          </div>

          {turkishSupport && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-xs text-blue-950">
              <strong>TR Koç Özeti:</strong> {activeReport.turkishSummary}
            </div>
          )}
        </section>
      )}

      {history.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Your Speaking Recordings ({history.length})
          </h2>
          <div className="divide-y divide-slate-200">
            {history.slice(0, 6).map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div>
                  <span className="font-semibold text-slate-900">{item.promptTitle}</span>
                  <span className="text-slate-500 ml-2">
                    · {item.timestamp.slice(0, 10)} · {item.speechMetrics.estimatedWpm} WPM
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular font-semibold text-slate-900">
                    {item.itepScore.toFixed(1)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveReport(item)}
                    className="text-blue-700 font-medium hover:underline cursor-pointer"
                  >
                    Inspect
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
