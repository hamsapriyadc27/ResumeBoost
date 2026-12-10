export function HeroResumeIllustration() {
  return (
    <svg
      viewBox="0 0 520 400"
      width="520"
      height="400"
      role="img"
      aria-label="ResumeBoost ATS analysis dashboard preview showing structured resume sections and score breakdown"
      className="w-full h-auto drop-shadow-2xl"
    >
      <defs>
        <linearGradient id="heroCardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id="heroAccent" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
      </defs>

      {/* Main Window */}
      <rect x="24" y="20" width="472" height="360" rx="22" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
      <rect x="24" y="20" width="472" height="44" rx="22" fill="#F8FAFC" />
      <rect x="24" y="48" width="472" height="16" fill="#F8FAFC" />
      <line x1="24" y1="64" x2="496" y2="64" stroke="#E2E8F0" strokeWidth="1" />

      {/* Window Dots */}
      <circle cx="48" cy="42" r="5" fill="#CBD5E1" />
      <circle cx="66" cy="42" r="5" fill="#CBD5E1" />
      <circle cx="84" cy="42" r="5" fill="#CBD5E1" />
      <rect x="170" y="34" width="180" height="16" rx="8" fill="#E2E8F0" />

      {/* Left Column: Resume Document */}
      <rect x="44" y="84" width="248" height="274" rx="14" fill="#F8FAFC" stroke="#E2E8F0" strokeWidth="1" />
      <rect x="62" y="102" width="118" height="14" rx="5" fill="#0F172A" />
      <rect x="62" y="122" width="168" height="8" rx="4" fill="#94A3B8" />

      <rect x="62" y="148" width="76" height="8" rx="4" fill="#4F46E5" />
      <rect x="62" y="164" width="210" height="7" rx="3.5" fill="#CBD5E1" />
      <rect x="62" y="177" width="192" height="7" rx="3.5" fill="#CBD5E1" />
      <rect x="62" y="190" width="160" height="7" rx="3.5" fill="#CBD5E1" />

      <rect x="62" y="216" width="84" height="8" rx="4" fill="#0D9488" />
      <rect x="62" y="232" width="204" height="26" rx="8" fill="#EEF2FF" stroke="#C7D2FE" strokeWidth="1" />
      <rect x="72" y="241" width="154" height="7" rx="3.5" fill="#4F46E5" />

      <rect x="62" y="268" width="204" height="26" rx="8" fill="#ECFDF5" stroke="#A7F3D0" strokeWidth="1" />
      <rect x="72" y="277" width="168" height="7" rx="3.5" fill="#059669" />

      <rect x="62" y="308" width="90" height="20" rx="6" fill="#E2E8F0" />
      <rect x="160" y="308" width="74" height="20" rx="6" fill="#E2E8F0" />

      {/* Right Column: Score & Bars */}
      <rect x="308" y="84" width="168" height="128" rx="14" fill="url(#heroCardGrad)" />
      <circle cx="392" cy="144" r="36" fill="none" stroke="#334155" strokeWidth="8" />
      <circle
        cx="392"
        cy="144"
        r="36"
        fill="none"
        stroke="url(#heroAccent)"
        strokeWidth="8"
        strokeDasharray="226"
        strokeDashoffset="22"
        strokeLinecap="round"
        transform="rotate(-90 392 144)"
      />
      <text x="392" y="149" textAnchor="middle" fill="#FFFFFF" fontSize="20" fontWeight="700">
        92
      </text>
      <text x="392" y="196" textAnchor="middle" fill="#94A3B8" fontSize="10" fontWeight="600">
        ATS READY
      </text>

      {/* Category Progress */}
      <rect x="308" y="226" width="168" height="132" rx="14" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
      <rect x="322" y="244" width="78" height="8" rx="4" fill="#0F172A" />
      <rect x="322" y="262" width="140" height="7" rx="3.5" fill="#E2E8F0" />
      <rect x="322" y="262" width="124" height="7" rx="3.5" fill="#4F46E5" />

      <rect x="322" y="284" width="64" height="8" rx="4" fill="#0F172A" />
      <rect x="322" y="302" width="140" height="7" rx="3.5" fill="#E2E8F0" />
      <rect x="322" y="302" width="116" height="7" rx="3.5" fill="#0D9488" />

      <rect x="322" y="324" width="84" height="8" rx="4" fill="#0F172A" />
      <rect x="322" y="340" width="140" height="7" rx="3.5" fill="#E2E8F0" />
      <rect x="322" y="340" width="130" height="7" rx="3.5" fill="#059669" />
    </svg>
  );
}

export function BeforeAfterIllustration() {
  return (
    <svg
      viewBox="0 0 420 260"
      width="420"
      height="260"
      role="img"
      aria-label="Comparison showing resume score rising from 48 to 92 after applying quantified fixes"
      className="w-full h-auto"
    >
      <rect x="8" y="18" width="176" height="224" rx="18" fill="#FFF1F2" stroke="#FECDD3" strokeWidth="1.5" />
      <text x="26" y="46" fill="#9F1239" fontSize="11" fontWeight="700">
        BEFORE · 48/100
      </text>
      <rect x="26" y="64" width="138" height="10" rx="5" fill="#FDA4AF" />
      <rect x="26" y="84" width="110" height="8" rx="4" fill="#FECDD3" />
      <rect x="26" y="106" width="140" height="44" rx="10" fill="#FFFFFF" stroke="#FECDD3" />
      <rect x="36" y="118" width="116" height="7" rx="3.5" fill="#94A3B8" />
      <rect x="36" y="131" width="86" height="7" rx="3.5" fill="#CBD5E1" />
      <rect x="26" y="164" width="140" height="44" rx="10" fill="#FFFFFF" stroke="#FECDD3" />
      <rect x="36" y="176" width="108" height="7" rx="3.5" fill="#94A3B8" />
      <rect x="36" y="189" width="76" height="7" rx="3.5" fill="#CBD5E1" />

      {/* Arrow */}
      <circle cx="210" cy="130" r="18" fill="#4F46E5" />
      <path d="M203 130h14m-5-5 5 5-5 5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />

      {/* After Card */}
      <rect x="236" y="18" width="176" height="224" rx="18" fill="#ECFDF5" stroke="#A7F3D0" strokeWidth="1.5" />
      <text x="254" y="46" fill="#065F46" fontSize="11" fontWeight="700">
        AFTER · 92/100
      </text>
      <rect x="254" y="64" width="140" height="10" rx="5" fill="#10B981" />
      <rect x="254" y="84" width="122" height="8" rx="4" fill="#6EE7B7" />
      <rect x="254" y="106" width="140" height="44" rx="10" fill="#FFFFFF" stroke="#A7F3D0" />
      <rect x="264" y="118" width="120" height="7" rx="3.5" fill="#0F172A" />
      <rect x="264" y="131" width="96" height="7" rx="3.5" fill="#0D9488" />
      <rect x="254" y="164" width="140" height="44" rx="10" fill="#FFFFFF" stroke="#A7F3D0" />
      <rect x="264" y="176" width="118" height="7" rx="3.5" fill="#0F172A" />
      <rect x="264" y="189" width="104" height="7" rx="3.5" fill="#4F46E5" />
    </svg>
  );
}

export function LoginPanelIllustration() {
  return (
    <svg
      viewBox="0 0 380 260"
      width="380"
      height="260"
      role="img"
      aria-label="Illustration of saved resume scores and career progress cards"
      className="w-full h-auto"
    >
      <rect x="24" y="28" width="230" height="164" rx="18" fill="rgb(255 255 255 / 0.1)" stroke="rgb(255 255 255 / 0.22)" />
      <rect x="44" y="50" width="92" height="10" rx="5" fill="#E0E7FF" />
      <rect x="44" y="70" width="160" height="7" rx="3.5" fill="rgb(255 255 255 / 0.35)" />
      <path
        d="M44 156 L92 130 L138 140 L188 102 L234 86"
        fill="none"
        stroke="#2DD4BF"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="92" cy="130" r="4.5" fill="#2DD4BF" />
      <circle cx="138" cy="140" r="4.5" fill="#2DD4BF" />
      <circle cx="188" cy="102" r="4.5" fill="#2DD4BF" />
      <circle cx="234" cy="86" r="5.5" fill="#FFFFFF" stroke="#2DD4BF" strokeWidth="2.5" />

      <rect x="170" y="132" width="186" height="102" rx="16" fill="#FFFFFF" />
      <circle cx="212" cy="183" r="24" fill="#EEF2FF" />
      <text x="212" y="189" textAnchor="middle" fill="#4F46E5" fontSize="14" fontWeight="800">
        91
      </text>
      <rect x="248" y="166" width="88" height="9" rx="4.5" fill="#0F172A" />
      <rect x="248" y="183" width="70" height="7" rx="3.5" fill="#64748B" />
      <rect x="248" y="198" width="54" height="7" rx="3.5" fill="#0D9488" />
    </svg>
  );
}

export function UploadDropIllustration() {
  return (
    <svg
      viewBox="0 0 120 96"
      width="120"
      height="96"
      role="img"
      aria-label="Document upload illustration"
      className="h-20 w-auto"
    >
      <rect x="26" y="14" width="64" height="74" rx="12" fill="#EEF2FF" stroke="#C7D2FE" strokeWidth="1.5" />
      <rect x="38" y="28" width="38" height="7" rx="3.5" fill="#818CF8" />
      <rect x="38" y="41" width="42" height="5" rx="2.5" fill="#C7D2FE" />
      <rect x="38" y="51" width="32" height="5" rx="2.5" fill="#C7D2FE" />
      <circle cx="84" cy="68" r="18" fill="#4F46E5" />
      <path d="M84 75V61m-5 5 5-5 5 5" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function EmptyDashboardIllustration() {
  return (
    <svg
      viewBox="0 0 160 112"
      width="160"
      height="112"
      role="img"
      aria-label="Empty saved items illustration"
      className="h-24 w-auto"
    >
      <rect x="22" y="18" width="116" height="76" rx="14" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="4 4" />
      <rect x="38" y="34" width="54" height="8" rx="4" fill="#CBD5E1" />
      <rect x="38" y="49" width="84" height="6" rx="3" fill="#E2E8F0" />
      <rect x="38" y="61" width="66" height="6" rx="3" fill="#E2E8F0" />
      <circle cx="122" cy="76" r="16" fill="#0D9488" />
      <path d="M122 70v12m-6-6h12" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
