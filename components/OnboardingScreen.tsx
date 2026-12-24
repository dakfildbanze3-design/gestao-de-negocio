'use client';

import React, { useState, useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Pill,
  ShoppingBag,
  Sparkles,
  Store,
  Utensils,
  Wrench,
  Briefcase,
  X,
  ShieldCheck,
} from 'lucide-react';

export interface OnboardingResult {
  storeName: string;
  segment: string;
  currency: string;
  taxRate: number;
  openAuthAfter?: boolean;
}

interface OnboardingScreenProps {
  isDarkMode: boolean;
  initialStoreName?: string;
  initialCurrency?: string;
  initialTaxRate?: number;
  isAuthenticated?: boolean;
  onComplete: (result: OnboardingResult) => void;
  onSkip: () => void;
}

const SEGMENTS = [
  { id: 'Mercearia / Mini-mercado', label: 'Mercearia', icon: Store },
  { id: 'Bazar / Comércio', label: 'Bazar & Loja', icon: ShoppingBag },
  { id: 'Restaurante / Bar', label: 'Restaurante', icon: Utensils },
  { id: 'Farmácia / Saúde', label: 'Farmácia', icon: Pill },
  { id: 'Serviços / Oficina', label: 'Serviços', icon: Wrench },
  { id: 'Outro', label: 'Outro', icon: Briefcase },
];

const CURRENCIES = [
  { code: 'MT', label: 'MT (Metical)' },
  { code: 'BRL', label: 'R$ (Real)' },
  { code: 'USD', label: '$ (Dólar)' },
  { code: 'EUR', label: '€ (Euro)' },
];

// Emil Kowalski's crisp ease-out curve (no overshoot, fast settle)
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  isDarkMode,
  initialStoreName = '',
  initialCurrency = 'MT',
  initialTaxRate = 0,
  isAuthenticated = false,
  onComplete,
  onSkip,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [storeName, setStoreName] = useState(initialStoreName);
  const [segment, setSegment] = useState(SEGMENTS[0].id);
  const [currency, setCurrency] = useState(initialCurrency || 'MT');
  const [taxRate, setTaxRate] = useState(String(initialTaxRate ?? 0));
  const [openAuthAfter, setOpenAuthAfter] = useState(!isAuthenticated);
  const [error, setError] = useState('');

  useEffect(() => {
    setOpenAuthAfter(!isAuthenticated);
  }, [isAuthenticated]);

  const itemAnim = (delay: number) =>
    prefersReducedMotion
      ? {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          transition: { duration: 0.16, ease: 'easeOut' as const },
        }
      : {
          initial: { opacity: 0, y: 10, scale: 0.985 },
          animate: { opacity: 1, y: 0, scale: 1 },
          transition: { duration: 0.32, delay, ease: EASE_OUT },
        };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = storeName.trim();
    if (!trimmed) {
      setError('Indique o nome do seu negócio para continuar.');
      return;
    }
    const parsedTax = Number(taxRate.replace(',', '.'));
    onComplete({
      storeName: trimmed,
      segment,
      currency,
      taxRate: Number.isFinite(parsedTax) && parsedTax >= 0 ? Math.min(parsedTax, 100) : 0,
      openAuthAfter: !isAuthenticated ? openAuthAfter : false,
    });
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto ${
        isDarkMode ? 'bg-black/80' : 'bg-gray-900/45'
      } backdrop-blur-sm`}
    >
      <motion.form
        onSubmit={handleSubmit}
        initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 }}
        animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.28, ease: EASE_OUT }}
        className={`relative w-full max-w-md rounded-2xl p-6 sm:p-7 flex flex-col gap-5 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.35)] border ${
          isDarkMode
            ? 'bg-zinc-900 border-white/10 text-gray-100'
            : 'bg-white border-black/8 text-gray-900'
        }`}
      >
        {/* Top Skip / Close Button */}
        <button
          type="button"
          onClick={onSkip}
          className={`absolute top-4 right-4 p-1.5 rounded-lg transition-colors pressable cursor-pointer ${
            isDarkMode
              ? 'text-gray-400 hover:text-white hover:bg-zinc-800'
              : 'text-gray-400 hover:text-gray-800 hover:bg-gray-100'
          }`}
          title="Pular configuração"
          aria-label="Pular configuração"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <motion.div {...itemAnim(0)} className="flex items-center gap-3.5 pr-8">
          <div className="relative shrink-0">
            <img
              src="/logo.png"
              alt="Gestão de Negócio"
              className="w-12 h-12 rounded-xl object-contain border border-black/10 dark:border-white/10 bg-white shadow-xs"
            />
            <span className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-3 h-3" />
            </span>
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-bold tracking-tight leading-tight">
              Configure o seu negócio
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              Tudo em um só passo — leva menos de 10 segundos.
            </p>
          </div>
        </motion.div>

        {/* Store Name */}
        <motion.div {...itemAnim(0.05)} className="flex flex-col gap-1.5">
          <label
            htmlFor="onboard-store-name"
            className="text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400"
          >
            Nome da loja ou negócio
          </label>
          <input
            id="onboard-store-name"
            type="text"
            value={storeName}
            onChange={(e) => {
              setStoreName(e.target.value);
              if (error) setError('');
            }}
            placeholder="Ex: Mercearia Central"
            autoFocus
            className={`w-full px-3.5 py-2.5 rounded-xl border text-base font-medium outline-none transition-colors ${
              error
                ? 'border-rose-500 focus:border-rose-500'
                : isDarkMode
                  ? 'bg-zinc-800/80 border-white/10 text-white placeholder-gray-500 focus:border-blue-500'
                  : 'bg-gray-50 border-black/10 text-gray-900 placeholder-gray-400 focus:border-blue-600'
            }`}
          />
          {error && <p className="text-xs font-medium text-rose-500">{error}</p>}
        </motion.div>

        {/* Segment Pills with shared layoutId indicator */}
        <motion.div {...itemAnim(0.095)} className="flex flex-col gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
            Área de atuação
          </span>
          <div className="grid grid-cols-3 gap-2">
            {SEGMENTS.map((opt) => {
              const Icon = opt.icon;
              const active = segment === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSegment(opt.id)}
                  className={`relative flex flex-col items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-bold transition-colors pressable cursor-pointer border ${
                    active
                      ? 'border-blue-500/80 text-blue-700 dark:text-blue-200'
                      : isDarkMode
                        ? 'border-white/10 bg-zinc-800/50 text-gray-300 hover:bg-zinc-800'
                        : 'border-black/8 bg-gray-50/70 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="segment-pill-active"
                      transition={{ duration: 0.22, ease: EASE_OUT }}
                      className={`absolute inset-0 rounded-[11px] -z-0 ${
                        isDarkMode ? 'bg-blue-950/60' : 'bg-blue-50'
                      }`}
                    />
                  )}
                  <Icon
                    className={`w-4 h-4 relative z-10 ${
                      active ? 'text-blue-600 dark:text-blue-400' : 'text-gray-400'
                    }`}
                  />
                  <span className="relative z-10 leading-tight text-center">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Currency & Tax Rate */}
        <motion.div {...itemAnim(0.135)} className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="onboard-currency"
              className="text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400"
            >
              Moeda
            </label>
            <select
              id="onboard-currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className={`w-full px-3 py-2.5 rounded-xl border text-sm font-medium outline-none transition-colors ${
                isDarkMode
                  ? 'bg-zinc-800/80 border-white/10 text-white focus:border-blue-500'
                  : 'bg-gray-50 border-black/10 text-gray-900 focus:border-blue-600'
              }`}
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="onboard-tax"
              className="text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400"
            >
              Imposto / IVA (%)
            </label>
            <input
              id="onboard-tax"
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={taxRate}
              onChange={(e) => setTaxRate(e.target.value)}
              placeholder="0"
              className={`w-full px-3 py-2.5 rounded-xl border text-sm font-medium outline-none transition-colors ${
                isDarkMode
                  ? 'bg-zinc-800/80 border-white/10 text-white focus:border-blue-500'
                  : 'bg-gray-50 border-black/10 text-gray-900 focus:border-blue-600'
              }`}
            />
          </div>
        </motion.div>

        {/* Optional Supabase Login Checkbox */}
        {!isAuthenticated && (
          <motion.label
            {...itemAnim(0.17)}
            className={`flex items-center gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors ${
              isDarkMode
                ? 'bg-zinc-800/50 border-white/8 hover:bg-zinc-800'
                : 'bg-gray-50 border-black/6 hover:bg-gray-100'
            }`}
          >
            <input
              type="checkbox"
              checked={openAuthAfter}
              onChange={(e) => setOpenAuthAfter(e.target.checked)}
              className="w-4 h-4 accent-blue-600 rounded shrink-0"
            />
            <span className="text-xs font-medium text-gray-600 dark:text-gray-300 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              Entrar ou criar conta depois para sincronizar com o Supabase e IA
            </span>
          </motion.label>
        )}

        {/* Submit CTA */}
        <motion.div {...itemAnim(0.205)} className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={onSkip}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-colors pressable cursor-pointer ${
              isDarkMode
                ? 'text-gray-400 hover:text-white hover:bg-zinc-800'
                : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            Pular
          </button>
          <button
            type="submit"
            className="flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-colors pressable shadow-sm cursor-pointer"
          >
            <span>Começar agora</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>
      </motion.form>
    </div>
  );
};
