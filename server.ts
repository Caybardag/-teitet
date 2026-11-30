import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '25mb' }));

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('DEADLINE_EXCEEDED')
  );
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!isTransientError(err) || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  throw lastErr;
}

async function generateWithFastFallback(
  ai: GoogleGenAI,
  params: {
    contents: Parameters<GoogleGenAI['models']['generateContent']>[0]['contents'];
    config?: Record<string, unknown>;
  }
) {
  try {
    return await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: params.contents,
      config: {
        ...params.config,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
  } catch (err) {
    if (!isTransientError(err)) {
      throw err;
    }
    console.warn('gemini-4-hydrogen transient failure, falling back to gemini-3.1-flash-lite:', err);
    return await withRetry(
      () =>
        ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: params.contents,
          config: params.config,
        }),
      1
    );
  }
}

function parseModelJson<T>(rawText: string | undefined, fallback: string): T {
  const cleaned = (rawText ?? fallback)
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '');
  return JSON.parse(cleaned || fallback) as T;
}

function handleGeminiError(res: express.Response, err: unknown) {
  console.error('Gemini API error:', err);
  const message = err instanceof Error ? err.message : 'Unknown Gemini server error';
  const status = message.includes('GEMINI_API_KEY')
    ? 500
    : message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
      ? 429
      : message.includes('503') || message.includes('UNAVAILABLE')
        ? 503
        : 500;
  res.status(status).json({ error: message });
}

// Simple in-memory cache for generated listening WAV audio
const ttsAudioCache = new Map<string, string>();

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, hasApiKey: Boolean(process.env.GEMINI_API_KEY) });
});

// 1. AI Speaking & Pronunciation Analyzer
app.post('/api/speaking/analyze', async (req, res) => {
  try {
    const {
      audioBase64,
      mimeType,
      transcriptOverride,
      promptText,
      part = 1,
      targetScore = 3.8,
    } = req.body ?? {};

    if (!audioBase64 && !transcriptOverride?.trim()) {
      res.status(400).json({ error: 'Provide either a recorded audio clip or a spoken transcript.' });
      return;
    }

    const ai = getAiClient();
    let verbatimTranscript = (transcriptOverride ?? '').trim();

    // Step 1: If audio is provided, transcribe verbatim using gemini-3.5-transcribe (single fast pass)
    if (audioBase64) {
      const cleanMime = typeof mimeType === 'string' && mimeType.startsWith('audio/')
        ? mimeType.split(';')[0]
        : 'audio/webm';

      try {
        const transcribeRes = await ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: cleanMime,
                  data: audioBase64,
                },
              },
              {
                text: 'Transcribe this English learner speech verbatim. Preserve filler words (um, uh, like), false starts, and grammatical phrasing exactly as spoken so an exam coach can evaluate it.',
              },
            ],
          },
        });
        if (transcribeRes.text?.trim()) {
          verbatimTranscript = transcribeRes.text.trim();
        }
      } catch (transcribeErr) {
        console.warn('gemini-3.5-transcribe fallback to multimodal evaluation:', transcribeErr);
      }
    }

    if (!verbatimTranscript && !audioBase64) {
      res.status(422).json({ error: 'Could not transcribe any speech from the recording. Please speak clearly closer to the microphone.' });
      return;
    }

    // Step 2: Evaluate pronunciation, fluency, grammar, vocabulary & AI Estimated Score (0.0-6.0)
    const evaluationPrompt = `You are an iTEP-style Speaking practice coach providing an AI Estimated Score (educational coaching estimate only—never present this as a real iTEP examiner score).
Evaluate the learner's response for Speaking Practice Part ${part}.

Prompt given to learner:
"${promptText}"

Learner's target practice benchmark: ${targetScore} (B2 reference range is 3.5-4.0, B2 Distinction reference is 4.1-4.4).
${verbatimTranscript ? `Verbatim spoken transcript:\n"${verbatimTranscript}"` : 'Analyze the attached audio recording directly and produce the exact verbatim transcript.'}

Instructions:
1. Provide an AI Estimated Score on a 0.0 to 6.0 scale (0.1 increments) for study guidance only.
2. Identify specific pronunciation issues (phonemes like /θ/, /ð/, /w/ vs /v/, word stress, final consonant clusters, or intonation patterns typical for Turkish/international L2 learners when audible or inferred from spoken phrasing) with exact IPA phonetic guides and actionable mouth/articulation tips.
3. Identify grammatical or phrasing errors and provide clear corrections.
4. Provide a concise, natural B2 Distinction model answer.
5. Keep all main coaching fields in clear, natural English; populate turkishTip, turkishRule, and turkishSummary in helpful, concise Turkish solely as optional learner support.`;

    const parts: Array<Record<string, unknown>> = [];
    if (audioBase64) {
      const cleanMime = typeof mimeType === 'string' && mimeType.startsWith('audio/')
        ? mimeType.split(';')[0]
        : 'audio/webm';
      parts.push({
        inlineData: {
          mimeType: cleanMime,
          data: audioBase64,
        },
      });
    }
    parts.push({ text: evaluationPrompt });

    const evalRes = await generateWithFastFallback(ai, {
      contents: { parts },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            transcript: { type: Type.STRING },
            itepScore: { type: Type.NUMBER },
            cefrLevel: { type: Type.STRING },
            subScores: {
              type: Type.OBJECT,
              properties: {
                pronunciation: { type: Type.NUMBER },
                fluency: { type: Type.NUMBER },
                grammar: { type: Type.NUMBER },
                vocabulary: { type: Type.NUMBER },
                taskRelevance: { type: Type.NUMBER },
              },
              required: ['pronunciation', 'fluency', 'grammar', 'vocabulary', 'taskRelevance'],
            },
            speechMetrics: {
              type: Type.OBJECT,
              properties: {
                estimatedWpm: { type: Type.INTEGER },
                fillerWordsCount: { type: Type.INTEGER },
                pauseControl: { type: Type.STRING },
              },
              required: ['estimatedWpm', 'fillerWordsCount', 'pauseControl'],
            },
            pronunciationIssues: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  targetWord: { type: Type.STRING },
                  phoneticGuide: { type: Type.STRING },
                  issue: { type: Type.STRING },
                  fixTip: { type: Type.STRING },
                  turkishTip: { type: Type.STRING },
                },
                required: ['targetWord', 'phoneticGuide', 'issue', 'fixTip', 'turkishTip'],
              },
            },
            grammarCorrections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  original: { type: Type.STRING },
                  corrected: { type: Type.STRING },
                  rule: { type: Type.STRING },
                  turkishRule: { type: Type.STRING },
                },
                required: ['original', 'corrected', 'rule', 'turkishRule'],
              },
            },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            priorityFixes: { type: Type.ARRAY, items: { type: Type.STRING } },
            improvedModelAnswer: { type: Type.STRING },
            turkishSummary: { type: Type.STRING },
          },
          required: [
            'transcript',
            'itepScore',
            'cefrLevel',
            'subScores',
            'speechMetrics',
            'pronunciationIssues',
            'grammarCorrections',
            'strengths',
            'priorityFixes',
            'improvedModelAnswer',
            'turkishSummary',
          ],
        },
      },
    });

    const parsed = parseModelJson<Record<string, unknown>>(evalRes.text, '{}');
    if (!parsed.transcript && verbatimTranscript) {
      parsed.transcript = verbatimTranscript;
    }
    res.json(parsed);
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// 2. AI Writing Evaluator (iTEP Essential-Plus Part 1 & Part 2)
app.post('/api/writing/evaluate', async (req, res) => {
  try {
    const { essay, promptText, part = 1, minWords = 50, maxWords = 75, targetScore = 3.8 } = req.body ?? {};
    if (!essay || typeof essay !== 'string' || essay.trim().length < 10) {
      res.status(400).json({ error: 'Please write at least a few sentences before requesting AI evaluation.' });
      return;
    }

    const ai = getAiClient();
    const wordCount = essay.trim().split(/\s+/).length;

    const response = await generateWithFastFallback(ai, {
      contents: `You are an iTEP-style Writing practice coach providing an AI Estimated Score (educational coaching estimate only—not a real iTEP examiner score).
Evaluate the following Part ${part} practice response (${minWords}-${maxWords} words target; learner wrote ${wordCount} words; target benchmark: ${targetScore}).

Prompt:
"${promptText}"

Learner Essay:
"${essay}"

Provide an AI Estimated Score on the 0.0-6.0 scale (0.1 increments) for study guidance only. Penalize significant under-length or off-topic responses appropriately. Provide inline corrections, strengths, weaknesses, a polished B2 Distinction rewritten sample, and a brief Turkish coaching summary in turkishSummary (plus turkishExplanation per inline correction).`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            itepScore: { type: Type.NUMBER },
            cefrLevel: { type: Type.STRING },
            wordCount: { type: Type.INTEGER },
            subScores: {
              type: Type.OBJECT,
              properties: {
                taskAchievement: { type: Type.NUMBER },
                coherence: { type: Type.NUMBER },
                grammarAccuracy: { type: Type.NUMBER },
                lexicalRange: { type: Type.NUMBER },
              },
              required: ['taskAchievement', 'coherence', 'grammarAccuracy', 'lexicalRange'],
            },
            inlineCorrections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  original: { type: Type.STRING },
                  corrected: { type: Type.STRING },
                  category: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  turkishExplanation: { type: Type.STRING },
                },
                required: ['original', 'corrected', 'category', 'explanation', 'turkishExplanation'],
              },
            },
            strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
            upgradedSample: { type: Type.STRING },
            turkishSummary: { type: Type.STRING },
          },
          required: [
            'itepScore',
            'cefrLevel',
            'wordCount',
            'subScores',
            'inlineCorrections',
            'strengths',
            'weaknesses',
            'upgradedSample',
            'turkishSummary',
          ],
        },
      },
    });

    const parsed = parseModelJson<Record<string, unknown>>(response.text, '{}');
    parsed.wordCount = wordCount;
    res.json(parsed);
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// 3. Gemini 3.8 TTS for Listening Tracks & Model Speaking Playback
app.post('/api/tts/listening', async (req, res) => {
  try {
    const { dialogue, text, voice = 'Kore', style = 'Clear, natural academic English speaker' } = req.body ?? {};
    const cacheKey = JSON.stringify({ dialogue, text, voice, style });
    const cached = ttsAudioCache.get(cacheKey);
    if (cached) {
      res.json({ audioBase64: cached, mimeType: 'audio/wav', cached: true });
      return;
    }

    const ai = getAiClient();

    // Multi-speaker dialogue using gemini-3.8-flash-tts
    if (Array.isArray(dialogue) && dialogue.length > 0) {
      const distinctSpeakers: Array<{ speaker: string; voice: string }> = [];
      for (const line of dialogue) {
        if (!distinctSpeakers.some((s) => s.speaker === line.speaker)) {
          distinctSpeakers.push({ speaker: line.speaker, voice: line.voice || 'Kore' });
        }
      }

      if (distinctSpeakers.length === 2) {
        const parts = dialogue.map((line: { speaker: string; text: string; style?: string }) => ({
          text: `${line.speaker}: ${line.text}`,
          speechMetadata: {
            speaker: line.speaker,
            style: line.style || 'Clear, natural conversational English',
          },
        }));

        const ttsRes = await withRetry(() => ai.models.generateContent({
          model: 'gemini-3.8-flash-tts',
          contents: [{ role: 'user', parts }],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              multiSpeakerVoiceConfig: {
                speakerVoiceConfigs: distinctSpeakers.slice(0, 2).map((sp) => ({
                  speaker: sp.speaker,
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: sp.voice },
                  },
                })),
              },
            },
          },
        }));

        const base64Audio = ttsRes.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
          throw new Error('TTS returned empty audio payload.');
        }
        ttsAudioCache.set(cacheKey, base64Audio);
        res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
        return;
      }

      // Single-speaker lecture/monologue via dialogue[0]
      const combinedText = dialogue.map((d: { text: string }) => d.text).join(' ');
      const ttsRes = await withRetry(() => ai.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: combinedText,
                speechMetadata: {
                  style: dialogue[0].style || style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: dialogue[0].voice || 'Charon' },
            },
          },
        },
      }));

      const base64Audio = ttsRes.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        throw new Error('TTS returned empty audio payload.');
      }
      ttsAudioCache.set(cacheKey, base64Audio);
      res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
      return;
    }

    if (!text || typeof text !== 'string') {
      res.status(400).json({ error: 'Text or dialogue array is required for TTS.' });
      return;
    }

    const ttsRes = await withRetry(() => ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text,
              speechMetadata: { style },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice },
          },
        },
      },
    }));

    const base64Audio = ttsRes.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error('TTS returned empty audio payload.');
    }
    ttsAudioCache.set(cacheKey, base64Audio);
    res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// 4. AI Fresh Question Generator (2026 iTEP Essential Format)
app.post('/api/drill/generate', async (req, res) => {
  try {
    const { skill = 'grammar', difficulty = 'B1', focusTopic = '' } = req.body ?? {};
    const ai = getAiClient();

    if (skill === 'grammar') {
      const response = await generateWithFastFallback(ai, {
        contents: `Generate 3 original iTEP-style unofficial practice Grammar questions at CEFR ${difficulty} level${focusTopic ? ` focusing on "${focusTopic}"` : ''}.
All 3 questions must follow the Essential fill-in-the-blank multiple-choice format (part: 1, sentence completion with "_____" and 4 options A-D). Do NOT generate error identification questions.
Provide English explanation and concise Turkish support explanation in turkishExplanation.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                part: { type: Type.INTEGER },
                cefr: { type: Type.STRING },
                topic: { type: Type.STRING },
                prompt: { type: Type.STRING },
                segments: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      key: { type: Type.STRING },
                      text: { type: Type.STRING },
                    },
                    required: ['key', 'text'],
                  },
                },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
                turkishExplanation: { type: Type.STRING },
              },
              required: ['id', 'part', 'cefr', 'topic', 'prompt', 'options', 'correctIndex', 'explanation', 'turkishExplanation'],
            },
          },
        },
      });
      res.json({ skill: 'grammar', items: parseModelJson<unknown[]>(response.text, '[]') });
      return;
    }

    if (skill === 'vocabulary') {
      const response = await generateWithFastFallback(ai, {
        contents: `Generate 3 original iTEP-style unofficial practice Vocabulary questions at CEFR ${difficulty} level${focusTopic ? ` focusing on "${focusTopic}"` : ''}.
Mix Part 1 (contextual fill-in-the-blank) and Part 2 (contextual synonym in a sentence). Include English explanation and concise Turkish explanation.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                part: { type: Type.INTEGER },
                cefr: { type: Type.STRING },
                topic: { type: Type.STRING },
                prompt: { type: Type.STRING },
                targetWord: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctIndex: { type: Type.INTEGER },
                explanation: { type: Type.STRING },
                turkishExplanation: { type: Type.STRING },
              },
              required: ['id', 'part', 'cefr', 'topic', 'prompt', 'options', 'correctIndex', 'explanation', 'turkishExplanation'],
            },
          },
        },
      });
      res.json({ skill: 'vocabulary', items: parseModelJson<unknown[]>(response.text, '[]') });
      return;
    }

    if (skill === 'reading') {
      const wordTarget = difficulty === 'A2' ? '130' : difficulty === 'B1' ? '200' : '360';
      const partNum = difficulty === 'A2' ? 1 : difficulty === 'B1' ? 2 : 3;
      const response = await generateWithFastFallback(ai, {
        contents: `Generate 1 original iTEP-style unofficial practice Reading Part ${partNum} passage (~${wordTarget} words across 2-4 paragraphs) at CEFR ${difficulty} level${focusTopic ? ` on "${focusTopic}"` : ''}, with 3 multiple-choice comprehension questions (main idea, detail, inference/vocabulary). Include English and Turkish explanations.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              part: { type: Type.INTEGER },
              cefr: { type: Type.STRING },
              title: { type: Type.STRING },
              topic: { type: Type.STRING },
              paragraphs: { type: Type.ARRAY, items: { type: Type.STRING } },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    prompt: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                    turkishExplanation: { type: Type.STRING },
                  },
                  required: ['id', 'prompt', 'options', 'correctIndex', 'explanation', 'turkishExplanation'],
                },
              },
            },
            required: ['id', 'part', 'cefr', 'title', 'topic', 'paragraphs', 'questions'],
          },
        },
      });
      res.json({ skill: 'reading', items: [parseModelJson<Record<string, unknown>>(response.text, '{}')] });
      return;
    }

    res.status(400).json({ error: `Unsupported AI drill skill: ${skill}` });
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// 5. Personalized AI Weak-Spot & Study Plan Insights
app.post('/api/analytics/insights', async (req, res) => {
  try {
    const { skillScores, weakSpots, targetScore, recentMistakes } = req.body ?? {};
    const ai = getAiClient();

    const response = await generateWithFastFallback(ai, {
      contents: `Analyze this iTEP Essential candidate's performance profile and produce a focused, error-minimizing personalized study plan.
Target score: ${targetScore} (0.0-6.0 scale)
Skill scores: ${JSON.stringify(skillScores)}
Top weak spots: ${JSON.stringify(weakSpots)}
Recent error topics: ${JSON.stringify(recentMistakes)}

Output concise English coaching in summary, rootCauses, and dailyPlan, and provide a supportive Turkish diagnostic summary in turkishInsight.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            rootCauses: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  area: { type: Type.STRING },
                  diagnosis: { type: Type.STRING },
                  action: { type: Type.STRING },
                },
                required: ['area', 'diagnosis', 'action'],
              },
            },
            dailyPlan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  step: { type: Type.STRING },
                  durationMinutes: { type: Type.INTEGER },
                  targetSkill: { type: Type.STRING },
                },
                required: ['step', 'durationMinutes', 'targetSkill'],
              },
            },
            turkishInsight: { type: Type.STRING },
          },
          required: ['summary', 'rootCauses', 'dailyPlan', 'turkishInsight'],
        },
      },
    });

    const parsed = parseModelJson<Record<string, unknown>>(response.text, '{}');
    parsed.generatedAt = new Date().toISOString();
    res.json(parsed);
  } catch (err) {
    handleGeminiError(res, err);
  }
});

// Ensure unknown /api/* routes and Express body-parser/runtime errors never emit HTML
app.all('/api/*', (req, res) => {
  res.status(404).json({ error: `API route not found: ${req.method} ${req.originalUrl}` });
});

app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.path.startsWith('/api')) {
    next(err);
    return;
  }
  const anyErr = err as { status?: number; type?: string; message?: string };
  if (anyErr?.type === 'entity.too.large' || anyErr?.status === 413) {
    res.status(413).json({
      error: 'Uploaded audio/payload is too large. Please keep voice recordings under 25 MB.',
    });
    return;
  }
  if (err instanceof SyntaxError) {
    res.status(400).json({ error: 'Invalid JSON request payload.' });
    return;
  }
  res.status(anyErr?.status || 500).json({
    error: anyErr?.message || 'Unexpected server error while processing API request.',
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`iTEP Essential Prep Studio server listening on http://localhost:${PORT}`);
  });
}

startServer();
