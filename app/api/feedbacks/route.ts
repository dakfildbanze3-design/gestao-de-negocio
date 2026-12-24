import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/lib/supabase';

export interface Feedback {
  id: string;
  author_name: string;
  role?: string;
  comment: string;
  rating: number;
  avatar_url?: string;
  created_at: string;
}

const MAX_NAME_LENGTH = 100;
const MAX_ROLE_LENGTH = 80;
const MAX_COMMENT_LENGTH = 1000;

export async function GET() {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { success: true, feedbacks: [], source: 'unconfigured' }
    );
  }

  try {
    const { data, error } = await supabase
      .from('feedbacks')
      .select('id, author_name, role, comment, rating, avatar_url, created_at')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      return NextResponse.json(
        { success: false, error: 'Erro ao carregar feedbacks.', feedbacks: [] },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, feedbacks: data || [], source: 'database' });
  } catch (e) {
    console.error('Supabase feedbacks query error:', e);
    return NextResponse.json(
      { success: false, error: 'Erro interno ao buscar feedbacks.', feedbacks: [] },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const authorName = String(body.author_name ?? '').trim();
    const comment = String(body.comment ?? '').trim();
    const role = body.role ? String(body.role).trim() : 'Gestor Empresarial';
    const rawRating = Number(body.rating ?? 5);
    const avatarUrl = body.avatar_url ? String(body.avatar_url).trim() : undefined;

    if (!authorName || !comment) {
      return NextResponse.json(
        { success: false, error: 'Nome e comentário são obrigatórios.' },
        { status: 400 }
      );
    }

    if (authorName.length > MAX_NAME_LENGTH || role.length > MAX_ROLE_LENGTH || comment.length > MAX_COMMENT_LENGTH) {
      return NextResponse.json(
        { success: false, error: 'Um ou mais campos excedem o tamanho máximo permitido.' },
        { status: 400 }
      );
    }

    const rating = Number.isFinite(rawRating) ? Math.min(5, Math.max(1, Math.round(rawRating))) : 5;

    const newFeedback: Feedback = {
      id: 'fb-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
      author_name: authorName,
      role,
      comment,
      rating,
      avatar_url: avatarUrl && /^https?:\/\//i.test(avatarUrl) ? avatarUrl : undefined,
      created_at: new Date().toISOString(),
    };

    const supabase = getSupabaseClient();
    if (!supabase) {
      return NextResponse.json(
        { success: false, error: 'Banco de dados não configurado para salvar feedbacks.' },
        { status: 503 }
      );
    }

    const { error } = await supabase.from('feedbacks').insert([newFeedback]);
    if (error) {
      console.error('Supabase feedback insert error:', error);
      return NextResponse.json(
        { success: false, error: 'Não foi possível salvar o feedback.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, feedback: newFeedback, source: 'database' }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao processar feedback.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
