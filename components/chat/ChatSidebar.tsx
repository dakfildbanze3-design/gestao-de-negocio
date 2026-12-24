'use client';

import React from 'react';
import { Search, SquarePen, Trash2, ArrowLeft } from 'lucide-react';
import { ChatSession } from '@/lib/memoryService';

interface ChatSidebarProps {
  sessions: ChatSession[];
  currentSessionId: string | null;
  searchQuery: string;
  isSearchOpen: boolean;
  onToggleSearch: () => void;
  onSearchChange: (q: string) => void;
  onNewChat: () => void;
  onSelectSession: (session: ChatSession) => void;
  onDeleteSession: (sessionId: string) => void;
  onBackToDashboard: () => void;
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  sessions,
  currentSessionId,
  searchQuery,
  isSearchOpen,
  onToggleSearch,
  onSearchChange,
  onNewChat,
  onSelectSession,
  onDeleteSession,
  onBackToDashboard,
}) => {
  return (
    <>
      <div className="flex items-center justify-between gap-2 shrink-0 px-1 py-1">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <button
            onClick={onToggleSearch}
            className="p-1 bg-transparent text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white transition-colors flex items-center justify-center shrink-0 border-0 outline-none cursor-pointer"
            title="Pesquisar conversas"
            aria-label="Pesquisar conversas"
          >
            <Search className="w-5 h-5" />
          </button>
          {isSearchOpen && (
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Pesquisar..."
              className="w-full bg-transparent border-b border-gray-300 dark:border-zinc-700 text-sm font-bold text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none py-0.5 px-1"
            />
          )}
        </div>

        <button
          onClick={onNewChat}
          className="p-1 bg-transparent text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white transition-colors flex items-center justify-center shrink-0 border-0 outline-none cursor-pointer"
          title="Nova Conversa"
          aria-label="Nova Conversa"
        >
          <SquarePen className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto flex flex-col gap-2 pt-1 min-h-0">
        <div className="px-1 py-1 flex items-center justify-between">
          <span className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Conversas
          </span>
          {sessions.length > 0 && (
            <span className="text-xs font-bold text-gray-400">{sessions.length}</span>
          )}
        </div>

        {sessions.length === 0 ? (
          <p className="px-1 text-sm text-gray-400 font-bold py-4 text-center">
            {searchQuery ? 'Nenhuma conversa encontrada.' : 'Nenhuma conversa anterior.'}
          </p>
        ) : (
          sessions.map((session) => {
            const isSelected = currentSessionId === session.id;
            const lastMsg =
              session.messages && session.messages.length > 0
                ? session.messages[session.messages.length - 1]
                : null;
            const msgCount = session.messages ? session.messages.length : 0;
            const snippet = lastMsg ? lastMsg.text.replace(/[*#_•\-]/g, '').trim() : '';

            return (
              <div
                key={session.id}
                onClick={() => onSelectSession(session)}
                className={`p-2.5 rounded-xl cursor-pointer transition-[border-color,background-color,box-shadow] duration-150 pressable flex flex-col items-start gap-1 text-left group select-none border ${
                  isSelected
                    ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-300 dark:border-blue-700 shadow-2xs'
                    : 'bg-transparent hover:bg-gray-100/70 dark:hover:bg-zinc-700/40 border-transparent hover:border-gray-200 dark:hover:border-zinc-700'
                }`}
              >
                <div className="w-full flex items-center justify-between gap-1.5">
                  <p
                    className={`text-sm truncate flex-1 ${
                      isSelected
                        ? 'font-black text-blue-700 dark:text-blue-300'
                        : 'font-bold text-gray-900 dark:text-gray-100'
                    }`}
                  >
                    {session.title || 'Conversa'}
                  </p>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteSession(session.id);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:text-rose-500 transition-opacity text-gray-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-md shrink-0 border-0 outline-none"
                    title="Apagar conversa"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {snippet && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-1 truncate w-full font-normal">
                    {snippet}
                  </p>
                )}

                <div className="w-full flex items-center justify-between text-xs font-medium text-gray-400 dark:text-gray-500 pt-0.5">
                  <span>{session.date || 'Hoje'}</span>
                  {msgCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-gray-100 dark:bg-zinc-700 text-gray-600 dark:text-gray-300 text-xs font-semibold">
                      {msgCount} {msgCount === 1 ? 'msg' : 'msgs'}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="pt-2 border-t border-gray-200 dark:border-zinc-700 shrink-0">
        <button
          onClick={onBackToDashboard}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl border border-gray-300 dark:border-zinc-700 hover:bg-gray-100 dark:hover:bg-zinc-700/50 transition-colors text-xs font-bold text-gray-700 dark:text-gray-300"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar ao Painel</span>
        </button>
      </div>
    </>
  );
};
