import { X } from 'lucide-react';

interface ExamFormatModalProps {
  open: boolean;
  onClose: () => void;
  turkishSupport: boolean;
}

const SECTIONS = [
  {
    name: 'Grammar (Structure)',
    verified: true,
    timing: '10 min',
    structure: '15 fill-in-the-blank multiple-choice questions (verified Essential structure)',
    focus: 'A2–B2 verb tenses, modals, passive voice, conditionals, relative clauses, parallel structure. (Error Identification A–D is offered separately as optional Legacy / Academic Practice only.)',
    trNote: 'Doğrulanmış Essential yapısına göre yalnızca 15 adet boşluk doldurma çoktan seçmeli sorudan oluşur. Hata bulma (Error ID) soruları yalnızca isteğe bağlı Legacy / Academic Practice bölümündedir.',
  },
  {
    name: 'Vocabulary',
    verified: true,
    timing: 'Integrated / 8 min',
    structure: 'Part 1: 6 contextual fill-in-the-blank items · Part 2: 4 synonym & meaning-in-context items',
    focus: 'High-frequency academic & workplace lexicon at B1–B2 precision',
    trNote: '6 cümle içi boşluk doldurma ve 4 eş anlamlı/bağlamsal kelime sorusu ölçülür.',
  },
  {
    name: 'Listening',
    verified: true,
    timing: '20 min',
    structure: 'Part 1: 5 short conversations · Part 2: 2 longer dialogues/announcements · Part 3: 1 lecture (2–4 min, 5 Qs)',
    focus: 'Plays once in exam mode · Main idea, speaker attitude, conditions, inference from natural speech',
    trNote: 'Part 1 (5 kısa konuşma), Part 2 (2 uzun diyalog/duyuru) ve Part 3 (2–4 dakikalık akademik ders + 5 soru) içerir.',
  },
  {
    name: 'Reading',
    verified: true,
    timing: '20 min',
    structure: 'Part 1: ~130w (4 Qs) · Part 2: ~190w (4 Qs) · Part 3: ~435w academic passage (6 Qs)',
    focus: 'Main idea, factual detail, vocabulary in context, author purpose & inference',
    trNote: 'Düşük-orta (4 soru), orta (4 soru) ve ileri-orta akademik parça (6 soru) olmak üzere toplam 14 sorudur.',
  },
  {
    name: 'Writing (Essential-Plus)',
    verified: true,
    timing: '25 min',
    structure: 'Part 1: Functional email/note (5 min, 50–75 words) · Part 2: Opinion essay (20 min, 175–225 words)',
    focus: 'Task completion, logical coherence, grammatical range, accurate word count',
    trNote: 'Essential-Plus formatında bulunur: 5 dakikalık kısa e-posta ve 20 dakikalık görüş makalesi.',
  },
  {
    name: 'Speaking (Essential-Plus)',
    verified: true,
    timing: '5 min',
    structure: 'Part 1: Personal experience (30s prep / 45s speak) · Part 2: Two-sided issue (45s prep / 60s speak)',
    focus: 'Pronunciation clarity, natural pacing, grammatical control, direct topic support',
    trNote: 'Kısa hazırlık süresinin ardından mikrofonla ses kaydı alınır; telaffuz, akıcılık ve dilbilgisi değerlendirilir.',
  },
];

const CEFR_BANDS = [
  { band: '0.0 – 1.9', cefr: 'A1 Beginner', note: 'Foundational expressions and simple present patterns' },
  { band: '2.0 – 2.4', cefr: 'A2 Elementary', note: 'Routine everyday exchanges and short concrete texts' },
  { band: '2.5 – 3.4', cefr: 'B1 Intermediate', note: 'Independent handling of familiar school/work topics' },
  { band: '3.5 – 3.9', cefr: 'B2 Upper-Intermediate (Lower)', note: 'Standard institutional B2 entry benchmark (unofficial practice reference)' },
  { band: '4.0 – 4.4', cefr: 'B2 Upper-Intermediate (Upper)', note: 'Strong upper-intermediate accuracy & fluency' },
  { band: '4.5 – 5.4', cefr: 'C1 Advanced', note: 'Effective operational command across complex academic discourse' },
  { band: '5.5 – 6.0', cefr: 'C2 Mastery', note: 'Near-native precision and fluency beyond Essential target tiers' },
];

export function ExamFormatModal({ open, onClose, turkishSupport }: ExamFormatModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exam-format-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[88vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <h2 id="exam-format-title" className="font-display text-lg font-semibold text-slate-900">
              iTEP Essential &amp; Essential-Plus Structure Guide
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Verified Format (Structure &amp; Timing) · iTEP-style / Unofficial Practice Content · Estimated 0.0–6.0 Practice Scoring
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close exam format reference"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-8">
          <div className="border border-slate-200 bg-slate-50 rounded-lg p-4 text-xs text-slate-700 space-y-1.5">
            <p className="font-semibold text-slate-900">
              Scope &amp; Scoring Notice: Verified Format vs. Estimated Practice Results
            </p>
            <p>
              Sections marked <strong>Verified Format</strong> follow confirmed Essential &amp; Essential-Plus layout, timing, and item counts. All questions and listening tracks are original <strong>iTEP-style / Unofficial Practice</strong> items.
            </p>
            <p>
              Overall scores use an <strong>equal-weighted average</strong> of active 0.0–6.0 skill scores (rounded to 1 decimal place). Because iTEP’s internal raw-percentage conversion is proprietary, section results are labeled <strong>Estimated Practice Score</strong> and AI Speaking/Writing feedback is labeled <strong>AI Estimated Score</strong>—neither represents an official iTEP exam or examiner score.
            </p>
            {turkishSupport && (
              <p className="text-blue-900 pt-1">
                TR Bilgilendirme: &ldquo;Verified Format&rdquo; yalnızca doğrulanmış bölüm yapısını ifade eder. Genel puan, her becerinin eşit ağırlıklı ortalamasıdır (1 ondalık). Ham doğruluk oranını 0–6 aralığına çeviren resmi formül kamuya açık olmadığından puanlar &ldquo;Estimated Practice Score&rdquo;, yapay zekâ değerlendirmeleri ise &ldquo;AI Estimated Score&rdquo; olarak sunulur; gerçek iTEP sınav sonucu değildir.
              </p>
            )}
          </div>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">Section Structure &amp; Question Types</h3>
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
              {SECTIONS.map((sec) => (
                <div key={sec.name} className="p-4 space-y-1">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">{sec.name}</span>
                      {sec.verified && (
                        <>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span className="text-xs font-medium text-emerald-700">Verified Format</span>
                        </>
                      )}
                    </div>
                    <span className="text-xs font-mono-tabular text-slate-600">{sec.timing}</span>
                  </div>
                  <p className="text-xs text-slate-700">{sec.structure}</p>
                  <p className="text-xs text-slate-500">{sec.focus}</p>
                  {turkishSupport && (
                    <p className="text-xs text-blue-800 bg-blue-50/70 rounded px-2.5 py-1.5 mt-1.5">
                      TR Destek: {sec.trNote}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Estimated Practice Score &amp; CEFR Reference (Unofficial)
            </h3>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Estimated Score</th>
                    <th className="py-2.5 px-4 font-medium">CEFR Tier</th>
                    <th className="py-2.5 px-4 font-medium">Study Reference</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {CEFR_BANDS.map((row) => (
                    <tr key={row.band}>
                      <td className="py-2.5 px-4 font-mono-tabular font-semibold text-slate-900 whitespace-nowrap">
                        {row.band}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-800 whitespace-nowrap">{row.cefr}</td>
                      <td className="py-2.5 px-4 text-slate-600">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
