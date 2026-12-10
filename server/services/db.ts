import crypto from 'node:crypto';
import type { CoordinatorStats } from '../../src/types/resume.ts';

interface AnalysisRecord {
  created_at: string;
  target_role: string;
  score: number;
  issue_codes: string[];
}

const MAX_IN_MEMORY_RECORDS = 5000;
const analysisRecords: AnalysisRecord[] = [];
let claimedPasscodeHash: string | null = null;

/**
 * Safe no-op initializer kept for startup compatibility.
 * Uses in-memory storage instead of local SQLite so serverless/read-only filesystems (e.g. Vercel) never crash.
 */
export function getDb(): null {
  return null;
}

/**
 * Records ONLY anonymous aggregate metadata: target_role, score, and issue_codes.
 * Never stores any resume text, contact info, or bullets.
 */
export function recordAnalysis(targetRole: string, score: number, issueCodes: string[]): void {
  if (analysisRecords.length >= MAX_IN_MEMORY_RECORDS) {
    analysisRecords.shift();
  }
  analysisRecords.push({
    created_at: new Date().toISOString(),
    target_role: targetRole || 'General',
    score,
    issue_codes: issueCodes.filter((code) => typeof code === 'string' && code.length > 0),
  });
}

export function getCoordinatorStats(): CoordinatorStats {
  const count = analysisRecords.length;
  const totalScore = analysisRecords.reduce((sum, row) => sum + row.score, 0);
  const average_score = count > 0 ? Math.round((totalScore / count) * 10) / 10 : 0;

  const issueCounts = new Map<string, number>();
  for (const row of analysisRecords) {
    for (const code of row.issue_codes) {
      issueCounts.set(code, (issueCounts.get(code) ?? 0) + 1);
    }
  }

  const top_issues = Array.from(issueCounts.entries())
    .map(([code, cnt]) => ({ code, count: cnt }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return {
    count,
    average_score,
    top_issues,
  };
}

function hashPasscode(passcode: string, salt?: string): string {
  const usedSalt = salt ?? crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, usedSalt, 32).toString('hex');
  return `${usedSalt}:${derived}`;
}

function verifyHash(passcode: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const candidateHex = crypto.scryptSync(passcode, salt, 32).toString('hex');
  const a = Buffer.from(candidateHex, 'hex');
  const b = Buffer.from(expectedHex, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function isPasscodeConfigured(): boolean {
  if (process.env.COORDINATOR_PASSCODE && process.env.COORDINATOR_PASSCODE.trim().length > 0) {
    return true;
  }
  return Boolean(claimedPasscodeHash);
}

export function claimInitialPasscode(passcode: string): { ok: boolean; error?: string } {
  const clean = passcode.trim();
  if (clean.length < 4) {
    return { ok: false, error: 'Passcode must be at least 4 characters.' };
  }
  if (isPasscodeConfigured()) {
    return { ok: false, error: 'Coordinator passcode is already configured.' };
  }
  claimedPasscodeHash = hashPasscode(clean);
  return { ok: true };
}

export function verifyCoordinatorPasscode(candidate: string): boolean {
  const clean = (candidate ?? '').trim();
  if (!clean) return false;

  const envPass = process.env.COORDINATOR_PASSCODE?.trim();
  if (envPass) {
    const a = Buffer.from(clean);
    const b = Buffer.from(envPass);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  if (!claimedPasscodeHash) return false;
  return verifyHash(clean, claimedPasscodeHash);
}
