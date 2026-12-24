'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { formatDate as formatRelativeOrAbsoluteDate, pluralize } from '@/lib/utils';
import {
  X,
  MessageSquare,
  Star,
  Send,
  CheckCircle2,
  AlertCircle,
  History,
  Clock,
  RefreshCw,
} from 'lucide-react';

export interface FeedbackItem {
  id: string;
  author_name: string;
  role?: string;
  comment: string;
  rating: number;
  avatar_url?: string;
  created_at: string;
}

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: any;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  user,
}) => {
  const [authorName, setAuthorName] = useState(() => {
    return user?.user_metadata?.full_name || user?.email?.split('@')[0] || '';
  });
  const [comment, setComment] = useState('');
  const [rating, setRating] = useState(5);
  const [role, setRole] = useState('Comerciante');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // Feedbacks History state
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [isLoadingFeedbacks, setIsLoadingFeedbacks] = useState(false);

  const loadFeedbacks = useCallback(async () => {
    setIsLoadingFeedbacks(true);
    try {
      const res = await fetch('/api/feedbacks');
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.feedbacks)) {
        setFeedbacks(data.feedbacks);
      }
    } catch (e) {
      console.error('Erro ao carregar feedbacks:', e);
    } finally {
      setIsLoadingFeedbacks(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    fetch('/api/feedbacks')
      .then((res) => res.json())
      .then((data) => {
        if (isMounted && data?.success && Array.isArray(data.feedbacks)) {
          setFeedbacks(data.feedbacks);
        }
      })
      .catch((e) => console.error('Erro ao carregar feedbacks:', e));

    return () => {
      isMounted = false;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) {
      setErrorMessage('Por favor, escreva a sua mensagem ou sugestão.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage('');

    try {
      const res = await fetch('/api/feedbacks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          author_name: authorName.trim() || 'Usuário do Sistema',
          comment: comment.trim(),
          rating,
          role: role.trim() || 'Comerciante',
          avatar_url: user?.user_metadata?.avatar_url || null,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        // Imediatamente adiciona no topo da lista se retornado
        if (data.feedback) {
          setFeedbacks((prev) => [data.feedback, ...prev.filter((f) => f.id !== data.feedback.id)]);
        }
        setIsSuccess(true);
        setComment('');
        // Recarrega lista do servidor
        await loadFeedbacks();
        setTimeout(() => {
          setIsSuccess(false);
        }, 2200);
      } else {
        setErrorMessage(data.error || 'Erro ao enviar feedback. Tente novamente.');
      }
    } catch (err: any) {
      console.error('Erro ao enviar feedback:', err);
      setErrorMessage('Falha na comunicação com o servidor.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (dateStr: string) => {
    try {
      return formatRelativeOrAbsoluteDate(dateStr);
    } catch {
      return dateStr;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 modal-backdrop-enter"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 w-full max-w-xl rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[92dvh] modal-surface-enter"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-zinc-800 bg-gray-50/70 dark:bg-zinc-850 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-blue-600 text-white p-2 rounded-lg shadow-xs shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-black tracking-[-0.02em] text-gray-900 dark:text-white leading-tight">
                Feedback e Sugestões
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Envie suas opiniões e acompanhe os últimos relatos enviados
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg transition-colors pressable shrink-0"
            title="Fechar"
            aria-label="Fechar modal de feedback"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Container with Two Distinct Sections */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 flex flex-col gap-5 divide-y divide-gray-100 dark:divide-zinc-800">
          
          {/* SEÇÃO 1: FORMULÁRIO DE ENVIO */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Send className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h3 className="text-xs sm:text-sm font-black text-gray-900 dark:text-white uppercase tracking-wider">
                  1. Formulário de Envio
                </h3>
              </div>
              {isSuccess && (
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Enviado com sucesso!
                </span>
              )}
            </div>

            {errorMessage && (
              <div className="p-2.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 rounded-lg flex items-center gap-2 text-rose-700 dark:text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              {/* Avaliação em Estrelas */}
              <div className="flex flex-col gap-1 bg-gray-50 dark:bg-zinc-800/50 p-2.5 rounded-lg border border-gray-100 dark:border-zinc-800">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center justify-between">
                  <span>Sua Avaliação (Estrelas)</span>
                  <span className="text-xs text-blue-600 dark:text-blue-400 font-bold tabular-nums">
                    {rating} {pluralize(rating, 'Estrela', 'Estrelas')} - {rating === 5
                      ? 'Excelente'
                      : rating === 4
                      ? 'Muito Bom'
                      : rating === 3
                      ? 'Bom'
                      : rating === 2
                      ? 'Regular'
                      : 'Precisa Melhorar'}
                  </span>
                </label>
                <div className="flex items-center gap-1 pt-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      className="p-1 text-amber-400 hover-scale-sm focus:outline-none"
                      aria-label={`Avaliar com ${star} ${pluralize(star, 'estrela', 'estrelas')}`}
                    >
                      <Star
                        className={`w-6 h-6 transition-colors duration-150 ${
                          star <= rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-gray-300 dark:text-zinc-700'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Identificação: Nome e Segmento */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                    Seu Nome
                  </label>
                  <input
                    type="text"
                    value={authorName}
                    onChange={(e) => setAuthorName(e.target.value)}
                    placeholder="Ex: Carlos Mateus"
                    className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs font-medium text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                    Segmento / Loja
                  </label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Ex: Mercearia, Bazar, Bar..."
                    className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-lg px-3 py-2 text-xs font-medium text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>

              {/* Comentário ou Sugestão */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                  Comentário ou Sugestão <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Escreva sua mensagem, elogio, ideia de nova função ou reporte algo a melhorar..."
                  className="w-full bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-lg p-2.5 text-xs font-medium text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-blue-500 resize-none"
                />
              </div>

              {/* Botão de Envio */}
              <div className="flex items-center justify-end">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-bold rounded-lg transition-colors pressable flex items-center justify-center gap-2 shadow-xs disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Enviando para o Banco de Dados...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Enviar Feedback</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* SEÇÃO 2: HISTÓRICO DE FEEDBACKS (LOGO ABAIXO DO FORMULÁRIO) */}
          <div className="pt-5 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <History className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <h3 className="text-xs sm:text-sm font-black text-gray-900 dark:text-white uppercase tracking-wider">
                  2. Histórico de Feedbacks
                </h3>
                <span className="ml-1 text-xs font-bold tabular-nums text-gray-500 bg-gray-100 dark:bg-zinc-800 px-2 py-0.5 rounded-full">
                  {feedbacks.length}
                </span>
              </div>

              <button
                type="button"
                onClick={loadFeedbacks}
                disabled={isLoadingFeedbacks}
                className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline font-bold pressable"
                title="Atualizar lista agora"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingFeedbacks ? 'animate-spin' : ''}`} />
                <span>Atualizar</span>
              </button>
            </div>

            {isLoadingFeedbacks && feedbacks.length === 0 ? (
              <div className="py-8 flex flex-col items-center justify-center gap-2 text-gray-500 text-xs">
                <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />
                <span>Carregando feedbacks...</span>
              </div>
            ) : feedbacks.length === 0 ? (
              <div className="py-6 flex flex-col items-center justify-center text-center gap-2 bg-gray-50 dark:bg-zinc-800/40 rounded-xl border border-gray-100 dark:border-zinc-800 p-4">
                <MessageSquare className="w-7 h-7 text-gray-400" />
                <p className="text-xs font-bold text-gray-700 dark:text-gray-300">
                  Nenhum feedback registrado ainda.
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Envie sua nota e comentário acima para ser exibido aqui em tempo real!
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 max-h-72 overflow-y-auto overscroll-contain pr-1">
                {feedbacks.map((fb) => (
                  <div
                    key={fb.id}
                    className="p-3 rounded-lg border border-gray-200 dark:border-zinc-800 bg-gray-50/70 dark:bg-zinc-850/70 flex flex-col gap-2 shadow-2xs hover:border-blue-300 dark:hover:border-blue-800 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-full bg-blue-100 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs shrink-0">
                          {fb.author_name ? fb.author_name.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-black text-gray-900 dark:text-white truncate">
                            {fb.author_name}
                          </h4>
                          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                            {fb.role || 'Comerciante'}
                          </p>
                        </div>
                      </div>

                      {/* Avaliação em Estrelas */}
                      <div className="flex items-center gap-0.5 shrink-0 bg-amber-50 dark:bg-amber-950/40 px-2 py-1 rounded-md border border-amber-200/50 dark:border-amber-900/50">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3 h-3 ${
                              s <= fb.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-gray-300 dark:text-zinc-700'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Comentário */}
                    <p className="text-xs text-gray-800 dark:text-gray-200 leading-relaxed whitespace-pre-wrap max-w-[65ch]">
                      {fb.comment}
                    </p>

                    {/* Data / Hora */}
                    <div className="flex items-center gap-1.5 text-xs text-gray-400 pt-1 border-t border-gray-100 dark:border-zinc-800 tabular-nums">
                      <Clock className="w-3 h-3 text-gray-400 shrink-0" />
                      <span>{formatDate(fb.created_at)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] border-t border-gray-100 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-850 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-bold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg transition-colors pressable"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
};
