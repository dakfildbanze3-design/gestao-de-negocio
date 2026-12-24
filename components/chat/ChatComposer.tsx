'use client';

import React from 'react';
import { Send, Plus, Paperclip, X, Sparkles } from 'lucide-react';

interface ChatComposerProps {
  message: string;
  isLoading: boolean;
  isDarkMode: boolean;
  isAuthenticated: boolean;
  attachedFile: File | null;
  attachedFilePreview: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  onMessageChange: (value: string) => void;
  onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveAttachedFile: () => void;
  onSubmit: () => void;
  onOpenAuth?: (initialMode?: 'login' | 'register') => void;
}

export const ChatComposer: React.FC<ChatComposerProps> = ({
  message,
  isLoading,
  isDarkMode,
  isAuthenticated,
  attachedFile,
  attachedFilePreview,
  fileInputRef,
  textareaRef,
  onMessageChange,
  onFileUpload,
  onRemoveAttachedFile,
  onSubmit,
  onOpenAuth,
}) => {
  return (
    <div className="shrink-0 mb-0">
      {!isAuthenticated && (
        <div className="mb-1.5 p-2 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 rounded-xl flex items-center justify-between gap-2 text-xs text-amber-900 dark:text-amber-200 shadow-xs">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="font-bold">
              Apenas utilizadores autenticados podem conversar com a IA e dar comandos.
            </span>
          </div>
          {onOpenAuth && (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="bg-blue-600 hover:bg-blue-700 text-white font-black px-2.5 py-1 rounded-lg text-xs transition-colors shrink-0 shadow-xs"
            >
              Entrar / Cadastrar
            </button>
          )}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className={`flex flex-col rounded-2xl border shadow-sm transition-[border-color,box-shadow] duration-150 p-3 gap-2 ${
          isDarkMode
            ? 'bg-zinc-800 border-zinc-700 text-white'
            : 'bg-gray-200 border-gray-300 text-gray-900'
        }`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={onFileUpload}
          className="hidden"
          accept="image/*,.pdf,.doc,.docx,.txt"
        />

        {attachedFile && (
          <div className="relative inline-block self-start mb-1 group">
            {attachedFilePreview ? (
              <div className="relative rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 max-w-[200px] max-h-[160px] p-1">
                <img
                  src={attachedFilePreview}
                  alt="Preview"
                  className="w-auto h-auto max-w-full max-h-[150px] object-contain rounded-lg mx-auto"
                />
                <button
                  type="button"
                  onClick={onRemoveAttachedFile}
                  className="absolute top-1 right-1 p-1 bg-black/70 hover:bg-black text-white rounded-full transition-colors shadow-sm"
                  title="Remover imagem"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-medium">
                <Paperclip className="w-3.5 h-3.5" />
                <span className="truncate max-w-[160px]">{attachedFile.name}</span>
                <button
                  type="button"
                  onClick={onRemoveAttachedFile}
                  className="hover:text-rose-500 transition-colors p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        <textarea
          ref={textareaRef}
          value={message}
          onChange={(e) => {
            onMessageChange(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              onSubmit();
            }
          }}
          placeholder="Digita seu comando ou sua questão..."
          rows={1}
          className="w-full min-h-[44px] max-h-[160px] overflow-y-auto bg-transparent focus:outline-none border-none ring-0 focus:ring-0 text-base sm:text-lg font-medium placeholder-gray-500 dark:placeholder-gray-400 resize-none py-1.5 px-1 text-gray-900 dark:text-gray-100"
        />

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className={
              isDarkMode
                ? 'p-2 rounded-xl transition-colors shrink-0 flex items-center justify-center text-gray-300 hover:text-white hover:bg-zinc-700'
                : 'p-2 rounded-xl transition-colors shrink-0 flex items-center justify-center text-gray-600 hover:text-gray-900 hover:bg-gray-300'
            }
            title="Anexar ficheiro ou imagem"
          >
            <Plus className="w-5 h-5" />
          </button>

          <button
            type="submit"
            disabled={!message.trim() || isLoading}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-bold p-2.5 rounded-xl transition-colors flex items-center justify-center shrink-0 shadow-xs"
            title="Enviar mensagem"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
