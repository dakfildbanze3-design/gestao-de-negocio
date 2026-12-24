'use client';

import React, { useState } from 'react';
import { supabaseService } from '@/lib/supabaseService';
import { Product, Transaction } from '@/types/business';
import { formatBRL } from '@/lib/utils';
import {
  FileText,
  Printer,
  Sparkles,
  AlertTriangle,
  Package,
  Calendar,
  Loader2,
  ArrowLeft,
} from 'lucide-react';

interface ReportsViewProps {
  products: Product[];
  transactions: Transaction[];
  onBackToDashboard?: () => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  products,
  transactions,
  onBackToDashboard,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<string>('2026-07');
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Available months from transactions
  const months = Array.from(
    new Set(transactions.map((t) => t.date.slice(0, 7)))
  ).sort((a, b) => b.localeCompare(a));

  if (!months.includes(selectedMonth) && months.length > 0) {
    months.unshift(selectedMonth);
  }

  // Filter transactions for selected month
  const monthTransactions = transactions.filter((t) => t.date.startsWith(selectedMonth));

  const totalIncome = monthTransactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);

  const totalExpense = monthTransactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);

  const netProfit = totalIncome - totalExpense;
  const profitMargin = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;

  // Inventory assets
  const totalStockAssetValue = products.reduce((acc, p) => acc + p.quantity * p.purchasePrice, 0);
  const lowStockProducts = products.filter((p) => p.quantity <= p.minQuantity);

  // Categories breakdown
  const incomeCategoriesMap: Record<string, number> = {};
  const expenseCategoriesMap: Record<string, number> = {};

  monthTransactions.forEach((t) => {
    if (t.type === 'income') {
      incomeCategoriesMap[t.category] = (incomeCategoriesMap[t.category] || 0) + t.amount;
    } else {
      expenseCategoriesMap[t.category] = (expenseCategoriesMap[t.category] || 0) + t.amount;
    }
  });

  const formatMonthLabel = (mStr: string) => {
    const [year, month] = mStr.split('-');
    const dateObj = new Date(Number(year), Number(month) - 1, 1);
    const monthName = dateObj.toLocaleString('pt-BR', { month: 'long' });
    return `${monthName.charAt(0).toUpperCase() + monthName.slice(1)} de ${year}`;
  };

  const handleGenerateAiReport = async () => {
    setLoadingAi(true);
    setAiError(null);
    try {
      const topCatString = Object.keys(incomeCategoriesMap).join(', ') || 'Vendas em Geral';
      const accessToken = await supabaseService.getAccessToken();
      if (!accessToken) {
        throw new Error('Sessão expirada ou utilizador não autenticado. Faça login novamente para gerar análises por IA.');
      }
      const response = await fetch('/api/report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          month: formatMonthLabel(selectedMonth),
          revenue: totalIncome.toFixed(2),
          expenses: totalExpense.toFixed(2),
          netProfit: netProfit.toFixed(2),
          lowStockItems: lowStockProducts.length,
          totalAssetValue: totalStockAssetValue.toFixed(2),
          topCategories: topCatString,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Erro ao gerar relatório');
      }
      setAiReport(data.reportText);
    } catch (err: unknown) {
      if (err instanceof Error) {
        setAiError(err.message || 'Falha na comunicação com a IA');
      } else {
        setAiError('Falha na comunicação com a IA');
      }
    } finally {
      setLoadingAi(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex flex-col gap-2 pb-20 w-full max-w-5xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-zinc-800 p-3 rounded-md border border-gray-200 dark:border-zinc-700 shadow-sm print:hidden">
        <div className="flex items-center gap-3">
          {onBackToDashboard && (
            <button
              onClick={onBackToDashboard}
              className="p-1.5 bg-gray-100 dark:bg-zinc-700 hover:bg-gray-200 dark:hover:bg-zinc-600 text-gray-800 dark:text-white rounded-lg transition-colors"
              title="Voltar ao Painel"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <div>
            <h1 className="text-xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
              <FileText className="w-5 h-5 text-blue-600" />
              Relatórios e Fechamento de Contas
            </h1>
            <p className="text-xs font-semibold text-gray-600 dark:text-gray-400">
              Análise financeira mensal, margem de lucro e balanço de estoque
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-zinc-700 border border-gray-200 dark:border-zinc-600 px-2.5 py-1.5 rounded-md">
            <Calendar className="w-4 h-4 text-blue-600" />
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-transparent text-gray-900 dark:text-white text-xs sm:text-sm font-bold focus:outline-none cursor-pointer"
            >
              {months.map((m) => (
                <option key={m} value={m} className="dark:bg-zinc-800">
                  {formatMonthLabel(m)}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 bg-gray-900 dark:bg-zinc-700 hover:bg-gray-800 dark:hover:bg-zinc-600 text-white font-bold py-2 px-3 rounded-md text-xs sm:text-sm transition-colors shadow-sm"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir</span>
          </button>
        </div>
      </div>

      {/* Report Document Sheet */}
      <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md p-6 shadow-sm flex flex-col gap-6 print:border-none print:shadow-none print:p-0">
        {/* Document Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-gray-200 dark:border-zinc-700 pb-4 gap-2">
          <div>
            <h2 className="text-xl font-black text-gray-900 dark:text-white">Balanço Financeiro Mensal</h2>
            <p className="text-sm font-bold text-blue-600 dark:text-blue-400">{formatMonthLabel(selectedMonth)}</p>
          </div>
          <div className="text-right sm:text-right text-xs text-gray-500 dark:text-gray-400 font-medium">
            <p>Gerado por Gestão de Estoque & Vendas</p>
            <p>Data: {new Date().toLocaleDateString('pt-BR')}</p>
          </div>
        </div>

        {/* Financial Highlights Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-gray-50 dark:bg-zinc-700/60 p-3 rounded-md border border-gray-200 dark:border-zinc-700">
            <p className="text-xs font-bold text-gray-600 dark:text-gray-400">Total Entradas (Vendas)</p>
            <p className="text-lg sm:text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1">{formatBRL(totalIncome)}</p>
          </div>
          <div className="bg-gray-50 dark:bg-zinc-700/60 p-3 rounded-md border border-gray-200 dark:border-zinc-700">
            <p className="text-xs font-bold text-gray-600 dark:text-gray-400">Total Despesas / Custos</p>
            <p className="text-lg sm:text-xl font-black text-rose-600 dark:text-rose-400 mt-1">{formatBRL(totalExpense)}</p>
          </div>
          <div className="bg-gray-50 dark:bg-zinc-700/60 p-3 rounded-md border border-gray-200 dark:border-zinc-700">
            <p className="text-xs font-bold text-gray-600 dark:text-gray-400">Lucro Líquido</p>
            <p className={`text-lg sm:text-xl font-black mt-1 ${netProfit >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-rose-600 dark:text-rose-400'}`}>
              {formatBRL(netProfit)}
            </p>
          </div>
          <div className="bg-gray-50 dark:bg-zinc-700/60 p-3 rounded-md border border-gray-200 dark:border-zinc-700">
            <p className="text-xs font-bold text-gray-600 dark:text-gray-400">Margem de Lucro</p>
            <p className="text-lg sm:text-xl font-black text-gray-900 dark:text-white mt-1">{profitMargin.toFixed(1)}%</p>
          </div>
        </div>

        {/* Categories Breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="border border-gray-200 dark:border-zinc-700 rounded-md p-3">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-2 pb-1 border-b border-gray-100 dark:border-zinc-700">Entradas por Categoria</h3>
            {Object.keys(incomeCategoriesMap).length > 0 ? (
              <div className="flex flex-col gap-1.5">
                {Object.entries(incomeCategoriesMap).map(([cat, val]) => (
                  <div key={cat} className="flex justify-between items-center text-xs sm:text-sm">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">{cat}</span>
                    <span className="font-black text-gray-900 dark:text-white">{formatBRL(val)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-500 dark:text-gray-400">Nenhum registro de entrada neste mês.</p>
            )}
          </div>

          <div className="border border-gray-200 dark:border-zinc-700 rounded-md p-3">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-2 pb-1 border-b border-gray-100 dark:border-zinc-700">Despesas por Categoria</h3>
            {Object.keys(expenseCategoriesMap).length > 0 ? (
              <div className="flex flex-col gap-1.5">
                {Object.entries(expenseCategoriesMap).map(([cat, val]) => (
                  <div key={cat} className="flex justify-between items-center text-xs sm:text-sm">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">{cat}</span>
                    <span className="font-black text-rose-600 dark:text-rose-400">{formatBRL(val)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-gray-500 dark:text-gray-400">Nenhum registro de despesa neste mês.</p>
            )}
          </div>
        </div>

        {/* Inventory Status summary */}
        <div className="border border-gray-200 dark:border-zinc-700 rounded-md p-3">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-2 pb-1 border-b border-gray-100 dark:border-zinc-700 flex items-center justify-between">
            <span>Balanço Patrimonial do Estoque</span>
            <span className="text-xs font-normal text-gray-500 dark:text-gray-400">{products.length} itens cadastrados</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="flex justify-between items-center p-2 bg-gray-50 dark:bg-zinc-700/60 rounded">
              <span className="font-semibold text-gray-700 dark:text-gray-300">Valor Total Investido em Estoque:</span>
              <strong className="text-gray-900 dark:text-white font-black">{formatBRL(totalStockAssetValue)}</strong>
            </div>
            <div className="flex justify-between items-center p-2 bg-amber-50 dark:bg-amber-950/60 rounded border border-amber-200 dark:border-amber-800">
              <span className="font-semibold text-amber-900 dark:text-amber-300">Produtos com Estoque Crítico:</span>
              <strong className="text-amber-700 dark:text-amber-400 font-black">{lowStockProducts.length} itens</strong>
            </div>
          </div>
        </div>

        {/* AI Executive Assistant Review */}
        <div className="border border-blue-200 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/30 rounded-md p-4 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-2 border-b border-blue-100 dark:border-blue-900">
            <div className="flex items-center gap-2">
              <div className="p-1.5 bg-blue-600 text-white rounded-lg">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-gray-900 dark:text-white">Parecer Executivo & Análise Inteligente (IA)</h3>
                <p className="text-xs text-gray-600 dark:text-gray-300 font-medium">Análise de desempenho e sugestões de otimização de vendas</p>
              </div>
            </div>

            <button
              onClick={handleGenerateAiReport}
              disabled={loadingAi}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold py-2 px-3 rounded-lg shadow-sm transition-colors"
            >
              {loadingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{aiReport ? 'Atualizar Análise IA' : 'Gerar Análise com IA'}</span>
            </button>
          </div>

          {aiError && (
            <div className="bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300 p-2.5 rounded-lg text-xs font-bold">
              {aiError}
            </div>
          )}

          {aiReport ? (
            <div className="bg-white dark:bg-zinc-800 p-4 rounded-lg border border-blue-100 dark:border-blue-900 text-sm text-gray-800 dark:text-gray-200 leading-relaxed whitespace-pre-line shadow-xs">
              {aiReport}
            </div>
          ) : (
            <p className="text-xs text-gray-600 dark:text-gray-400 italic">
              Clique em &quot;Gerar Análise com IA&quot; para obter recomendações estratégicas baseadas nas vendas e custos deste mês.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
