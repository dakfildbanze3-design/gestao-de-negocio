export interface ChatMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  timestamp: string;
  imagePreview?: string;
}

export interface ChatSession {
  id: string;
  userId?: string;
  title: string;
  date: string;
  updatedAt?: number;
  messages: ChatMessage[];
  summary?: string;
}

export interface LongTermMemory {
  userName?: string;
  businessName?: string;
  language?: string;
  preferences: string[];
  keyFacts: string[];
  goals: string[];
  lastUpdated: string;
}

const SESSIONS_STORAGE_KEY = 'gestao_ai_chat_sessions';
const LONG_TERM_MEMORY_KEY = 'gestao_ai_long_term_memory';
const DEFAULT_USER_ID = 'user-dakfildbanze0';

// Helper to safely get item from localStorage
export const getStoredSessions = (userId: string = DEFAULT_USER_ID): ChatSession[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`${SESSIONS_STORAGE_KEY}_${userId}`);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error loading chat sessions:', err);
    return [];
  }
};

// Helper to save sessions
export const saveStoredSessions = (sessions: ChatSession[], userId: string = DEFAULT_USER_ID): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${SESSIONS_STORAGE_KEY}_${userId}`, JSON.stringify(sessions));
  } catch (err) {
    console.error('Error saving chat sessions:', err);
  }
};

// Helper to get Long Term Memory
export const getLongTermMemory = (userId: string = DEFAULT_USER_ID): LongTermMemory => {
  if (typeof window === 'undefined') {
    return {
      preferences: [],
      keyFacts: [],
      goals: [],
      lastUpdated: new Date().toISOString(),
    };
  }
  try {
    const raw = localStorage.getItem(`${LONG_TERM_MEMORY_KEY}_${userId}`);
    if (!raw) {
      const initial: LongTermMemory = {
        userName: 'Dakfild Banze',
        businessName: 'Gestão & Vendas',
        language: 'Português (Moçambique)',
        preferences: ['Comunicação clara e objetiva', 'Foco em lucro e controle de estoque'],
        keyFacts: ['Atua no mercado moçambicano', 'Utiliza Meticais (MT)'],
        goals: ['Aumentar vendas diárias', 'Manter controle rigoroso de estoque e dívidas'],
        lastUpdated: new Date().toISOString(),
      };
      localStorage.setItem(`${LONG_TERM_MEMORY_KEY}_${userId}`, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error loading long-term memory:', err);
    return {
      preferences: [],
      keyFacts: [],
      goals: [],
      lastUpdated: new Date().toISOString(),
    };
  }
};

// Helper to update Long Term Memory
export const saveLongTermMemory = (memory: LongTermMemory, userId: string = DEFAULT_USER_ID): void => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${LONG_TERM_MEMORY_KEY}_${userId}`, JSON.stringify(memory));
  } catch (err) {
    console.error('Error saving long term memory:', err);
  }
};

// Client-side helper to condense older messages into a summary when history is long (>10 messages)
export const summarizeConversationHistory = (messages: ChatMessage[]): {
  recentMessages: ChatMessage[];
  summaryText: string;
} => {
  if (messages.length <= 10) {
    return {
      recentMessages: messages,
      summaryText: '',
    };
  }

  // Take older messages (excluding last 8)
  const olderMessages = messages.slice(0, messages.length - 8);
  const recentMessages = messages.slice(messages.length - 8);

  // Generate a concise bulleted summary of older dialogue points
  const summaryText = olderMessages
    .map((m) => `${m.role === 'user' ? 'Utilizador' : 'IA'}: ${m.text.substring(0, 100)}`)
    .join('\n');

  return {
    recentMessages,
    summaryText: `RESUMO DO HISTÓRICO ANTERIOR DA CONVERSA:\n${summaryText}`,
  };
};
