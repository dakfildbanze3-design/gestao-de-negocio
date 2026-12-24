import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { NextRequest } from 'next/server';

export interface AuthVerificationResult {
  user: User | null;
  supabase: SupabaseClient | null;
  error?: string;
  status?: number;
}

/**
 * Extracts and verifies the Supabase Bearer JWT from the Authorization header.
 * Returns a user-scoped Supabase client so Row Level Security (RLS) is enforced automatically.
 */
export async function verifyAuthenticatedRequest(
  req: NextRequest
): Promise<AuthVerificationResult> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (
    !supabaseUrl ||
    !supabaseAnonKey ||
    supabaseUrl.includes('your-project') ||
    supabaseAnonKey.includes('your-anon-key')
  ) {
    return {
      user: null,
      supabase: null,
      error: 'Configuração do Supabase ausente no servidor.',
      status: 500,
    };
  }

  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      user: null,
      supabase: null,
      error: 'Autenticação necessária. Envie o token de sessão no cabeçalho Authorization.',
      status: 401,
    };
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return {
      user: null,
      supabase: null,
      error: 'Token de autenticação vazio ou inválido.',
      status: 401,
    };
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return {
      user: null,
      supabase: null,
      error: 'Sessão inválida ou expirada. Faça login novamente.',
      status: 401,
    };
  }

  return {
    user: data.user,
    supabase,
  };
}
