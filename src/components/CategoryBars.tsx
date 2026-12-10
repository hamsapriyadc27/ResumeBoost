import type { ScoreBreakdown } from '../types/resume';

interface CategoryBarsProps {
  breakdown: ScoreBreakdown;
}

const CATEGORIES: {
  key: keyof ScoreBreakdown;
  label: string;
  max: number;
  hint: string;
}[] = [
  { key: 'keywords', label: 'Keyword match', max: 25, hint: 'Job description skills found' },
  { key: 'impact', label: 'Quantified impact', max: 20, hint: 'Bullets with measurable results' },
  { key: 'verbs', label: 'Action verbs', max: 20, hint: 'Bullets starting with strong verbs' },
  { key: 'sections', label: 'Section completeness', max: 15, hint: 'Required student sections present' },
  { key: 'clarity', label: 'Clarity', max: 10, hint: 'Concise, active, zero first-person' },
  { key: 'format', label: 'Length & format', max: 10, hint: 'Email, phone, dates, under 600 words' },
];

export function CategoryBars({ breakdown }: CategoryBarsProps) {
  return (
    <div className="space-y-3.5">
      {CATEGORIES.map((cat) => {
        const value = breakdown[cat.key];
        const isSkipped = value === null;
        const pct = isSkipped ? 0 : Math.min(100, Math.round((value / cat.max) * 100));

        return (
          <div key={cat.key} className="space-y-1">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <div className="min-w-0">
                <span className="font-medium text-slate-900">{cat.label}</span>
                <span className="ml-2 hidden text-xs text-slate-500 sm:inline">{cat.hint}</span>
              </div>
              <span className="font-mono text-xs font-medium text-slate-700 tabular-nums shrink-0">
                {isSkipped ? 'Not scored' : `${value} / ${cat.max}`}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              {!isSkipped && (
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    pct >= 75
                      ? 'bg-emerald-600'
                      : pct >= 45
                      ? 'bg-[#1D4ED8]'
                      : 'bg-amber-600'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
