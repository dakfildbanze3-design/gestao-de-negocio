'use client';

import React, { useEffect, useState } from 'react';
import {
  X,
  Check,
  Loader2,
  ArrowLeft,
  Share,
  Download,
  MoreVertical,
  CheckCircle2,
} from 'lucide-react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

type OSKey = 'android' | 'windows' | 'ios' | 'macos';

interface PwaInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  isDarkMode?: boolean;
  deferredPrompt: BeforeInstallPromptEvent | null;
  onInstalled: () => void;
  onPromptConsumed: () => void;
}

const AndroidLogo = ({ className = 'w-8 h-8' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="#3DDC84" aria-hidden="true">
    <path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85a.637.637 0 0 0-.83.22l-1.88 3.24a11.43 11.43 0 0 0-8.94 0L5.65 5.67a.643.643 0 0 0-.87-.2c-.28.18-.37.54-.22.83L6.4 9.48A10.81 10.81 0 0 0 1 18h22a10.81 10.81 0 0 0-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z" />
  </svg>
);

const WindowsLogo = ({ className = 'w-7 h-7' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="#0078D4" aria-hidden="true">
    <path d="M2 3.5L10.5 2.3V11H2V3.5ZM11.7 2.1L22 0.7V11H11.7V2.1ZM2 12.2H10.5V20.9L2 19.7V12.2ZM11.7 12.2H22V22.5L11.7 21.1V12.2Z" />
  </svg>
);

const AppleLogo = ({ className = 'w-7 h-7' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
  </svg>
);

function detectOS(): OSKey | null {
  if (typeof window === 'undefined') return null;
  const ua = window.navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  if (/win/.test(ua)) return 'windows';
  if (/mac os|macintosh/.test(ua)) return 'macos';
  return null;
}

const OS_OPTIONS: Array<{
  key: OSKey;
  label: string;
  subtitle: string;
  renderLogo: () => React.ReactNode;
}> = [
  {
    key: 'android',
    label: 'Android',
    subtitle: 'Telemóvel / Tablet',
    renderLogo: () => <AndroidLogo className="w-8 h-8" />,
  },
  {
    key: 'windows',
    label: 'Windows',
    subtitle: 'Computador / PC',
    renderLogo: () => <WindowsLogo className="w-7 h-7" />,
  },
  {
    key: 'ios',
    label: 'iOS',
    subtitle: 'iPhone / iPad',
    renderLogo: () => <AppleLogo className="w-7 h-7" />,
  },
  {
    key: 'macos',
    label: 'macOS',
    subtitle: 'Mac / MacBook',
    renderLogo: () => <AppleLogo className="w-7 h-7" />,
  },
];

export const PwaInstallModal: React.FC<PwaInstallModalProps> = ({
  isOpen,
  onClose,
  isDarkMode = false,
  deferredPrompt,
  onInstalled,
  onPromptConsumed,
}) => {
  const [detectedOS, setDetectedOS] = useState<OSKey | null>(null);
  const [selectedOS, setSelectedOS] = useState<OSKey | null>(null);
  const [status, setStatus] = useState<'idle' | 'installing' | 'success' | 'guide'>('idle');

  useEffect(() => {
    if (isOpen) {
      setDetectedOS(detectOS());
      setSelectedOS(null);
      setStatus('idle');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSelectOS = async (os: OSKey) => {
    setSelectedOS(os);

    // iOS Safari never supports programmatic beforeinstallprompt
    if (os === 'ios') {
      setStatus('guide');
      return;
    }

    // Trigger native browser install prompt automatically when available
    if (deferredPrompt) {
      setStatus('installing');
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        onPromptConsumed();
        if (choice.outcome === 'accepted') {
          setStatus('success');
          onInstalled();
          setTimeout(() => onClose(), 1600);
          return;
        }
        setStatus('guide');
      } catch {
        onPromptConsumed();
        setStatus('guide');
      }
      return;
    }

    // Graceful fallback with exact OS steps (never throws an error)
    setStatus('guide');
  };

  const renderGuideContent = () => {
    if (!selectedOS) return null;

    if (selectedOS === 'ios') {
      return (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
              <AppleLogo className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-black">Instalar no iPhone / iPad</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Abra no Safari e siga os 3 passos
              </p>
            </div>
          </div>
          <ol className="text-sm leading-relaxed flex flex-col gap-2 list-decimal list-inside text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-zinc-800/60 p-3.5 rounded-xl border border-gray-200 dark:border-zinc-700">
            <li>
              Toque em <Share className="inline w-4 h-4 mx-0.5 align-text-bottom" />{' '}
              <strong>Partilhar</strong> na barra inferior do Safari.
            </li>
            <li>
              Role e escolha <strong>Adicionar à Tela de Início</strong>.
            </li>
            <li>
              Toque em <strong>Adicionar</strong> no canto superior direito.
            </li>
          </ol>
        </div>
      );
    }

    if (selectedOS === 'android') {
      return (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
              <AndroidLogo className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-black">Instalar no Android</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Via Google Chrome ou Edge
              </p>
            </div>
          </div>
          <ol className="text-sm leading-relaxed flex flex-col gap-2 list-decimal list-inside text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-zinc-800/60 p-3.5 rounded-xl border border-gray-200 dark:border-zinc-700">
            <li>
              Toque no menu <MoreVertical className="inline w-4 h-4 mx-0.5 align-text-bottom" /> no
              canto superior direito do Chrome.
            </li>
            <li>
              Escolha <strong>Instalar aplicativo</strong> ou{' '}
              <strong>Adicionar à tela inicial</strong>.
            </li>
            <li>
              Confirme em <strong>Instalar</strong>.
            </li>
          </ol>
        </div>
      );
    }

    if (selectedOS === 'windows') {
      return (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
              <WindowsLogo className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-black">Instalar no Windows</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Via Google Chrome ou Microsoft Edge
              </p>
            </div>
          </div>
          <ol className="text-sm leading-relaxed flex flex-col gap-2 list-decimal list-inside text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-zinc-800/60 p-3.5 rounded-xl border border-gray-200 dark:border-zinc-700">
            <li>
              Clique no ícone <Download className="inline w-4 h-4 mx-0.5 align-text-bottom" /> na
              barra de endereço (ou no menu <strong>⋮ / ⋯</strong>).
            </li>
            <li>
              Selecione <strong>Instalar Gestão de Negócio</strong>.
            </li>
            <li>
              O app será aberto em janela própria com atalho no menu Iniciar.
            </li>
          </ol>
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gray-100 dark:bg-zinc-800 flex items-center justify-center shrink-0">
            <AppleLogo className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-black">Instalar no macOS</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Via Safari (macOS Sonoma+) ou Chrome
            </p>
          </div>
        </div>
        <ol className="text-sm leading-relaxed flex flex-col gap-2 list-decimal list-inside text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-zinc-800/60 p-3.5 rounded-xl border border-gray-200 dark:border-zinc-700">
          <li>
            No <strong>Safari</strong>, clique em <strong>Ficheiro → Adicionar ao Dock</strong>.
          </li>
          <li>
            No <strong>Chrome</strong>, clique no ícone de instalar na barra de endereço.
          </li>
          <li>Confirme o nome e abra direto pelo Dock ou Launchpad.</li>
        </ol>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4 modal-backdrop-enter"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Escolha o seu sistema operacional"
        className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl modal-surface-enter flex flex-col gap-4 ${
          isDarkMode
            ? 'bg-zinc-900 border-zinc-700 text-gray-100'
            : 'bg-white border-gray-200 text-gray-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {status === 'guide' && (
              <button
                type="button"
                onClick={() => setStatus('idle')}
                className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
                aria-label="Voltar"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-black tracking-tight leading-tight">
                {status === 'idle'
                  ? 'Escolha seu sistema'
                  : status === 'installing'
                    ? 'A iniciar instalação...'
                    : status === 'success'
                      ? 'Instalação iniciada!'
                      : 'Como concluir a instalação'}
              </h3>
              {status === 'idle' && (
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Selecione o sistema onde deseja instalar o Gestão de Negócio
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        {status === 'idle' && (
          <div className="grid grid-cols-2 gap-2.5">
            {OS_OPTIONS.map((opt) => {
              const isDetected = detectedOS === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => handleSelectOS(opt.key)}
                  className={`relative flex flex-col items-center justify-center gap-2 p-4 rounded-xl border text-center transition-colors pressable cursor-pointer ${
                    isDetected
                      ? isDarkMode
                        ? 'border-blue-500 bg-blue-950/40 hover:bg-blue-950/60'
                        : 'border-blue-500 bg-blue-50/70 hover:bg-blue-50'
                      : isDarkMode
                        ? 'border-zinc-700 bg-zinc-800/60 hover:bg-zinc-800 hover:border-zinc-600'
                        : 'border-gray-200 bg-gray-50/70 hover:bg-gray-100 hover:border-gray-300'
                  }`}
                >
                  {isDetected && (
                    <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold leading-none flex items-center gap-0.5">
                      <Check className="w-2.5 h-2.5" />
                      Seu
                    </span>
                  )}
                  <div className="h-9 flex items-center justify-center">{opt.renderLogo()}</div>
                  <div>
                    <p className="text-sm font-black leading-tight">{opt.label}</p>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                      {opt.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {status === 'installing' && (
          <div className="py-6 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
            <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
              Confirme na janela do navegador para concluir a instalação.
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="py-6 flex flex-col items-center justify-center gap-3 text-center">
            <CheckCircle2 className="w-10 h-10 text-emerald-500" />
            <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
              Gestão de Negócio instalado com sucesso!
            </p>
          </div>
        )}

        {status === 'guide' && (
          <>
            {renderGuideContent()}
            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-colors pressable cursor-pointer"
            >
              Entendi
            </button>
          </>
        )}
      </div>
    </div>
  );
};
