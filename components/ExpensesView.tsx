'use client';

import React, { useState } from 'react';
import { askConfirm, notify } from '@/components/Feedback';
import { Transaction } from '@/types/business';
import { formatBRL, formatDate, formatTransactionDescription } from '@/lib/utils';
import { Trash2, Search, ArrowLeft, Filter, Plus, X, TrendingDown, Tag, FileText, Sparkles } from 'lucide-react';

interface ExpensesViewProps {
  transactions: Transaction[];
  onAddTransaction: (t: Omit<Transaction, 'id'>) => void;
  onDeleteTransaction: (id: string) => void;
  onBackToDashboard: () => void;
  highlightedItemId?: string | null;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  transactions,
  onAddTransaction,
  onDeleteTransaction,
  onBackToDashboard,
  highlightedItemId,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState('Compra de Estoque');
  const [paymentMethod, setPaymentMethod] = useState('Transferência Bancária');

  const expenseTransactions = transactions.filter((t) => t.type === 'expense');

  const totalExpense = expenseTransactions.reduce((acc, t) => acc + t.amount, 0);
  const categories = Array.from(new Set(expenseTransactions.map((t) => t.category))).filter(Boolean);

  const categoryTotals: Record<string, number> = {};
  expenseTransactions.forEach((t) => {
    categoryTotals[t.category] = (categoryTotals[t.category] || 0) + t.amount;
  });

  const topCategory =
    Object.keys(categoryTotals).length > 0
      ? Object.entries(categoryTotals).sort((a, b) => b[1] - a[1])[0][0]
      : 'Nenhuma';

  const filteredTransactions = expenseTransactions
    .filter((t) => {
      const matchesSearch =
        t.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.category.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCat = selectedCategory === 'all' || t.category === selectedCategory;
      return matchesSearch && matchesCat;
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || Number(amount) <= 0) {
      notify('Informe um valor válido.');
      return;
    }

    const isToday = date === new Date().toISOString().slice(0, 10);
    const finalDate = isToday ? new Date().toISOString() : date;

    onAddTransaction({
      date: finalDate,
      type: 'expense',
      category,
      description,
      amount: Number(amount),
      paymentMethod,
    });

    setIsModalOpen(false);
    setDescription('');
    setAmount('');
    setDate(new Date().toISOString().slice(0, 10));
    setCategory('Compra de Estoque');
  };

  return (
    <div className="flex flex-col gap-2">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 py-1">
        <div className="flex items-center gap-2">
          {onBackToDashboard && (
            <button
              onClick={onBackToDashboard}
              className="p-1.5 bg-white dark:bg-zinc-800 hover:bg-gray-100 dark:hover:bg-zinc-700 text-gray-800 dark:text-white rounded transition-colors flex items-center justify-center shrink-0 border border-gray-200 dark:border-zinc-700"
              title="Voltar ao Painel Geral"
              aria-label="Voltar ao Painel Geral"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div>
            <h2 className="text-base sm:text-lg lg:text-xl font-black text-gray-900 dark:text-white leading-tight">
              Despesas
            </h2>
            <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 leading-tight">
              Controle de custos operacionais e compras de estoque.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400" />
            <input
              type="text"
              placeholder="Buscar despesa..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-50 dark:bg-gray-800/50 text-gray-900 dark:text-white placeholder-gray-400 text-sm font-medium pl-3 pr-9 py-1.5 rounded-md border-0 shadow-inner focus:outline-none focus:ring-0"
            />
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 rounded text-sm sm:text-base font-bold shadow-sm transition-colors shrink-0"
          >
            <Plus className="w-5 h-5" />
            <span>Nova Despesa</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-2.5 rounded-md flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-300">Total de Despesas</span>
            <p className="text-lg sm:text-xl lg:text-2xl font-black text-rose-600 dark:text-rose-400">{formatBRL(totalExpense)}</p>
          </div>
          <div className="bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 p-1.5 rounded">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>

        <div className="border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-2.5 rounded-md flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-300">Principal Categoria</span>
            <p className="text-base sm:text-lg font-black text-gray-900 dark:text-white truncate max-w-[180px]">{topCategory}</p>
          </div>
          <div className="bg-gray-100 dark:bg-zinc-700 text-gray-800 dark:text-gray-200 p-1.5 rounded">
            <Tag className="w-5 h-5" />
          </div>
        </div>

        <div className="border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-2.5 rounded-md flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-300">Lançamentos</span>
            <p className="text-lg sm:text-xl lg:text-2xl font-black text-gray-900 dark:text-white">{expenseTransactions.length} registros</p>
          </div>
          <div className="bg-blue-600 text-white p-1.5 rounded">
            <FileText className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-end gap-2 py-1">
        <div className="flex items-center gap-2 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 px-2 py-1 rounded-md">
          <Filter className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-transparent text-gray-900 dark:text-white text-sm font-bold py-1 px-1 focus:outline-none cursor-pointer"
          >
            <option value="all" className="dark:bg-zinc-800">Todas Categorias</option>
            {categories.map((cat) => (
              <option key={cat} value={cat} className="dark:bg-zinc-800">
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Transactions List */}
      <div className="flex flex-col gap-1.5">
        {filteredTransactions.length > 0 ? (
          filteredTransactions.map((t) => {
            const isHighlighted = t.id === highlightedItemId;
            const cleanDesc = formatTransactionDescription(t.description, 'Despesa Registrada');
            return (
              <div
                key={t.id}
                className={`p-2.5 rounded-md flex items-center justify-between gap-2 transition-[border-color,box-shadow,background-color] duration-150 ${
                  isHighlighted
                    ? 'border-2 border-blue-500 ring-2 ring-blue-400/40 bg-blue-50/60 dark:bg-blue-950/40 shadow-lg shadow-blue-500/20'
                    : 'border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 shadow-sm'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="bg-rose-600 text-white p-2 rounded-lg shrink-0">
                    <TrendingDown className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-gray-900 dark:text-white leading-tight truncate">
                        {cleanDesc}
                      </h4>
                      {isHighlighted && (
                        <span className="bg-blue-600 text-white text-xs font-black px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 animate-pulse">
                          <Sparkles className="w-3.5 h-3.5" /> Registrado via IA
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 truncate" suppressHydrationWarning>
                      {formatDate(t.date)} • <strong className="text-rose-600 dark:text-rose-400">{t.category}</strong> • {t.paymentMethod}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <span className="text-sm sm:text-base font-black tabular-nums text-rose-600 dark:text-rose-400">
                      - {formatBRL(t.amount)}
                    </span>
                    <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">
                      Saída Registrada
                    </p>
                  </div>
                  <button
                    onClick={async () => {
                      if (await askConfirm('Deseja eliminar este registro de despesa?')) {
                        onDeleteTransaction(t.id);
                      }
                    }}
                    className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded border border-gray-200 dark:border-zinc-700 transition-colors"
                    title="Eliminar Despesa"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-8 rounded-md text-center flex flex-col items-center justify-center gap-2">
            <TrendingDown className="w-10 h-10 text-gray-400 dark:text-gray-500" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Nenhuma despesa registrada</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm">
              Registe pagamentos, compras de estoque ou contas operacionais.
            </p>
          </div>
        )}
      </div>

      {/* Modal Nova Despesa */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 modal-backdrop-enter">
          <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 w-full max-w-md rounded-xl shadow-2xl flex flex-col overflow-hidden max-h-[90dvh] modal-surface-enter">
            <div className="flex items-center justify-between p-3.5 border-b border-gray-100 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-750">
              <h3 className="text-base font-black text-gray-900 dark:text-white">
                Registar Nova Despesa
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-gray-400 dark:text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-zinc-700 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-4 flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Categoria (Escreva)</label>
                  <input
                    type="text"
                    list="expense-categories-list"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Ex: Compra de Estoque, Aluguel"
                    required
                    className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-rose-600"
                  />
                  <datalist id="expense-categories-list">
                    <option value="Compra de Estoque" />
                    <option value="Aluguel / Espaço" />
                    <option value="Salários / Ajuda de Custo" />
                    <option value="Água / Luz / Internet" />
                    <option value="Transporte / Logística" />
                    <option value="Outras Despesas" />
                  </datalist>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Forma de Pagamento (Escreva)</label>
                  <input
                    type="text"
                    list="expense-payment-list"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    placeholder="Ex: M-Pesa, Transferência"
                    required
                    className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-rose-600"
                  />
                  <datalist id="expense-payment-list">
                    <option value="Transferência Bancária" />
                    <option value="M-Pesa" />
                    <option value="e-Mola" />
                    <option value="Dinheiro Físico" />
                    <option value="Cartão" />
                  </datalist>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Descrição / Fornecedor</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ex: Compra de mercadoria ao fornecedor X"
                  required
                  className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-rose-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Valor Gasto (MT/KZ/$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    required
                    className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-rose-600"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Data</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-rose-600"
                  />
                </div>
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
                  Confirmar Despesa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
