import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

function buildSupabaseClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabasePublishableKey) {
    console.warn(
      '[Supabase] Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. Supabase client is disabled; existing app features will continue to work without cloud persistence.',
    );
    return null;
  }

  return createClient(supabaseUrl, supabasePublishableKey);
}

export const supabase: SupabaseClient | null = buildSupabaseClient();
export const isSupabaseConfigured = supabase !== null;
