'use client';

import React from 'react';
import { X, Sparkles, CheckCircle2, Zap, BrainCircuit } from 'lucide-react';

interface UpgradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode: boolean;
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({ isOpen, onClose, isDarkMode }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 modal-backdrop-enter"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col overflow-hidden max-h-[90dvh] modal-surface-enter ${isDarkMode ? 'bg-zinc-800 border border-zinc-700' : 'bg-white'}`}
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-750 shrink-0">
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-br from-blue-100 to-pink-100 dark:from-blue-900/30 dark:to-pink-900/30 p-2 rounded-xl shrink-0">
              <Sparkles className="w-5 h-5 text-pink-600 dark:text-pink-400" />
            </div>
            <div>
              <h2 className="text-lg font-black tracking-[-0.02em] text-gray-900 dark:text-white">Desbloqueie Todo o Potencial</h2>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Escolha o plano ideal para o seu negócio</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-zinc-700 rounded-xl transition-colors pressable shrink-0"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Plan 1: Grátis */}
            <div className="relative flex flex-col bg-gray-50 dark:bg-zinc-750 rounded-2xl p-5 border border-gray-200 dark:border-zinc-700 transition-colors hover:border-blue-400 dark:hover:border-blue-500">
              <div className="flex-1">
                <h3 className="text-xl font-black tracking-[-0.02em] text-gray-900 dark:text-white mb-1">Plano Grátis</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 font-medium mb-4">Para quem está a começar e precisa do básico.</p>
                <div className="flex items-baseline gap-1 mb-6 tabular-nums">
                  <span className="text-3xl font-black text-gray-900 dark:text-white">0</span>
                  <span className="text-sm font-bold text-gray-500 dark:text-gray-400">MT / mês</span>
                </div>

                <ul className="space-y-3 mb-6">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Controle financeiro e de estoque</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Relatórios básicos</span>
                  </li>
                  <li className="flex items-start gap-2 opacity-50">
                    <X className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
                    <span className="text-sm font-semibold text-gray-500">Sem Inteligência Artificial (IA)</span>
                  </li>
                  <li className="flex items-start gap-2 opacity-50">
                    <X className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
                    <span className="text-sm font-semibold text-gray-500">Sem preenchimento automático</span>
                  </li>
                </ul>
              </div>
              
              <button className="w-full py-3 px-4 bg-white dark:bg-zinc-700 border-2 border-gray-200 dark:border-zinc-600 hover:border-blue-500 dark:hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 text-gray-900 dark:text-white rounded-xl font-bold transition-colors">
                Plano Atual
              </button>
            </div>

            {/* Plan 2: Pro */}
            <div className="relative flex flex-col rounded-2xl p-5 border-2 border-transparent bg-clip-padding">
              {/* Gradient Border Hack */}
              <div className="absolute inset-0 bg-gradient-to-b from-blue-500 to-pink-500 rounded-2xl -z-10 m-[-2px]"></div>
              <div className="absolute inset-0 bg-white dark:bg-zinc-800 rounded-2xl -z-10"></div>
              
              <div className="absolute -top-3 inset-x-0 flex justify-center z-10">
                <span className="bg-gradient-to-r from-blue-600 to-pink-600 text-white text-xs uppercase tracking-widest font-black py-1 px-3 rounded-full shadow-sm">
                  Mais Popular
                </span>
              </div>

              <div className="flex-1 mt-2">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-xl font-black text-gray-900 dark:text-white">Plano Pro</h3>
                  <Zap className="w-4 h-4 text-pink-500 fill-pink-500" />
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 font-medium mb-4">A experiência completa com inteligência artificial.</p>
                <div className="flex items-baseline gap-1 mb-6 tabular-nums">
                  <span className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-pink-600">200</span>
                  <span className="text-sm font-bold text-gray-500 dark:text-gray-400">MT / mês</span>
                </div>

                <ul className="space-y-3 mb-6">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Todas as funções do plano Grátis</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <BrainCircuit className="w-4 h-4 text-pink-500 mt-0.5 shrink-0" />
                    <span className="text-sm font-semibold text-gray-900 dark:text-white"><strong className="text-pink-600 dark:text-pink-400">Auto Complete Inteligente</strong> com IA</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-pink-500 mt-0.5 shrink-0" />
                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">IA Avançada para gestão automática</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">Acesso a todas as funções premium do app</span>
                  </li>
                </ul>
              </div>
              
              <button className="w-full py-3 px-4 bg-gradient-to-r from-blue-600 to-pink-600 hover:from-blue-700 hover:to-pink-700 text-white shadow-lg shadow-blue-500/25 rounded-xl font-black transition-[opacity,box-shadow] hover-scale-sm">
                Assinar Pro
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
};
