export interface ResumeContact {
  name: string;
  email: string;
  phone: string;
  links: string[];
  photoDataUrl?: string;
}

export interface ResumeEntry {
  title: string;
  bullets: string[];
}

export interface ResumeSections {
  contact: ResumeContact;
  summary: string;
  education: string[];
  skills: string[];
  experience: ResumeEntry[];
  projects: ResumeEntry[];
}

export type IssueCode =
  | 'weak_verb'
  | 'no_metric'
  | 'too_long'
  | 'first_person'
  | 'filler'
  | 'missing_section'
  | 'missing_contact';

export interface ScoreBreakdown {
  keywords: number | null;
  impact: number;
  verbs: number;
  sections: number;
  clarity: number;
  format: number;
}

export interface KeywordMatchResult {
  matched: string[];
  missing: string[];
}

export interface ResumeIssue {
  code: IssueCode;
  message: string;
  section?: string;
  bullet?: string;
}

export type SuggestionStatus = 'pending' | 'accepted' | 'edited' | 'rejected';

export interface SuggestionItem {
  id: string;
  section: 'experience' | 'projects';
  entryIndex: number;
  bulletIndex: number;
  entryTitle: string;
  issues: IssueCode[];
  original: string;
  rewrite: string;
  reason: string;
  status?: SuggestionStatus;
}

export interface AnalyzeResponse {
  score: number;
  breakdown: ScoreBreakdown;
  keywords: KeywordMatchResult;
  issues: ResumeIssue[];
  suggestions: SuggestionItem[];
  ai_available: boolean;
  ai_note?: string;
}

export interface ScoreResponse {
  score: number;
  breakdown: ScoreBreakdown;
  keywords: KeywordMatchResult;
  issues: ResumeIssue[];
}

export interface SampleResume {
  id: 'weak' | 'average' | 'strong';
  label: string;
  subtitle: string;
  target_role: string;
  default_job_description: string;
  sections: ResumeSections;
}

export interface CoordinatorStats {
  count: number;
  average_score: number;
  top_issues: { code: string; count: number }[];
}

export interface SkillRecommendation {
  skill: string;
  priority: 'High' | 'Medium';
  reason: string;
  how_to_demonstrate: string;
}

export interface ProjectRecommendation {
  title: string;
  target_skills: string[];
  why_it_helps: string;
  sample_bullets: string[];
  estimated_time: string;
}

export interface RecommendationsResponse {
  target_role: string;
  skill_recommendations: SkillRecommendation[];
  project_recommendations: ProjectRecommendation[];
  ai_available: boolean;
  ai_note?: string;
}

export interface GitHubRepoSummary {
  name: string;
  description: string;
  language: string;
  topics: string[];
  stars: number;
  url: string;
  homepage: string;
}

export interface LeetCodeStats {
  username: string;
  profileUrl: string;
  totalSolved: number;
  easySolved: number;
  mediumSolved: number;
  hardSolved: number;
}

export interface ProfileImportResult {
  github?: {
    username: string;
    name: string;
    bio: string;
    location: string;
    profileUrl: string;
    repos: GitHubRepoSummary[];
    languages: string[];
  };
  leetcode?: LeetCodeStats;
  linkedinUrl?: string;
  warnings: string[];
}

export interface BuilderInput {
  name: string;
  email: string;
  phone: string;
  location: string;
  targetRole: string;
  education: string;
  extraSkills: string;
  linkedinUrl: string;
  linkedinNotes: string;
  githubInput: string;
  leetcodeInput: string;
  certifications: string;
  jobDescription: string;
  photoDataUrl?: string;
  selectedRepos?: GitHubRepoSummary[];
  leetcodeStats?: LeetCodeStats | null;
}

export interface BuildResumeResponse {
  sections: ResumeSections;
  score: ScoreResponse;
  highlights_added: string[];
  ai_available: boolean;
  ai_note?: string;
}

export const TARGET_ROLES = [
  'Software Engineering Intern',
  'Frontend Developer',
  'Backend Developer',
  'Full-Stack Developer',
  'Data Analyst',
  'Machine Learning Intern',
  'Product Management Intern',
  'UI/UX Designer',
] as const;
