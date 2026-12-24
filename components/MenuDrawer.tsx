'use client';

import React from 'react';
import { PwaInstallButton } from '@/components/PwaInstallButton';
import { ViewTab } from '@/types/business';
import {
  Package,
  DollarSign,
  Boxes,
  Sparkles,
  Zap,
  TrendingUp,
  TrendingDown,
  Users,
  Settings,
  ShoppingCart,
  X,
  FileText,
  HelpCircle,
  AlertTriangle,
  Moon,
  Sun,
  ShieldCheck,
  Bot,
  LogOut,
  Compass,
} from 'lucide-react';
import { supabaseService } from '@/lib/supabaseService';
import Image from 'next/image';

interface MenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: ViewTab;
  setActiveTab: (tab: ViewTab) => void;
  lowStockCount: number;
  onOpenQuickSale: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenUpgrade: () => void;
  onOpenFeedback?: () => void;
  onOpenOnboarding?: () => void;
  user?: any;
  onLogout?: () => void;
}

export const MenuDrawer: React.FC<MenuDrawerProps> = ({
  isOpen,
  onClose,
  activeTab,
  setActiveTab,
  lowStockCount,
  onOpenQuickSale,
  isDarkMode,
  onToggleDarkMode,
  onOpenUpgrade,
  onOpenFeedback,
  onOpenOnboarding,
  user,
  onLogout,
}) => {
  const [profile, setProfile] = React.useState<any>(null);

  React.useEffect(() => {
    if (user?.id) {
      supabaseService.getProfile(user.id).then(setProfile);
    }
  }, [user?.id]);

  const registeredUserName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email ||
    'Usuário';

  const avatarUrl =
    profile?.avatar_url ||
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(
      registeredUserName
    )}&background=2563eb&color=fff&bold=true`;

  const handleSelectTab = (tab: ViewTab) => {
    setActiveTab(tab);
    onClose();
  };

  const renderContent = (isMobile: boolean) => (
    <>
      {/* Mobile Close Button Header */}
      {isMobile && (
        <div className={`flex items-center justify-end p-2 border-b ${
          isDarkMode ? 'bg-black border-zinc-800' : 'bg-gray-50 border-gray-100'
        }`}>
          <button
            onClick={onClose}
            className={`p-1.5 rounded-lg transition-colors ${
              isDarkMode ? 'text-gray-400 hover:text-white hover:bg-zinc-900' : 'text-gray-400 hover:text-gray-700 hover:bg-gray-200'
            }`}
            aria-label="Fechar Menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}



      {/* Menu Navigation Links */}
      <div className="flex-1 overflow-y-auto overscroll-contain py-2 px-2 flex flex-col gap-1">
        {/* User Requested Options / Secondary Modules */}
        <button
          onClick={() => handleSelectTab('debts')}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
            activeTab === 'debts'
              ? 'bg-blue-600 text-white shadow-sm'
              : isDarkMode ? 'text-gray-300 hover:bg-zinc-900' : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          <Users className="w-4 h-4 shrink-0" />
          <span>Dívidas (A Receber)</span>
        </button>

        <button
          onClick={() => handleSelectTab('mydebts')}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
            activeTab === 'mydebts'
              ? 'bg-blue-600 text-white shadow-sm'
              : isDarkMode ? 'text-gray-300 hover:bg-zinc-900' : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Minhas Dívidas (A Pagar)</span>
        </button>

        <button
          onClick={() => handleSelectTab('settings')}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors ${
            activeTab === 'settings'
              ? 'bg-blue-600 text-white shadow-sm'
              : isDarkMode ? 'text-gray-300 hover:bg-zinc-900' : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          <Settings className="w-4 h-4 shrink-0" />
          <span>Configurações</span>
        </button>

        <button
          onClick={() => {
            onClose();
            if (onOpenFeedback) {
              onOpenFeedback();
            }
          }}
          className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors w-full text-left ${
            isDarkMode ? 'text-gray-300 hover:bg-zinc-900' : 'text-gray-700 hover:bg-gray-100'
          }`}
        >
          <HelpCircle className="w-4 h-4 shrink-0" />
          <span>Enviar Feedback</span>
        </button>

        {onOpenOnboarding && (
          <button
            onClick={() => {
              onClose();
              onOpenOnboarding();
            }}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors pressable w-full text-left ${
              isDarkMode ? 'text-gray-300 hover:bg-zinc-900' : 'text-gray-700 hover:bg-gray-100'
            }`}
          >
            <Compass className="w-4 h-4 shrink-0" />
            <span>Guia Inicial</span>
          </button>
        )}
      </div>

      {/* PRO AI Upgrade Banner */}
      <div className="p-3">
        <div
          onClick={() => {
            onClose();
            onOpenUpgrade();
          }}
          className="p-[1.5px] rounded-xl bg-gradient-to-r from-blue-500 to-pink-500 cursor-pointer transition-opacity hover:opacity-95 shadow-xs"
        >
          <div
            className={`relative overflow-hidden rounded-[10.5px] p-3.5 ${
              isDarkMode ? 'bg-zinc-800' : 'bg-white'
            }`}
          >
            <Sparkles className="absolute -top-3 -right-3 w-16 h-16 text-pink-500/10 rotate-12 pointer-events-none" />
            <div className="relative z-10 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <div
                  className={`p-1.5 rounded-lg border ${
                    isDarkMode ? 'bg-zinc-700 border-zinc-600' : 'bg-blue-50 border-blue-100'
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-pink-600 dark:text-pink-400" />
                </div>
                <h4 className="text-sm font-black tracking-tight leading-tight text-gray-900 dark:text-white">
                  Desbloqueie o Poder da IA
                </h4>
              </div>
              <p className="text-xs font-medium text-gray-600 dark:text-gray-300 leading-relaxed">
                Faça upgrade para o{' '}
                <strong className="text-gray-900 dark:text-white font-bold">
                  Plano Pro
                </strong>{' '}
                e use nosso assistente para registar vendas e produtos em segundos.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Drawer Footer with User Profile, Plan, and Dark Mode Toggle */}
      <div className={`p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t flex flex-col gap-3 ${
        isDarkMode ? 'border-zinc-800 bg-black' : 'border-gray-100 bg-gray-50'
      }`}>
        {/* PWA Install Button */}
        <PwaInstallButton isDarkMode={isDarkMode} />

        {/* Dark Mode Toggle Switch */}
        <div className="flex items-center justify-between px-1">
          <span className={`text-xs font-bold flex items-center gap-1.5 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
            {isDarkMode ? <Moon className="w-4 h-4 text-blue-400" /> : <Sun className="w-4 h-4 text-amber-500" />}
            Modo Escuro
          </span>
          <button
            onClick={onToggleDarkMode}
            className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-200 ease-out pressable ${
              isDarkMode ? 'bg-blue-600' : 'bg-gray-300'
            }`}
            aria-label="Alternar Modo Escuro"
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                isDarkMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* User Profile & Plan */}
        <div className={`flex items-center gap-2.5 p-2 rounded-xl border ${
          isDarkMode ? 'bg-zinc-800 border-zinc-700' : 'bg-white border-gray-200'
        }`}>
          <div className="w-9 h-9 rounded-full overflow-hidden shrink-0 shadow-sm border border-gray-200 dark:border-zinc-700">
             <Image
               src={avatarUrl}
               alt={registeredUserName}
               width={36}
               height={36}
               className="w-full h-full object-cover"
               referrerPolicy="no-referrer"
             />
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-black truncate leading-tight ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>
              {registeredUserName}
            </p>
            <div className="flex items-center gap-1 mt-0.5">
              <ShieldCheck className="w-3 h-3 text-gray-400 shrink-0" />
              <span className="text-xs font-bold text-gray-600 bg-gray-100 dark:bg-zinc-700 dark:text-gray-300 px-1.5 py-0.5 rounded-full border dark:border-zinc-600">
                Plano Gratuito
              </span>
            </div>
          </div>
          {user && onLogout && (
            <button
              onClick={() => {
                onClose();
                onLogout();
              }}
              className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0"
              title="Sair da Conta"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Slide-out Drawer */}
      <div className={`lg:hidden fixed inset-0 z-50 overflow-hidden ${!isOpen ? 'pointer-events-none' : ''}`}>
        <div
          className={`absolute inset-0 bg-black/50 backdrop-blur-xs drawer-backdrop ${
            isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          onClick={onClose}
        />
        <div className={`absolute inset-y-0 left-0 w-1/2 min-w-[260px] sm:max-w-xs pt-[env(safe-area-inset-top)] shadow-2xl flex flex-col z-10 drawer-panel ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isDarkMode ? 'bg-black text-gray-100 border-r border-zinc-800' : 'bg-white text-gray-900'}`}>
          {renderContent(true)}
        </div>
      </div>

      {/* Desktop Persistent Menu Panel (20% screen width, right after categories sidebar) */}
      <div className="hidden lg:flex lg:w-[20%] lg:flex-col lg:h-full lg:overflow-y-auto lg:border-r lg:border-gray-200 lg:dark:border-zinc-800 lg:bg-white lg:dark:bg-black lg:shrink-0 lg:z-20">
        {renderContent(false)}
      </div>
    </>
  );
};

