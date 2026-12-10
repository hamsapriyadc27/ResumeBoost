import { supabase } from './supabase';
import type {
  AnalyzeResponse,
  BuildResumeResponse,
  ResumeSections,
  SuggestionItem,
} from '../types/resume';

export interface SavedAnalysisPayload {
  sections: ResumeSections;
  targetRole: string;
  jobDescription: string;
  analysis: AnalyzeResponse;
  suggestions: SuggestionItem[];
}

export interface SavedResumePayload {
  sections: ResumeSections;
  targetRole: string;
  jobDescription: string;
  builderResult?: BuildResumeResponse | null;
}

export interface SavedAnalysisRecord {
  id: string;
  user_id: string;
  title: string | null;
  target_role: string | null;
  score: number | null;
  result: SavedAnalysisPayload | null;
  created_at: string;
}

export interface SavedResumeRecord {
  id: string;
  user_id: string;
  title: string | null;
  data: SavedResumePayload | null;
  updated_at: string;
}

function requireSupabase() {
  if (!supabase) {
    throw new Error(
      'Cloud saving is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to your .env file.',
    );
  }
  return supabase;
}

export async function saveAnalysisToCloud(params: {
  userId: string;
  title: string;
  targetRole: string;
  score: number;
  payload: SavedAnalysisPayload;
}): Promise<SavedAnalysisRecord> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('saved_analyses')
    .insert({
      user_id: params.userId,
      title: params.title,
      target_role: params.targetRole,
      score: Math.round(params.score),
      result: params.payload,
    })
    .select('id, user_id, title, target_role, score, result, created_at')
    .single();

  if (error) {
    throw new Error(error.message || 'Unable to save analysis to your account.');
  }
  return data as SavedAnalysisRecord;
}

export async function saveResumeToCloud(params: {
  userId: string;
  title: string;
  payload: SavedResumePayload;
}): Promise<SavedResumeRecord> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('saved_resumes')
    .insert({
      user_id: params.userId,
      title: params.title,
      data: params.payload,
      updated_at: new Date().toISOString(),
    })
    .select('id, user_id, title, data, updated_at')
    .single();

  if (error) {
    throw new Error(error.message || 'Unable to save resume to your account.');
  }
  return data as SavedResumeRecord;
}

export async function fetchSavedAnalyses(userId: string): Promise<SavedAnalysisRecord[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('saved_analyses')
    .select('id, user_id, title, target_role, score, result, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Unable to load your saved analyses.');
  }
  return (data ?? []) as SavedAnalysisRecord[];
}

export async function fetchSavedResumes(userId: string): Promise<SavedResumeRecord[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('saved_resumes')
    .select('id, user_id, title, data, updated_at')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Unable to load your saved resumes.');
  }
  return (data ?? []) as SavedResumeRecord[];
}

export async function renameSavedAnalysis(
  id: string,
  userId: string,
  title: string,
): Promise<SavedAnalysisRecord> {
  const client = requireSupabase();
  const trimmed = title.trim();
  if (!trimmed) {
    throw new Error('Title cannot be empty.');
  }

  const { data, error } = await client
    .from('saved_analyses')
    .update({ title: trimmed })
    .eq('id', id)
    .eq('user_id', userId)
    .select('id, user_id, title, target_role, score, result, created_at')
    .single();

  if (error) {
    throw new Error(error.message || 'Unable to rename analysis.');
  }
  return data as SavedAnalysisRecord;
}

export async function deleteSavedAnalysis(id: string, userId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('saved_analyses')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message || 'Unable to delete analysis.');
  }
}

export async function renameSavedResume(
  id: string,
  userId: string,
  title: string,
): Promise<SavedResumeRecord> {
  const client = requireSupabase();
  const trimmed = title.trim();
  if (!trimmed) {
    throw new Error('Title cannot be empty.');
  }

  const { data, error } = await client
    .from('saved_resumes')
    .update({ title: trimmed, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', userId)
    .select('id, user_id, title, data, updated_at')
    .single();

  if (error) {
    throw new Error(error.message || 'Unable to rename resume.');
  }
  return data as SavedResumeRecord;
}

export async function deleteSavedResume(id: string, userId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('saved_resumes')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);

  if (error) {
    throw new Error(error.message || 'Unable to delete resume.');
  }
}

export async function deleteAllUserData(userId: string): Promise<void> {
  const client = requireSupabase();
  const [analysesRes, resumesRes] = await Promise.all([
    client.from('saved_analyses').delete().eq('user_id', userId),
    client.from('saved_resumes').delete().eq('user_id', userId),
  ]);

  if (analysesRes.error) {
    throw new Error(analysesRes.error.message || 'Unable to delete saved analyses.');
  }
  if (resumesRes.error) {
    throw new Error(resumesRes.error.message || 'Unable to delete saved resumes.');
  }
}
