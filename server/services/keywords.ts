import fs from 'node:fs';
import path from 'node:path';
import type { KeywordMatchResult, ResumeSections } from '../../src/types/resume.ts';

type SkillsDictionary = Record<string, string[]>;

let cachedSkills: SkillsDictionary | null = null;

export function loadSkillsDictionary(): SkillsDictionary {
  if (cachedSkills) return cachedSkills;
  const filePath = path.resolve(process.cwd(), 'server', 'data', 'skills.json');
  const raw = fs.readFileSync(filePath, 'utf-8');
  cachedSkills = JSON.parse(raw) as SkillsDictionary;
  return cachedSkills;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function hasAliasMatch(haystackLower: string, alias: string): boolean {
  const cleanAlias = alias.toLowerCase().trim();
  if (!cleanAlias) return false;
  const escaped = escapeRegex(cleanAlias);
  // Word/symbol boundaries that safely match C++, C#, Node.js, CI/CD, UI/UX, etc.
  const pattern = new RegExp(`(^|[^a-z0-9_+#/])${escaped}($|[^a-z0-9_+#/])`, 'i');
  return pattern.test(haystackLower);
}

export function extractSkillsFromText(text: string): string[] {
  if (!text || !text.trim()) return [];
  const dict = loadSkillsDictionary();
  const lower = text.toLowerCase();
  const found: string[] = [];

  for (const [canonical, aliases] of Object.entries(dict)) {
    const allTerms = [canonical, ...aliases];
    const matched = allTerms.some((term) => hasAliasMatch(lower, term));
    if (matched) {
      found.push(canonical);
    }
  }
  return found;
}

export function resumeToSearchableText(sections: ResumeSections): string {
  const parts: string[] = [
    sections.summary || '',
    ...(sections.education || []),
    ...(sections.skills || []),
    ...(sections.experience || []).flatMap((e) => [e.title, ...e.bullets]),
    ...(sections.projects || []).flatMap((p) => [p.title, ...p.bullets]),
  ];
  return parts.join('\n');
}

export function matchKeywords(
  sections: ResumeSections,
  jobDescription?: string
): KeywordMatchResult {
  const jdText = (jobDescription ?? '').trim();
  if (!jdText) {
    return { matched: [], missing: [] };
  }

  const jdSkills = extractSkillsFromText(jdText);
  if (jdSkills.length === 0) {
    return { matched: [], missing: [] };
  }

  const resumeText = resumeToSearchableText(sections).toLowerCase();
  const dict = loadSkillsDictionary();

  const matched: string[] = [];
  const missing: string[] = [];

  for (const canonical of jdSkills) {
    const aliases = dict[canonical] ?? [];
    const allTerms = [canonical, ...aliases];
    const inResume = allTerms.some((term) => hasAliasMatch(resumeText, term));
    if (inResume) {
      matched.push(canonical);
    } else {
      missing.push(canonical);
    }
  }

  return { matched, missing };
}
