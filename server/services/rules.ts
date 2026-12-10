import type { IssueCode, ResumeIssue, ResumeSections } from '../../src/types/resume.ts';

export const STRONG_ACTION_VERBS = new Set([
  'accelerated', 'achieved', 'adapted', 'administered', 'advanced', 'advised',
  'aligned', 'analyzed', 'architected', 'assessed', 'audited', 'authored',
  'automated', 'balanced', 'boosted', 'built', 'calculated', 'championed',
  'charted', 'clarified', 'classified', 'coached', 'coded', 'collaborated',
  'compiled', 'completed', 'composed', 'computed', 'conceived', 'conducted',
  'configured', 'consolidated', 'constructed', 'consulted', 'controlled',
  'converted', 'coordinated', 'created', 'cultivated', 'customized', 'cut',
  'debugged', 'decreased', 'defined', 'delegated', 'delivered', 'demonstrated',
  'deployed', 'designed', 'detected', 'determined', 'developed', 'devised',
  'diagnosed', 'directed', 'discovered', 'documented', 'doubled', 'drafted',
  'drove', 'earned', 'edited', 'educated', 'eliminated', 'enabled', 'enforced',
  'engineered', 'enhanced', 'ensured', 'established', 'estimated', 'evaluated',
  'examined', 'executed', 'expanded', 'expedited', 'experimented', 'explained',
  'explored', 'extracted', 'fabricated', 'facilitated', 'finalized', 'forecasted',
  'formalized', 'formulated', 'founded', 'framed', 'generated', 'governed',
  'grouped', 'guided', 'halved', 'headed', 'highlighted', 'hosted', 'identified',
  'illustrated', 'implemented', 'improved', 'increased', 'indexed', 'influenced',
  'initiated', 'innovated', 'inspected', 'installed', 'instituted', 'instructed',
  'integrated', 'interpreted', 'interviewed', 'introduced', 'invented',
  'investigated', 'launched', 'led', 'leveraged', 'localized', 'logged',
  'lowered', 'maintained', 'managed', 'mapped', 'marketed', 'maximized',
  'measured', 'mediated', 'mentored', 'migrated', 'minimized', 'modeled',
  'modernized', 'modified', 'monitored', 'motivated', 'navigated', 'negotiated',
  'normalized', 'observed', 'obtained', 'operated', 'optimized', 'orchestrated',
  'organized', 'originated', 'outperformed', 'overcame', 'overhauled',
  'oversaw', 'packaged', 'partnered', 'patented', 'performed', 'persuaded',
  'piloted', 'pioneered', 'planned', 'polished', 'predicted', 'prepared',
  'presented', 'prevented', 'prioritized', 'processed', 'produced', 'profiled',
  'programmed', 'projected', 'promoted', 'proposed', 'protected', 'prototyped',
  'proved', 'provided', 'published', 'purchased', 'qualified', 'quantified',
  'queried', 'raised', 'ranked', 'rated', 'rebuilt', 'reconciled', 'recorded',
  'recovered', 'recruited', 'redesigned', 'reduced', 'reengineered', 'refactored',
  'refined', 'reformed', 'regulated', 'reinforced', 'remediated', 'remodeled',
  'reorganized', 'repaired', 'replaced', 'reported', 'represented', 'researched',
  'resolved', 'responded', 'restored', 'restructured', 'retained', 'retrieved',
  'revamped', 'reviewed', 'revised', 'revitalized', 'routed', 'saved', 'scaled',
  'scheduled', 'screened', 'scripted', 'secured', 'segmented', 'selected',
  'separated', 'served', 'shaped', 'shared', 'shipped', 'shortened', 'showcased',
  'simplified', 'simulated', 'solved', 'sorted', 'spearheaded', 'specified',
  'stabilized', 'staffed', 'standardized', 'started', 'steered', 'stimulated',
  'streamlined', 'strengthened', 'structured', 'studied', 'submitted',
  'succeeded', 'summarized', 'supervised', 'supplied', 'supported', 'surpassed',
  'surveyed', 'synthesized', 'systematized', 'targeted', 'taught', 'tested',
  'tracked', 'trained', 'transcribed', 'transferred', 'transformed', 'translated',
  'trimmed', 'tripled', 'troubleshot', 'tuned', 'uncovered', 'unified',
  'upgraded', 'validated', 'verified', 'visualized', 'won', 'wrote',
]);

const WEAK_START_PHRASES = [
  'worked on',
  'helped with',
  'helped',
  'assisted with',
  'assisted',
  'responsible for',
  'tasked with',
  'participated in',
  'involved in',
  'was involved in',
  'duties included',
  'handled',
  'did',
  'made',
  'tried to',
  'got',
];

const FIRST_PERSON_REGEX = /\b(i|me|my|mine|myself|we|our|ours|ourselves|us)\b/i;

const FILLER_REGEX =
  /\b(various|etc\.?|successfully|effectively|basically|actually|very|really|synergy|passionate|hardworking|detail-oriented|team player|a lot of|duties included|responsible for)\b/i;

export interface FlaggedBullet {
  id: string;
  section: 'experience' | 'projects';
  entryIndex: number;
  bulletIndex: number;
  entryTitle: string;
  original: string;
  issues: IssueCode[];
  wordCount: number;
  hasMetric: boolean;
  hasStrongVerb: boolean;
  hasClarityProblem: boolean;
}

export interface RuleAnalysisResult {
  bullets: FlaggedBullet[];
  issues: ResumeIssue[];
  missingSections: string[];
  missingEmail: boolean;
  missingPhone: boolean;
  consistentDates: boolean;
  wordCount: number;
}

export function bulletHasMetric(text: string): boolean {
  // Remove 4-digit years (1900-2099) so "in 2025" does not count as a measurable metric
  const withoutYears = text
    .replace(/\b(19|20)\d{2}\b/g, ' ')
    // Also remove month-year patterns
    .replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\s+\d{2,4}\b/gi, ' ');

  // Match measurable numbers: percentages, multipliers, currency, counts, durations, latencies
  return /(?:[$€£¥]?\d+(?:[.,]\d+)?(?:\s*[%+xXkKmMbB]|\s*(?:ms|s|sec|secs|seconds|min|mins|minutes|hr|hrs|hours|days|weeks|months|users|students|customers|rows|records|endpoints|bugs|tests|routes|items|requests|queries|views|downloads|members|teams|sections|clients|hours))?)/i.test(
    withoutYears
  );
}

export function bulletStartsWithStrongVerb(text: string): boolean {
  const clean = text
    .trim()
    .replace(/^[-•*◦▪\u2022]+\s*/, '')
    .toLowerCase();
  if (!clean) return false;

  for (const phrase of WEAK_START_PHRASES) {
    if (clean.startsWith(phrase + ' ') || clean === phrase) {
      return false;
    }
  }

  const firstWord = clean.split(/\s+/)[0]?.replace(/[^a-z-]/g, '') ?? '';
  return STRONG_ACTION_VERBS.has(firstWord);
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function checkDateConsistency(sections: ResumeSections): boolean {
  const allText = [
    ...(sections.education || []),
    ...(sections.experience || []).flatMap((e) => [e.title, ...e.bullets]),
    ...(sections.projects || []).flatMap((p) => [p.title, ...p.bullets]),
  ].join('\n');

  const monthWordYears = allText.match(
    /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}\b/gi
  ) ?? [];
  const numericSlashDates = allText.match(/\b\d{1,2}\/\d{2,4}\b/g) ?? [];
  const isoDates = allText.match(/\b\d{4}-\d{2}\b/g) ?? [];
  const yearOnlyRanges = allText.match(/\b(?:19|20)\d{2}\s*[-–—]\s*(?:(?:19|20)\d{2}|Present|Current)\b/gi) ?? [];

  const stylesUsed = [
    monthWordYears.length > 0,
    numericSlashDates.length > 0,
    isoDates.length > 0,
  ].filter(Boolean).length;

  const totalDateSignals =
    monthWordYears.length + numericSlashDates.length + isoDates.length + yearOnlyRanges.length;

  if (totalDateSignals === 0) return false;
  if (stylesUsed > 1) return false;
  return true;
}

export function runRuleChecks(sections: ResumeSections): RuleAnalysisResult {
  const bullets: FlaggedBullet[] = [];
  const issues: ResumeIssue[] = [];
  let bulletCounter = 0;

  const inspectGroup = (
    sectionName: 'experience' | 'projects',
    entries: { title: string; bullets: string[] }[]
  ) => {
    entries.forEach((entry, entryIndex) => {
      (entry.bullets || []).forEach((rawBullet, bulletIndex) => {
        const text = rawBullet.trim();
        if (!text) return;

        bulletCounter += 1;
        const id = `b${bulletCounter}`;
        const bulletIssues: IssueCode[] = [];
        const wordCount = countWords(text);
        const hasStrongVerb = bulletStartsWithStrongVerb(text);
        const hasMetric = bulletHasMetric(text);
        const hasFirstPerson = FIRST_PERSON_REGEX.test(text);
        const hasFiller = FILLER_REGEX.test(text);
        const tooLong = wordCount > 30;

        if (!hasStrongVerb) bulletIssues.push('weak_verb');
        if (!hasMetric) bulletIssues.push('no_metric');
        if (tooLong) bulletIssues.push('too_long');
        if (hasFirstPerson) bulletIssues.push('first_person');
        if (hasFiller) bulletIssues.push('filler');

        const hasClarityProblem = tooLong || hasFirstPerson || hasFiller;

        bullets.push({
          id,
          section: sectionName,
          entryIndex,
          bulletIndex,
          entryTitle: entry.title || (sectionName === 'experience' ? 'Experience' : 'Project'),
          original: text,
          issues: bulletIssues,
          wordCount,
          hasMetric,
          hasStrongVerb,
          hasClarityProblem,
        });

        for (const code of bulletIssues) {
          const messageMap: Record<IssueCode, string> = {
            weak_verb: 'Bullet does not start with a strong action verb.',
            no_metric: 'Bullet lacks a measurable number, count, or outcome.',
            too_long: `Bullet is ${wordCount} words (keep under 30 words).`,
            first_person: 'Remove first-person pronouns (I, my, we, our).',
            filler: 'Remove vague filler words (various, etc., basically).',
            missing_section: 'Required section is missing.',
            missing_contact: 'Contact information is incomplete.',
          };
          issues.push({
            code,
            message: messageMap[code],
            section: sectionName,
            bullet: text,
          });
        }
      });
    });
  };

  inspectGroup('experience', sections.experience || []);
  inspectGroup('projects', sections.projects || []);

  // Section completeness checks (Experience is optional for students)
  const missingSections: string[] = [];
  const hasContact =
    Boolean(sections.contact?.name?.trim()) ||
    Boolean(sections.contact?.email?.trim()) ||
    Boolean(sections.contact?.phone?.trim());

  if (!hasContact) {
    missingSections.push('contact');
    issues.push({ code: 'missing_section', message: 'Contact section is empty.', section: 'contact' });
  }
  if (!sections.summary?.trim()) {
    missingSections.push('summary');
    issues.push({ code: 'missing_section', message: 'Summary section is missing.', section: 'summary' });
  }
  if (!sections.education || sections.education.filter((e) => e.trim()).length === 0) {
    missingSections.push('education');
    issues.push({ code: 'missing_section', message: 'Education section is missing.', section: 'education' });
  }
  if (!sections.skills || sections.skills.filter((s) => s.trim()).length === 0) {
    missingSections.push('skills');
    issues.push({ code: 'missing_section', message: 'Skills section is missing.', section: 'skills' });
  }
  if (
    !sections.projects ||
    sections.projects.filter((p) => p.title.trim() || p.bullets.some((b) => b.trim())).length === 0
  ) {
    missingSections.push('projects');
    issues.push({ code: 'missing_section', message: 'Projects section is missing.', section: 'projects' });
  }

  const email = sections.contact?.email?.trim() ?? '';
  const phone = sections.contact?.phone?.trim() ?? '';
  const missingEmail = !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const missingPhone = phone.replace(/\D/g, '').length < 7;

  if (missingEmail) {
    issues.push({ code: 'missing_contact', message: 'Valid email address is missing.', section: 'contact' });
  }
  if (missingPhone) {
    issues.push({ code: 'missing_contact', message: 'Phone number is missing.', section: 'contact' });
  }

  const fullText = [
    sections.contact?.name,
    sections.contact?.email,
    sections.contact?.phone,
    ...(sections.contact?.links || []),
    sections.summary,
    ...(sections.education || []),
    ...(sections.skills || []),
    ...(sections.experience || []).flatMap((e) => [e.title, ...e.bullets]),
    ...(sections.projects || []).flatMap((p) => [p.title, ...p.bullets]),
  ]
    .filter(Boolean)
    .join(' ');

  return {
    bullets,
    issues,
    missingSections,
    missingEmail,
    missingPhone,
    consistentDates: checkDateConsistency(sections),
    wordCount: countWords(fullText),
  };
}
