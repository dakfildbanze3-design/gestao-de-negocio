'use client';

import React, { useState } from 'react';
import { Product } from '@/types/business';
import { AlertTriangle, RefreshCw, X } from 'lucide-react';
import { formatBRL, pluralize } from '@/lib/utils';

interface RestockAlertsBannerProps {
  lowStockProducts: Product[];
  onOpenRestockModal: () => void;
  onSelectProductToRestock: (product: Product) => void;
}

export const RestockAlertsBanner: React.FC<RestockAlertsBannerProps> = ({
  lowStockProducts,
  onOpenRestockModal,
  onSelectProductToRestock,
}) => {
  const [isDismissed, setIsDismissed] = useState(false);

  if (isDismissed || lowStockProducts.length === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] right-3 sm:bottom-5 sm:right-5 z-50 max-w-lg w-[calc(100%-1.5rem)] bg-white dark:bg-zinc-800 border border-amber-300 dark:border-amber-700 text-gray-900 dark:text-gray-100 p-3 sm:p-4 rounded-xl shadow-2xl flex flex-col gap-2.5 banner-enter">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 p-1.5 rounded-lg shrink-0 shadow-sm">
            <AlertTriangle className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-gray-900 dark:text-white leading-tight tabular-nums">
              Alerta de Reposição ({lowStockProducts.length} {pluralize(lowStockProducts.length, 'produto', 'produtos')})
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 font-medium leading-tight">
              Itens com estoque crítico. Reponha para evitar perda de vendas.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={onOpenRestockModal}
            className="hidden sm:flex items-center gap-1 bg-amber-600 hover:bg-amber-700 text-white px-2.5 py-1 rounded-lg text-xs font-bold transition-colors shadow-sm"
            title="Repor Todos em Lote"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Repor Lote</span>
          </button>
          <button
            onClick={() => setIsDismissed(true)}
            className="p-1 text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-zinc-700 rounded-lg transition-colors"
            title="Fechar Alerta"
            aria-label="Fechar Alerta"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="sm:hidden">
        <button
          onClick={onOpenRestockModal}
          className="w-full flex items-center justify-center gap-1.5 bg-amber-600 hover:bg-amber-700 text-white py-1.5 px-3 rounded-lg text-xs font-bold transition-colors shadow-sm"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Repor Todos em Lote</span>
        </button>
      </div>

      <div className="max-h-48 overflow-y-auto overscroll-contain pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
        {lowStockProducts.map((product) => {
          const qtyNeeded = Math.max(1, product.minQuantity * 2 - product.quantity);
          const estimatedCost = qtyNeeded * product.purchasePrice;

          return (
            <div
              key={product.id}
              onClick={() => onSelectProductToRestock(product)}
              className="bg-gray-50 dark:bg-zinc-750 border border-gray-200 dark:border-zinc-700 p-2 rounded-lg flex flex-col justify-between gap-1.5 shadow-xs text-gray-900 dark:text-gray-100 cursor-pointer hover:border-amber-500 transition-colors pressable"
              title="Clique para ver os detalhes completos deste produto"
            >
              <div className="flex items-start justify-between gap-1">
                <div>
                  <span className="text-xs font-bold text-gray-600 dark:text-gray-300 bg-gray-200 dark:bg-zinc-700 px-1.5 py-0.5 rounded">
                    {product.sku}
                  </span>
                  <h3 className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white leading-snug mt-0.5">
                    {product.name}
                  </h3>
                </div>
                <span className="bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold text-xs px-1.5 py-0.5 rounded shrink-0 tabular-nums">
                  {product.quantity} / {product.minQuantity} {product.unit}
                </span>
              </div>

              <div className="bg-white dark:bg-zinc-800 p-1 rounded border border-gray-200 dark:border-zinc-700 flex items-center justify-between text-xs">
                <span className="text-gray-600 dark:text-gray-400 font-medium">Sugerido:</span>
                <span className="font-bold text-gray-900 dark:text-gray-100 tabular-nums">+{qtyNeeded} {product.unit} ({formatBRL(estimatedCost)})</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
