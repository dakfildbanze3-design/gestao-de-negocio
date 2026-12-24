'use client';

import React from 'react';
import { Copy, Check } from 'lucide-react';
import { ChatMessage, ChatSession } from '@/lib/memoryService';
import { ViewTab } from '@/types/business';
import { FormattedResponseText } from './FormattedResponseText';
import { getOneWordStatus } from './chatUtils';

interface ChatMessageListProps {
  messages: ChatMessage[];
  sessions: ChatSession[];
  isLoading: boolean;
  isDarkMode: boolean;
  copiedMsgId: string | null;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  onSelectSession: (session: ChatSession) => void;
  onCopyUserMsg: (text: string, imagePreview?: string, msgId?: string) => void;
  onNavigateToProduct: (prodId: string) => void;
  onNavigateToTab?: (tab: ViewTab) => void;
}

export const ChatMessageList: React.FC<ChatMessageListProps> = ({
  messages,
  sessions,
  isLoading,
  isDarkMode,
  copiedMsgId,
  messagesEndRef,
  onSelectSession,
  onCopyUserMsg,
  onNavigateToProduct,
  onNavigateToTab,
}) => {
  if (messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-2 gap-3 overflow-y-auto">
        <div className="flex flex-col items-center gap-1.5 max-w-sm">
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-gray-900 dark:text-white">
            Em que posso ajudar?
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium">
            Pergunte sobre suas vendas, reposição de estoque, despesas ou estratégias para o seu negócio.
          </p>
        </div>

        {sessions.length > 0 && (
          <div className="w-full max-w-md flex flex-col gap-2 mt-2 text-left">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Conversas Anteriores
              </span>
              <span className="text-xs text-gray-400 font-medium">
                {sessions.length} {sessions.length === 1 ? 'conversa' : 'conversas'}
              </span>
            </div>
            <div className="flex flex-col gap-2 max-h-[40vh] overflow-y-auto pr-0.5">
              {sessions.map((session) => {
                const lastMsg =
                  session.messages && session.messages.length > 0
                    ? session.messages[session.messages.length - 1]
                    : null;
                const snippet = lastMsg ? lastMsg.text.replace(/[*#_•\-]/g, '').trim() : '';
                const msgCount = session.messages ? session.messages.length : 0;

                return (
                  <div
                    key={session.id}
                    onClick={() => onSelectSession(session)}
                    className="p-3 rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:border-blue-500 dark:hover:border-blue-500 transition-colors pressable cursor-pointer flex flex-col items-start gap-1 shadow-2xs group"
                  >
                    <div className="w-full flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-gray-900 dark:text-white truncate">
                        {session.title || 'Conversa'}
                      </span>
                      <span className="text-xs text-gray-400 font-medium shrink-0">
                        {session.date}
                      </span>
                    </div>
                    {snippet && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 truncate w-full">
                        {snippet}
                      </p>
                    )}
                    <div className="w-full flex items-center justify-between pt-1">
                      <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 group-hover:underline">
                        Abrir conversa →
                      </span>
                      {msgCount > 0 && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-zinc-700 text-gray-600 dark:text-gray-300 font-medium">
                          {msgCount} {msgCount === 1 ? 'mensagem' : 'mensagens'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-4">
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={`flex items-start ${
            msg.role === 'user' ? 'justify-end' : 'justify-start w-full'
          }`}
        >
          <div
            className={`flex flex-col gap-1 ${
              msg.role === 'user' ? 'items-end max-w-[85%] mr-[10px]' : 'items-start w-full'
            }`}
          >
            <div className="w-full">
              {msg.role === 'user' ? (
                <div className="flex flex-col items-end gap-1 w-full">
                  <div className="bg-gray-100 dark:bg-zinc-800 text-gray-900 dark:text-gray-100 font-medium text-base sm:text-lg leading-relaxed p-3 rounded-2xl rounded-tr-xs shadow-2xs w-fit max-w-full">
                    {msg.imagePreview && (
                      <div className="relative group/img mb-2">
                        <img
                          src={msg.imagePreview}
                          alt="Imagem Anexada"
                          className="max-w-full max-h-[360px] w-auto h-auto rounded-xl object-contain border border-gray-300 dark:border-gray-700 cursor-pointer"
                          onClick={() => onCopyUserMsg(msg.text, msg.imagePreview, msg.id)}
                        />
                      </div>
                    )}
                    {msg.text && <p className="whitespace-pre-wrap text-left">{msg.text}</p>}
                  </div>

                  <div className="flex items-center justify-end gap-2 text-xs font-semibold text-gray-400 dark:text-gray-500 pt-0.5 px-1">
                    {msg.timestamp && (
                      <span className="text-xs font-medium text-gray-400 dark:text-gray-500">
                        {msg.timestamp}
                      </span>
                    )}
                    <button
                      onClick={() => onCopyUserMsg(msg.text, msg.imagePreview, msg.id)}
                      className="flex items-center gap-1 hover:text-gray-900 dark:hover:text-white transition-colors p-0.5"
                      title="Copiar mensagem ou imagem"
                    >
                      {copiedMsgId === msg.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          <span className="text-emerald-500 font-bold text-xs">Copiado</span>
                        </>
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              ) : (
                <FormattedResponseText
                  text={msg.text}
                  isDarkMode={isDarkMode}
                  timestamp={msg.timestamp}
                  onNavigateToProduct={onNavigateToProduct}
                  onNavigateToTab={onNavigateToTab}
                />
              )}
            </div>
          </div>
        </div>
      ))}

      {isLoading && (
        <div className="flex items-center gap-2 py-1.5 px-1 text-xs font-bold w-fit">
          <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="spinnerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#2563eb" />
                <stop offset="100%" stopColor="#ec4899" />
              </linearGradient>
            </defs>
            <circle cx="12" cy="12" r="9" stroke="url(#spinnerGradient)" strokeWidth="3" strokeDasharray="36 18" strokeLinecap="round" />
          </svg>
          <span className="text-gray-900 dark:text-gray-100 font-bold text-xs">
            {(() => {
              const lastUser = [...messages].reverse().find((m) => m.role === 'user');
              return lastUser ? getOneWordStatus(lastUser.text) : 'Processando...';
            })()}
          </span>
        </div>
      )}

      <div ref={messagesEndRef} />
    </div>
  );
};
