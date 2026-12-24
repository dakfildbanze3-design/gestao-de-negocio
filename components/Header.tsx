'use client';

import React from 'react';
import { ViewTab } from '@/types/business';
import { Package, DollarSign, FileText, ShoppingCart, LayoutDashboard, AlertTriangle } from 'lucide-react';

interface HeaderProps {
  activeTab: ViewTab;
  setActiveTab: (tab: ViewTab) => void;
  lowStockCount: number;
  onOpenQuickSale: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  lowStockCount,
  onOpenQuickSale,
}) => {
  return (
    <header className="bg-gray-100 p-2 rounded-lg flex flex-col sm:flex-row items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <div className="bg-blue-600 text-white p-2 rounded-md">
          <Package className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 leading-tight">
            Gestão de Negócio
          </h1>
          <p className="text-base text-gray-600 font-medium">
            Estoque & Fluxo de Caixa
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-start sm:justify-end">
        <nav className="flex items-center gap-1 bg-white p-1 rounded-md">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-1 px-3 py-2 rounded-md text-base font-semibold transition-colors ${
              activeTab === 'dashboard'
                ? 'bg-blue-600 text-white'
                : 'text-gray-800 hover:bg-gray-200'
            }`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>Visão Geral</span>
          </button>

          <button
            onClick={() => setActiveTab('inventory')}
            className={`flex items-center gap-1 px-3 py-2 rounded-md text-base font-semibold transition-colors relative ${
              activeTab === 'inventory'
                ? 'bg-blue-600 text-white'
                : 'text-gray-800 hover:bg-gray-200'
            }`}
          >
            <Package className="w-5 h-5" />
            <span>Estoque</span>
            {lowStockCount > 0 && (
              <span className="bg-gray-800 text-white text-xs font-bold px-2 py-0.5 rounded-full ml-1 flex items-center gap-0.5">
                <AlertTriangle className="w-3 h-3 text-amber-300" />
                {lowStockCount}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('cashflow')}
            className={`flex items-center gap-1 px-3 py-2 rounded-md text-base font-semibold transition-colors ${
              activeTab === 'cashflow'
                ? 'bg-blue-600 text-white'
                : 'text-gray-800 hover:bg-gray-200'
            }`}
          >
            <DollarSign className="w-5 h-5" />
            <span>Caixa</span>
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className={`flex items-center gap-1 px-3 py-2 rounded-md text-base font-semibold transition-colors ${
              activeTab === 'reports'
                ? 'bg-blue-600 text-white'
                : 'text-gray-800 hover:bg-gray-200'
            }`}
          >
            <FileText className="w-5 h-5" />
            <span>Relatórios</span>
          </button>
        </nav>

        <button
          onClick={onOpenQuickSale}
          className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white px-4 py-2 rounded-md text-base font-bold transition-colors pressable shadow-sm"
        >
          <ShoppingCart className="w-5 h-5" />
          <span>Venda Rápida</span>
        </button>
      </div>
    </header>
  );
};
