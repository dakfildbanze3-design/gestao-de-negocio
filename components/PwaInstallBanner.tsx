'use client';

import React, { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { BeforeInstallPromptEvent, PwaInstallModal } from '@/components/PwaInstallModal';

const DISMISS_KEY = 'pwa_banner_dismissed';

interface PwaInstallBannerProps {
  isDarkMode?: boolean;
}

export const PwaInstallBanner: React.FC<PwaInstallBannerProps> = ({ isDarkMode = false }) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch((err) => {
        console.warn('Falha ao registar service worker:', err);
      });
    }

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) {
      setIsVisible(false);
      return;
    }

    if (localStorage.getItem(DISMISS_KEY) === '1') {
      setIsVisible(false);
      return;
    }

    setIsVisible(true);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      if (localStorage.getItem(DISMISS_KEY) !== '1') {
        setIsVisible(true);
      }
    };

    const handleAppInstalled = () => {
      setIsVisible(false);
      setIsModalOpen(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (!isVisible && !isModalOpen) return null;

  const handleDismiss = () => {
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setIsVisible(false);
  };

  return (
    <>
      {isVisible && (
        <div
          role="region"
          aria-label="Instalar aplicativo"
          className={`w-full rounded-xl border px-3 py-2 flex items-center justify-between gap-2.5 shadow-xs banner-enter shrink-0 ${
            isDarkMode
              ? 'bg-zinc-900 border-zinc-800 text-gray-100'
              : 'bg-white border-gray-200 text-gray-900'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/logo.png"
              alt="Gestão de Negócio"
              className="w-8 h-8 rounded-lg object-contain shrink-0 border border-gray-200 dark:border-zinc-700 bg-white"
            />
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold leading-tight truncate">
                Instalar Gestão de Negócio
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate hidden sm:block">
                Escolha Android, Windows, iOS ou macOS
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition-colors pressable whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>Instalar</span>
            </button>

            <button
              type="button"
              onClick={handleDismiss}
              className={`p-1.5 rounded-lg transition-colors pressable cursor-pointer ${
                isDarkMode
                  ? 'text-gray-400 hover:text-white hover:bg-zinc-800'
                  : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
              }`}
              title="Fechar aviso"
              aria-label="Fechar aviso de instalação"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <PwaInstallModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        isDarkMode={isDarkMode}
        deferredPrompt={deferredPrompt}
        onInstalled={() => setIsVisible(false)}
        onPromptConsumed={() => setDeferredPrompt(null)}
      />
    </>
  );
};
