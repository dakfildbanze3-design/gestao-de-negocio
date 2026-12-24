-- ==============================================================================
-- SCHEMA SQL SUPABASE COM RLS ATIVO & PERFIL LIGADO A TODAS AS TABELAS
-- ==============================================================================
-- Este script cria a estrutura completa de banco de dados relacional no Supabase.
-- Cada componente/funcionalidade do app possui sua própria tabela dedicada,
-- e a tabela `profiles` (perfil) está vinculada a auth.users e a todas as outras tabelas.
--
-- Para executar: Copie este script e cole no SQL Editor do seu projeto no Supabase
-- (https://supabase.com/dashboard/project/_/sql/new) e clique em "Run".
-- ==============================================================================

-- Habilitar extensão UUID caso necessário
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================================================
-- 1. TABELA DE PERFIS (PROFILES / PERFIL)
-- Conecta-se diretamente com a tabela de autenticação auth.users do Supabase
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  avatar_url TEXT,
  business_name TEXT DEFAULT 'Meu Negócio',
  phone TEXT,
  role TEXT DEFAULT 'owner',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 2. TABELA DE PRODUTOS / ESTOQUE (PRODUCTS)
-- Cada produto pertence a um perfil (user_id)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Geral',
  quantity INTEGER NOT NULL DEFAULT 0,
  min_quantity INTEGER NOT NULL DEFAULT 5,
  purchase_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  sale_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  unit TEXT NOT NULL DEFAULT 'un',
  description TEXT,
  payment_method TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 3. TABELA DEDICADA DE VENDAS (SALES / VENDAS)
-- Registra detalhadamente cada venda realizada
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.sales (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  payment_method TEXT NOT NULL DEFAULT 'M-Pesa',
  category TEXT NOT NULL DEFAULT 'Venda de Produtos',
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  client_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 4. TABELA DEDICADA DE DESPESAS (EXPENSES / DESPESAS)
-- Registra todos os gastos e saídas do negócio
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.expenses (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category TEXT NOT NULL DEFAULT 'Outras Despesas',
  description TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  payment_method TEXT NOT NULL DEFAULT 'Numerário',
  supplier_name TEXT,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 5. TABELA DE TRANSAÇÕES / FLUXO DE CAIXA GERAL (TRANSACTIONS)
-- Consolida entradas (receitas) e saídas (despesas) para gráficos e relatórios
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.transactions (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  payment_method TEXT NOT NULL,
  product_id TEXT REFERENCES public.products(id) ON DELETE SET NULL,
  quantity INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 6. TABELA DE DÍVIDAS DE CLIENTES / CONTAS A RECEBER (DEBTS)
-- Registra fiados e valores pendentes de clientes
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.debts (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  client_name TEXT NOT NULL,
  phone TEXT,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  description TEXT NOT NULL,
  date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
  due_date TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 7. TABELA DE CONTAS A PAGAR / MINHAS DÍVIDAS (MY_DEBTS)
-- Registra dívidas com fornecedores e compromissos financeiros a pagar
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.my_debts (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  creditor_name TEXT NOT NULL,
  phone TEXT,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  description TEXT NOT NULL,
  date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
  due_date TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 8. TABELA DE SESSÕES DO ASSISTENTE IA (CHAT_SESSIONS)
-- Armazena o histórico de conversa do usuário com o assistente IA
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.chat_sessions (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  date TEXT NOT NULL,
  updated_at BIGINT,
  messages JSONB DEFAULT '[]'::jsonb,
  summary TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- TRIGGER AUTOMÁTICO: CRIAR PERFIL AO CADASTRAR USUÁRIO NO AUTH
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', NEW.raw_user_meta_data->>'picture', NULL)
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url),
    updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger disparado no evento AFTER INSERT em auth.users
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ==============================================================================
-- 9. TABELA DE MENSAGENS DE IA (AI_MESSAGES / HISTÓRICO DE CHAT)
-- Armazena o histórico individual de mensagens do chat com a IA
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.ai_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  session_id TEXT,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'model', 'ai', 'system')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- 10. TABELA DE FEEDBACKS & AVALIAÇÕES (FEEDBACKS)
-- Armazena feedbacks, notas e sugestões enviadas pelos usuários
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.feedbacks (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name TEXT NOT NULL,
  role TEXT DEFAULT 'Comerciante',
  comment TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ==============================================================================
-- ÍNDICES DE DESEMPENHO (PERFORMANCE INDEXES)
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_products_user_id ON public.products(user_id);
CREATE INDEX IF NOT EXISTS idx_sales_user_id ON public.sales(user_id);
CREATE INDEX IF NOT EXISTS idx_sales_date ON public.sales(date);
CREATE INDEX IF NOT EXISTS idx_expenses_user_id ON public.expenses(user_id);
CREATE INDEX IF NOT EXISTS idx_expenses_date ON public.expenses(date);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_debts_user_id ON public.debts(user_id);
CREATE INDEX IF NOT EXISTS idx_my_debts_user_id ON public.my_debts(user_id);
CREATE INDEX IF NOT EXISTS idx_chat_sessions_user_id ON public.chat_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_messages_user_id ON public.ai_messages(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_messages_user_session ON public.ai_messages(user_id, session_id);
CREATE INDEX IF NOT EXISTS idx_ai_messages_created ON public.ai_messages(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedbacks_created ON public.feedbacks(created_at DESC);

-- ==============================================================================
-- HABILITAR ROW LEVEL SECURITY (RLS) EM TODAS AS TABELAS
-- Garantia de isolamento total de dados entre diferentes usuários
-- ==============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.debts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.my_debts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedbacks ENABLE ROW LEVEL SECURITY;

-- ==============================================================================
-- POLÍTICAS RLS (ROW LEVEL SECURITY POLICIES)
-- Permite leitura, inserção, atualização e exclusão apenas dos próprios dados
-- ==============================================================================

-- 1. Políticas da tabela PROFILES
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- 2. Políticas da tabela PRODUCTS
DROP POLICY IF EXISTS "Users own products" ON public.products;
CREATE POLICY "Users own products"
  ON public.products FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3. Políticas da tabela SALES
DROP POLICY IF EXISTS "Users own sales" ON public.sales;
CREATE POLICY "Users own sales"
  ON public.sales FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 4. Políticas da tabela EXPENSES
DROP POLICY IF EXISTS "Users own expenses" ON public.expenses;
CREATE POLICY "Users own expenses"
  ON public.expenses FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 5. Políticas da tabela TRANSACTIONS
DROP POLICY IF EXISTS "Users own transactions" ON public.transactions;
CREATE POLICY "Users own transactions"
  ON public.transactions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 6. Políticas da tabela DEBTS
DROP POLICY IF EXISTS "Users own debts" ON public.debts;
CREATE POLICY "Users own debts"
  ON public.debts FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 7. Políticas da tabela MY_DEBTS
DROP POLICY IF EXISTS "Users own my_debts" ON public.my_debts;
CREATE POLICY "Users own my_debts"
  ON public.my_debts FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 8. Políticas da tabela CHAT_SESSIONS
DROP POLICY IF EXISTS "Users own chat_sessions" ON public.chat_sessions;
CREATE POLICY "Users own chat_sessions"
  ON public.chat_sessions FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 9. Políticas da tabela AI_MESSAGES
DROP POLICY IF EXISTS "Users own ai_messages" ON public.ai_messages;
CREATE POLICY "Users own ai_messages"
  ON public.ai_messages FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 10. Políticas da tabela FEEDBACKS
DROP POLICY IF EXISTS "Permitir leitura publica de feedbacks" ON public.feedbacks;
CREATE POLICY "Permitir leitura publica de feedbacks"
  ON public.feedbacks FOR SELECT
  TO public
  USING (true);

DROP POLICY IF EXISTS "Permitir insercao de feedbacks" ON public.feedbacks;
CREATE POLICY "Permitir insercao de feedbacks"
  ON public.feedbacks FOR INSERT
  TO public
  WITH CHECK (true);

-- ==============================================================================
-- 9. CONFIGURAÇÃO DE BUCKET DE STORAGE E POLÍTICAS RLS (STORAGE.OBJECTS)
-- Cria o bucket 'avatars' (ou 'uploads') e garante que APENAS usuários logados façam upload
-- ==============================================================================

-- Criar o bucket se não existir (Bucket público para visualizar imagens)
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Nota: O RLS em 'storage.objects' já vem ativado por padrão no Supabase.
-- Não utilize 'ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY' pois a tabela pertence ao schema do Supabase.

-- Política 1: PERMITIR LEITURA PÚBLICA (Qualquer pessoa pode ver as imagens salvas)
DROP POLICY IF EXISTS "Permitir leitura publica de avatars" ON storage.objects;
CREATE POLICY "Permitir leitura publica de avatars"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'avatars');

-- Política 2: PERMITIR UPLOAD (INSERT) APENAS PARA USUÁRIOS AUTENTICADOS (LOGADOS)
DROP POLICY IF EXISTS "Apenas usuarios logados podem fazer upload em avatars" ON storage.objects;
CREATE POLICY "Apenas usuarios logados podem fazer upload em avatars"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'avatars');

-- Política 3: PERMITIR ATUALIZAÇÃO (UPDATE) E DELEÇÃO (DELETE) APENAS DO PRÓPRIO USUÁRIO
DROP POLICY IF EXISTS "Apenas dono do arquivo pode atualizar avatars" ON storage.objects;
CREATE POLICY "Apenas dono do arquivo pode atualizar avatars"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'avatars' AND auth.uid() = owner);

DROP POLICY IF EXISTS "Apenas dono do arquivo pode deletar avatars" ON storage.objects;
CREATE POLICY "Apenas dono do arquivo pode deletar avatars"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'avatars' AND auth.uid() = owner);


