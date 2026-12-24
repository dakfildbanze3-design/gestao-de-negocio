'use client';

import React, { useState } from 'react';
import { askConfirm } from '@/components/Feedback';
import { Product, Transaction } from '@/types/business';
import { formatBRL, formatDate } from '@/lib/utils';
import {
  Package,
  X,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  DollarSign,
  Plus,
  Minus,
  ShoppingCart,
  Layers,
  Calendar,
  Barcode,
  ArrowUpRight,
  Sparkles,
  ArrowLeft,
  CreditCard,
  FileText,
} from 'lucide-react';

interface ProductDetailModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (product: Product) => void;
  onDelete: (id: string) => void;
  onAdjustStock: (id: string, delta: number, isSale?: boolean) => void;
  transactions?: Transaction[];
  onOpenQuickSale?: (product: Product) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  isOpen,
  onClose,
  onEdit,
  onDelete,
  onAdjustStock,
  transactions = [],
  onOpenQuickSale,
}) => {
  const [customDelta, setCustomDelta] = useState<number | ''>('');
  const [adjustType, setAdjustType] = useState<'add' | 'remove'>('add');

  if (!isOpen || !product) return null;

  // Stock status
  const isOutOfStock = product.quantity <= 0;
  const isLowStock = !isOutOfStock && product.quantity <= product.minQuantity;

  // Financial calculations
  const unitCost = product.purchasePrice || 0;
  const unitSale = product.salePrice || 0;
  const unitProfit = unitSale - unitCost;
  const profitMarginPercent =
    unitCost > 0 ? ((unitProfit / unitCost) * 100).toFixed(1) : '100.0';

  const totalCost = product.quantity * unitCost;
  const totalPotentialRevenue = product.quantity * unitSale;
  const totalPotentialProfit = product.quantity * unitProfit;

  // Filter transactions related to this product
  const relatedTransactions = transactions.filter(
    (t) =>
      t.productId === product.id ||
      (t.description &&
        t.description.toLowerCase().includes(product.name.toLowerCase()))
  );

  const totalSoldQty = relatedTransactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + (t.quantity || 1), 0);

  const totalRevenue = relatedTransactions
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);

  const handleQuickAdjust = (delta: number) => {
    onAdjustStock(product.id, delta, false);
  };

  const handleCustomAdjustSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customDelta || Number(customDelta) <= 0) return;
    const finalDelta =
      adjustType === 'add' ? Number(customDelta) : -Number(customDelta);
    onAdjustStock(product.id, finalDelta, false);
    setCustomDelta('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-gray-50 dark:bg-zinc-950 flex flex-col modal-backdrop-enter overflow-hidden">
      {/* Full Screen Top Header Bar */}
      <div className="flex items-center justify-between px-3 sm:px-5 py-2.5 pt-[calc(0.625rem+env(safe-area-inset-top))] border-b border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 sticky top-0 z-20 shadow-xs">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 -ml-1 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg transition-colors pressable flex items-center gap-1 shrink-0"
            title="Voltar ao Estoque"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-xs font-bold hidden sm:inline">Voltar</span>
          </button>
          <div className="h-5 w-px bg-gray-200 dark:bg-zinc-800 hidden sm:block" />
          <div className="p-1.5 bg-blue-600 text-white rounded-lg shrink-0 shadow-xs">
            <Package className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
              Detalhes do Produto
            </span>
            <h1 className="text-sm sm:text-base font-black text-gray-900 dark:text-white truncate">
              {product.name}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {onOpenQuickSale && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenQuickSale(product);
              }}
              disabled={product.quantity <= 0}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold py-1.5 px-3 rounded-lg transition-colors shadow-xs flex items-center gap-1"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Vender Agora</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onEdit(product);
              onClose();
            }}
            className="p-1.5 bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 text-gray-800 dark:text-white border border-gray-200 dark:border-zinc-700 rounded-lg text-xs font-bold transition-colors shadow-xs flex items-center gap-1"
            title="Editar Produto"
          >
            <Edit2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span className="hidden sm:inline">Editar</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg transition-colors shrink-0"
            title="Fechar Tela"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Full Screen Scrollable Body Container */}
      <div className="flex-1 overflow-y-auto p-2 sm:p-4 max-w-5xl mx-auto w-full flex flex-col gap-2.5">
        
        {/* Top Status & SKU Pill Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-white dark:bg-zinc-900 rounded-lg border border-gray-200 dark:border-zinc-800 shadow-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-800 dark:text-gray-200 text-xs font-mono font-bold px-2 py-0.5 rounded flex items-center gap-1">
              <Barcode className="w-3.5 h-3.5 text-gray-500" />
              SKU: {product.sku}
            </span>
            <span className="bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900 flex items-center gap-1">
              <Layers className="w-3 h-3" />
              {product.category}
            </span>
            {product.paymentMethod && (
              <span className="bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 text-xs font-bold px-2 py-0.5 rounded border border-purple-200 dark:border-purple-900 flex items-center gap-1">
                <CreditCard className="w-3 h-3" />
                {product.paymentMethod}
              </span>
            )}
          </div>

          {/* Stock Level Badge */}
          {isOutOfStock ? (
            <span className="bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 text-xs font-black px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-rose-200 dark:border-rose-900">
              <AlertTriangle className="w-3.5 h-3.5" /> Esgotado (0 {product.unit})
            </span>
          ) : isLowStock ? (
            <span className="bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-xs font-black px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-amber-200 dark:border-amber-900 animate-pulse">
              <AlertTriangle className="w-3.5 h-3.5" /> Estoque Baixo ({product.quantity} {product.unit})
            </span>
          ) : (
            <span className="bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-black px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-emerald-200 dark:border-emerald-900">
              <CheckCircle2 className="w-3.5 h-3.5" /> Em Estoque ({product.quantity} {product.unit})
            </span>
          )}
        </div>

        {/* Pricing & Profit Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {/* Sale Price */}
          <div className="p-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg shadow-xs flex flex-col justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Preço de Venda
            </span>
            <div className="mt-1">
              <span className="text-lg sm:text-xl font-black text-gray-900 dark:text-white">
                {formatBRL(product.salePrice)}
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400 font-semibold block">
                por {product.unit}
              </span>
            </div>
          </div>

          {/* Cost Price */}
          <div className="p-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg shadow-xs flex flex-col justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Preço de Custo
            </span>
            <div className="mt-1">
              <span className="text-lg sm:text-xl font-black text-gray-700 dark:text-gray-300">
                {formatBRL(product.purchasePrice)}
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400 font-semibold block">
                custo de aquisição
              </span>
            </div>
          </div>

          {/* Profit per Unit */}
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-lg shadow-xs flex flex-col justify-between">
            <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider flex items-center justify-between">
              <span>Lucro por Unidade</span>
              <span className="bg-emerald-200 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-200 text-xs px-1.5 py-0.5 rounded font-black">
                {profitMarginPercent}%
              </span>
            </span>
            <div className="mt-1">
              <span className="text-lg sm:text-xl font-black text-emerald-700 dark:text-emerald-400">
                +{formatBRL(unitProfit)}
              </span>
              <span className="text-xs text-emerald-600 dark:text-emerald-500 font-semibold block">
                ganho líquido estimado
              </span>
            </div>
          </div>
        </div>

        {/* Stock Management & Quick Actions Card */}
        <div className="p-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                Gestão Rápida de Estoque
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Estoque atual: <strong className="text-gray-900 dark:text-white">{product.quantity} {product.unit}</strong> • Alerta mínimo: {product.minQuantity} {product.unit}
              </p>
            </div>
          </div>

          {/* Quick Increment/Decrement Buttons */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-gray-100 dark:border-zinc-800">
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-gray-500 dark:text-gray-400 mr-1">Rápido:</span>
              <button
                type="button"
                onClick={() => handleQuickAdjust(1)}
                className="px-2 py-1 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 text-xs font-black rounded border border-blue-200 dark:border-blue-900 flex items-center gap-0.5 transition-colors"
              >
                <Plus className="w-3 h-3" /> 1
              </button>
              <button
                type="button"
                onClick={() => handleQuickAdjust(5)}
                className="px-2 py-1 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 text-xs font-black rounded border border-blue-200 dark:border-blue-900 flex items-center gap-0.5 transition-colors"
              >
                <Plus className="w-3 h-3" /> 5
              </button>
              <button
                type="button"
                onClick={() => handleQuickAdjust(10)}
                className="px-2 py-1 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 text-xs font-black rounded border border-blue-200 dark:border-blue-900 flex items-center gap-0.5 transition-colors"
              >
                <Plus className="w-3 h-3" /> 10
              </button>
            </div>

            <div className="flex items-center gap-1 ml-auto">
              <button
                type="button"
                onClick={() => handleQuickAdjust(-1)}
                disabled={product.quantity <= 0}
                className="px-2 py-1 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900 disabled:opacity-40 text-rose-700 dark:text-rose-300 text-xs font-black rounded border border-rose-200 dark:border-rose-900 flex items-center gap-0.5 transition-colors"
              >
                <Minus className="w-3 h-3" /> 1
              </button>
              <button
                type="button"
                onClick={() => handleQuickAdjust(-5)}
                disabled={product.quantity < 5}
                className="px-2 py-1 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900 disabled:opacity-40 text-rose-700 dark:text-rose-300 text-xs font-black rounded border border-rose-200 dark:border-rose-900 flex items-center gap-0.5 transition-colors"
              >
                <Minus className="w-3 h-3" /> 5
              </button>
            </div>
          </div>

          {/* Custom Delta Form */}
          <form
            onSubmit={handleCustomAdjustSubmit}
            className="flex items-center gap-1.5 pt-1.5 border-t border-gray-100 dark:border-zinc-800"
          >
            <div className="flex rounded shadow-2xs overflow-hidden border border-gray-200 dark:border-zinc-700">
              <button
                type="button"
                onClick={() => setAdjustType('add')}
                className={`px-2.5 py-1 text-xs font-bold transition-colors ${
                  adjustType === 'add'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-50 dark:bg-zinc-800 text-gray-700 dark:text-gray-300'
                }`}
              >
                Entrada (+)
              </button>
              <button
                type="button"
                onClick={() => setAdjustType('remove')}
                className={`px-2.5 py-1 text-xs font-bold transition-colors ${
                  adjustType === 'remove'
                    ? 'bg-rose-600 text-white'
                    : 'bg-gray-50 dark:bg-zinc-800 text-gray-700 dark:text-gray-300'
                }`}
              >
                Saída (-)
              </button>
            </div>

            <input
              type="number"
              min="1"
              placeholder={`Qtd (${product.unit})...`}
              value={customDelta}
              onChange={(e) =>
                setCustomDelta(e.target.value === '' ? '' : Number(e.target.value))
              }
              className="flex-1 min-w-[70px] bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-xs font-semibold p-1.5 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
            />

            <button
              type="submit"
              disabled={!customDelta || Number(customDelta) <= 0}
              className="px-3 py-1.5 bg-gray-900 dark:bg-zinc-700 hover:bg-gray-800 dark:hover:bg-zinc-600 disabled:opacity-40 text-white text-xs font-bold rounded-md transition-colors shrink-0"
            >
              Aplicar
            </button>
          </form>
        </div>

        {/* Total Stock Value Projections */}
        <div className="p-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg shadow-xs flex flex-col gap-1.5">
          <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            Patrimônio em Estoque ({product.quantity} {product.unit})
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-xs">
            <div className="p-2 bg-gray-50 dark:bg-zinc-800/60 border border-gray-100 dark:border-zinc-800 rounded-md">
              <span className="text-gray-500 dark:text-gray-400 font-semibold block text-xs">Capital Investido (Custo):</span>
              <strong className="text-sm font-black text-gray-900 dark:text-white">
                {formatBRL(totalCost)}
              </strong>
            </div>
            <div className="p-2 bg-gray-50 dark:bg-zinc-800/60 border border-gray-100 dark:border-zinc-800 rounded-md">
              <span className="text-gray-500 dark:text-gray-400 font-semibold block text-xs">Faturamento Previsto:</span>
              <strong className="text-sm font-black text-blue-600 dark:text-blue-400">
                {formatBRL(totalPotentialRevenue)}
              </strong>
            </div>
            <div className="p-2 bg-gray-50 dark:bg-zinc-800/60 border border-gray-100 dark:border-zinc-800 rounded-md">
              <span className="text-gray-500 dark:text-gray-400 font-semibold block text-xs">Lucro Total Previsto:</span>
              <strong className="text-sm font-black text-emerald-600 dark:text-emerald-400">
                +{formatBRL(totalPotentialProfit)}
              </strong>
            </div>
          </div>
        </div>

        {/* Product Description */}
        {product.description && (
          <div className="p-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg shadow-xs flex flex-col gap-1">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex items-center gap-1">
              <FileText className="w-3.5 h-3.5" /> Descrição do Produto
            </span>
            <p className="text-xs sm:text-sm text-gray-800 dark:text-gray-200 leading-relaxed font-medium">
              {product.description}
            </p>
          </div>
        )}

        {/* Associated Sales History */}
        <div className="p-3 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              Histórico de Vendas ({relatedTransactions.length})
            </span>
            {totalSoldQty > 0 && (
              <span className="text-xs font-black text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-900">
                {totalSoldQty} {product.unit} vendidos ({formatBRL(totalRevenue)})
              </span>
            )}
          </div>

          {relatedTransactions.length > 0 ? (
            <div className="flex flex-col gap-1 max-h-48 overflow-y-auto">
              {relatedTransactions.map((t) => (
                <div
                  key={t.id}
                  className="p-2 bg-gray-50 dark:bg-zinc-800/60 border border-gray-200 dark:border-zinc-800 rounded-md flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-gray-900 dark:text-white truncate">
                      {t.description}
                    </p>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDate(t.date)} • {t.paymentMethod}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 block">
                      +{formatBRL(t.amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-500 dark:text-gray-400 py-2.5 text-center bg-gray-50 dark:bg-zinc-800/40 rounded-md">
              Nenhuma venda registrada individualmente para este produto ainda.
            </p>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-2.5 bg-white dark:bg-zinc-900 rounded-lg border border-gray-200 dark:border-zinc-800 shadow-xs flex flex-wrap items-center justify-between gap-2 mt-auto">
          <button
            type="button"
            onClick={async () => {
              if (await askConfirm(`Tem certeza que deseja apagar o produto "${product.name}"?`)) {
                onDelete(product.id);
                onClose();
              }
            }}
            className="p-2 bg-gray-50 dark:bg-zinc-800 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-gray-200 dark:border-zinc-700 rounded-lg text-xs font-bold transition-colors flex items-center gap-1"
            title="Excluir Produto"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Excluir Produto</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="bg-gray-900 dark:bg-zinc-700 hover:bg-gray-800 dark:hover:bg-zinc-600 text-white text-xs font-bold py-2 px-5 rounded-lg transition-colors shadow-xs"
          >
            Fechar Tela
          </button>
        </div>
      </div>
    </div>
  );
};
