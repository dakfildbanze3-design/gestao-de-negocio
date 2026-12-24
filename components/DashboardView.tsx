'use client';

import React from 'react';
import { Product, Transaction, ViewTab } from '@/types/business';
import { formatBRL, formatDate, pluralize, extractSaleMetaFromTransaction } from '@/lib/utils';
import {
  TrendingUp,
  TrendingDown,
  Package,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
} from 'lucide-react';

interface DashboardViewProps {
  products: Product[];
  transactions: Transaction[];
  setActiveTab: (tab: ViewTab) => void;
  onOpenAddProduct: () => void;
  onOpenAddTransaction: (type?: 'income' | 'expense') => void;
  onOpenProductDetail?: (product: Product) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  products,
  transactions,
  setActiveTab,
  onOpenProductDetail,
}) => {
  // Financial calculations
  const totalIncome = transactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);

  const totalExpense = transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);

  const netBalance = totalIncome - totalExpense;

  // Inventory calculations
  const totalStockQuantity = products.reduce((acc, p) => acc + p.quantity, 0);
  const totalStockAssetValue = products.reduce((acc, p) => acc + p.quantity * p.purchasePrice, 0);
  const lowStockItems = products.filter((p) => p.quantity <= p.minQuantity);

  // Recent 5 sales (income only)
  const recentTransactions = transactions
    .filter((t) => t.type === 'income')
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  return (
    <div className="flex flex-col gap-2.5">
      {/* Saldo em destaque, restantes métricas abaixo */}
      <section className="rounded-xl bg-blue-700 text-white p-5 flex flex-col gap-1">
        <h2 className="text-sm font-medium text-blue-100">Saldo em caixa</h2>
        <p className="text-3xl sm:text-4xl font-bold tracking-[-0.02em] tabular-nums break-words">{formatBRL(netBalance)}</p>
        <p className="text-sm text-blue-100">{netBalance >= 0 ? 'Entrou mais do que saiu' : 'Saiu mais do que entrou'}</p>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {[
          { label: 'Entradas', value: totalIncome, tab: 'cashflow' as ViewTab, Icon: TrendingUp, color: 'text-emerald-600' },
          { label: 'Despesas', value: totalExpense, tab: 'expenses' as ViewTab, Icon: TrendingDown, color: 'text-rose-600' },
          { label: `Valor em stock (${totalStockQuantity} un.)`, value: totalStockAssetValue, tab: 'inventory' as ViewTab, Icon: Package, color: 'text-blue-600' },
        ].map(({ label, value, tab, Icon, color }) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className="pressable text-left rounded-xl border border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex flex-col gap-1"
          >
            <span className="flex items-center justify-between gap-2 text-sm text-gray-600 dark:text-gray-400">
              {label}
              <Icon className={`w-4 h-4 shrink-0 ${color}`} />
            </span>
            <span className="text-xl font-bold tracking-[-0.02em] tabular-nums break-words">{formatBRL(value)}</span>
          </button>
        ))}
      </div>

      {/* Stock Alert Summary & Recent Activity Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
        {/* Low Stock Overview Widget */}
        {lowStockItems.length > 0 && (
          <div className="border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-2.5 rounded-md flex flex-col justify-between gap-2 lg:col-span-1 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                <h3 className="text-sm sm:text-base font-bold text-gray-900 dark:text-white">
                  Stock a acabar
                </h3>
              </div>
              <button
                onClick={() => setActiveTab('inventory')}
                className="text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5"
              >
                <span>Ver Todos</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-gray-50 dark:bg-zinc-900 p-2 rounded flex flex-col gap-1">
              <div className="flex justify-between items-center text-sm">
                <span className="font-semibold text-gray-700 dark:text-gray-300">A acabar no armazém:</span>
                <span className="font-black text-amber-700 dark:text-amber-400 bg-amber-100 dark:bg-amber-950/60 px-2 py-0.5 rounded text-xs tabular-nums">
                  {lowStockItems.length} {pluralize(lowStockItems.length, 'produto', 'produtos')}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                Precisas de repor:
              </p>
              <div className="flex flex-col gap-1">
                {lowStockItems.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    onClick={() => {
                      if (onOpenProductDetail) {
                        onOpenProductDetail(item);
                      } else {
                        setActiveTab('inventory');
                      }
                    }}
                    className="border border-gray-200 dark:border-zinc-700 p-2 rounded flex justify-between items-center text-xs sm:text-sm bg-gray-50 dark:bg-zinc-900 cursor-pointer hover:border-blue-500 hover:shadow-xs transition-colors pressable"
                    title="Clique para ver detalhes deste produto"
                  >
                    <span className="font-bold text-gray-900 dark:text-white truncate max-w-[140px] hover:text-blue-600 dark:hover:text-blue-400">
                      {item.name}
                    </span>
                    <span className="bg-gray-100 dark:bg-zinc-700 text-gray-900 dark:text-gray-200 font-bold px-2 py-0.5 rounded text-xs tabular-nums shrink-0">
                      {item.quantity} / min {item.minQuantity}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              onClick={() => setActiveTab('inventory')}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded text-sm transition-colors pressable text-center mt-1 shadow-sm"
            >
              Ir para o Armazém
            </button>
          </div>
        )}

        {/* Recent Transactions List */}
        <div className={`border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-2.5 rounded-md flex flex-col gap-2 shadow-sm ${lowStockItems.length > 0 ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
          <div className="flex items-center justify-between">
            <h3 className="text-base sm:text-lg lg:text-xl font-bold text-gray-900 dark:text-white">
              Últimas Vendas
            </h3>
            <button
              onClick={() => setActiveTab('cashflow')}
              className="text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5"
            >
              <span>Extrato Completo</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            {recentTransactions.length > 0 ? (
              recentTransactions.map((tx) => {
                const meta = extractSaleMetaFromTransaction(tx);
                return (
                  <div
                    key={tx.id}
                    onClick={() => setActiveTab('cashflow')}
                    className="border border-gray-100 dark:border-zinc-700 hover:border-blue-400 dark:hover:border-blue-500 p-2 rounded flex items-center justify-between gap-2 bg-gray-50 dark:bg-zinc-900 cursor-pointer transition-colors"
                    title="Ver no Caixa"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`p-1.5 rounded shrink-0 ${
                          tx.type === 'income'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 dark:bg-zinc-700 text-gray-800 dark:text-gray-200'
                        }`}
                      >
                        {tx.type === 'income' ? (
                          <ArrowUpRight className="w-4 h-4" />
                        ) : (
                          <ArrowDownRight className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-gray-900 dark:text-white leading-tight truncate">
                          {meta.cleanDescription}
                        </h4>
                        <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 truncate" suppressHydrationWarning>
                          {formatDate(tx.date)} • {tx.category} • {tx.paymentMethod}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-sm sm:text-base font-black tabular-nums ${
                          tx.type === 'income' ? 'text-gray-900 dark:text-white' : 'text-gray-800 dark:text-gray-200'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'} {formatBRL(tx.amount)}
                      </span>
                      <p className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase mt-0.5">
                        {tx.type === 'income' ? 'Entrada' : 'Despesa'}
                      </p>
                    </div>
                  </div>
                );
              })
            ) : (
              <p className="text-sm text-gray-600 dark:text-gray-400 font-medium bg-gray-50 dark:bg-zinc-900 p-3 rounded text-center">
                Nenhuma venda registrada.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
