'use client';

import React, { useState } from 'react';
import { askConfirm } from '@/components/Feedback';
import { MyDebt, ViewTab } from '@/types/business';
import { formatBRL, formatDate } from '@/lib/utils';
import {
  Building2,
  Plus,
  CheckCircle2,
  Clock,
  Phone,
  Trash2,
  ArrowLeft,
  AlertCircle,
  Search,
  X,
  Sparkles,
} from 'lucide-react';

interface MyDebtsViewProps {
  myDebts: MyDebt[];
  onAddMyDebt: (debt: Omit<MyDebt, 'id' | 'status'>) => void;
  onPayMyDebt: (id: string) => void;
  onDeleteMyDebt: (id: string) => void;
  onBackToDashboard: () => void;
  setActiveTab: (tab: ViewTab) => void;
  highlightedItemId?: string | null;
}

export const MyDebtsView: React.FC<MyDebtsViewProps> = ({
  myDebts,
  onAddMyDebt,
  onPayMyDebt,
  onDeleteMyDebt,
  onBackToDashboard,
  highlightedItemId,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'paid'>('pending');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state
  const [creditorName, setCreditorName] = useState('');
  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');

  const filteredDebts = myDebts.filter((d) => {
    const matchesSearch =
      d.creditorName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (d.phone && d.phone.includes(searchTerm));
    
    if (filterStatus === 'pending') return matchesSearch && d.status === 'pending';
    if (filterStatus === 'paid') return matchesSearch && d.status === 'paid';
    return matchesSearch;
  });

  const totalPending = myDebts
    .filter((d) => d.status === 'pending')
    .reduce((sum, d) => sum + d.amount, 0);

  const totalPaid = myDebts
    .filter((d) => d.status === 'paid')
    .reduce((sum, d) => sum + d.amount, 0);

  const handleOpenModal = () => {
    setCreditorName('');
    setPhone('');
    setAmount(0);
    setDescription('');
    setDueDate(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!creditorName.trim() || amount <= 0) return;

    onAddMyDebt({
      creditorName,
      phone,
      amount: Number(amount),
      description: description || 'Dívida / Fornecedor',
      date: new Date().toISOString().slice(0, 10),
      dueDate: dueDate || undefined,
    });

    setIsModalOpen(false);
  };

  return (
    <div className="flex flex-col gap-2 w-full">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-zinc-800 p-3 rounded-md border border-gray-200 dark:border-zinc-700 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToDashboard}
            className="p-1.5 bg-gray-100 dark:bg-zinc-700 hover:bg-gray-200 dark:hover:bg-zinc-600 text-gray-800 dark:text-white rounded transition-colors"
            title="Voltar ao Painel"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-black text-gray-900 dark:text-white tracking-tight">
              Minhas Dívidas
            </h1>
            <p className="text-xs font-semibold text-gray-600 dark:text-gray-400">
              Controle de contas a pagar (fornecedores, credores).
            </p>
          </div>
        </div>

        <button
          onClick={handleOpenModal}
          className="flex items-center justify-center gap-2 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2 px-4 rounded-md text-sm transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Registar Nova Dívida</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 p-3 rounded-md flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wide">Total a Pagar</p>
            <h3 className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-400 mt-0.5">{formatBRL(totalPending)}</h3>
          </div>
          <div className="p-2.5 bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 rounded-lg">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 p-3 rounded-md flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wide">Total Já Pago</p>
            <h3 className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{formatBRL(totalPaid)}</h3>
          </div>
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-lg">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 bg-white dark:bg-zinc-800 p-2.5 rounded-md border border-gray-200 dark:border-zinc-700 shadow-sm">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por credor ou descrição..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 bg-gray-50 dark:bg-zinc-900 border-0 shadow-inner text-gray-900 dark:text-white rounded-md text-sm focus:outline-none focus:ring-0"
          />
        </div>

        <div className="flex items-center gap-1 bg-gray-100 dark:bg-zinc-700 p-1 rounded-md">
          <button
            onClick={() => setFilterStatus('pending')}
            className={`px-3 py-1 rounded text-xs font-bold transition-colors pressable ${
              filterStatus === 'pending'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-gray-700 dark:text-gray-300 hover:text-gray-900'
            }`}
          >
            Pendentes
          </button>
          <button
            onClick={() => setFilterStatus('paid')}
            className={`px-3 py-1 rounded text-xs font-bold transition-colors pressable ${
              filterStatus === 'paid'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-gray-700 dark:text-gray-300 hover:text-gray-900'
            }`}
          >
            Pagos
          </button>
          <button
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1 rounded text-xs font-bold transition-colors pressable ${
              filterStatus === 'all'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-gray-700 dark:text-gray-300 hover:text-gray-900'
            }`}
          >
            Todas
          </button>
        </div>
      </div>

      {/* Debts List */}
      <div className="flex flex-col gap-2">
        {filteredDebts.length > 0 ? (
          filteredDebts.map((debt) => {
            const isPending = debt.status === 'pending';
            const isHighlighted = debt.id === highlightedItemId;

            return (
              <div
                key={debt.id}
                className={`rounded-md p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 transition-[border-color,box-shadow,background-color] duration-150 ${
                  isHighlighted
                    ? 'border-2 border-blue-500 ring-2 ring-blue-400/40 bg-blue-50/60 dark:bg-blue-950/40 shadow-lg shadow-blue-500/20'
                    : isPending
                    ? 'bg-white dark:bg-zinc-800 border border-rose-200 dark:border-rose-900/50 shadow-sm'
                    : 'bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 shadow-sm'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className={`p-2.5 rounded-lg shrink-0 mt-0.5 ${
                    isPending ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-400' : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400'
                  }`}>
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm sm:text-base font-black text-gray-900 dark:text-white truncate">
                        {debt.creditorName}
                      </h3>
                      {isHighlighted && (
                        <span className="bg-blue-600 text-white text-xs font-black px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 animate-pulse">
                          <Sparkles className="w-3.5 h-3.5" /> Registrado via IA
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded-full text-xs font-black uppercase tracking-wider ${
                        isPending ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300' : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                      }`}>
                        {isPending ? 'Pendente' : 'Pago'}
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-gray-600 dark:text-gray-300 mt-0.5 truncate">
                      {debt.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mt-1 font-medium">
                      <span>Registo: {formatDate(debt.date)}</span>
                      {debt.dueDate && <span>Vencimento: <strong className="text-rose-700 dark:text-rose-400">{formatDate(debt.dueDate)}</strong></span>}
                      {debt.phone && (
                        <a href={`tel:${debt.phone}`} className="flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline font-bold">
                          <Phone className="w-3.5 h-3.5" />
                          <span>{debt.phone}</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-gray-100 dark:border-zinc-700">
                  <div className="text-left sm:text-right">
                    <span className="text-base sm:text-lg font-black text-gray-900 dark:text-white">
                      {formatBRL(debt.amount)}
                    </span>
                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Valor a Pagar</p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {isPending && (
                      <button
                        onClick={() => onPayMyDebt(debt.id)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3 py-2 rounded-md shadow-sm transition-colors flex items-center gap-1"
                        title="Marcar como Pago"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Pagar</span>
                      </button>
                    )}
                    <button
                      onClick={async () => {
                        if (await askConfirm(`Eliminar registro de dívida com ${debt.creditorName}?`)) {
                          onDeleteMyDebt(debt.id);
                        }
                      }}
                      className="p-2 text-gray-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-md transition-colors border border-gray-200 dark:border-zinc-700"
                      title="Eliminar Registro"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md p-10 text-center flex flex-col items-center justify-center gap-2">
            <AlertCircle className="w-10 h-10 text-gray-400 dark:text-gray-500" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Nenhuma dívida encontrada</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm">
              Não existem registros correspondentes ao filtro selecionado.
            </p>
          </div>
        )}
      </div>

      {/* Modal Nova Dívida */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 modal-backdrop-enter">
          <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 w-full max-w-md rounded-xl shadow-2xl flex flex-col overflow-hidden max-h-[90dvh] modal-surface-enter">
            <div className="flex items-center justify-between p-3.5 border-b border-gray-100 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-750">
              <h3 className="text-base font-black text-gray-900 dark:text-white">
                Registar Nova Dívida (A Pagar)
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-gray-400 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-zinc-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Credor / Fornecedor</label>
                <input
                  type="text"
                  placeholder="Ex: Fornecedor de Bebidas"
                  value={creditorName}
                  onChange={(e) => setCreditorName(e.target.value)}
                  required
                  className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Telefone / Contato</label>
                  <input
                    type="text"
                    placeholder="Ex: 841234567"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Valor a Pagar (MT/KZ/$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={amount === 0 ? '' : amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    required
                    className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Descrição / Motivo</label>
                <input
                  type="text"
                  placeholder="Ex: Compra de estoque para o mês"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Previsão de Pagamento (Vencimento)</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 mt-2 pt-2 border-t border-gray-100 dark:border-zinc-700">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-bold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors shadow-sm"
                >
                  Registar Dívida
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
