interface ScoreGaugeProps {
  score: number;
  hasJobDescription: boolean;
}

export function ScoreGauge({ score, hasJobDescription }: ScoreGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  let bandLabel = 'Needs Work';
  let strokeColor = '#DC2626';
  let textColor = 'text-red-700';

  if (clamped >= 75) {
    bandLabel = 'Strong';
    strokeColor = '#059669';
    textColor = 'text-emerald-700';
  } else if (clamped >= 50) {
    bandLabel = 'Developing';
    strokeColor = '#D97706';
    textColor = 'text-amber-700';
  }

  return (
    <div className="flex flex-col items-center justify-center text-center">
      <div className="relative h-36 w-36">
        <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            className="dark:stroke-slate-800"
            strokeWidth="10"
          />
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
            {clamped}
          </span>
          <span className="text-xs font-medium text-slate-500 tabular-nums dark:text-slate-400">out of 100</span>
        </div>
      </div>

      <div className="mt-2 flex items-center gap-2 text-sm">
        <span className={`font-semibold ${textColor}`}>{bandLabel}</span>
        <span aria-hidden="true" className="text-slate-300">
          ·
        </span>
        <span className="text-xs text-slate-500">
          {hasJobDescription ? 'With job match' : 'Scaled without JD'}
        </span>
      </div>
    </div>
  );
}
