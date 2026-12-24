'use client';

import React from 'react';
import { ShieldCheck, FileText, X } from 'lucide-react';

interface LegalModalProps {
  isOpen: boolean;
  type: 'terms' | 'privacy';
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ isOpen, type, onClose }) => {
  if (!isOpen) return null;

  const isTerms = type === 'terms';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 backdrop-blur-xs modal-backdrop-enter"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85dvh] flex flex-col overflow-hidden modal-surface-enter"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 dark:border-zinc-700 flex items-center justify-between bg-gray-50/50 dark:bg-zinc-750">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600/10 text-blue-600 dark:text-blue-400 rounded-xl">
              {isTerms ? <FileText className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-lg font-black text-gray-900 dark:text-white leading-tight">
                {isTerms ? 'Termos de Serviço e Uso' : 'Política de Privacidade'}
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Gestão - Plataforma de Controle Empresarial, Estoque & Vendas
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 dark:bg-zinc-700 dark:hover:bg-zinc-600 text-gray-600 dark:text-gray-300 font-bold flex items-center justify-center transition-colors"
            title="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
          {isTerms ? (
            <>
              <div className="p-3 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900 rounded-xl text-blue-900 dark:text-blue-200 text-xs font-medium">
                Última atualização: Agosto de 2026. Bem-vindo à plataforma de Gestão Empresarial. Ao utilizar o sistema, você concorda com os termos descritos abaixo.
              </div>

              <section className="space-y-1.5">
                <h3 className="font-extrabold text-gray-900 dark:text-white text-sm">1. Aceitação dos Termos</h3>
                <p>
                  Ao se cadastrar e utilizar a aplicação <strong>Gestão</strong>, você declara ter lido e concordado com todos os termos e condições aqui dispostos. Caso não concorde, por favor não utilize a plataforma.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-extrabold text-gray-900 dark:text-white text-sm">2. Cadastro e Responsabilidade da Conta</h3>
                <p>
                  O usuário é responsável por manter a confidencialidade de sua senha e por todas as atividades realizadas em sua conta. A informação fornecida no cadastro (nome, e-mail e foto de perfil) deve ser verdadeira e mantida atualizada.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-extrabold text-gray-900 dark:text-white text-sm">3. Uso do Sistema e Dados de Negócio</h3>
                <p>
                  A plataforma permite o registro e gerenciamento de produtos, inventário, vendas, despesas, contas de clientes e fornecedores. O usuário é inteiramente responsável pela exatidão e legalidade dos dados inseridos no sistema.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-extrabold text-gray-900 dark:text-white text-sm">4. Sincronização com Banco de Dados</h3>
                <p>
                  Todos os registros e dados de vendas e estoque são armazenados e sincronizados de forma direta no banco de dados da plataforma (Supabase), garantindo a persistência segura de suas informações operacionais.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-extrabold text-gray-900 dark:text-white text-sm">5. Modificações dos Termos</h3>
                <p>
                  Reservamo-nos o direito de alterar estes Termos a qualquer momento para refletir melhorias no sistema ou mudanças na legislação aplicável.
                </p>
              </section>
            </>
          ) : (
            <>
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-xl text-emerald-900 dark:text-emerald-200 text-xs font-medium">
                Sua privacidade é prioridade. Saiba como coletamos, armazenamos e protegemos seus dados pessoais e de negócios.
              </div>

              <section className="space-y-1.5">
                <h3 className="font-extrabold text-gray-900 dark:text-white text-sm">1. Coleta de Informações</h3>
                <p>
                  Coletamos apenas os dados estritamente necessários para a operação do sistema: nome do usuário, endereço de e-mail, foto de perfil (avatar) e dados comerciais cadastrados por você (produtos, vendas e relatórios).
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-extrabold text-gray-900 dark:text-white text-sm">2. Armazenamento Seguro e Criptografia</h3>
                <p>
                  Suas credenciais e dados empresariais são armazenados em infraestrutura de banco de dados protegida por criptografia de dados em trânsito e em repouso (SSL/TLS). As senhas são tratadas via Supabase Auth e nunca são visíveis em texto puro.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-extrabold text-gray-900 dark:text-white text-sm">3. Não Compartilhamento de Dados</h3>
                <p>
                  Não vendemos, alugamos nem compartilhamos suas informações pessoais ou registros do seu negócio com terceiros. Seus dados pertencem exclusivamente à sua organização.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-extrabold text-gray-900 dark:text-white text-sm">4. Imagem do Perfil (Avatar)</h3>
                <p>
                  A foto enviada no cadastro de usuário é associada ao seu perfil no banco de dados para identificação nos relatórios, relatórios de colaboradores e visualizações do painel administrativo.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-extrabold text-gray-900 dark:text-white text-sm">5. Direitos do Usuário</h3>
                <p>
                  Você pode solicitar a alteração ou exclusão de sua conta e dos dados vinculados a qualquer momento através do suporte da plataforma.
                </p>
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-750 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors"
          >
            Entendido e Aceito
          </button>
        </div>
      </div>
    </div>
  );
};
