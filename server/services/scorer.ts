import type { ResumeSections, ScoreResponse } from '../../src/types/resume.ts';
import { matchKeywords } from './keywords.ts';
import { runRuleChecks, type RuleAnalysisResult } from './rules.ts';

export interface FullDeterministicResult extends ScoreResponse {
  rules: RuleAnalysisResult;
}

export function computeResumeScore(
  sections: ResumeSections,
  jobDescription?: string
): FullDeterministicResult {
  const rules = runRuleChecks(sections);
  const keywords = matchKeywords(sections, jobDescription);
  const totalJdSkills = keywords.matched.length + keywords.missing.length;

  const totalBullets = rules.bullets.length;
  const metricCount = rules.bullets.filter((b) => b.hasMetric).length;
  const verbCount = rules.bullets.filter((b) => b.hasStrongVerb).length;
  const clarityProblemBullets = rules.bullets.filter((b) => b.hasClarityProblem).length;

  const impact = totalBullets > 0 ? Math.round(20 * (metricCount / totalBullets)) : 0;
  const verbs = totalBullets > 0 ? Math.round(20 * (verbCount / totalBullets)) : 0;

  // 3 points each for contact, summary, education, skills, projects (max 15)
  const presentSectionCount = 5 - rules.missingSections.length;
  const sectionsScore = Math.max(0, Math.min(15, presentSectionCount * 3));

  // Start at 10 and subtract 2 per bullet with a clarity problem, min 0
  const clarity = Math.max(0, 10 - clarityProblemBullets * 2);

  // Format: 2 email + 2 phone + 3 consistent dates + 3 <= 600 words
  const format =
    (rules.missingEmail ? 0 : 2) +
    (rules.missingPhone ? 0 : 2) +
    (rules.consistentDates ? 3 : 0) +
    (rules.wordCount > 0 && rules.wordCount <= 600 ? 3 : 0);

  const nonKeywordSum = impact + verbs + sectionsScore + clarity + format;

  let keywordPoints: number | null = null;
  let totalScore: number;

  if (totalJdSkills > 0) {
    keywordPoints = Math.round(25 * (keywords.matched.length / totalJdSkills));
    totalScore = Math.min(100, keywordPoints + nonKeywordSum);
  } else {
    keywordPoints = null;
    totalScore = Math.min(100, Math.round((nonKeywordSum * 100) / 75));
  }

  return {
    score: totalScore,
    breakdown: {
      keywords: keywordPoints,
      impact,
      verbs,
      sections: sectionsScore,
      clarity,
      format,
    },
    keywords,
    issues: rules.issues,
    rules,
  };
}
