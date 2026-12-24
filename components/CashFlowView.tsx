'use client';

import React, { useState } from 'react';
import { askConfirm } from '@/components/Feedback';
import { ViewTab, Transaction, Product } from '@/types/business';
import { formatBRL, formatDate, formatDateTime, formatTransactionDescription, extractSaleMetaFromTransaction } from '@/lib/utils';
import {
  DollarSign,
  TrendingUp,
  Plus,
  Search,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Trash2,
  X,
  ArrowLeft,
  ShoppingCart,
  Sparkles,
  User,
  Calendar,
  CreditCard,
  Tag,
  Package,
  CheckCircle2,
  Clock,
  Layers,
  ChevronRight,
} from 'lucide-react';

interface CashFlowViewProps {
  transactions: Transaction[];
  products?: Product[];
  onAddTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  onDeleteTransaction: (id: string) => void;
  onAdjustStock?: (id: string, delta: number, isSale?: boolean, customPaymentMethod?: string) => void;
  defaultType?: 'income' | 'expense';
  onBackToDashboard?: () => void;
  setActiveTab?: (tab: ViewTab) => void;
  highlightedItemId?: string | null;
}

export const CashFlowView: React.FC<CashFlowViewProps> = ({
  transactions,
  products = [],
  onAddTransaction,
  onDeleteTransaction,
  onAdjustStock,
  onBackToDashboard,
  highlightedItemId,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Register Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [category, setCategory] = useState('Venda de Produtos');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('M-Pesa');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedProductId, setSelectedProductId] = useState<string>(products[0]?.id || '');
  const [quantitySold, setQuantitySold] = useState<number>(1);

  // Selected Transaction for Detail Modal
  const [selectedSaleForDetail, setSelectedSaleForDetail] = useState<Transaction | null>(null);

  // Only sales / income transactions in Caixa
  const salesTransactions = transactions.filter((t) => t.type === 'income');

  // Financial Summary for Sales
  const totalIncome = salesTransactions.reduce((acc, t) => acc + t.amount, 0);
  const totalSalesCount = salesTransactions.length;
  const averageTicket = totalSalesCount > 0 ? totalIncome / totalSalesCount : 0;

  // Categories list for sales
  const categories = Array.from(new Set(salesTransactions.map((t) => t.category))).filter(Boolean);

  const handleOpenModal = () => {
    setCategory('Venda de Produtos');
    const firstProd = products[0];
    if (firstProd) {
      setSelectedProductId(firstProd.id);
      setQuantitySold(1);
      setAmount(firstProd.salePrice);
      setDescription(`Venda de 1x ${firstProd.name}`);
    } else {
      setSelectedProductId('');
      setQuantitySold(1);
      setDescription('');
      setAmount(100);
    }
    setPaymentMethod('M-Pesa');
    setDate(new Date().toISOString().slice(0, 10));
    setIsModalOpen(true);
  };

  const handleProductChange = (prodId: string) => {
    setSelectedProductId(prodId);
    const prod = products.find((p) => p.id === prodId);
    if (prod) {
      setAmount(prod.salePrice * quantitySold);
      setDescription(`Venda de ${quantitySold}x ${prod.name}`);
    }
  };

  const handleQuantityChange = (qty: number) => {
    const q = Math.max(1, qty);
    setQuantitySold(q);
    const prod = products.find((p) => p.id === selectedProductId);
    if (prod) {
      setAmount(prod.salePrice * q);
      setDescription(`Venda de ${q}x ${prod.name}`);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0 || !description.trim()) return;

    onAddTransaction({
      type: 'income',
      amount: Number(amount),
      category: category || 'Venda',
      description,
      date,
      paymentMethod,
    });

    // If a product was selected, decrease stock
    if (selectedProductId && onAdjustStock) {
      onAdjustStock(selectedProductId, -quantitySold, true, paymentMethod);
    }

    setIsModalOpen(false);
  };

  // Filtered sales
  const filteredSales = salesTransactions.filter((t) => {
    const cleanDesc = formatTransactionDescription(t.description);
    const matchesSearch =
      cleanDesc.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (t.paymentMethod && t.paymentMethod.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCat = selectedCategory === 'all' || t.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="flex flex-col gap-2">
      {/* Top Header & Metrics */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2 py-1">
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
              Caixa & Vendas
            </h2>
            <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 leading-tight">
              Registro de entradas por vendas e faturamento bruto.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400" />
            <input
              type="text"
              placeholder="Buscar venda..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-50 dark:bg-zinc-900 text-gray-900 dark:text-white placeholder-gray-400 text-sm font-medium pl-3 pr-9 py-1.5 rounded-md border-0 shadow-inner focus:outline-none focus:ring-0"
            />
          </div>
          <button
            onClick={handleOpenModal}
            className="flex items-center justify-center bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-1.5 rounded text-sm sm:text-base font-bold shadow-sm transition-colors shrink-0"
          >
            <span>Registar Venda</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-2.5 rounded-md flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-300">Faturamento Total</span>
            <p className="text-lg sm:text-xl lg:text-2xl font-black text-gray-900 dark:text-white">{formatBRL(totalIncome)}</p>
          </div>
          <div className="bg-blue-600 text-white p-1.5 rounded">
            <DollarSign className="w-5 h-5" />
          </div>
        </div>

        <div className="border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-2.5 rounded-md flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-300">Total de Vendas</span>
            <p className="text-lg sm:text-xl lg:text-2xl font-black text-emerald-600 dark:text-emerald-400">{totalSalesCount} transações</p>
          </div>
          <div className="bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 p-1.5 rounded">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-2.5 rounded-md flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-300">Ticket Médio</span>
            <p className="text-lg sm:text-xl lg:text-2xl font-black text-gray-900 dark:text-white">{formatBRL(averageTicket)}</p>
          </div>
          <div className="bg-gray-100 dark:bg-zinc-700 text-gray-800 dark:text-gray-200 p-1.5 rounded">
            <ShoppingCart className="w-5 h-5" />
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
        {filteredSales.length > 0 ? (
          filteredSales.map((t) => {
            const isHighlighted = t.id === highlightedItemId;
            const meta = extractSaleMetaFromTransaction(t);
            const associatedProduct = products.find((p) => p.id === t.productId || p.name.toLowerCase().trim() === meta.extractedProduct?.toLowerCase().trim());
            const displayTitle = meta.cleanDescription;

            return (
              <div
                key={t.id}
                onClick={() => setSelectedSaleForDetail(t)}
                className={`p-2.5 rounded-md flex items-center justify-between gap-2 transition-[border-color,box-shadow,background-color] duration-150 cursor-pointer hover:border-blue-400 dark:hover:border-blue-500 hover:shadow-md ${
                  isHighlighted
                    ? 'border-2 border-blue-500 ring-2 ring-blue-400/40 bg-blue-50/60 dark:bg-blue-950/40 shadow-lg shadow-blue-500/20'
                    : 'border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 shadow-sm'
                }`}
                title="Clique para ver os detalhes completos desta venda"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="bg-blue-600 text-white p-2 rounded-lg shrink-0 shadow-2xs">
                    <ArrowUpRight className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-gray-900 dark:text-white leading-tight truncate">
                        {displayTitle}
                      </h4>
                      {isHighlighted && (
                        <span className="bg-blue-600 text-white text-xs font-black px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 animate-pulse">
                          <Sparkles className="w-3.5 h-3.5" /> Registrado via IA
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 truncate flex items-center gap-1.5 flex-wrap" suppressHydrationWarning>
                      <span>{formatDate(t.date)}</span>
                      <span>•</span>
                      <span className="text-gray-600 dark:text-gray-300">{t.category}</span>
                      <span>•</span>
                      <strong className="text-blue-600 dark:text-blue-400 font-bold">{t.paymentMethod}</strong>
                      {meta.extractedClient && (
                        <>
                          <span>•</span>
                          <span className="text-gray-600 dark:text-gray-300">Cliente: <strong>{meta.extractedClient}</strong></span>
                        </>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <span className="text-sm sm:text-base font-black tabular-nums text-gray-900 dark:text-white">
                      + {formatBRL(t.amount)}
                    </span>
                    <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                      Entrada Confirmada
                    </p>
                  </div>
                  <button
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (await askConfirm('Deseja eliminar este registro de venda?')) {
                        onDeleteTransaction(t.id);
                        if (selectedSaleForDetail?.id === t.id) {
                          setSelectedSaleForDetail(null);
                        }
                      }
                    }}
                    className="p-1.5 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded border border-gray-200 dark:border-zinc-700 transition-colors"
                    title="Eliminar Venda"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-8 rounded-md text-center flex flex-col items-center justify-center gap-2">
            <DollarSign className="w-10 h-10 text-gray-400 dark:text-gray-500" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Nenhuma venda registrada</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm">
              Registe suas vendas para acompanhar o faturamento e atualizar o estoque automaticamente.
            </p>
          </div>
        )}
      </div>

      {/* Sale Detail Modal */}
      {selectedSaleForDetail && (() => {
        const meta = extractSaleMetaFromTransaction(selectedSaleForDetail);
        const associatedProduct = products.find(
          (p) =>
            p.id === selectedSaleForDetail.productId ||
            (meta.extractedProduct && p.name.toLowerCase().trim() === meta.extractedProduct.toLowerCase().trim())
        );
        const qty = selectedSaleForDetail.quantity || meta.extractedQuantity || 1;
        const unitPrice = associatedProduct ? associatedProduct.salePrice : (selectedSaleForDetail.amount / qty);
        const profit = associatedProduct ? (unitPrice - associatedProduct.purchasePrice) * qty : null;

        return (
          <div className="fixed inset-0 z-50 bg-gray-50 dark:bg-zinc-950 flex flex-col modal-backdrop-enter overflow-hidden">
            {/* Full Screen Top Header Bar */}
            <div className="flex items-center justify-between px-3 sm:px-5 py-2.5 border-b border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 sticky top-0 z-20 shadow-xs">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setSelectedSaleForDetail(null)}
                  className="p-1.5 -ml-1 text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg transition-colors flex items-center gap-1 shrink-0"
                  title="Voltar ao Caixa"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span className="text-xs font-bold hidden sm:inline">Voltar</span>
                </button>
                <div className="h-5 w-px bg-gray-200 dark:bg-zinc-800 hidden sm:block" />
                <div className="p-1.5 bg-blue-600 text-white rounded-lg shrink-0 shadow-xs">
                  <ShoppingCart className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
                    Detalhes da Venda • ID: #{selectedSaleForDetail.id.slice(-6).toUpperCase()}
                  </span>
                  <h1 className="text-sm sm:text-base font-black text-gray-900 dark:text-white truncate">
                    {meta.cleanDescription}
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    if (await askConfirm('Deseja realmente excluir este registro de venda?')) {
                      onDeleteTransaction(selectedSaleForDetail.id);
                      setSelectedSaleForDetail(null);
                    }
                  }}
                  className="p-1.5 bg-gray-100 dark:bg-zinc-800 hover:bg-rose-50 dark:hover:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-gray-200 dark:border-zinc-700 rounded-lg text-xs font-bold transition-colors flex items-center gap-1"
                  title="Eliminar Registro"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Eliminar</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedSaleForDetail(null)}
                  className="p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg transition-colors shrink-0"
                  title="Fechar Tela"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Full Screen Scrollable Body Container */}
            <div className="flex-1 overflow-y-auto p-2 sm:p-4 max-w-4xl mx-auto w-full flex flex-col gap-2.5">
              {/* Total Highlight */}
              <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 p-3.5 rounded-xl flex items-center justify-between shadow-xs">
                <div>
                  <span className="text-xs font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider block">
                    Valor Total Recebido
                  </span>
                  <p className="text-2xl sm:text-3xl font-black text-emerald-700 dark:text-emerald-400">
                    {formatBRL(selectedSaleForDetail.amount)}
                  </p>
                </div>
                <div className="bg-emerald-600 text-white p-2.5 rounded-full shadow-xs">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
              </div>

              {/* Description & Product Card */}
              <div className="border border-gray-200 dark:border-zinc-800 rounded-xl p-3.5 bg-white dark:bg-zinc-900 shadow-xs flex flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Item / Descrição da Transação
                  </span>
                  {associatedProduct && (
                    <span className="text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 rounded-full border border-blue-200 dark:border-blue-900">
                      Em Estoque: {associatedProduct.quantity} {associatedProduct.unit}
                    </span>
                  )}
                </div>
                <p className="text-base font-black text-gray-900 dark:text-white">
                  {meta.cleanDescription}
                </p>

                {associatedProduct && (
                  <div className="pt-2.5 mt-1 border-t border-gray-100 dark:border-zinc-800 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="p-2 bg-gray-50 dark:bg-zinc-800/60 rounded-lg">
                      <span className="text-gray-500 dark:text-gray-400 font-semibold block text-xs">Preço Unitário:</span>
                      <p className="font-bold text-gray-900 dark:text-white text-sm">{formatBRL(associatedProduct.salePrice)}</p>
                    </div>
                    <div className="p-2 bg-gray-50 dark:bg-zinc-800/60 rounded-lg">
                      <span className="text-gray-500 dark:text-gray-400 font-semibold block text-xs">Qtd. Vendida:</span>
                      <p className="font-bold text-gray-900 dark:text-white text-sm">{qty} {associatedProduct.unit}</p>
                    </div>
                    {profit !== null && (
                      <div className="col-span-2 sm:col-span-1 p-2 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-lg">
                        <span className="text-emerald-700 dark:text-emerald-300 font-bold block text-xs">Lucro Estimado:</span>
                        <p className="font-black text-emerald-600 dark:text-emerald-400 text-sm">+{formatBRL(profit)}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Transaction Information Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Payment Method */}
                <div className="border border-gray-200 dark:border-zinc-800 rounded-xl p-3 bg-white dark:bg-zinc-900 shadow-xs flex items-center gap-3">
                  <div className="bg-blue-50 dark:bg-zinc-800 text-blue-600 dark:text-blue-400 p-2.5 rounded-lg shrink-0">
                    <CreditCard className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
                      Forma de Pagamento
                    </span>
                    <strong className="text-sm font-bold text-gray-900 dark:text-white truncate block">
                      {selectedSaleForDetail.paymentMethod || 'Não especificado'}
                    </strong>
                  </div>
                </div>

                {/* Customer */}
                <div className="border border-gray-200 dark:border-zinc-800 rounded-xl p-3 bg-white dark:bg-zinc-900 shadow-xs flex items-center gap-3">
                  <div className="bg-purple-50 dark:bg-zinc-800 text-purple-600 dark:text-purple-400 p-2.5 rounded-lg shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
                      Cliente
                    </span>
                    <strong className="text-sm font-bold text-gray-900 dark:text-white truncate block">
                      {meta.extractedClient || 'Consumidor Final'}
                    </strong>
                  </div>
                </div>

                {/* Category */}
                <div className="border border-gray-200 dark:border-zinc-800 rounded-xl p-3 bg-white dark:bg-zinc-900 shadow-xs flex items-center gap-3">
                  <div className="bg-amber-50 dark:bg-zinc-800 text-amber-600 dark:text-amber-400 p-2.5 rounded-lg shrink-0">
                    <Tag className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
                      Categoria
                    </span>
                    <strong className="text-sm font-bold text-gray-900 dark:text-white truncate block">
                      {selectedSaleForDetail.category || 'Venda'}
                    </strong>
                  </div>
                </div>

                {/* Date & Time */}
                <div className="border border-gray-200 dark:border-zinc-800 rounded-xl p-3 bg-white dark:bg-zinc-900 shadow-xs flex items-center gap-3">
                  <div className="bg-emerald-50 dark:bg-zinc-800 text-emerald-600 dark:text-emerald-400 p-2.5 rounded-lg shrink-0">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider block">
                      Data do Registro
                    </span>
                    <strong className="text-sm font-bold text-gray-900 dark:text-white truncate block">
                      {formatDate(selectedSaleForDetail.date)}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Footer Actions */}
              <div className="p-2.5 bg-white dark:bg-zinc-900 rounded-lg border border-gray-200 dark:border-zinc-800 shadow-xs flex items-center justify-between gap-2 mt-auto">
                <button
                  type="button"
                  onClick={async () => {
                    if (await askConfirm('Deseja realmente excluir este registro de venda?')) {
                      onDeleteTransaction(selectedSaleForDetail.id);
                      setSelectedSaleForDetail(null);
                    }
                  }}
                  className="px-3.5 py-2 rounded-lg text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 transition-colors flex items-center gap-1.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Eliminar Venda</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedSaleForDetail(null)}
                  className="px-5 py-2 rounded-lg text-xs font-bold bg-gray-900 dark:bg-zinc-700 hover:bg-gray-800 dark:hover:bg-zinc-600 text-white transition-colors shadow-xs"
                >
                  Fechar Tela
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Register Sale Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 modal-backdrop-enter">
          <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 w-full max-w-md rounded-xl shadow-2xl flex flex-col overflow-hidden max-h-[90dvh] modal-surface-enter">
            <div className="flex items-center justify-between p-3.5 border-b border-gray-100 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-750">
              <h3 className="text-base font-black text-gray-900 dark:text-white">
                Registar Nova Venda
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
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Produto (Escreva ou Escolha)</label>
                <input
                  type="text"
                  list="cashflow-products-list"
                  placeholder="Escreva o nome do produto..."
                  onChange={(e) => {
                    const typed = e.target.value;
                    const found = products.find((p) => p.name.toLowerCase().trim() === typed.toLowerCase().trim());
                    if (found) {
                      handleProductChange(found.id);
                    } else {
                      setSelectedProductId('');
                      setDescription(typed ? `Venda de ${typed}` : '');
                    }
                  }}
                  className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
                <datalist id="cashflow-products-list">
                  {products.map((p) => (
                    <option key={p.id} value={p.name}>
                      {p.name} ({p.quantity} {p.unit} em estoque • {formatBRL(p.salePrice)})
                    </option>
                  ))}
                </datalist>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Quantidade Vendida</label>
                  <input
                    type="number"
                    min="1"
                    value={quantitySold}
                    onChange={(e) => handleQuantityChange(Number(e.target.value))}
                    required
                    className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Forma de Pagamento (Escreva)</label>
                  <input
                    type="text"
                    list="cashflow-payment-list"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    placeholder="Ex: M-Pesa, Dinheiro"
                    required
                    className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                  <datalist id="cashflow-payment-list">
                    <option value="M-Pesa" />
                    <option value="e-Mola" />
                    <option value="mKesh" />
                    <option value="Dinheiro Físico" />
                    <option value="POS / Cartão" />
                    <option value="Transferência Bancária" />
                  </datalist>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Descrição / Nota</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Valor Total Recebido (MT/KZ/$)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  required
                  className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Categoria (Escreva ou Selecione)</label>
                  <input
                    type="text"
                    list="cashflow-categories-list"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Ex: Venda de Produtos, Bebidas"
                    required
                    className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                  <datalist id="cashflow-categories-list">
                    <option value="Venda de Produtos" />
                    <option value="Alimentação & Bebidas" />
                    <option value="Vestuário & Calçados" />
                    <option value="Eletrônicos & Acessórios" />
                    <option value="Serviços" />
                    <option value="Outras Receitas" />
                  </datalist>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Data do Registro</label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                    className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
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
                  className="px-5 py-2 rounded-lg text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-sm"
                >
                  Confirmar Venda
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
