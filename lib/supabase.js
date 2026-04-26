// lib/supabase.js
// Two clients: one for public reads (anon key), one for admin writes (service role key)

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in environment');
}

// Public client — used in getStaticProps / getServerSideProps for SEO pages
// Only reads from tables with public RLS policies
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Admin client — used ONLY in API routes (server-side)
// Bypasses RLS, never expose to the browser
export function getAdminClient() {
  if (!supabaseServiceRoleKey) {
    throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY — cannot perform admin operations');
  }
  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: { persistSession: false },
  });
}
