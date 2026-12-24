'use client';

import React, { useState, useRef, useEffect } from 'react';
import { notify } from '@/components/Feedback';
import { Menu, SquarePen, Share2 } from 'lucide-react';
import { Product, Transaction, Debt, MyDebt, ViewTab } from '@/types/business';
import { supabaseService } from '@/lib/supabaseService';
import {
  ChatMessage,
  ChatSession,
  LongTermMemory,
  getLongTermMemory,
  saveLongTermMemory,
  summarizeConversationHistory,
} from '@/lib/memoryService';
import { ChatSidebar } from './chat/ChatSidebar';
import { ChatMessageList } from './chat/ChatMessageList';
import { ChatComposer } from './chat/ChatComposer';
import { fileToDataUri } from './chat/chatUtils';

interface ChatViewProps {
  products: Product[];
  transactions: Transaction[];
  debts: Debt[];
  myDebts: MyDebt[];
  isDarkMode: boolean;
  onBackToDashboard: () => void;
  onExecuteAIAction?: (
    action: unknown
  ) =>
    | Promise<{ success: boolean; message: string; actionType: string }>
    | { success: boolean; message: string; actionType: string }
    | void;
  user?: {
    id?: string;
    email?: string;
    user_metadata?: { full_name?: string; name?: string };
  } | null;
  onOpenAuth?: (initialMode?: 'login' | 'register') => void;
  onOpenProductDetail?: (product: Product) => void;
  onNavigateToTab?: (tab: ViewTab, highlightedId?: string) => void;
}

export const ChatView: React.FC<ChatViewProps> = ({
  products,
  transactions,
  debts,
  myDebts,
  isDarkMode,
  onBackToDashboard,
  onExecuteAIAction,
  user,
  onOpenAuth,
  onOpenProductDetail,
  onNavigateToTab,
}) => {
  const [message, setMessage] = useState('');
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [attachedFilePreview, setAttachedFilePreview] = useState<string | null>(null);
  const [shareToast, setShareToast] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);

  const [longTermMemory, setLongTermMemory] = useState<LongTermMemory>(() => getLongTermMemory());
  const [userProfile, setUserProfile] = useState<{ full_name?: string; business_name?: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const hasLoadedUserSessionsRef = useRef<string | null>(null);

  useEffect(() => {
    if (user?.id && supabaseService.isReady()) {
      supabaseService.getProfile(user.id).then((p) => {
        if (p) setUserProfile(p);
      });
    }
  }, [user?.id]);

  useEffect(() => {
    const loadSessions = async () => {
      if (user?.id && supabaseService.isReady()) {
        if (hasLoadedUserSessionsRef.current === user.id) return;
        hasLoadedUserSessionsRef.current = user.id;

        const [spSessions, spAiMsgs] = await Promise.all([
          supabaseService.fetchChatSessions().catch(() => null),
          supabaseService.fetchAiMessages().catch(() => null),
        ]);

        if (spSessions && spSessions.length > 0) {
          setSessions(spSessions);
          setCurrentSessionId(null);
          setMessages([]);
        } else if (spAiMsgs && spAiMsgs.length > 0) {
          const defaultSession: ChatSession = {
            id: `session-default-${user.id}`,
            userId: user.id,
            title: 'Histórico de Mensagens',
            date: new Date().toLocaleDateString('pt-MZ', { day: '2-digit', month: '2-digit' }),
            updatedAt: Date.now(),
            messages: spAiMsgs,
          };
          setSessions([defaultSession]);
          setCurrentSessionId(null);
          setMessages([]);
        }
      }
    };
    loadSessions();
  }, [user?.id]);

  useEffect(() => {
    if (sessions.length > 0 && user?.id && supabaseService.isReady()) {
      sessions.forEach((s) => {
        supabaseService.saveChatSession(s);
      });
    }
  }, [sessions, user?.id]);

  useEffect(() => {
    saveLongTermMemory(longTermMemory);
  }, [longTermMemory]);

  useEffect(() => {
    if (!message && textareaRef.current) {
      textareaRef.current.style.height = '48px';
    }
  }, [message]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleNavigateToProduct = (prodId: string) => {
    const cleanId = prodId.toLowerCase().trim();
    const foundProduct = products.find(
      (p) =>
        p.id.toLowerCase() === cleanId ||
        p.sku.toLowerCase() === cleanId ||
        p.name.toLowerCase().includes(cleanId) ||
        cleanId.includes(p.name.toLowerCase())
    );

    if (foundProduct) {
      if (onOpenProductDetail) {
        onOpenProductDetail(foundProduct);
      } else if (onNavigateToTab) {
        onNavigateToTab('inventory', foundProduct.id);
      }
    } else if (onNavigateToTab) {
      onNavigateToTab('inventory', prodId);
    }
  };

  const handleCopyUserMsg = (text: string, imagePreview?: string, msgId?: string) => {
    const contentToCopy = text || imagePreview || '';
    if (contentToCopy) {
      navigator.clipboard.writeText(contentToCopy);
      if (msgId) {
        setCopiedMsgId(msgId);
        setTimeout(() => setCopiedMsgId(null), 2000);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAttachedFile(file);
      if (file.type.startsWith('image/')) {
        setAttachedFilePreview(URL.createObjectURL(file));
      } else {
        setAttachedFilePreview(null);
      }
    }
  };

  const removeAttachedFile = () => {
    setAttachedFile(null);
    if (attachedFilePreview) {
      URL.revokeObjectURL(attachedFilePreview);
      setAttachedFilePreview(null);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator
        .share({
          title: 'IA da Gestão',
          text: 'Consultor de Gestão de Negócios',
          url: window.location.href,
        })
        .catch(() => {});
    } else {
      navigator.clipboard.writeText(window.location.href);
      setShareToast(true);
      setTimeout(() => setShareToast(false), 2500);
    }
  };

  const handleNewChat = () => {
    if (messages.length > 0) {
      const firstUserMsg = messages.find((m) => m.role === 'user')?.text || 'Nova conversa';
      const title = firstUserMsg.length > 30 ? firstUserMsg.substring(0, 30) + '...' : firstUserMsg;
      const newSession: ChatSession = {
        id: currentSessionId || `session-${Date.now()}`,
        userId: user?.id || 'anonymous',
        title,
        date: new Date().toLocaleDateString('pt-MZ', {
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
        }),
        updatedAt: Date.now(),
        messages: [...messages],
      };

      if (user && supabaseService.isReady()) {
        supabaseService.saveChatSession(newSession);
      }

      setSessions((prev) => {
        const exists = prev.some((s) => s.id === newSession.id);
        return exists
          ? prev.map((s) => (s.id === newSession.id ? newSession : s))
          : [newSession, ...prev];
      });
    }

    setMessages([]);
    setAttachedFile(null);
    setCurrentSessionId(null);
    setIsMenuOpen(false);
  };

  const handleSelectSession = (session: ChatSession) => {
    setMessages(session.messages);
    setCurrentSessionId(session.id);
    setIsMenuOpen(false);
  };

  const handleDeleteSession = async (sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (currentSessionId === sessionId) {
      setMessages([]);
      setCurrentSessionId(null);
    }
    if (user && supabaseService.isReady()) {
      await supabaseService.deleteChatSession(sessionId);
    }
  };

  const updateSessionsList = (newMessages: ChatMessage[], sessionId: string) => {
    if (newMessages.length === 0) return;
    const firstUserMsg = newMessages.find((m) => m.role === 'user')?.text || 'Nova conversa';
    const title = firstUserMsg.length > 30 ? firstUserMsg.substring(0, 30) + '...' : firstUserMsg;

    const sessionObj: ChatSession = {
      id: sessionId,
      userId: user?.id || 'anonymous',
      title,
      date: new Date().toLocaleDateString('pt-MZ', { day: '2-digit', month: '2-digit' }),
      updatedAt: Date.now(),
      messages: newMessages,
    };

    if (user && supabaseService.isReady()) {
      supabaseService.saveChatSession(sessionObj);
    }

    setSessions((prev) => {
      const exists = prev.some((s) => s.id === sessionId);
      return exists
        ? prev.map((s) => (s.id === sessionId ? sessionObj : s))
        : [sessionObj, ...prev];
    });
  };

  const totalStockItems = products.reduce((sum, p) => sum + p.quantity, 0);
  const lowStockCount = products.filter((p) => p.quantity <= p.minQuantity).length;
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  const totalExpenses = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  const pendingDebtsToReceive = debts
    .filter((d) => d.status === 'pending')
    .reduce((sum, d) => sum + d.amount, 0);
  const pendingDebtsToPay = myDebts
    .filter((d) => d.status === 'pending')
    .reduce((sum, d) => sum + d.amount, 0);

  const handleSendMessage = async (textToSend?: string) => {
    const textInput = textToSend || message.trim();
    const currentFile = attachedFile;
    if (!textInput || isLoading) return;

    if (!user?.id) {
      if (onOpenAuth) {
        onOpenAuth('login');
      } else {
        notify(
          'Apenas utilizadores autenticados podem conversar com a IA e dar comandos ao sistema. Por favor, inicie sessão.'
        );
      }
      return;
    }

    const activeSessionId = currentSessionId || `session-${Date.now()}`;
    if (!currentSessionId) {
      setCurrentSessionId(activeSessionId);
    }

    let imageData: { mimeType: string; data: string } | null = null;
    let imagePreviewUrl: string | undefined;

    if (currentFile) {
      try {
        const fileRes = await fileToDataUri(currentFile);
        imageData = { mimeType: fileRes.mimeType, data: fileRes.data };
        if (currentFile.type.startsWith('image/')) {
          imagePreviewUrl = fileRes.previewUrl;
        }
      } catch (err) {
        console.error('Error reading attached file:', err);
      }
    }

    const userDisplayText = textInput || (currentFile ? `[Ficheiro: ${currentFile.name}]` : '');
    const timeStr = new Date().toLocaleTimeString('pt-MZ', { hour: '2-digit', minute: '2-digit' });

    const newMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: userDisplayText,
      timestamp: timeStr,
      imagePreview: imagePreviewUrl,
    };

    if (supabaseService.isReady()) {
      supabaseService.saveAiMessage({
        sessionId: activeSessionId,
        role: 'user',
        text: userDisplayText,
      });
    }

    setMessages((prev) => {
      const updated = [...prev, newMsg];
      updateSessionsList(updated, activeSessionId);
      return updated;
    });

    setMessage('');
    removeAttachedFile();
    setIsLoading(true);

    try {
      const accessToken = await supabaseService.getAccessToken();
      if (!accessToken) {
        throw new Error('Sessão expirada. Faça login novamente para continuar.');
      }

      const rawUserName =
        userProfile?.full_name ||
        user?.user_metadata?.full_name ||
        user?.user_metadata?.name ||
        user?.email?.split('@')[0] ||
        '';
      const resolvedUserName = rawUserName && rawUserName !== 'Minha Conta' ? rawUserName : '';

      const summaryContext = {
        userName: resolvedUserName,
        userEmail: user?.email,
        businessName: userProfile?.business_name || '',
        appCapabilities: [
          'Vender Produto (REGISTER_SALE)',
          'Registrar Despesa (REGISTER_EXPENSE)',
          'Registrar Receita (REGISTER_INCOME)',
          'Cadastrar Produto no Estoque (REGISTER_PRODUCT)',
          'Registrar Dívida de Cliente (REGISTER_DEBT)',
          'Registrar Conta a Pagar / Minha Dívida (REGISTER_MY_DEBT)',
          'Repor / Ajustar Estoque (ADJUST_STOCK)',
        ],
        totalProducts: products.length,
        totalStockItems,
        lowStockCount,
        totalIncome,
        totalExpenses,
        netBalance: totalIncome - totalExpenses,
        pendingDebtsToReceive,
        pendingDebtsToPay,
        allProducts: products.slice(0, 50).map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          quantity: p.quantity,
          salePrice: p.salePrice,
          purchasePrice: p.purchasePrice,
          unit: p.unit,
        })),
        recentTransactions: transactions.slice(0, 10),
        debtsList: debts.slice(0, 10).map((d) => ({
          clientName: d.clientName,
          amount: d.amount,
          status: d.status,
        })),
        myDebtsList: myDebts.slice(0, 10).map((d) => ({
          creditorName: d.creditorName,
          amount: d.amount,
          status: d.status,
        })),
      };

      const currentFullHistory = [...messages, newMsg];
      const { recentMessages, summaryText } = summarizeConversationHistory(currentFullHistory);

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          message: textInput,
          image: imageData,
          context: summaryContext,
          history: recentMessages,
          summary: summaryText,
          longTermMemory,
          sessionId: activeSessionId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 413) {
          throw new Error(
            'O ficheiro/imagem enviado excede o limite do servidor. Por favor, utilize uma imagem menor.'
          );
        }
        throw new Error(data?.text || data?.error || 'Erro na resposta da IA');
      }

      if (data.memoryUpdate) {
        setLongTermMemory((prev) => {
          const updatedFacts = [...(prev.keyFacts || [])];
          if (Array.isArray(data.memoryUpdate.newFacts)) {
            data.memoryUpdate.newFacts.forEach((fact: string) => {
              if (fact && !updatedFacts.includes(fact)) {
                updatedFacts.push(fact);
              }
            });
          }
          const nextMemory: LongTermMemory = {
            ...prev,
            userName: data.memoryUpdate.userName || prev.userName,
            businessName: data.memoryUpdate.businessName || prev.businessName,
            keyFacts: updatedFacts,
            lastUpdated: new Date().toISOString(),
          };
          saveLongTermMemory(nextMemory);
          return nextMemory;
        });
      }

      let responseText = data.text || '';

      if (Array.isArray(data.actions) && data.actions.length > 0 && onExecuteAIAction) {
        const executionResults: Array<{ success: boolean; message: string; actionType: string }> = [];
        for (const action of data.actions) {
          const res = await onExecuteAIAction(action);
          if (res) executionResults.push(res);
        }

        const failedList = executionResults.filter((r) => !r.success);
        const successList = executionResults.filter((r) => r.success);

        if (failedList.length > 0) {
          responseText = failedList.map((f) => f.message).join('\n\n');
        } else if (successList.length > 0) {
          responseText = successList.map((s) => s.message).join('\n\n');
        }
      } else if (!responseText) {
        responseText = 'Desculpe, não consegui processar seu pedido.';
      }

      const responseTimeStr = new Date().toLocaleTimeString('pt-MZ', {
        hour: '2-digit',
        minute: '2-digit',
      });

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'ai',
        text: responseText,
        timestamp: responseTimeStr,
      };

      if (supabaseService.isReady() && responseText) {
        supabaseService.saveAiMessage({
          sessionId: activeSessionId,
          role: 'ai',
          text: responseText,
        });
      }

      setMessages((prev) => {
        const updated = [...prev, aiMsg];
        updateSessionsList(updated, activeSessionId);
        return updated;
      });
    } catch (error) {
      console.error('Error fetching AI response:', error);
      const errText =
        error instanceof Error
          ? error.message
          : '• **Erro de Conexão**: Não foi possível comunicar com o servidor da IA. Verifique sua conexão e tente novamente.';
      const errMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'ai',
        text: errText.startsWith('•') ? errText : `• **Erro**: ${errText}`,
        timestamp: 'Agora',
      };
      if (supabaseService.isReady()) {
        supabaseService.saveAiMessage({
          sessionId: activeSessionId,
          role: 'ai',
          text: errMsg.text,
        });
      }
      setMessages((prev) => {
        const updated = [...prev, errMsg];
        updateSessionsList(updated, activeSessionId);
        return updated;
      });
    } finally {
      setIsLoading(false);
    }
  };

  const filteredSessions = sessions.filter((session) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      session.title.toLowerCase().includes(q) ||
      session.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  });

  const handleToggleSearch = () => {
    setIsSearchOpen((prev) => {
      if (prev) setSearchQuery('');
      return !prev;
    });
  };

  return (
    <div className="relative flex flex-row h-full w-full p-0 gap-2.5 bg-transparent text-gray-900 dark:text-gray-100 min-h-0 overflow-hidden">
      {isDesktopSidebarOpen && (
        <aside className="hidden lg:flex flex-col w-72 shrink-0 h-full p-3 gap-3 border-r border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 rounded-xl shadow-sm">
          <ChatSidebar
            sessions={filteredSessions}
            currentSessionId={currentSessionId}
            searchQuery={searchQuery}
            isSearchOpen={isSearchOpen}
            onToggleSearch={handleToggleSearch}
            onSearchChange={setSearchQuery}
            onNewChat={handleNewChat}
            onSelectSession={handleSelectSession}
            onDeleteSession={handleDeleteSession}
            onBackToDashboard={onBackToDashboard}
          />
        </aside>
      )}

      {isMenuOpen && (
        <>
          <div
            className="lg:hidden fixed inset-0 bg-black/40 z-40 transition-opacity backdrop-blur-xs"
            onClick={() => setIsMenuOpen(false)}
          />
          <div
            className={`lg:hidden fixed inset-y-0 left-0 z-50 w-72 sm:w-80 p-4 flex flex-col gap-3 shadow-2xl transition-transform ${
              isDarkMode
                ? 'bg-zinc-800 text-white border-r border-zinc-700'
                : 'bg-white text-gray-900 border-r border-gray-200'
            }`}
          >
            <ChatSidebar
              sessions={filteredSessions}
              currentSessionId={currentSessionId}
              searchQuery={searchQuery}
              isSearchOpen={isSearchOpen}
              onToggleSearch={handleToggleSearch}
              onSearchChange={setSearchQuery}
              onNewChat={() => {
                handleNewChat();
                setIsMenuOpen(false);
              }}
              onSelectSession={(s) => {
                handleSelectSession(s);
                setIsMenuOpen(false);
              }}
              onDeleteSession={handleDeleteSession}
              onBackToDashboard={onBackToDashboard}
            />
          </div>
        </>
      )}

      <div className="flex-1 flex flex-col h-full min-w-0 max-w-4xl mx-auto w-full gap-2.5 overflow-hidden">
        <div className="flex items-center justify-between py-1 px-1 h-auto relative shrink-0">
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                setIsMenuOpen((prev) => !prev);
                setIsDesktopSidebarOpen((prev) => !prev);
              }}
              className="p-2 rounded-xl transition-colors flex items-center justify-center bg-gray-200 hover:bg-gray-300 text-gray-700 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-gray-300 shadow-2xs"
              title="Menu de Conversas"
              aria-label="Menu de Conversas"
            >
              <Menu className="w-5 h-5 shrink-0" />
            </button>
          </div>

          <div className="flex-1 min-w-0 px-2 text-center">
            <h1 className="text-base sm:text-lg font-bold text-gray-800 dark:text-gray-100 truncate tracking-tight">
              {currentSessionId
                ? sessions.find((s) => s.id === currentSessionId)?.title || 'Conversa'
                : 'Nova conversa'}
            </h1>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={handleNewChat}
              className={`p-1.5 rounded-xl transition-colors flex items-center justify-center ${
                isDarkMode
                  ? 'text-gray-400 hover:text-white hover:bg-gray-800'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
              }`}
              title="Novo Chat"
              aria-label="Novo Chat"
            >
              <SquarePen className="w-5 h-5" />
            </button>

            <button
              onClick={handleShare}
              className={`p-1.5 rounded-xl transition-colors flex items-center justify-center ${
                isDarkMode
                  ? 'text-gray-400 hover:text-white hover:bg-gray-800'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
              }`}
              title="Partilhar conversa"
              aria-label="Partilhar conversa"
            >
              <Share2 className="w-5 h-5" />
            </button>
          </div>

          {shareToast && (
            <div className="absolute top-12 right-2 z-50 px-3 py-1.5 rounded-xl bg-gray-800 text-white text-xs font-semibold shadow-lg animate-fade-in">
              Link copiado para a área de transferência!
            </div>
          )}
        </div>

        <ChatMessageList
          messages={messages}
          sessions={filteredSessions}
          isLoading={isLoading}
          isDarkMode={isDarkMode}
          copiedMsgId={copiedMsgId}
          messagesEndRef={messagesEndRef}
          onSelectSession={handleSelectSession}
          onCopyUserMsg={handleCopyUserMsg}
          onNavigateToProduct={handleNavigateToProduct}
          onNavigateToTab={onNavigateToTab}
        />

        <ChatComposer
          message={message}
          isLoading={isLoading}
          isDarkMode={isDarkMode}
          isAuthenticated={Boolean(user?.id)}
          attachedFile={attachedFile}
          attachedFilePreview={attachedFilePreview}
          fileInputRef={fileInputRef}
          textareaRef={textareaRef}
          onMessageChange={setMessage}
          onFileUpload={handleFileUpload}
          onRemoveAttachedFile={removeAttachedFile}
          onSubmit={() => handleSendMessage()}
          onOpenAuth={onOpenAuth}
        />
      </div>
    </div>
  );
};
