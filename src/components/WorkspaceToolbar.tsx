import { BookOpen, Languages } from 'lucide-react';
import { getCEFRFromScore } from '../utils/itepScoring';

interface WorkspaceToolbarProps {
  targetScore: number;
  onChangeTargetScore: (score: number) => void;
  turkishSupport: boolean;
  onToggleTurkishSupport: () => void;
  onOpenFormatGuide: () => void;
}

const TARGET_PRESETS = [
  { value: 3.0, label: '3.0 · B1 Intermediate' },
  { value: 3.5, label: '3.5 · B2 Standard Pass' },
  { value: 3.8, label: '3.8 · B2 Solid Pass' },
  { value: 4.2, label: '4.2 · B2 Distinction' },
  { value: 4.6, label: '4.6 · C1 Stretch' },
];

export function WorkspaceToolbar({
  targetScore,
  onChangeTargetScore,
  turkishSupport,
  onToggleTurkishSupport,
  onOpenFormatGuide,
}: WorkspaceToolbarProps) {
  const targetInfo = getCEFRFromScore(targetScore);

  return (
    <div className="bg-slate-50 border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-2.5 space-y-1.5 text-xs text-slate-600">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-medium text-slate-700">iTEP-style Unofficial Practice · Verified Format</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <label htmlFor="target-score-select" className="text-slate-600">
              Target Benchmark:
            </label>
            <select
              id="target-score-select"
              value={targetScore}
              onChange={(e) => onChangeTargetScore(Number(e.target.value))}
              className="bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-900 font-mono-tabular max-w-full focus:outline-2 focus:outline-blue-700"
            >
              {TARGET_PRESETS.map((preset) => (
                <option key={preset.value} value={preset.value}>
                  {preset.label}
                </option>
              ))}
            </select>
            <span className="text-slate-500">
              {targetInfo.label} ({targetInfo.range})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <button
              type="button"
              onClick={onOpenFormatGuide}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Verified Format Guide</span>
            </button>

            <span aria-hidden="true" className="text-slate-300">|</span>

            <button
              type="button"
              role="switch"
              aria-checked={turkishSupport}
              onClick={onToggleTurkishSupport}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                turkishSupport
                  ? 'bg-blue-50 border-blue-200 text-blue-800'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Languages className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Turkish Support: {turkishSupport ? 'On' : 'Off'}</span>
            </button>
          </div>
        </div>

        {turkishSupport && (
          <p className="text-[11px] text-blue-800">
            Tahmini Hedef Puan ({targetScore.toFixed(1)} · {targetInfo.code}): Resmi olmayan pratik puan farklarını, grafikteki hedef çizgisini, yapay zekâ geri bildirimini ve pratik seviye önerisini otomatik günceller.
          </p>
        )}
      </div>
    </div>
  );
}
