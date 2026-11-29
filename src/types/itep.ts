export type SkillKey =
  | 'grammar'
  | 'vocabulary'
  | 'listening'
  | 'reading'
  | 'writing'
  | 'speaking';

export type CEFRDifficulty = 'A2' | 'B1' | 'B2';

export type NavTab = 'overview' | 'practice' | 'speaking' | 'mock' | 'analytics';

export interface CEFRLevelInfo {
  code: 'A1' | 'A2' | 'B1' | 'B2' | 'B2+' | 'C1' | 'C2';
  label: string;
  turkishLabel: string;
  range: string;
  description: string;
}

export interface GrammarQuestion {
  id: string;
  part: 1 | 2; // Part 1: Fill-in-the-blank; Part 2: Error identification
  cefr: CEFRDifficulty;
  topic: string;
  prompt: string;
  // For Part 2 error identification, segments mark A/B/C/D parts of the sentence
  segments?: Array<{ key: 'A' | 'B' | 'C' | 'D'; text: string }>;
  options: string[];
  correctIndex: number;
  explanation: string;
  turkishExplanation: string;
}

export interface VocabularyQuestion {
  id: string;
  part: 1 | 2; // Part 1: Contextual blank; Part 2: Synonym / contextual meaning
  cefr: CEFRDifficulty;
  topic: string;
  prompt: string;
  targetWord?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  turkishExplanation: string;
}

export interface ListeningQuestionItem {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  turkishExplanation: string;
}

export interface DialogueLine {
  speaker: string;
  text: string;
  voice: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';
  style: string;
}

export interface ListeningTrack {
  id: string;
  part: 1 | 2 | 3; // Part 1: Short conv, Part 2: Long dialogue, Part 3: Lecture
  cefr: CEFRDifficulty;
  topic?: string;
  title: string;
  context: string;
  speakers: Array<{ name: string; voice: 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr'; style: string }>;
  dialogue: DialogueLine[];
  questions: ListeningQuestionItem[];
}

export interface ReadingQuestionItem {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  turkishExplanation: string;
}

export interface ReadingPassage {
  id: string;
  part: 1 | 2 | 3; // Part 1: ~130w, Part 2: ~200w, Part 3: ~420w
  cefr: CEFRDifficulty;
  title: string;
  topic: string;
  paragraphs: string[];
  questions: ReadingQuestionItem[];
}

export interface WritingPrompt {
  id: string;
  part: 1 | 2; // Part 1: 50-75 words, 5 min; Part 2: 175-225 words, 20 min
  cefr: CEFRDifficulty;
  title: string;
  prompt: string;
  minWords: number;
  maxWords: number;
  timeLimitSeconds: number;
  turkishHint: string;
}

export interface SpeakingPrompt {
  id: string;
  part: 1 | 2; // Part 1: 30s prep / 45s speak; Part 2: 45s prep / 60s speak
  cefr: CEFRDifficulty;
  title: string;
  prompt: string;
  prepSeconds: number;
  speakSeconds: number;
  sampleAnswer: string;
  turkishHint: string;
}

export interface PracticeAttempt {
  id: string;
  timestamp: string;
  skill: SkillKey;
  topic: string;
  cefr: CEFRDifficulty;
  correct: boolean;
  score: number; // 0.0 - 6.0
}

export interface PronunciationIssue {
  targetWord: string;
  phoneticGuide: string;
  issue: string;
  fixTip: string;
  turkishTip: string;
}

export interface GrammarCorrection {
  original: string;
  corrected: string;
  rule: string;
  turkishRule: string;
}

export interface SpeakingAnalysisResult {
  id: string;
  timestamp: string;
  promptId: string;
  promptTitle: string;
  part: 1 | 2;
  transcript: string;
  itepScore: number;
  cefrLevel: string;
  subScores: {
    pronunciation: number;
    fluency: number;
    grammar: number;
    vocabulary: number;
    taskRelevance: number;
  };
  speechMetrics: {
    estimatedWpm: number;
    fillerWordsCount: number;
    pauseControl: string;
  };
  pronunciationIssues: PronunciationIssue[];
  grammarCorrections: GrammarCorrection[];
  strengths: string[];
  priorityFixes: string[];
  improvedModelAnswer: string;
  turkishSummary: string;
}

export interface WritingInlineCorrection {
  original: string;
  corrected: string;
  category: string;
  explanation: string;
  turkishExplanation: string;
}

export interface WritingEvaluationResult {
  id: string;
  timestamp: string;
  promptId: string;
  promptTitle: string;
  part: 1 | 2;
  essay: string;
  wordCount: number;
  itepScore: number;
  cefrLevel: string;
  subScores: {
    taskAchievement: number;
    coherence: number;
    grammarAccuracy: number;
    lexicalRange: number;
  };
  inlineCorrections: WritingInlineCorrection[];
  strengths: string[];
  weaknesses: string[];
  upgradedSample: string;
  turkishSummary: string;
}

export interface MockExamResult {
  id: string;
  timestamp: string;
  mode: 'mini' | 'core' | 'plus';
  overallScore: number;
  cefrLevel: string;
  durationSeconds: number;
  sectionScores: Partial<Record<SkillKey, number>>;
  sectionAccuracy?: Partial<Record<SkillKey, { correct: number; total: number }>>;
  correctCount: number;
  totalObjectiveCount: number;
}

export interface AIStudyInsights {
  generatedAt: string;
  summary: string;
  rootCauses: Array<{ area: string; diagnosis: string; action: string }>;
  dailyPlan: Array<{ step: string; durationMinutes: number; targetSkill: SkillKey }>;
  turkishInsight: string;
}

export interface UserStudyState {
  targetScore: number;
  turkishSupport: boolean;
  skillScores: Record<SkillKey, number>;
  attempts: PracticeAttempt[];
  speakingHistory: SpeakingAnalysisResult[];
  writingHistory: WritingEvaluationResult[];
  mockHistory: MockExamResult[];
  latestInsights: AIStudyInsights | null;
  seenIds?: Partial<Record<SkillKey, string[]>>;
}
