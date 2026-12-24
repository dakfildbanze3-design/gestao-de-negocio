'use client';

import Image from 'next/image';
import React from 'react';
import { ViewTab } from '@/types/business';
import { supabaseService } from '@/lib/supabaseService';
import {
  Package,
  DollarSign,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Boxes,
  Menu,
  Bot,
  Sparkles,
  MessageSquare,
} from 'lucide-react';

interface SidebarNavProps {
  activeTab: ViewTab;
  setActiveTab: (tab: ViewTab) => void;
  lowStockCount: number;
  onOpenQuickSale: () => void;
  onOpenAddProduct?: () => void;
  onOpenAddExpense?: () => void;
  onOpenFeedback?: () => void;
  onOpenMenuDrawer: () => void;
  user?: any;
  onOpenAuth?: (initialMode?: 'login' | 'register') => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeTab,
  setActiveTab,
  lowStockCount,
  onOpenQuickSale,
  onOpenAddProduct,
  onOpenFeedback,
  onOpenMenuDrawer,
  user,
  onOpenAuth,
}) => {
  const [profile, setProfile] = React.useState<any>(null);

  React.useEffect(() => {
    if (user?.id) {
      supabaseService.getProfile(user.id).then(setProfile);
    }
  }, [user?.id]);

  const handleTabClick = (tab: ViewTab) => {
    setActiveTab(tab);
  };

  const isDashboard = activeTab === 'dashboard';
  const isChat = (activeTab as string) === 'chat';

  const registeredUserName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email ||
    'Minha Conta';

  const avatarUrl =
    profile?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(
      registeredUserName
    )}&background=2563eb&color=fff&bold=true`;

  return (
    <>
      {/* Mobile Header / Top Bar (Only visible on mobile/tablet) - Hidden on Chat */}
      {!isChat && (
        <div className="lg:hidden sticky top-0 z-30 w-full bg-white dark:bg-black p-0 pt-[env(safe-area-inset-top)] flex flex-col shrink-0 border-b border-gray-200 dark:border-zinc-800">
          {isDashboard && (
            <div className="bg-white dark:bg-black py-1.5 px-2 flex items-center justify-between w-full">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  onClick={onOpenMenuDrawer}
                  className="text-black dark:text-white hover:bg-gray-100 dark:hover:bg-zinc-900 p-1.5 rounded transition-colors pressable flex items-center justify-center shrink-0"
                  aria-label="Menu de Opções"
                  title="Abrir Menu"
                >
                  <Menu className="w-6 h-6 text-black dark:text-white" />
                </button>

                <div className="flex items-center gap-1.5 min-w-0">
                  <img src="/logo.png" alt="Logo" className="w-7 h-7 rounded-md object-cover shrink-0" />
                  <h1 className="text-2xl font-black text-gray-900 dark:text-white tracking-[-0.02em] truncate">
                    Gestão
                  </h1>
                </div>

                {lowStockCount > 0 && (
                  <div className="flex items-center justify-center relative bg-amber-50 dark:bg-amber-950/60 p-1 rounded-full border border-amber-200 dark:border-amber-800 shrink-0">
                    <AlertTriangle className="w-4 h-4 text-amber-500 dark:text-amber-400" />
                    <span className="absolute -top-1 -right-1 bg-amber-500 text-white min-w-4 h-4 px-0.5 flex items-center justify-center text-xs rounded-full font-black tabular-nums border border-white dark:border-black">
                      {lowStockCount}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                {onOpenFeedback ? (
                  <button
                    onClick={onOpenFeedback}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-1.5 px-3 rounded-lg text-sm transition-colors pressable shadow-xs flex items-center gap-1.5 shrink-0"
                    title="Enviar Feedback"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Feedback</span>
                  </button>
                ) : onOpenAddProduct ? (
                  <button
                    onClick={onOpenAddProduct}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-1.5 px-3.5 rounded-lg text-sm transition-colors pressable shadow-xs shrink-0"
                  >
                    Feedback
                  </button>
                ) : null}
                {user ? (
                  <button
                    onClick={() => setActiveTab('settings')}
                    className="p-0.5 rounded-full border border-blue-500 hover:opacity-90 transition-opacity shrink-0 shadow-xs"
                    title={registeredUserName}
                  >
                    <Image
                      src={avatarUrl}
                      alt="Avatar"
                      width={28}
                      height={28}
                      referrerPolicy="no-referrer"
                      className="rounded-full object-cover"
                    />
                  </button>
                ) : (
                  <button
                    onClick={() => onOpenAuth?.('login')}
                    className="px-3.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-sm font-bold text-gray-800 transition-colors"
                  >
                    Entrar
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Mobile Horizontal Navigation Bar (Categories) - Hidden on Chat */}
          <div className="flex items-start gap-2.5 overflow-x-auto pb-2 pt-1.5 scrollbar-none w-full px-1.5 bg-white dark:bg-black">
              <button
                onClick={() => handleTabClick('dashboard')}
                className="flex flex-col items-center gap-1 min-w-0 flex-1 shrink-0"
              >
                <div className={`h-[44px] w-full rounded-xl transition-colors flex items-center justify-center ${
                  activeTab === 'dashboard'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white dark:bg-black text-gray-500 dark:text-gray-300 border border-gray-200 dark:border-zinc-800 shadow-sm'
                }`}>
                  <Package className="w-5 h-5" />
                </div>
                <span className={`text-xs font-bold text-center leading-tight truncate w-full px-0.5 ${activeTab === 'dashboard' ? 'text-blue-700 dark:text-blue-400' : 'text-black dark:text-gray-200'}`}>
                  Painel
                </span>
              </button>

              <button
                onClick={() => handleTabClick('inventory')}
                className="flex flex-col items-center gap-1 min-w-0 flex-1 shrink-0"
              >
                <div className={`h-[44px] w-full rounded-xl transition-colors flex items-center justify-center ${
                  activeTab === 'inventory'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white dark:bg-black text-gray-500 dark:text-gray-300 border border-gray-200 dark:border-zinc-800 shadow-sm'
                }`}>
                  <Boxes className="w-5 h-5" />
                </div>
                <span className={`text-xs font-bold text-center leading-tight truncate w-full px-0.5 ${activeTab === 'inventory' ? 'text-blue-700 dark:text-blue-400' : 'text-black dark:text-gray-200'}`}>
                  Estoque
                </span>
              </button>

              <button
                onClick={() => handleTabClick('cashflow')}
                className="flex flex-col items-center gap-1 min-w-0 flex-1 shrink-0"
              >
                <div className={`h-[44px] w-full rounded-xl transition-colors flex items-center justify-center ${
                  activeTab === 'cashflow'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white dark:bg-black text-gray-500 dark:text-gray-300 border border-gray-200 dark:border-zinc-800 shadow-sm'
                }`}>
                  <DollarSign className="w-5 h-5" />
                </div>
                <span className={`text-xs font-bold text-center leading-tight truncate w-full px-0.5 ${activeTab === 'cashflow' ? 'text-blue-700 dark:text-blue-400' : 'text-black dark:text-gray-200'}`}>
                  Vendas
                </span>
              </button>

              <button
                onClick={() => handleTabClick('expenses')}
                className="flex flex-col items-center gap-1 min-w-0 flex-1 shrink-0"
              >
                <div className={`h-[44px] w-full rounded-xl transition-colors flex items-center justify-center ${
                  activeTab === 'expenses'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white dark:bg-black text-rose-500 dark:text-rose-400 border border-gray-200 dark:border-zinc-800 shadow-sm'
                }`}>
                  <TrendingDown className="w-5 h-5" />
                </div>
                <span className={`text-xs font-bold text-center leading-tight truncate w-full px-0.5 ${activeTab === 'expenses' ? 'text-blue-700 dark:text-blue-400' : 'text-black dark:text-gray-200'}`}>
                  Despesas
                </span>
              </button>

              <button
                onClick={() => handleTabClick('reports')}
                className="flex flex-col items-center gap-1 min-w-0 flex-1 shrink-0"
              >
                <div className={`h-[44px] w-full rounded-xl transition-colors flex items-center justify-center ${
                  activeTab === 'reports'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white dark:bg-black text-gray-500 dark:text-gray-300 border border-gray-200 dark:border-zinc-800 shadow-sm'
                }`}>
                  <TrendingUp className="w-5 h-5" />
                </div>
                <span className={`text-xs font-bold text-center leading-tight truncate w-full px-0.5 ${activeTab === 'reports' ? 'text-blue-700 dark:text-blue-400' : 'text-black dark:text-gray-200'}`}>
                  Relatórios
                </span>
              </button>

              <button
                onClick={() => handleTabClick('chat')}
                className="flex flex-col items-center gap-1 min-w-0 flex-1 shrink-0"
              >
                <div className={`h-[44px] w-full rounded-xl transition-colors flex items-center justify-center relative ${
                  activeTab === 'chat'
                    ? 'bg-gradient-to-r from-blue-600 to-pink-600 text-white shadow-sm'
                    : 'bg-white dark:bg-black text-pink-600 dark:text-pink-400 border border-gray-200 dark:border-zinc-800 shadow-sm'
                }`}>
                  <Bot className="w-5 h-5" />
                  <Sparkles className="w-2.5 h-2.5 text-amber-300 absolute top-1 right-1 animate-pulse" />
                </div>
                <span className={`text-xs font-bold text-center leading-tight truncate w-full px-0.5 ${activeTab === 'chat' ? 'text-pink-600 dark:text-pink-400 font-black' : 'text-black dark:text-gray-200'}`}>
                  IA
                </span>
              </button>
            </div>
        </div>
      )}

      {/* Desktop Vertical Sidebar - Hidden on Chat */}
      {!isChat && (
        <aside className="hidden lg:flex sticky top-0 z-30 h-[100dvh] w-[72px] bg-white dark:bg-black border-r border-gray-200 dark:border-zinc-800 flex-col items-center py-[5px] gap-2.5 shrink-0 shadow-sm">
        <div className="flex flex-col items-center gap-2.5 w-full px-[5px]">
          {/* App Logo Header for Desktop Sidebar */}
          <div className="py-1.5 flex flex-col items-center justify-center">
            <img src="/logo.png" alt="Logo" className="w-10 h-10 rounded-xl object-cover shadow-xs shrink-0" />
          </div>

          {/* Dashboard Tab */}
          <button
            onClick={() => handleTabClick('dashboard')}
            className="flex flex-col items-center gap-1 w-full group py-1 pressable"
            title="Painel"
          >
            <div className={`w-[42px] h-[42px] rounded-xl transition-[background-color,color,border-color,box-shadow] duration-150 flex items-center justify-center ${
              activeTab === 'dashboard'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white dark:bg-black text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-zinc-800'
            }`}>
              <Package className="w-5 h-5" />
            </div>
            <span className={`text-xs font-bold text-center leading-tight truncate w-full ${activeTab === 'dashboard' ? 'text-blue-600 dark:text-blue-400 font-black' : 'text-gray-700 dark:text-gray-300'}`}>
              Painel
            </span>
          </button>

          {/* Inventory Tab */}
          <button
            onClick={() => handleTabClick('inventory')}
            className="flex flex-col items-center gap-1 w-full group py-1 pressable"
            title="Estoque"
          >
            <div className={`w-[42px] h-[42px] rounded-xl transition-[background-color,color,border-color,box-shadow] duration-150 flex items-center justify-center ${
              activeTab === 'inventory'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white dark:bg-black text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-zinc-800'
            }`}>
              <Boxes className="w-5 h-5" />
            </div>
            <span className={`text-xs font-bold text-center leading-tight truncate w-full ${activeTab === 'inventory' ? 'text-blue-600 dark:text-blue-400 font-black' : 'text-gray-700 dark:text-gray-300'}`}>
              Estoque
            </span>
          </button>

          {/* Cashflow / Sales Tab */}
          <button
            onClick={() => handleTabClick('cashflow')}
            className="flex flex-col items-center gap-1 w-full group py-1 pressable"
            title="Vendas"
          >
            <div className={`w-[42px] h-[42px] rounded-xl transition-[background-color,color,border-color,box-shadow] duration-150 flex items-center justify-center ${
              activeTab === 'cashflow'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white dark:bg-black text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-zinc-800'
            }`}>
              <DollarSign className="w-5 h-5" />
            </div>
            <span className={`text-xs font-bold text-center leading-tight truncate w-full ${activeTab === 'cashflow' ? 'text-blue-600 dark:text-blue-400 font-black' : 'text-gray-700 dark:text-gray-300'}`}>
              Vendas
            </span>
          </button>

          {/* Expenses Tab */}
          <button
            onClick={() => handleTabClick('expenses')}
            className="flex flex-col items-center gap-1 w-full group py-1 pressable"
            title="Despesas"
          >
            <div className={`w-[42px] h-[42px] rounded-xl transition-[background-color,color,border-color,box-shadow] duration-150 flex items-center justify-center ${
              activeTab === 'expenses'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white dark:bg-black text-rose-500 dark:text-rose-400 border border-gray-200 dark:border-zinc-800'
            }`}>
              <TrendingDown className="w-5 h-5" />
            </div>
            <span className={`text-xs font-bold text-center leading-tight truncate w-full ${activeTab === 'expenses' ? 'text-blue-600 dark:text-blue-400 font-black' : 'text-gray-700 dark:text-gray-300'}`}>
              Despesas
            </span>
          </button>

          {/* Reports Tab */}
          <button
            onClick={() => handleTabClick('reports')}
            className="flex flex-col items-center gap-1 w-full group py-1 pressable"
            title="Relatórios"
          >
            <div className={`w-[42px] h-[42px] rounded-xl transition-[background-color,color,border-color,box-shadow] duration-150 flex items-center justify-center ${
              activeTab === 'reports'
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white dark:bg-black text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-zinc-800'
            }`}>
              <TrendingUp className="w-5 h-5" />
            </div>
            <span className={`text-xs font-bold text-center leading-tight truncate w-full ${activeTab === 'reports' ? 'text-blue-600 dark:text-blue-400 font-black' : 'text-gray-700 dark:text-gray-300'}`}>
              Relatórios
            </span>
          </button>

          {/* Chat / AI Assistant Tab */}
          <button
            onClick={() => handleTabClick('chat')}
            className="flex flex-col items-center gap-1 w-full group py-1 pressable"
            title="IA Assistente"
          >
            <div className={`w-[42px] h-[42px] rounded-xl transition-[background-color,color,border-color,box-shadow] duration-150 flex items-center justify-center relative ${
              activeTab === 'chat'
                ? 'bg-gradient-to-r from-blue-600 to-pink-600 text-white shadow-md'
                : 'bg-white dark:bg-black text-pink-600 dark:text-pink-400 border border-gray-200 dark:border-zinc-800'
            }`}>
              <Bot className="w-5 h-5" />
              <Sparkles className="w-2.5 h-2.5 text-amber-300 absolute top-0.5 right-0.5 animate-pulse" />
            </div>
            <span className={`text-xs font-bold text-center leading-tight truncate w-full ${activeTab === 'chat' ? 'text-pink-600 dark:text-pink-400 font-black' : 'text-gray-700 dark:text-gray-300'}`}>
              IA
            </span>
          </button>
        </div>

        {/* Bottom Actions for Desktop Sidebar: Menu and User Avatar */}
        <div className="mt-auto flex flex-col items-center gap-2 w-full pb-2 px-1">
          <button
            onClick={onOpenMenuDrawer}
            className="w-[42px] h-[42px] rounded-xl border border-gray-200 dark:border-zinc-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-900 transition-colors pressable flex items-center justify-center"
            title="Mais Opções"
          >
            <Menu className="w-5 h-5" />
          </button>

          {onOpenAuth && (
            <button
              onClick={() => onOpenAuth('login')}
              className="p-0.5 rounded-full border border-blue-500 hover:opacity-90 transition-opacity pressable shrink-0 shadow-xs"
              title={registeredUserName}
            >
              <img
                src={avatarUrl}
                alt="Avatar"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover shrink-0"
              />
            </button>
          )}
        </div>
      </aside>
      )}
    </>
  );
};

