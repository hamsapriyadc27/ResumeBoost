import mammoth from 'mammoth';
import { getDocumentProxy } from 'unpdf';
import type { ResumeEntry, ResumeSections } from '../../src/types/resume.ts';

export const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB

type SectionBucket =
  | 'header'
  | 'summary'
  | 'education'
  | 'skills'
  | 'experience'
  | 'projects'
  | 'other';

const NORMALIZED_HEADINGS: { key: SectionBucket; names: string[] }[] = [
  {
    key: 'summary',
    names: ['summary', 'professionalsummary', 'profile', 'professionalprofile', 'objective', 'about', 'aboutme'],
  },
  {
    key: 'education',
    names: ['education', 'academicbackground', 'academics', 'qualifications'],
  },
  {
    key: 'skills',
    names: ['skills', 'technicalskills', 'corecompetencies', 'technologies', 'tools', 'tools&technologies', 'skills&tools'],
  },
  {
    key: 'experience',
    names: ['experience', 'workexperience', 'professionalexperience', 'internshipexperience', 'employment', 'employmenthistory', 'internships'],
  },
  {
    key: 'projects',
    names: ['projects', 'academicprojects', 'personalprojects', 'keyprojects', 'selectedprojects'],
  },
  {
    key: 'other',
    names: [
      'certifications',
      'certificates',
      'achievements',
      'achievements&participation',
      'awards',
      'honors',
      'publications',
      'extracurriculars',
      'activities',
      'languages',
      'interests',
      'volunteer',
      'volunteering',
    ],
  },
];

function normalizePdfGlyphs(text: string): string {
  return text
    .replace(/\uE081/g, '(')
    .replace(/\uE082/g, ')')
    .replace(/\uE089/g, '–')
    .replace(/\uE08A/g, '-')
    .replace(/[\uE000-\uF8FF]/g, ' ')
    .replace(/\u00A0/g, ' ');
}

function detectSectionHeading(line: string): SectionBucket | null {
  const cleaned = line
    .trim()
    .replace(/^#+\s*/, '')
    .replace(/[:\-—|]+$/, '')
    .trim();
  if (!cleaned || cleaned.length > 60) return null;

  // Collapse internal spaces so tracked-out headings like "P R O J E C T S" or "E D U C AT I O N" match
  const compact = cleaned.toLowerCase().replace(/\s+/g, '');

  for (const { key, names } of NORMALIZED_HEADINGS) {
    if (names.includes(compact)) {
      return key;
    }
  }
  return null;
}

function isBulletLine(line: string): boolean {
  return /^\s*(?:[-•*◦▪\u2022\u2023\u25E6]|\d+[.)])\s+/.test(line);
}

function stripBulletPrefix(line: string): string {
  return line.replace(/^\s*(?:[-•*◦▪\u2022\u2023\u25E6]|\d+[.)])\s+/, '').trim();
}

function looksLikeSentenceContinuation(prevLine: string, nextLine: string): boolean {
  const prev = prevLine.trim();
  const next = nextLine.trim();
  if (!prev || !next) return false;
  if (isBulletLine(next)) return false;
  if (detectSectionHeading(next)) return false;
  // Previous line ended mid-sentence (no terminal period, or ends with colon/comma/conjunction)
  if (!/[.!?]$/.test(prev) && (/:$/.test(prev) || /^[a-z]/.test(next) || /^(?:github\.com|https?:\/\/)/i.test(next))) {
    return true;
  }
  if (/[,;]$/.test(prev) || /\b(?:or|and|with|using|via|for|to|of|in|on|the|a|an)$/i.test(prev)) {
    return true;
  }
  return false;
}

function parseEntries(lines: string[]): ResumeEntry[] {
  const entries: ResumeEntry[] = [];
  let current: ResumeEntry | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (isBulletLine(line)) {
      const bulletText = stripBulletPrefix(line);
      if (!bulletText) continue;
      if (!current) {
        current = { title: 'Role / Project', bullets: [] };
        entries.push(current);
      }
      current.bullets.push(bulletText);
    } else if (
      current &&
      current.bullets.length > 0 &&
      looksLikeSentenceContinuation(current.bullets[current.bullets.length - 1], line)
    ) {
      // Append wrapped continuation line onto the previous bullet
      const lastIdx = current.bullets.length - 1;
      current.bullets[lastIdx] = `${current.bullets[lastIdx]} ${line}`.trim();
    } else if (
      !current ||
      current.bullets.length > 0 ||
      /\b(?:19|20)\d{2}\b|\bPresent\b|\||—|–|·| - /i.test(line)
    ) {
      current = { title: line, bullets: [] };
      entries.push(current);
    } else {
      current.title = `${current.title} · ${line}`;
    }
  }

  return entries;
}

const SKILL_CATEGORY_PREFIXES = [
  'languages',
  'programming languages',
  'web development',
  'frontend',
  'backend',
  'data & ai',
  'data and ai',
  'ai & ml',
  'databases & backend',
  'databases',
  'core concepts',
  'concepts',
  'tools',
  'tools & platforms',
  'frameworks',
  'frameworks & libraries',
  'libraries',
  'cloud & devops',
  'devops',
  'software',
];

function stripSkillCategoryPrefix(line: string): string {
  const withoutBullet = stripBulletPrefix(line);
  // First handle explicit "Category: skill1, skill2"
  const colonStripped = withoutBullet.replace(/^[A-Za-z0-9\s&/]+:\s*/, '');
  if (colonStripped !== withoutBullet) return colonStripped;

  // Also handle PDF tables/rows without colons, e.g. "Languages C, Python, JavaScript"
  const lower = withoutBullet.toLowerCase();
  for (const prefix of SKILL_CATEGORY_PREFIXES) {
    if (lower.startsWith(prefix + ' ')) {
      return withoutBullet.slice(prefix.length).trim();
    }
  }
  return withoutBullet;
}

export function parseResumeText(rawText: string): ResumeSections {
  const normalized = normalizePdfGlyphs(rawText).replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');

  const emailMatch = normalized.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = normalized.match(
    /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}/
  );
  const linkMatches =
    normalized.match(/(?:https?:\/\/[^\s,|]+|(?:github\.com|linkedin\.com)\/[^\s,|]+)/gi) ?? [];

  const uniqueLinks = Array.from(new Set(linkMatches.map((l) => l.replace(/[.,;)]+$/, ''))));

  const buckets: Record<SectionBucket, string[]> = {
    header: [],
    summary: [],
    education: [],
    skills: [],
    experience: [],
    projects: [],
    other: [],
  };

  let activeSection: SectionBucket = 'header';

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const detected = detectSectionHeading(line);
    if (detected) {
      activeSection = detected;
      continue;
    }

    buckets[activeSection].push(line);
  }

  // Extract name from first non-contact line in header
  let name = '';
  for (const hLine of buckets.header) {
    let cleaned = hLine;
    if (emailMatch) cleaned = cleaned.replace(emailMatch[0], '');
    if (phoneMatch) cleaned = cleaned.replace(phoneMatch[0], '');
    for (const lnk of uniqueLinks) {
      cleaned = cleaned.replace(lnk, '');
    }
    cleaned = cleaned.replace(/[|•·,/]+/g, ' ').trim();
    if (cleaned.length >= 2 && cleaned.length <= 60 && !/\d{4}/.test(cleaned)) {
      name = cleaned;
      break;
    }
  }

  const summary = buckets.summary.join(' ').trim();

  const education = buckets.education.map((l) => stripBulletPrefix(l)).filter(Boolean);

  const skills = buckets.skills
    .flatMap((line) => stripSkillCategoryPrefix(line).split(/[,|•·]+/))
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.length < 48);

  const experience = parseEntries(buckets.experience);
  const projects = parseEntries(buckets.projects);

  return {
    contact: {
      name,
      email: emailMatch ? emailMatch[0] : '',
      phone: phoneMatch ? phoneMatch[0].trim() : '',
      links: uniqueLinks,
    },
    summary,
    education,
    skills: Array.from(new Set(skills)),
    experience,
    projects,
  };
}

interface PdfTextItem {
  str: string;
  transform: number[];
  width?: number;
}

/**
 * Reconstructs clean reading-order lines from PDF text items using (x, y) geometry,
 * preserving line breaks, indentation bullets, and reading order.
 */
async function extractStructuredPdfText(buffer: Buffer): Promise<string> {
  const doc = await getDocumentProxy(new Uint8Array(buffer));
  const pageLines: string[] = [];

  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    const rawItems = (tc.items as PdfTextItem[]).filter(
      (item) => typeof item.str === 'string' && item.str.trim().length > 0
    );

    if (rawItems.length === 0) continue;

    // Group items by Y coordinate within 3pt tolerance
    const rows: { y: number; items: { x: number; text: string; width: number }[] }[] = [];
    for (const item of rawItems) {
      const x = item.transform?.[4] ?? 0;
      const y = item.transform?.[5] ?? 0;
      const cleanStr = normalizePdfGlyphs(item.str);
      if (!cleanStr.trim()) continue;

      let row = rows.find((r) => Math.abs(r.y - y) <= 3);
      if (!row) {
        row = { y, items: [] };
        rows.push(row);
      }
      row.items.push({ x, text: cleanStr, width: item.width ?? 0 });
    }

    // Sort top-to-bottom (higher PDF y first), then left-to-right
    rows.sort((a, b) => b.y - a.y);

    // Determine page left margin (most common minimum x across rows)
    const minXs = rows
      .map((r) => {
        r.items.sort((a, b) => a.x - b.x);
        return Math.round(r.items[0].x);
      })
      .sort((a, b) => a - b);
    const baseLeftX = minXs.length > 0 ? minXs[0] : 0;

    let currentSection: SectionBucket = 'header';
    let lastBuiltLine = '';

    for (const row of rows) {
      row.items.sort((a, b) => a.x - b.x);
      let lineText = '';
      let prevEndX = -1;

      for (const seg of row.items) {
        const piece = seg.text.trim();
        if (!piece) continue;
        if (prevEndX >= 0 && seg.x - prevEndX > 1.5) {
          lineText += ' ';
        } else if (lineText.length > 0 && !lineText.endsWith(' ') && !/^[,.)\]:;]/.test(piece) && !/[(\[]$/.test(lineText)) {
          lineText += ' ';
        }
        lineText += piece;
        prevEndX = seg.x + seg.width;
      }

      lineText = lineText.replace(/\s{2,}/g, ' ').trim();
      if (!lineText) continue;

      const heading = detectSectionHeading(lineText);
      if (heading) {
        currentSection = heading;
        pageLines.push(lineText);
        lastBuiltLine = '';
        continue;
      }

      const rowStartX = row.items[0].x;
      const isIndented = rowStartX >= baseLeftX + 6;

      // Inside Experience or Projects, indented lines that are not wrapped continuations are bullets
      if (
        (currentSection === 'experience' || currentSection === 'projects') &&
        isIndented &&
        !isBulletLine(lineText)
      ) {
        if (lastBuiltLine && looksLikeSentenceContinuation(lastBuiltLine, lineText)) {
          // Append continuation directly to the previous line
          pageLines[pageLines.length - 1] = `${pageLines[pageLines.length - 1]} ${lineText}`.trim();
          lastBuiltLine = pageLines[pageLines.length - 1];
          continue;
        }
        const bulleted = `- ${lineText}`;
        pageLines.push(bulleted);
        lastBuiltLine = bulleted;
        continue;
      }

      pageLines.push(lineText);
      lastBuiltLine = lineText;
    }
  }

  return pageLines.join('\n').trim();
}

export async function extractTextFromUpload(
  buffer: Buffer,
  originalname: string,
  mimetype: string
): Promise<string> {
  if (!buffer || buffer.length === 0) {
    throw new Error('The uploaded file is empty.');
  }
  if (buffer.length > MAX_FILE_BYTES) {
    throw new Error('File exceeds the 2 MB size limit.');
  }

  const ext = originalname.toLowerCase().split('.').pop() ?? '';
  const isPdf = ext === 'pdf' || mimetype === 'application/pdf';
  const isDocx =
    ext === 'docx' ||
    mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  if (!isPdf && !isDocx) {
    throw new Error('Unsupported file type. Please upload a PDF or DOCX file (up to 2 MB).');
  }

  if (isPdf) {
    const text = await extractStructuredPdfText(buffer);
    if (!text) {
      throw new Error(
        'Could not extract selectable text from this PDF. It may be a scanned image; please paste your resume text instead.'
      );
    }
    return text;
  }

  const docxResult = await mammoth.extractRawText({ buffer });
  const text = (docxResult.value ?? '').trim();
  if (!text) {
    throw new Error('This DOCX file contains no readable text.');
  }
  return text;
}
