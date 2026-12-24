'use client';

import React, { useEffect, useState } from 'react';
import { Download, Check } from 'lucide-react';
import { BeforeInstallPromptEvent, PwaInstallModal } from '@/components/PwaInstallModal';

interface PwaInstallButtonProps {
  isDarkMode?: boolean;
  compact?: boolean;
}

export const PwaInstallButton: React.FC<PwaInstallButtonProps> = ({
  isDarkMode = false,
  compact = false,
}) => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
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
      setIsInstalled(true);
      return;
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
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

  if (isInstalled) {
    return (
      <div
        className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border ${
          isDarkMode
            ? 'bg-emerald-950/40 border-emerald-800/70 text-emerald-300'
            : 'bg-emerald-50 border-emerald-200 text-emerald-700'
        }`}
      >
        <Check className="w-4 h-4 shrink-0" />
        <span>App instalado</span>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsModalOpen(true)}
        className={`w-full flex items-center justify-center gap-2 rounded-xl font-bold transition-colors pressable shadow-xs cursor-pointer ${
          compact ? 'px-2.5 py-2 text-xs' : 'px-3 py-2.5 text-xs'
        } ${
          isDarkMode
            ? 'bg-blue-600 hover:bg-blue-500 text-white'
            : 'bg-blue-600 hover:bg-blue-700 text-white'
        }`}
        title="Instalar Gestão de Negócio como aplicativo"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Instalar App</span>
      </button>

      <PwaInstallModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        isDarkMode={isDarkMode}
        deferredPrompt={deferredPrompt}
        onInstalled={() => setIsInstalled(true)}
        onPromptConsumed={() => setDeferredPrompt(null)}
      />
    </>
  );
};
