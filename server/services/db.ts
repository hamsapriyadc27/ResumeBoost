import { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { CoordinatorStats } from '../../src/types/resume.ts';

const DB_DIR = path.resolve(process.cwd(), 'server', 'data');
const DB_PATH = path.join(DB_DIR, 'analytics.db');

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  const db = new DatabaseSync(DB_PATH);
  db.exec(`
    CREATE TABLE IF NOT EXISTS analysis (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      target_role TEXT NOT NULL,
      score INTEGER NOT NULL,
      issue_codes TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  dbInstance = db;
  return db;
}

/**
 * Records ONLY anonymous aggregate metadata: target_role, score, and issue_codes.
 * Never stores any resume text, contact info, or bullets.
 */
export function recordAnalysis(targetRole: string, score: number, issueCodes: string[]): void {
  const db = getDb();
  const stmt = db.prepare(
    'INSERT INTO analysis (created_at, target_role, score, issue_codes) VALUES (?, ?, ?, ?)'
  );
  stmt.run(new Date().toISOString(), targetRole || 'General', score, JSON.stringify(issueCodes));
}

export function getCoordinatorStats(): CoordinatorStats {
  const db = getDb();
  const summaryRow = db
    .prepare('SELECT COUNT(*) as cnt, COALESCE(AVG(score), 0) as avg_score FROM analysis')
    .get() as { cnt: number; avg_score: number };

  const rows = db.prepare('SELECT issue_codes FROM analysis').all() as { issue_codes: string }[];
  const issueCounts = new Map<string, number>();

  for (const row of rows) {
    try {
      const parsed = JSON.parse(row.issue_codes) as unknown;
      if (Array.isArray(parsed)) {
        for (const code of parsed) {
          if (typeof code === 'string' && code.length > 0) {
            issueCounts.set(code, (issueCounts.get(code) ?? 0) + 1);
          }
        }
      }
    } catch {
      // Ignore malformed historical rows
    }
  }

  const top_issues = Array.from(issueCounts.entries())
    .map(([code, count]) => ({ code, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return {
    count: Number(summaryRow?.cnt ?? 0),
    average_score: Math.round(Number(summaryRow?.avg_score ?? 0) * 10) / 10,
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
  const db = getDb();
  const row = db
    .prepare("SELECT value FROM app_settings WHERE key = 'coordinator_passcode_hash'")
    .get() as { value: string } | undefined;
  return Boolean(row?.value);
}

export function claimInitialPasscode(passcode: string): { ok: boolean; error?: string } {
  const clean = passcode.trim();
  if (clean.length < 4) {
    return { ok: false, error: 'Passcode must be at least 4 characters.' };
  }
  if (isPasscodeConfigured()) {
    return { ok: false, error: 'Coordinator passcode is already configured.' };
  }
  const db = getDb();
  const hash = hashPasscode(clean);
  const res = db
    .prepare("INSERT OR IGNORE INTO app_settings (key, value) VALUES ('coordinator_passcode_hash', ?)")
    .run(hash);
  if (res.changes === 0) {
    return { ok: false, error: 'Coordinator passcode was already claimed.' };
  }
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

  const db = getDb();
  const row = db
    .prepare("SELECT value FROM app_settings WHERE key = 'coordinator_passcode_hash'")
    .get() as { value: string } | undefined;
  if (!row?.value) return false;
  return verifyHash(clean, row.value);
}
