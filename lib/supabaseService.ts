import { getSupabaseClient, isSupabaseConfigured } from './supabase';
import { Product, Transaction, Debt, MyDebt } from '@/types/business';
import { ChatSession, ChatMessage } from './memoryService';
import { AuthChangeEvent, Session, User } from '@supabase/supabase-js';

let currentSessionCache: Session | null = null;
let currentUserCache: User | null = null;
let currentUserIdCache: string | null = null;
let pendingSessionPromise: Promise<Session | null> | null = null;
let isExplicitSignOut = false;

async function getAuthenticatedUserId(): Promise<string | null> {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return null;
  }

  if (currentUserIdCache) {
    return currentUserIdCache;
  }

  if (pendingSessionPromise) {
    const session = await pendingSessionPromise;
    return session?.user?.id ?? currentUserIdCache ?? null;
  }

  try {
    pendingSessionPromise = (async () => {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        console.warn('[AUTH] Erro na verificação da sessão (429 ou rede):', error.message || error);
        return currentSessionCache;
      }

      if (data.session?.user) {
        currentSessionCache = data.session;
        currentUserCache = data.session.user;
        currentUserIdCache = data.session.user.id;
      }
      return currentSessionCache;
    })();

    const session = await pendingSessionPromise;
    return session?.user?.id ?? currentUserIdCache ?? null;
  } catch (error) {
    console.warn('[AUTH] Exceção ao verificar autenticação:', error);
    return currentUserIdCache ?? null;
  } finally {
    pendingSessionPromise = null;
  }
}

export const supabaseService = {
  isReady(): boolean {
    return isSupabaseConfigured();
  },

  async getAccessToken(): Promise<string | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) return currentSessionCache?.access_token ?? null;
      if (data.session) {
        currentSessionCache = data.session;
        currentUserCache = data.session.user;
        currentUserIdCache = data.session.user.id;
        return data.session.access_token ?? null;
      }
      return null;
    } catch {
      return currentSessionCache?.access_token ?? null;
    }
  },

  // AUTHENTICATION
  async signUpWithPassword(
    email: string,
    password: string,
    metadata?: { full_name?: string; avatar_url?: string }
  ): Promise<{ success: boolean; message: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { success: false, message: 'Supabase não configurado. Por favor, configure o Supabase para utilizar autenticação real.' };
    }
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: metadata?.full_name || '',
            name: metadata?.full_name || '',
            avatar_url: metadata?.avatar_url || '',
          },
        },
      });
      if (error) return { success: false, message: error.message };

      if (data.user) {
        try {
          await supabase.from('profiles').upsert({
            id: data.user.id,
            full_name: metadata?.full_name || '',
            avatar_url: metadata?.avatar_url || '',
            email: email,
            updated_at: new Date().toISOString(),
          });
        } catch (profileErr) {
          console.log('Profiles table upsert error:', profileErr);
        }

        if (!data.session) {
          await supabase.auth.signInWithPassword({ email, password });
        }
      }

      return { success: true, message: 'Conta criada e perfil registrado no banco com sucesso!' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Erro ao criar conta.' };
    }
  },

  async signInWithPassword(email: string, password: string): Promise<{ success: boolean; message: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { success: false, message: 'Supabase não configurado. Por favor, configure o Supabase para utilizar autenticação real.' };
    }
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) return { success: false, message: error.message };
      if (data.session?.user) {
        isExplicitSignOut = false;
        currentSessionCache = data.session;
        currentUserCache = data.session.user;
        currentUserIdCache = data.session.user.id;
      }
      return { success: true, message: 'Login efetuado com sucesso!' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Erro ao fazer login.' };
    }
  },

  async signInWithEmail(email: string): Promise<{ success: boolean; message: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, message: 'Supabase não configurado.' };
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
        },
      });
      if (error) return { success: false, message: error.message };
      return { success: true, message: 'Link de acesso enviado para o seu e-mail!' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Erro ao enviar link de acesso.' };
    }
  },

  async signInWithGoogle(): Promise<{ success: boolean; message: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, message: 'Supabase não configurado.' };
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
        },
      });
      if (error) return { success: false, message: error.message };
      return { success: true, message: 'Redirecionando para o Google...' };
    } catch (err: any) {
      return { success: false, message: err.message || 'Erro ao autenticar com Google.' };
    }
  },

  async signOut(): Promise<boolean> {
    isExplicitSignOut = true;
    currentSessionCache = null;
    currentUserCache = null;
    currentUserIdCache = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('local_user_session');
    }
    const supabase = getSupabaseClient();
    if (!supabase) return true;
    try {
      const { error } = await supabase.auth.signOut();
      return !error;
    } catch {
      return false;
    }
  },

  async getCurrentUser(): Promise<User | null> {
    const supabase = getSupabaseClient();

    if (!supabase) {
      return null;
    }

    if (currentUserCache) {
      return currentUserCache;
    }

    const userId = await getAuthenticatedUserId();
    if (userId) {
      return currentUserCache;
    }

    return null;
  },

  onAuthStateChange(callback: (event: AuthChangeEvent, session: Session | null) => void) {
    const supabase = getSupabaseClient();
    if (!supabase) {
      queueMicrotask(() => callback('INITIAL_SESSION', null));
      return { unsubscribe: () => {} };
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user) {
        isExplicitSignOut = false;
        currentSessionCache = session;
        currentUserCache = session.user;
        currentUserIdCache = session.user.id;
        callback(event, session);
      } else if (event === 'SIGNED_OUT' || !session) {
        if (isExplicitSignOut) {
          currentSessionCache = null;
          currentUserCache = null;
          currentUserIdCache = null;
          isExplicitSignOut = false;
          callback('SIGNED_OUT', null);
        } else if (currentUserCache) {
          console.warn('[AUTH] Sessão nula temporária/429 ignorada para evitar logout automático:', event);
          callback('TOKEN_REFRESHED', currentSessionCache);
        } else {
          currentSessionCache = null;
          currentUserCache = null;
          currentUserIdCache = null;
          callback(event, null);
        }
      } else {
        callback(event, session);
      }
    });

    return subscription;
  },

  // Test connection
  async testConnection(): Promise<{ success: boolean; message: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      return { success: false, message: 'URL ou Anon Key do Supabase não configurados.' };
    }
    try {
      const { error } = await supabase.from('products').select('id').limit(1);
      if (error) {
        if (error.code === '42P01') {
          return {
            success: false,
            message: 'Conectado ao Supabase, mas as tabelas ainda não foram criadas. Execute o script schema.sql no SQL Editor!',
          };
        }
        return { success: false, message: `Erro ao conectar: ${error.message}` };
      }
      return { success: true, message: 'Conexão com o banco de dados Supabase realizada com sucesso!' };
    } catch (err: any) {
      return { success: false, message: `Falha na conexão: ${err.message || err}` };
    }
  },

  // PRODUCTS
  async fetchProducts(): Promise<Product[] | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    const userId = await getAuthenticatedUserId();
    if (!userId) return []; // Not logged in -> no records

    try {
      const { data, error } = await supabase.from('products').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      if (error || !data) return null;
      return data.map((p: any) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        category: p.category,
        quantity: Number(p.quantity),
        minQuantity: Number(p.min_quantity),
        purchasePrice: Number(p.purchase_price),
        salePrice: Number(p.sale_price),
        unit: p.unit,
        description: p.description || '',
        paymentMethod: p.payment_method || '',
      }));
    } catch {
      return null;
    }
  },

  async upsertProduct(product: Product): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) {
      console.warn('[SUPABASE] Cliente Supabase não inicializado ao atualizar produto:', product.name);
      return false;
    }
    const userId = await getAuthenticatedUserId();
    if (!userId) {
      console.warn('[SUPABASE] Usuário não autenticado para escrita de produto:', product.name);
      return false; // Prevent saving if not logged in
    }

    try {
      const { error } = await supabase.from('products').upsert({
        id: product.id,
        user_id: userId,
        sku: product.sku,
        name: product.name,
        category: product.category || 'Geral',
        quantity: Number(product.quantity) || 0,
        min_quantity: Number(product.minQuantity) || 5,
        purchase_price: Number(product.purchasePrice) || 0,
        sale_price: Number(product.salePrice) || 0,
        unit: product.unit || 'un',
        description: product.description || null,
        payment_method: product.paymentMethod || null,
        updated_at: new Date().toISOString(),
      });
      if (error) {
        console.error('[SUPABASE] Erro ao salvar produto no Supabase:', error.message, error.details);
        return false;
      }
      return true;
    } catch (err) {
      console.error('[SUPABASE] Exceção ao atualizar produto:', err);
      return false;
    }
  },

  async deleteProduct(id: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    const userId = await getAuthenticatedUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase.from('products').delete().eq('id', id).eq('user_id', userId);
      return !error;
    } catch {
      return false;
    }
  },

  // TRANSACTIONS
  async fetchTransactions(): Promise<Transaction[] | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    const userId = await getAuthenticatedUserId();
    if (!userId) return [];

    try {
      const { data, error } = await supabase.from('transactions').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      if (error || !data) return null;
      return data.map((t: any) => ({
        id: t.id,
        date: t.date,
        type: t.type,
        category: t.category,
        description: t.description,
        amount: Number(t.amount),
        paymentMethod: t.payment_method,
        productId: t.product_id || undefined,
        quantity: t.quantity ? Number(t.quantity) : undefined,
      }));
    } catch {
      return null;
    }
  },

  async upsertTransaction(tx: Transaction): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    const userId = await getAuthenticatedUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase.from('transactions').upsert({
        id: tx.id,
        user_id: userId,
        date: tx.date,
        type: tx.type,
        category: tx.category,
        description: tx.description,
        amount: tx.amount,
        payment_method: tx.paymentMethod,
        product_id: tx.productId || null,
        quantity: tx.quantity || null,
      });
      return !error;
    } catch {
      return false;
    }
  },

  async deleteTransaction(id: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    const userId = await getAuthenticatedUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase.from('transactions').delete().eq('id', id).eq('user_id', userId);
      return !error;
    } catch {
      return false;
    }
  },

  // DEBTS
  async fetchDebts(): Promise<Debt[] | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    const userId = await getAuthenticatedUserId();
    if (!userId) return [];

    try {
      const { data, error } = await supabase.from('debts').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      if (error || !data) return null;
      return data.map((d: any) => ({
        id: d.id,
        clientName: d.client_name,
        phone: d.phone,
        amount: Number(d.amount),
        description: d.description,
        date: d.date,
        status: d.status,
        dueDate: d.due_date,
      }));
    } catch {
      return null;
    }
  },

  async upsertDebt(debt: Debt): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    const userId = await getAuthenticatedUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase.from('debts').upsert({
        id: debt.id,
        user_id: userId,
        client_name: debt.clientName,
        phone: debt.phone || null,
        amount: debt.amount,
        description: debt.description,
        date: debt.date,
        status: debt.status,
        due_date: debt.dueDate || null,
      });
      return !error;
    } catch {
      return false;
    }
  },

  async deleteDebt(id: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    const userId = await getAuthenticatedUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase.from('debts').delete().eq('id', id).eq('user_id', userId);
      return !error;
    } catch {
      return false;
    }
  },

  // MY DEBTS
  async fetchMyDebts(): Promise<MyDebt[] | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    const userId = await getAuthenticatedUserId();
    if (!userId) return [];

    try {
      const { data, error } = await supabase.from('my_debts').select('*').eq('user_id', userId).order('created_at', { ascending: false });
      if (error || !data) return null;
      return data.map((d: any) => ({
        id: d.id,
        creditorName: d.creditor_name,
        phone: d.phone,
        amount: Number(d.amount),
        description: d.description,
        date: d.date,
        status: d.status,
        dueDate: d.due_date,
      }));
    } catch {
      return null;
    }
  },

  async upsertMyDebt(debt: MyDebt): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    const userId = await getAuthenticatedUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase.from('my_debts').upsert({
        id: debt.id,
        user_id: userId,
        creditor_name: debt.creditorName,
        phone: debt.phone || null,
        amount: debt.amount,
        description: debt.description,
        date: debt.date,
        status: debt.status,
        due_date: debt.dueDate || null,
      });
      return !error;
    } catch {
      return false;
    }
  },

  async deleteMyDebt(id: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    const userId = await getAuthenticatedUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase.from('my_debts').delete().eq('id', id).eq('user_id', userId);
      return !error;
    } catch {
      return false;
    }
  },

  // CHAT SESSIONS & AI MESSAGES
  async fetchAiMessages(sessionId?: string, limit: number = 50): Promise<ChatMessage[] | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    const userId = await getAuthenticatedUserId();
    if (!userId) return [];

    try {
      let query = supabase
        .from('ai_messages')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })
        .limit(limit);

      if (sessionId) {
        query = query.eq('session_id', sessionId);
      }

      const { data, error } = await query;
      if (error || !data) return null;

      return data.map((m: any) => ({
        id: m.id,
        role: (m.role === 'assistant' || m.role === 'model' || m.role === 'ai') ? 'ai' : 'user',
        text: m.content,
        timestamp: m.created_at ? new Date(m.created_at).toLocaleTimeString('pt-MZ', { hour: '2-digit', minute: '2-digit' }) : '',
      }));
    } catch (err) {
      console.error('Erro ao buscar mensagens da IA no Supabase:', err);
      return null;
    }
  },

  async saveAiMessage(msg: { id?: string; sessionId?: string; role: 'user' | 'ai' | 'assistant'; text: string }): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    const userId = await getAuthenticatedUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase.from('ai_messages').insert({
        user_id: userId,
        session_id: msg.sessionId || null,
        role: msg.role === 'ai' ? 'assistant' : msg.role,
        content: msg.text,
        created_at: new Date().toISOString(),
      });
      return !error;
    } catch (err) {
      console.error('Erro ao guardar mensagem de IA no Supabase:', err);
      return false;
    }
  },

  async deleteAiMessages(sessionId?: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    const userId = await getAuthenticatedUserId();
    if (!userId) return false;

    try {
      let query = supabase.from('ai_messages').delete().eq('user_id', userId);
      if (sessionId) {
        query = query.eq('session_id', sessionId);
      }
      const { error } = await query;
      return !error;
    } catch {
      return false;
    }
  },

  async fetchChatSessions(): Promise<ChatSession[] | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    const userId = await getAuthenticatedUserId();
    if (!userId) return [];

    try {
      const { data, error } = await supabase
        .from('chat_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false });
      if (error || !data) return null;
      return data.map((s: any) => ({
        id: s.id,
        userId: s.user_id,
        title: s.title,
        date: s.date,
        updatedAt: Number(s.updated_at),
        messages: s.messages || [],
        summary: s.summary,
      }));
    } catch {
      return null;
    }
  },

  async saveChatSession(session: ChatSession): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    const userId = await getAuthenticatedUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase.from('chat_sessions').upsert({
        id: session.id,
        user_id: userId,
        title: session.title,
        date: session.date,
        updated_at: session.updatedAt || Date.now(),
        messages: session.messages,
        summary: session.summary || null,
      });
      return !error;
    } catch {
      return false;
    }
  },

  async deleteChatSession(sessionId: string): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    const userId = await getAuthenticatedUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase
        .from('chat_sessions')
        .delete()
        .eq('id', sessionId)
        .eq('user_id', userId);
      return !error;
    } catch {
      return false;
    }
  },

  async getProfile(userId: string): Promise<any> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    try {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
      if (error) return null;
      return data;
    } catch {
      return null;
    }
  },

  // STORE & BUSINESS SETTINGS
  async fetchSettings(): Promise<{ storeName: string; currency: string; taxRate: number } | null> {
    const supabase = getSupabaseClient();
    if (!supabase) return null;
    const userId = await getAuthenticatedUserId();
    if (!userId) return null;

    try {
      const { data, error } = await supabase
        .from('settings')
        .select('store_name, currency, tax_rate')
        .eq('user_id', userId)
        .maybeSingle();

      if (error || !data) return null;

      return {
        storeName: data.store_name || 'Gestão de Estoque & Vendas',
        currency: data.currency || 'MT (Meticais)',
        taxRate: Number(data.tax_rate) || 0,
      };
    } catch (e) {
      console.warn('[SETTINGS] Erro ao carregar configurações do banco de dados:', e);
      return null;
    }
  },

  async saveSettings(settings: { storeName: string; currency: string; taxRate: number }): Promise<boolean> {
    const supabase = getSupabaseClient();
    if (!supabase) return false;
    const userId = await getAuthenticatedUserId();
    if (!userId) return false;

    try {
      const { error } = await supabase.from('settings').upsert(
        {
          user_id: userId,
          store_name: settings.storeName,
          currency: settings.currency,
          tax_rate: settings.taxRate,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' }
      );

      if (error) {
        console.warn('[SETTINGS] Erro ao gravar configurações no banco de dados:', error);
        return false;
      }
      return true;
    } catch (e) {
      console.warn('[SETTINGS] Exceção ao gravar configurações:', e);
      return false;
    }
  },

  // BULK SYNC
  async syncAllToSupabase(products: Product[], transactions: Transaction[], debts: Debt[], myDebts: MyDebt[]): Promise<{ success: boolean; message: string }> {
    const supabase = getSupabaseClient();
    if (!supabase) return { success: false, message: 'Supabase não está configurado.' };
    const userId = await getAuthenticatedUserId();
    if (!userId) return { success: false, message: 'Faça login para sincronizar dados com o Supabase.' };

    try {
      for (const p of products) await this.upsertProduct(p);
      for (const t of transactions) await this.upsertTransaction(t);
      for (const d of debts) await this.upsertDebt(d);
      for (const md of myDebts) await this.upsertMyDebt(md);
      return { success: true, message: 'Todos os dados foram sincronizados com o Supabase!' };
    } catch (err: any) {
      return { success: false, message: `Erro durante a sincronização: ${err.message || err}` };
    }
  }
};
