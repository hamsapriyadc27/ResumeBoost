import 'dotenv/config';
import { createClient, type User } from '@supabase/supabase-js';
import express, { type NextFunction, type Request, type Response } from 'express';
import rateLimit from 'express-rate-limit';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import type { ResumeSections, SampleResume } from './src/types/resume.ts';
import {
  claimInitialPasscode,
  getCoordinatorStats,
  getDb,
  isPasscodeConfigured,
  recordAnalysis,
  verifyCoordinatorPasscode,
} from './server/services/db.ts';
import { generateSkillsAndProjectsAdvice } from './server/services/advisor.ts';
import { buildProfessionalResume } from './server/services/builder.ts';
import { generateResumeDocx } from './server/services/exporter.ts';
import { generateBulletRewrites } from './server/services/llm.ts';
import { extractTextFromUpload, MAX_FILE_BYTES, parseResumeText } from './server/services/parser.ts';
import { importDeveloperProfiles } from './server/services/profileFetcher.ts';
import { computeResumeScore } from './server/services/scorer.ts';

const PORT = 3000;

declare global {
  namespace Express {
    interface Request {
      user?: User | null;
    }
  }
}

const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL)?.trim();
const supabasePublishableKey = (
  process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY
)?.trim();

const serverSupabase =
  supabaseUrl && supabasePublishableKey
    ? createClient(supabaseUrl, supabasePublishableKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      })
    : null;

if (!serverSupabase) {
  console.warn(
    '[Supabase] Server optional auth disabled: missing SUPABASE_URL (or VITE_SUPABASE_URL) or publishable key.',
  );
}

async function optionalAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  req.user = null;
  if (!serverSupabase) {
    next();
    return;
  }

  const authHeader = req.header('authorization');
  const match = authHeader?.match(/^Bearer\s+(.+)$/i);
  const token = match?.[1]?.trim();

  if (!token) {
    next();
    return;
  }

  try {
    const { data, error } = await serverSupabase.auth.getUser(token);
    if (!error && data?.user) {
      req.user = data.user;
    }
  } catch {
    // Ignore invalid/expired tokens and continue as guest; never log tokens
  }

  next();
}

function sanitizeSections(input: unknown): ResumeSections {
  const obj = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>;
  const rawContact = (typeof obj.contact === 'object' && obj.contact !== null
    ? obj.contact
    : {}) as Record<string, unknown>;

  const cleanStr = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
  const cleanStrArr = (v: unknown) =>
    Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').map((s) => s.trim()).filter(Boolean) : [];
  const cleanEntries = (v: unknown) =>
    Array.isArray(v)
      ? v
          .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
          .map((item) => ({
            title: cleanStr(item.title),
            bullets: cleanStrArr(item.bullets),
          }))
      : [];

  const cleanPhoto = (v: unknown): string | undefined => {
    if (typeof v !== 'string') return undefined;
    const trimmed = v.trim();
    if (/^data:image\/(png|jpeg|jpg);base64,[A-Za-z0-9+/=]+$/i.test(trimmed) && trimmed.length <= 3_500_000) {
      return trimmed;
    }
    return undefined;
  };

  return {
    contact: {
      name: cleanStr(rawContact.name),
      email: cleanStr(rawContact.email),
      phone: cleanStr(rawContact.phone),
      links: cleanStrArr(rawContact.links),
      photoDataUrl: cleanPhoto(rawContact.photoDataUrl),
    },
    summary: cleanStr(obj.summary),
    education: cleanStrArr(obj.education),
    skills: cleanStrArr(obj.skills),
    experience: cleanEntries(obj.experience),
    projects: cleanEntries(obj.projects),
  };
}

async function startServer() {
  // Initialize SQLite database schema on startup
  getDb();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));
  app.use('/api', optionalAuth);

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_BYTES },
  });

  const analyzeLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 25,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many analysis requests. Please wait a minute and try again.' },
  });

  // 1. GET /api/samples
  app.get('/api/samples', (_req: Request, res: Response) => {
    try {
      const samplesPath = path.resolve(process.cwd(), 'server', 'data', 'samples.json');
      const samples = JSON.parse(fs.readFileSync(samplesPath, 'utf-8')) as SampleResume[];
      res.json({ samples });
    } catch {
      res.status(500).json({ error: 'Failed to load sample resumes.' });
    }
  });

  // 2. POST /api/parse (multipart file OR form/json text)
  app.post('/api/parse', (req: Request, res: Response, next: NextFunction) => {
    upload.single('file')(req, res, (err: unknown) => {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          res.status(400).json({ error: 'File exceeds the 2 MB size limit.' });
          return;
        }
        res.status(400).json({ error: `Upload error: ${err.message}` });
        return;
      }
      if (err instanceof Error) {
        res.status(400).json({ error: err.message });
        return;
      }
      next();
    });
  }, async (req: Request, res: Response) => {
    try {
      let text = '';
      if (req.file) {
        text = await extractTextFromUpload(
          req.file.buffer,
          req.file.originalname,
          req.file.mimetype
        );
      } else if (typeof req.body?.text === 'string') {
        text = req.body.text.trim();
      }

      if (!text) {
        res.status(400).json({ error: 'Please paste resume text or upload a PDF/DOCX file.' });
        return;
      }

      const sections = parseResumeText(text);
      res.json({ sections });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to parse resume input.';
      res.status(400).json({ error: message });
    }
  });

  // 3. POST /api/analyze (deterministic score + SQLite log + Gemini rewrites)
  app.post('/api/analyze', analyzeLimiter, async (req: Request, res: Response) => {
    try {
      const sections = sanitizeSections(req.body?.sections);
      const targetRole =
        typeof req.body?.target_role === 'string' && req.body.target_role.trim()
          ? req.body.target_role.trim().slice(0, 120)
          : 'Software Engineering Intern';
      const jobDescription =
        typeof req.body?.job_description === 'string' ? req.body.job_description : '';

      const deterministic = computeResumeScore(sections, jobDescription);

      // Persist ONLY anonymous metadata (no resume text or PII)
      const uniqueIssueCodes = Array.from(new Set(deterministic.issues.map((i) => i.code)));
      recordAnalysis(targetRole, deterministic.score, uniqueIssueCodes);

      // Call Gemini only on flagged bullets (with PII stripped)
      const aiResult = await generateBulletRewrites(
        deterministic.rules.bullets,
        targetRole,
        sections.contact.name
      );

      res.json({
        score: deterministic.score,
        breakdown: deterministic.breakdown,
        keywords: deterministic.keywords,
        issues: deterministic.issues,
        suggestions: aiResult.suggestions,
        ai_available: aiResult.ai_available,
        ai_note: aiResult.ai_note,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Analysis failed.';
      res.status(500).json({ error: message });
    }
  });

  // 3b. POST /api/recommend (skills & recommended projects for target job)
  app.post('/api/recommend', analyzeLimiter, async (req: Request, res: Response) => {
    try {
      const sections = sanitizeSections(req.body?.sections);
      const targetRole =
        typeof req.body?.target_role === 'string' && req.body.target_role.trim()
          ? req.body.target_role.trim().slice(0, 120)
          : 'Software Engineering Intern';
      const jobDescription =
        typeof req.body?.job_description === 'string' ? req.body.job_description : '';

      const result = await generateSkillsAndProjectsAdvice(sections, targetRole, jobDescription);
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Recommendation request failed.';
      res.status(500).json({ error: message });
    }
  });

  // 3c. POST /api/import-profile (fetch public GitHub repos & LeetCode stats)
  app.post('/api/import-profile', analyzeLimiter, async (req: Request, res: Response) => {
    try {
      const githubInput = typeof req.body?.githubInput === 'string' ? req.body.githubInput : '';
      const leetcodeInput = typeof req.body?.leetcodeInput === 'string' ? req.body.leetcodeInput : '';
      const linkedinInput = typeof req.body?.linkedinUrl === 'string' ? req.body.linkedinUrl : '';

      if (!githubInput.trim() && !leetcodeInput.trim() && !linkedinInput.trim()) {
        res.status(400).json({ error: 'Enter a GitHub, LeetCode, or LinkedIn link to import.' });
        return;
      }

      const result = await importDeveloperProfiles({
        githubInput,
        leetcodeInput,
        linkedinInput,
      });
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Profile import failed.';
      res.status(500).json({ error: message });
    }
  });

  // 3d. POST /api/build-resume (build professional resume from GitHub/LinkedIn/LeetCode + optional JD)
  app.post('/api/build-resume', analyzeLimiter, async (req: Request, res: Response) => {
    try {
      const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<
        string,
        unknown
      >;
      const s = (v: unknown, max = 2000) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
      const rawPhoto = typeof body.photoDataUrl === 'string' ? body.photoDataUrl.trim() : '';
      const photoDataUrl =
        /^data:image\/(png|jpeg|jpg);base64,[A-Za-z0-9+/=]+$/i.test(rawPhoto) &&
        rawPhoto.length <= 3_500_000
          ? rawPhoto
          : undefined;

      const result = await buildProfessionalResume({
        name: s(body.name, 120),
        email: s(body.email, 160),
        phone: s(body.phone, 60),
        location: s(body.location, 120),
        targetRole: s(body.targetRole, 120) || 'Software Engineering Intern',
        education: s(body.education, 1000),
        extraSkills: s(body.extraSkills, 1500),
        linkedinUrl: s(body.linkedinUrl, 300),
        linkedinNotes: s(body.linkedinNotes, 3000),
        githubInput: s(body.githubInput, 300),
        leetcodeInput: s(body.leetcodeInput, 300),
        certifications: s(body.certifications, 2000),
        jobDescription: s(body.jobDescription, 5000),
        photoDataUrl,
        selectedRepos: Array.isArray(body.selectedRepos) ? body.selectedRepos : undefined,
        leetcodeStats:
          typeof body.leetcodeStats === 'object' && body.leetcodeStats !== null
            ? (body.leetcodeStats as never)
            : null,
      });
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Resume generation failed.';
      res.status(500).json({ error: message });
    }
  });

  // 4. POST /api/score (deterministic re-score without AI call or DB write)
  app.post('/api/score', (req: Request, res: Response) => {
    try {
      const sections = sanitizeSections(req.body?.sections);
      const jobDescription =
        typeof req.body?.job_description === 'string' ? req.body.job_description : '';

      const deterministic = computeResumeScore(sections, jobDescription);
      res.json({
        score: deterministic.score,
        breakdown: deterministic.breakdown,
        keywords: deterministic.keywords,
        issues: deterministic.issues,
      });
    } catch {
      res.status(400).json({ error: 'Invalid resume sections payload.' });
    }
  });

  // 5. POST /api/export (generate DOCX download)
  app.post('/api/export', async (req: Request, res: Response) => {
    try {
      const sections = sanitizeSections(req.body?.sections);
      const buffer = await generateResumeDocx(sections);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      );
      res.setHeader('Content-Disposition', 'attachment; filename="improved-resume.docx"');
      res.send(buffer);
    } catch {
      res.status(500).json({ error: 'Failed to export DOCX resume.' });
    }
  });

  // 6. Coordinator endpoints (/api/stats/status, /api/stats/claim, /api/stats)
  app.get('/api/stats/status', (_req: Request, res: Response) => {
    res.json({ configured: isPasscodeConfigured() });
  });

  app.post('/api/stats/claim', (req: Request, res: Response) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';
    const result = claimInitialPasscode(passcode);
    if (!result.ok) {
      res.status(400).json({ error: result.error });
      return;
    }
    res.json({ ok: true });
  });

  app.get('/api/stats', (req: Request, res: Response) => {
    if (!isPasscodeConfigured()) {
      res.status(403).json({
        error: 'Coordinator passcode has not been set up yet.',
        setup_required: true,
      });
      return;
    }
    const headerPasscode = req.header('X-Passcode') ?? '';
    if (!verifyCoordinatorPasscode(headerPasscode)) {
      res.status(401).json({ error: 'Invalid coordinator passcode.' });
      return;
    }
    const stats = getCoordinatorStats();
    res.json(stats);
  });

  // Vite dev middleware or production static assets
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Resume Clinic server listening on http://localhost:${PORT}`);
  });
}

startServer();
