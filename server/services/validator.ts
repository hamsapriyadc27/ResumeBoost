import { extractSkillsFromText } from './keywords.ts';

/**
 * Strips any bracketed placeholders like [X%], [number], [technology]
 * before checking for invented numbers or skills.
 */
function stripPlaceholders(text: string): string {
  return text.replace(/\[[^\]]+\]/g, ' ');
}

function extractNumbers(text: string): string[] {
  const withoutPlaceholders = stripPlaceholders(text);
  // Normalize commas in numbers like 1,200 -> 1200
  const normalized = withoutPlaceholders.replace(/(\d),(\d)/g, '$1$2');
  const matches = normalized.match(/\d+(?:\.\d+)?/g) ?? [];
  return matches;
}

export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

/**
 * Enforces the PRD "No Invention Rule":
 * Rejects any AI rewrite that introduces numbers or technical skills
 * not already present in the original bullet.
 */
export function validateRewriteNoInvention(original: string, rewrite: string): ValidationResult {
  const cleanRewrite = rewrite.trim();
  if (!cleanRewrite) {
    return { valid: false, reason: 'Rewrite is empty.' };
  }

  // 1. Check numbers: every numeric literal in rewrite must appear in original
  const originalNumbers = new Set(extractNumbers(original));
  const rewriteNumbers = extractNumbers(cleanRewrite);
  for (const num of rewriteNumbers) {
    if (!originalNumbers.has(num)) {
      return {
        valid: false,
        reason: `Invented number "${num}" not found in original bullet.`,
      };
    }
  }

  // 2. Check skills: every canonical skill in rewrite must appear in original
  const originalSkills = new Set(extractSkillsFromText(original));
  const rewriteSkills = extractSkillsFromText(stripPlaceholders(cleanRewrite));
  for (const skill of rewriteSkills) {
    if (!originalSkills.has(skill)) {
      return {
        valid: false,
        reason: `Invented skill "${skill}" not found in original bullet.`,
      };
    }
  }

  return { valid: true };
}
