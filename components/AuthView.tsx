'use client';

import React, { useState } from 'react';
import { supabaseService } from '@/lib/supabaseService';
import { isSupabaseConfigured } from '@/lib/supabase';
import { Mail, Lock, User, Camera, ArrowRight, Loader2, CheckCircle2, AlertCircle, Eye, EyeOff, ShieldCheck, FileText } from 'lucide-react';
import { LegalModal } from './LegalModal';

interface AuthViewProps {
  onLoginSuccess: () => void;
  initialMode?: 'login' | 'register';
}

export const AuthView: React.FC<AuthViewProps> = ({ onLoginSuccess, initialMode = 'login' }) => {
  const [isRegisterMode, setIsRegisterMode] = useState(initialMode === 'register');
  const [prevInitialMode, setPrevInitialMode] = useState(initialMode);

  if (prevInitialMode !== initialMode) {
    setPrevInitialMode(initialMode);
    setIsRegisterMode(initialMode === 'register');
  }

  const [fullName, setFullName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  // Legal modal state
  const [legalModalState, setLegalModalState] = useState<{ isOpen: boolean; type: 'terms' | 'privacy' }>({
    isOpen: false,
    type: 'terms',
  });

  // Handle avatar file selection & conversion to compressed base64 Data URL
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        setMessage({ text: 'A imagem deve ter no máximo 10MB.', isError: true });
        return;
      }
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const maxDim = 400; // Avatars max 400px

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressedUrl = canvas.toDataURL('image/jpeg', 0.8);
          setAvatarUrl(compressedUrl);
          return;
        }
        const reader = new FileReader();
        reader.onloadend = () => setAvatarUrl(reader.result as string);
        reader.readAsDataURL(file);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        const reader = new FileReader();
        reader.onloadend = () => setAvatarUrl(reader.result as string);
        reader.readAsDataURL(file);
      };
      img.src = url;
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;

    if (isRegisterMode && !fullName.trim()) {
      setMessage({
        text: 'Por favor, informe o seu nome para o perfil.',
        isError: true,
      });
      return;
    }

    setIsLoading(true);
    setMessage(null);

    let result;
    if (isRegisterMode) {
      result = await supabaseService.signUpWithPassword(email.trim(), password.trim(), {
        full_name: fullName.trim(),
        avatar_url: avatarUrl,
      });
    } else {
      result = await supabaseService.signInWithPassword(email.trim(), password.trim());
    }

    setIsLoading(false);
    setMessage({
      text: result.message,
      isError: !result.success,
    });

    if (result.success) {
      onLoginSuccess();
    }
  };

  const handleGoogleAuth = async () => {
    setIsLoading(true);
    setMessage(null);
    const result = await supabaseService.signInWithGoogle();
    if (!result.success) {
      setIsLoading(false);
      setMessage({ text: result.message, isError: true });
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-md bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl shadow-lg p-6 flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col items-center text-center gap-2">
          <img src="/logo.png" alt="Logo" className="w-12 h-12 rounded-xl object-cover shadow-sm" />
          <h1 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">
            {isRegisterMode ? 'Criar Conta no Sistema' : 'Acessar Gestão Inteligente'}
          </h1>
          <p className="text-xs text-gray-600 dark:text-gray-400 font-medium">
            {isRegisterMode
              ? 'Preencha os seus dados de perfil para cadastrar no banco.'
              : 'Entre com o seu e-mail ou conta Google.'}
          </p>
        </div>

        {message && (
          <div
            className={`p-3 rounded-lg text-xs font-semibold flex items-center gap-2 ${
              message.isError
                ? 'bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/50 dark:border-rose-800 dark:text-rose-300'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300'
            }`}
          >
            {message.isError ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{message.text}</span>
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleAuthSubmit} className="flex flex-col gap-4">
          {/* Avatar Upload (Only in Registration Mode) */}
          {isRegisterMode && (
            <div className="flex flex-col items-center gap-2 py-1">
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                Foto de Perfil (Avatar)
              </label>
              <div className="relative group cursor-pointer">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                />
                <div className="w-20 h-20 rounded-full border-2 border-dashed border-blue-500 hover:border-blue-700 bg-gray-50 dark:bg-zinc-700 flex items-center justify-center overflow-hidden transition-colors shrink-0">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt="Avatar Preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-gray-400 group-hover:text-blue-600">
                      <Camera className="w-6 h-6" />
                      <span className="text-xs font-bold">Upload</span>
                    </div>
                  )}
                </div>
              </div>
              <span className="text-xs text-gray-400">Clique para selecionar a sua foto real</span>
            </div>
          )}

          {/* User Name Input (Only in Registration Mode) */}
          {isRegisterMode && (
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                Nome do Usuário (Perfil) *
              </label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  required={isRegisterMode}
                  placeholder="Seu nome completo"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-xs font-semibold pl-9 pr-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">E-mail *</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
              <input
                type="email"
                required
                placeholder="seu.email@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-xs font-semibold pl-9 pr-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Palavra-passe (Senha) *</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-xs font-semibold pl-9 pr-10 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                title={showPassword ? "Ocultar senha" : "Ver senha"}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-lg text-xs transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>{isRegisterMode ? 'Cadastrar' : 'Entrar'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="relative flex py-2 items-center">
          <div className="flex-grow border-t border-gray-200 dark:border-zinc-700"></div>
          <span className="flex-shrink mx-4 text-gray-400 text-xs font-bold uppercase">Ou continuar com</span>
          <div className="flex-grow border-t border-gray-200 dark:border-zinc-700"></div>
        </div>

        {/* Google OAuth Button */}
        <button
          type="button"
          onClick={handleGoogleAuth}
          disabled={isLoading}
          className="w-full bg-white dark:bg-zinc-700 border border-gray-300 dark:border-zinc-600 hover:bg-gray-50 dark:hover:bg-zinc-600 text-gray-900 dark:text-white font-bold py-2.5 px-4 rounded-lg text-xs transition-colors shadow-xs flex items-center justify-center gap-2"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Continuar com Google</span>
        </button>

        {/* Toggle Mode */}
        <div className="flex items-center justify-between text-xs pt-2 border-t border-gray-100 dark:border-zinc-700">
          <span className="text-gray-600 dark:text-gray-400">
            {isRegisterMode ? 'Já tem uma conta?' : 'Não tem conta ainda?'}
          </span>
          <button
            type="button"
            onClick={() => setIsRegisterMode(!isRegisterMode)}
            className="font-bold text-blue-600 dark:text-blue-400 hover:underline"
          >
            {isRegisterMode ? 'Fazer Login' : 'Criar Conta'}
          </button>
        </div>

        {/* Dedicated Legal Links: Termos de Serviço & Política de Privacidade */}
        <div className="flex items-center justify-center gap-4 text-xs pt-2 border-t border-gray-100 dark:border-zinc-700 text-gray-500 dark:text-gray-400">
          <button
            type="button"
            onClick={() => setLegalModalState({ isOpen: true, type: 'terms' })}
            className="hover:text-blue-600 dark:hover:text-blue-400 underline flex items-center gap-1 font-medium"
          >
            <FileText className="w-3 h-3" />
            Termos de Serviço
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => setLegalModalState({ isOpen: true, type: 'privacy' })}
            className="hover:text-blue-600 dark:hover:text-blue-400 underline flex items-center gap-1 font-medium"
          >
            <ShieldCheck className="w-3 h-3" />
            Política de Privacidade
          </button>
        </div>
      </div>

      {/* Render Legal Modal */}
      <LegalModal
        isOpen={legalModalState.isOpen}
        type={legalModalState.type}
        onClose={() => setLegalModalState((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
};
