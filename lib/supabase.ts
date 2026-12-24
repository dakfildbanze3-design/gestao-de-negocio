import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Get Supabase credentials from process.env or localStorage runtime override
export const getSupabaseCredentials = () => {
  if (typeof window !== 'undefined') {
    const customUrl = localStorage.getItem('supabase_custom_url');
    const customKey = localStorage.getItem('supabase_custom_key');
    if (customUrl && customKey) {
      return { url: customUrl, anonKey: customKey };
    }
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

  return { url, anonKey };
};

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export const getSupabaseClient = (): SupabaseClient | null => {
  const { url, anonKey } = getSupabaseCredentials();

  if (!url || !anonKey || url.includes('your-project') || anonKey.includes('your-anon-key')) {
    return null;
  }

  const keyCombo = `${url}_${anonKey}`;
  if (!cachedClient || cachedKey !== keyCombo) {
    cachedClient = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
    cachedKey = keyCombo;
  }

  return cachedClient;
};

export const isSupabaseConfigured = (): boolean => {
  return getSupabaseClient() !== null;
};
