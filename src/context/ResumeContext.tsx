import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  analyzeResume,
  buildProfessionalResumeApi,
  exportResumeDocx,
  fetchRecommendations,
  parseResumeFile,
  parseResumeRawText,
  rescoreResume,
} from '../api/client';
import type { SavedAnalysisPayload, SavedResumePayload } from '../lib/cloudStorage';
import {
  TARGET_ROLES,
  type AnalyzeResponse,
  type BuilderInput,
  type BuildResumeResponse,
  type ProjectRecommendation,
  type RecommendationsResponse,
  type ResumeSections,
  type SampleResume,
  type SuggestionItem,
  type SuggestionStatus,
} from '../types/resume';

export const EMPTY_SECTIONS: ResumeSections = {
  contact: { name: '', email: '', phone: '', links: [] },
  summary: '',
  education: [],
  skills: [],
  experience: [],
  projects: [],
};

export function findUnfilledPlaceholders(sections: ResumeSections): string[] {
  const texts = [
    sections.summary,
    ...sections.education,
    ...sections.skills,
    ...sections.experience.flatMap((e) => [e.title, ...e.bullets]),
    ...sections.projects.flatMap((p) => [p.title, ...p.bullets]),
  ].join('\n');

  const matches = texts.match(/\[[^\]]+\]/g) ?? [];
  return Array.from(new Set(matches));
}

export function formatResumeAsPlainText(sections: ResumeSections): string {
  const lines: string[] = [];
  if (sections.contact.name) lines.push(sections.contact.name);
  const contactLine = [
    sections.contact.email,
    sections.contact.phone,
    ...sections.contact.links,
  ]
    .filter(Boolean)
    .join(' | ');
  if (contactLine) lines.push(contactLine);

  if (sections.summary.trim()) {
    lines.push('', 'SUMMARY', sections.summary.trim());
  }
  if (sections.education.some((e) => e.trim())) {
    lines.push('', 'EDUCATION', ...sections.education.filter((e) => e.trim()));
  }
  if (sections.skills.some((s) => s.trim())) {
    lines.push('', 'SKILLS', sections.skills.filter((s) => s.trim()).join(', '));
  }
  if (sections.experience.length > 0) {
    lines.push('', 'EXPERIENCE');
    for (const exp of sections.experience) {
      if (exp.title.trim()) lines.push(exp.title.trim());
      for (const b of exp.bullets.filter((x) => x.trim())) {
        lines.push(`- ${b.trim()}`);
      }
    }
  }
  if (sections.projects.length > 0) {
    lines.push('', 'PROJECTS');
    for (const proj of sections.projects) {
      if (proj.title.trim()) lines.push(proj.title.trim());
      for (const b of proj.bullets.filter((x) => x.trim())) {
        lines.push(`- ${b.trim()}`);
      }
    }
  }
  return lines.join('\n').trim();
}

interface ResumeContextValue {
  sections: ResumeSections;
  setSections: React.Dispatch<React.SetStateAction<ResumeSections>>;
  targetRole: string;
  setTargetRole: (role: string) => void;
  jobDescription: string;
  setJobDescription: (jd: string) => void;
  rawText: string;
  setRawText: (text: string) => void;
  analysis: AnalyzeResponse | null;
  suggestions: SuggestionItem[];
  loading: boolean;
  rescoring: boolean;
  error: string | null;
  clearError: () => void;
  unfilledPlaceholders: string[];
  recommendations: RecommendationsResponse | null;
  recommending: boolean;
  builderResult: BuildResumeResponse | null;
  builtSections: ResumeSections | null;
  setBuiltSections: React.Dispatch<React.SetStateAction<ResumeSections | null>>;
  building: boolean;
  loadSample: (sample: SampleResume) => void;
  parseFile: (file: File) => Promise<boolean>;
  parseText: (text: string) => Promise<boolean>;
  runAnalysis: (overrideSections?: ResumeSections) => Promise<boolean>;
  runRescore: () => Promise<boolean>;
  setSuggestionStatus: (id: string, status: SuggestionStatus, customRewrite?: string) => void;
  downloadDocx: (overrideSections?: ResumeSections, filename?: string) => Promise<void>;
  runRecommendations: () => Promise<boolean>;
  runBuildResume: (input: BuilderInput) => Promise<boolean>;
  rescoreBuilt: (optionalJd?: string) => Promise<boolean>;
  applyBuiltToReviewer: () => void;
  addRecommendedSkill: (skill: string) => void;
  addRecommendedProject: (project: ProjectRecommendation) => void;
  loadSavedAnalysis: (payload: SavedAnalysisPayload) => void;
  loadSavedResume: (payload: SavedResumePayload) => void;
  resetAll: () => void;
}

const ResumeContext = createContext<ResumeContextValue | null>(null);

export function ResumeProvider({ children }: { children: ReactNode }) {
  const [sections, setSections] = useState<ResumeSections>(EMPTY_SECTIONS);
  const [targetRole, setTargetRole] = useState<string>(TARGET_ROLES[0]);
  const [jobDescription, setJobDescription] = useState<string>('');
  const [rawText, setRawText] = useState<string>('');
  const [analysis, setAnalysis] = useState<AnalyzeResponse | null>(null);
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [rescoring, setRescoring] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<RecommendationsResponse | null>(null);
  const [recommending, setRecommending] = useState<boolean>(false);
  const [builderResult, setBuilderResult] = useState<BuildResumeResponse | null>(null);
  const [builtSections, setBuiltSections] = useState<ResumeSections | null>(null);
  const [building, setBuilding] = useState<boolean>(false);

  const clearError = useCallback(() => setError(null), []);

  const unfilledPlaceholders = useMemo(() => findUnfilledPlaceholders(sections), [sections]);

  const loadSample = useCallback((sample: SampleResume) => {
    setError(null);
    const cloned = structuredClone(sample.sections);
    setSections(cloned);
    setTargetRole(sample.target_role);
    setJobDescription(sample.default_job_description);
    setRawText(formatResumeAsPlainText(cloned));
    setAnalysis(null);
    setSuggestions([]);
    setRecommendations(null);
  }, []);

  const parseFile = useCallback(async (file: File): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const parsed = await parseResumeFile(file);
      setSections(parsed);
      setRawText(formatResumeAsPlainText(parsed));
      setAnalysis(null);
      setSuggestions([]);
      setRecommendations(null);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse uploaded file.');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const parseText = useCallback(async (text: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      const parsed = await parseResumeRawText(text);
      setSections(parsed);
      setAnalysis(null);
      setSuggestions([]);
      setRecommendations(null);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse resume text.');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const runAnalysis = useCallback(
    async (overrideSections?: ResumeSections): Promise<boolean> => {
      const activeSections = overrideSections ?? sections;
      setLoading(true);
      setError(null);
      try {
        const result = await analyzeResume(activeSections, targetRole, jobDescription);
        setAnalysis(result);
        setSuggestions(result.suggestions.map((s) => ({ ...s, status: s.status ?? 'pending' })));
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to analyze resume.');
        return false;
      } finally {
        setLoading(false);
      }
    },
    [sections, targetRole, jobDescription]
  );

  const setSuggestionStatus = useCallback(
    (id: string, status: SuggestionStatus, customRewrite?: string) => {
      setSuggestions((prev) => {
        const target = prev.find((s) => s.id === id);
        if (!target) return prev;

        const nextRewrite = customRewrite !== undefined ? customRewrite : target.rewrite;
        const nextBulletText =
          status === 'accepted' || status === 'edited' ? nextRewrite : target.original;

        setSections((currSections) => {
          const updated = structuredClone(currSections);
          const group =
            target.section === 'experience' ? updated.experience : updated.projects;
          if (group[target.entryIndex]?.bullets[target.bulletIndex] !== undefined) {
            group[target.entryIndex].bullets[target.bulletIndex] = nextBulletText;
          }
          return updated;
        });

        return prev.map((s) =>
          s.id === id
            ? {
                ...s,
                rewrite: nextRewrite,
                status,
              }
            : s
        );
      });
    },
    []
  );

  const runRescore = useCallback(async (): Promise<boolean> => {
    setRescoring(true);
    setError(null);
    try {
      const result = await rescoreResume(sections, jobDescription);
      setAnalysis((prev) =>
        prev
          ? {
              ...prev,
              score: result.score,
              breakdown: result.breakdown,
              keywords: result.keywords,
              issues: result.issues,
            }
          : {
              ...result,
              suggestions: [],
              ai_available: true,
            }
      );
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to re-score resume.');
      return false;
    } finally {
      setRescoring(false);
    }
  }, [sections, jobDescription]);

  const downloadDocx = useCallback(
    async (overrideSections?: ResumeSections, filename = 'resumeboost-resume.docx') => {
      setError(null);
      try {
        const blob = await exportResumeDocx(overrideSections ?? sections);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to download DOCX file.');
      }
    },
    [sections]
  );

  const runRecommendations = useCallback(async (): Promise<boolean> => {
    setRecommending(true);
    setError(null);
    try {
      const result = await fetchRecommendations(sections, targetRole, jobDescription);
      setRecommendations(result);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate skill and project advice.');
      return false;
    } finally {
      setRecommending(false);
    }
  }, [sections, targetRole, jobDescription]);

  const runBuildResume = useCallback(async (input: BuilderInput): Promise<boolean> => {
    setBuilding(true);
    setError(null);
    try {
      const result = await buildProfessionalResumeApi(input);
      setBuilderResult(result);
      setBuiltSections(structuredClone(result.sections));
      setTargetRole(input.targetRole);
      if (input.jobDescription.trim()) {
        setJobDescription(input.jobDescription);
      }
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to build resume.');
      return false;
    } finally {
      setBuilding(false);
    }
  }, []);

  const rescoreBuilt = useCallback(
    async (optionalJd?: string): Promise<boolean> => {
      if (!builtSections) return false;
      setRescoring(true);
      setError(null);
      try {
        const updatedScore = await rescoreResume(builtSections, optionalJd ?? jobDescription);
        setBuilderResult((prev) => (prev ? { ...prev, score: updatedScore } : null));
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to re-score built resume.');
        return false;
      } finally {
        setRescoring(false);
      }
    },
    [builtSections, jobDescription]
  );

  const applyBuiltToReviewer = useCallback(() => {
    if (!builtSections) return;
    const cloned = structuredClone(builtSections);
    setSections(cloned);
    setRawText(formatResumeAsPlainText(cloned));
    setAnalysis(null);
    setSuggestions([]);
  }, [builtSections]);

  const addRecommendedSkill = useCallback((skill: string) => {
    const clean = skill.trim();
    if (!clean) return;
    setSections((prev) => {
      if (prev.skills.some((s) => s.toLowerCase() === clean.toLowerCase())) return prev;
      return { ...prev, skills: [...prev.skills, clean] };
    });
  }, []);

  const addRecommendedProject = useCallback((project: ProjectRecommendation) => {
    const newEntry = {
      title: `${project.title} (Planned / Draft)`,
      bullets: project.sample_bullets,
    };
    setSections((prev) => {
      if (prev.projects.some((p) => p.title.toLowerCase().includes(project.title.toLowerCase()))) {
        return prev;
      }
      return { ...prev, projects: [...prev.projects, newEntry] };
    });
  }, []);

  const loadSavedAnalysis = useCallback((payload: SavedAnalysisPayload) => {
    setError(null);
    const cloned = structuredClone(payload.sections);
    setSections(cloned);
    setTargetRole(payload.targetRole || TARGET_ROLES[0]);
    setJobDescription(payload.jobDescription || '');
    setRawText(formatResumeAsPlainText(cloned));
    setAnalysis(structuredClone(payload.analysis));
    setSuggestions(structuredClone(payload.suggestions ?? []));
    setRecommendations(null);
  }, []);

  const loadSavedResume = useCallback((payload: SavedResumePayload) => {
    setError(null);
    const cloned = structuredClone(payload.sections);
    setTargetRole(payload.targetRole || TARGET_ROLES[0]);
    setJobDescription(payload.jobDescription || '');
    setBuiltSections(cloned);
    if (payload.builderResult) {
      setBuilderResult(structuredClone(payload.builderResult));
    }
  }, []);

  const resetAll = useCallback(() => {
    setSections(EMPTY_SECTIONS);
    setJobDescription('');
    setRawText('');
    setAnalysis(null);
    setSuggestions([]);
    setRecommendations(null);
    setError(null);
  }, []);

  const value: ResumeContextValue = {
    sections,
    setSections,
    targetRole,
    setTargetRole,
    jobDescription,
    setJobDescription,
    rawText,
    setRawText,
    analysis,
    suggestions,
    loading,
    rescoring,
    error,
    clearError,
    unfilledPlaceholders,
    recommendations,
    recommending,
    builderResult,
    builtSections,
    setBuiltSections,
    building,
    loadSample,
    parseFile,
    parseText,
    runAnalysis,
    runRescore,
    setSuggestionStatus,
    downloadDocx,
    runRecommendations,
    runBuildResume,
    rescoreBuilt,
    applyBuiltToReviewer,
    addRecommendedSkill,
    addRecommendedProject,
    loadSavedAnalysis,
    loadSavedResume,
    resetAll,
  };

  return <ResumeContext.Provider value={value}>{children}</ResumeContext.Provider>;
}

export function useResume() {
  const ctx = useContext(ResumeContext);
  if (!ctx) throw new Error('useResume must be used within ResumeProvider');
  return ctx;
}
