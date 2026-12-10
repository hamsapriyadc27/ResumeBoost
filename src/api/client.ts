import type {
  AnalyzeResponse,
  BuilderInput,
  BuildResumeResponse,
  CoordinatorStats,
  ProfileImportResult,
  RecommendationsResponse,
  ResumeSections,
  SampleResume,
  ScoreResponse,
} from '../types/resume';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // keep default status message
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export async function fetchSamples(): Promise<SampleResume[]> {
  const res = await fetch(`${API_BASE}/api/samples`);
  const data = await handleJson<{ samples: SampleResume[] }>(res);
  return data.samples;
}

export async function parseResumeFile(file: File): Promise<ResumeSections> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/api/parse`, {
    method: 'POST',
    body: formData,
  });
  const data = await handleJson<{ sections: ResumeSections }>(res);
  return data.sections;
}

export async function parseResumeRawText(text: string): Promise<ResumeSections> {
  const res = await fetch(`${API_BASE}/api/parse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  const data = await handleJson<{ sections: ResumeSections }>(res);
  return data.sections;
}

export async function analyzeResume(
  sections: ResumeSections,
  targetRole: string,
  jobDescription: string
): Promise<AnalyzeResponse> {
  const res = await fetch(`${API_BASE}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sections,
      target_role: targetRole,
      job_description: jobDescription,
    }),
  });
  return handleJson<AnalyzeResponse>(res);
}

export async function rescoreResume(
  sections: ResumeSections,
  jobDescription: string
): Promise<ScoreResponse> {
  const res = await fetch(`${API_BASE}/api/score`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sections,
      job_description: jobDescription,
    }),
  });
  return handleJson<ScoreResponse>(res);
}

export async function exportResumeDocx(sections: ResumeSections): Promise<Blob> {
  const res = await fetch(`${API_BASE}/api/export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sections }),
  });
  if (!res.ok) {
    let message = 'Failed to export DOCX file.';
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  }
  return res.blob();
}

export async function fetchCoordinatorStatus(): Promise<{ configured: boolean }> {
  const res = await fetch(`${API_BASE}/api/stats/status`);
  return handleJson<{ configured: boolean }>(res);
}

export async function claimCoordinatorPasscode(passcode: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/stats/claim`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  await handleJson<{ ok: boolean }>(res);
}

export async function fetchCoordinatorStats(passcode: string): Promise<CoordinatorStats> {
  const res = await fetch(`${API_BASE}/api/stats`, {
    headers: { 'X-Passcode': passcode },
  });
  return handleJson<CoordinatorStats>(res);
}

export async function fetchRecommendations(
  sections: ResumeSections,
  targetRole: string,
  jobDescription: string
): Promise<RecommendationsResponse> {
  const res = await fetch(`${API_BASE}/api/recommend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sections,
      target_role: targetRole,
      job_description: jobDescription,
    }),
  });
  return handleJson<RecommendationsResponse>(res);
}

export async function importDeveloperProfilesApi(params: {
  githubInput: string;
  leetcodeInput: string;
  linkedinUrl: string;
}): Promise<ProfileImportResult> {
  const res = await fetch(`${API_BASE}/api/import-profile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return handleJson<ProfileImportResult>(res);
}

export async function buildProfessionalResumeApi(
  input: BuilderInput
): Promise<BuildResumeResponse> {
  const res = await fetch(`${API_BASE}/api/build-resume`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return handleJson<BuildResumeResponse>(res);
}
