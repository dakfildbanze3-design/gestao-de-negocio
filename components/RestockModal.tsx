'use client';

import React, { useState } from 'react';
import { Product } from '@/types/business';
import { formatBRL } from '@/lib/utils';
import { RefreshCw, X, Check } from 'lucide-react';

interface RestockModalProps {
  products: Product[];
  isOpen: boolean;
  onClose: () => void;
  onConfirmRestock: (
    items: { productId: string; quantityToAdd: number }[],
    registerExpense: boolean
  ) => void;
  initialSelectedProduct?: Product | null;
}

export const RestockModal: React.FC<RestockModalProps> = ({
  products,
  isOpen,
  onClose,
  onConfirmRestock,
  initialSelectedProduct,
}) => {
  const lowStockItems = initialSelectedProduct
    ? [initialSelectedProduct]
    : products.filter((p) => p.quantity <= p.minQuantity);

  const displayProducts = lowStockItems.length > 0 ? lowStockItems : products;

  const [quantitiesToAdd, setQuantitiesToAdd] = useState<Record<string, number>>(() => {
    const initialMap: Record<string, number> = {};
    displayProducts.forEach((p) => {
      const needed = Math.max(1, p.minQuantity * 2 - p.quantity);
      initialMap[p.id] = needed;
    });
    return initialMap;
  });

  const [registerExpense, setRegisterExpense] = useState(true);

  if (!isOpen) return null;

  const totalCost = displayProducts.reduce((acc, p) => {
    const qty = quantitiesToAdd[p.id] || 0;
    return acc + qty * p.purchasePrice;
  }, 0);

  const handleQtyChange = (productId: string, val: number) => {
    setQuantitiesToAdd((prev) => ({
      ...prev,
      [productId]: Math.max(0, val),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const itemsToRestock = Object.entries(quantitiesToAdd)
      .filter(([, qty]) => qty > 0)
      .map(([productId, quantityToAdd]) => ({ productId, quantityToAdd }));

    if (itemsToRestock.length === 0) return;

    onConfirmRestock(itemsToRestock, registerExpense);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 z-50 modal-backdrop-enter"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 p-4 rounded-xl max-w-lg w-full flex flex-col gap-3 max-h-[90dvh] overflow-y-auto overscroll-contain shadow-2xl modal-surface-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-2 border-b border-gray-100 dark:border-zinc-700">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 text-white p-1.5 rounded-lg">
              <RefreshCw className="w-5 h-5" />
            </div>
            <h3 className="text-base font-black text-gray-900 dark:text-white">
              Ordem de Reposição de Estoque
            </h3>
          </div>
          <button
            onClick={onClose}
            className="border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-gray-300 p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <p className="text-xs sm:text-sm font-semibold text-gray-600 dark:text-gray-300">
            Ajuste a quantidade a ser comprada para cada produto selecionado.
          </p>

          <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
            {displayProducts.map((p) => {
              const qty = quantitiesToAdd[p.id] ?? 0;
              const itemCost = qty * p.purchasePrice;

              return (
                <div
                  key={p.id}
                  className="bg-gray-50 dark:bg-zinc-750 border border-gray-200 dark:border-zinc-700 p-2.5 rounded-lg flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-gray-900 dark:text-white truncate">{p.name}</h4>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Atual: <strong className="text-gray-800 dark:text-gray-200">{p.quantity} {p.unit}</strong> | Custo un: {formatBRL(p.purchasePrice)}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="flex flex-col items-end">
                      <label className="text-xs font-bold text-gray-500 dark:text-gray-400">Adicionar</label>
                      <input
                        type="number"
                        min="0"
                        value={qty}
                        onChange={(e) => handleQtyChange(p.id, Number(e.target.value))}
                        className="w-20 bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-bold p-1 rounded text-center focus:outline-none focus:ring-1 focus:ring-blue-600"
                      />
                    </div>
                    <div className="text-right min-w-[70px]">
                      <span className="text-xs font-bold text-gray-500 dark:text-gray-400 block">Total</span>
                      <span className="text-sm font-black text-gray-900 dark:text-white">{formatBRL(itemCost)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2 py-2">
            <input
              type="checkbox"
              id="registerExpenseCheckbox"
              checked={registerExpense}
              onChange={(e) => setRegisterExpense(e.target.checked)}
              className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500 cursor-pointer"
            />
            <label htmlFor="registerExpenseCheckbox" className="text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-300 cursor-pointer">
              Registar automaticamente como <strong>Despesa</strong> no fluxo de caixa
            </label>
          </div>

          <div className="bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 p-3 rounded-lg flex items-center justify-between">
            <span className="text-xs font-bold text-blue-900 dark:text-blue-300">Custo Total da Reposição:</span>
            <span className="text-base font-black text-blue-700 dark:text-blue-400">{formatBRL(totalCost)}</span>
          </div>

          <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-bold py-2 px-3 rounded-lg text-sm transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-3 rounded-lg text-sm transition-colors shadow-sm flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Confirmar Reposição</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
