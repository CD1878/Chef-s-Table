import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://pfygxszhrmamtjktaerr.supabase.co';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_j7eUGe7IaiGWmzzdBeu_gQ_08pgplGr';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'sb_service_role_key_default';

// Public Supabase Client (bypassed via Edge Functions / Service Role)
export const supabasePublic = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Service Role Supabase Client (for Edge API Routes & DB mutations)
export const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});
