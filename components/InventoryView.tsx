'use client';

import React, { useState } from 'react';
import { askConfirm } from '@/components/Feedback';
import { Product, Transaction } from '@/types/business';
import { formatBRL } from '@/lib/utils';
import {
  Package,
  Plus,
  Search,
  Filter,
  PlusCircle,
  MinusCircle,
  Edit2,
  Trash2,
  AlertTriangle,
  X,
  ArrowLeft,
  Sparkles,
  Eye,
} from 'lucide-react';
import { ProductDetailModal } from './ProductDetailModal';

interface InventoryViewProps {
  products: Product[];
  transactions?: Transaction[];
  onAddProduct: (product: Omit<Product, 'id'>) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onAdjustStock: (id: string, delta: number, isSale?: boolean) => void;
  onBackToDashboard?: () => void;
  highlightedItemId?: string | null;
  onOpenProductDetail?: (product: Product) => void;
  onOpenQuickSale?: (product: Product) => void;
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  products,
  transactions = [],
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
  onAdjustStock,
  onBackToDashboard,
  highlightedItemId,
  onOpenProductDetail,
  onOpenQuickSale,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'alert'>('all');

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Product detail modal state
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const handleOpenDetail = (p: Product) => {
    setDetailProduct(p);
    setIsDetailModalOpen(true);
    if (onOpenProductDetail) {
      onOpenProductDetail(p);
    }
  };

  // Form state
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [quantity, setQuantity] = useState(0);
  const [minQuantity, setMinQuantity] = useState(5);
  const [purchasePrice, setPurchasePrice] = useState(0);
  const [salePrice, setSalePrice] = useState(0);
  const [unit, setUnit] = useState('un');

  // Categories list
  const categories = Array.from(new Set(products.map((p) => p.category))).filter(Boolean);

  // Open modal for new
  const handleOpenNew = () => {
    setEditingProduct(null);
    setSku(`PROD-00${products.length + 1}`);
    setName('');
    setCategory(categories[0] || 'Geral');
    setQuantity(10);
    setMinQuantity(5);
    setPurchasePrice(10.0);
    setSalePrice(20.0);
    setUnit('un');
    setIsModalOpen(true);
  };

  // Open modal for edit
  const handleOpenEdit = (p: Product) => {
    setEditingProduct(p);
    setSku(p.sku);
    setName(p.name);
    setCategory(p.category);
    setQuantity(p.quantity);
    setMinQuantity(p.minQuantity);
    setPurchasePrice(p.purchasePrice);
    setSalePrice(p.salePrice);
    setUnit(p.unit);
    setIsModalOpen(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingProduct) {
      onUpdateProduct({
        ...editingProduct,
        sku,
        name,
        category,
        quantity: Number(quantity),
        minQuantity: Number(minQuantity),
        purchasePrice: Number(purchasePrice),
        salePrice: Number(salePrice),
        unit,
      });
    } else {
      onAddProduct({
        sku: sku || `PROD-${Date.now().toString().slice(-4)}`,
        name,
        category: category || 'Geral',
        quantity: Number(quantity),
        minQuantity: Number(minQuantity),
        purchasePrice: Number(purchasePrice),
        salePrice: Number(salePrice),
        unit,
      });
    }
    setIsModalOpen(false);
  };

  // Filtered products
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesStock = stockFilter === 'all' || p.quantity <= p.minQuantity;
    return matchesSearch && matchesCategory && matchesStock;
  });

  // Summary Metrics
  const totalItems = products.length;
  const alertItemsCount = products.filter((p) => p.quantity <= p.minQuantity).length;
  const totalAssetValue = products.reduce((acc, p) => acc + p.quantity * p.purchasePrice, 0);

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
              Controle de Estoque
            </h2>
            <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 leading-tight">
              Gerencie quantidades, custos e alertas de reposição.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400" />
            <input
              type="text"
              placeholder="Buscar produto..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-50 dark:bg-gray-800/50 text-gray-900 dark:text-white placeholder-gray-400 text-sm font-medium pl-3 pr-9 py-1.5 rounded-md border-0 shadow-inner focus:outline-none focus:ring-0"
            />
          </div>
          <button
            onClick={handleOpenNew}
            className="flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded text-sm sm:text-base font-bold shadow-sm transition-colors shrink-0"
          >
            <Plus className="w-5 h-5" />
            <span>Novo Produto</span>
          </button>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        <div className="border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-2.5 rounded-md flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-300">Total Cadastrados</span>
            <p className="text-lg sm:text-xl lg:text-2xl font-black text-gray-900 dark:text-white">{totalItems} produtos</p>
          </div>
          <div className="bg-gray-100 dark:bg-zinc-700 text-gray-800 dark:text-gray-200 p-1.5 rounded">
            <Package className="w-5 h-5" />
          </div>
        </div>

        <div className="border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-2.5 rounded-md flex items-center justify-between shadow-sm">
          <div>
            <span className="text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-300">Necessitam Reposição</span>
            <p className="text-lg sm:text-xl lg:text-2xl font-black text-amber-600 dark:text-amber-400">{alertItemsCount} itens</p>
          </div>
          <div className="bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 p-1.5 rounded">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-2.5 rounded-md flex items-center justify-between col-span-2 sm:col-span-1 shadow-sm">
          <div>
            <span className="text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-300">Valor em Estoque</span>
            <p className="text-lg sm:text-xl lg:text-2xl font-black text-gray-900 dark:text-white">{formatBRL(totalAssetValue)}</p>
          </div>
          <div className="bg-blue-600 text-white p-1.5 rounded">
            <Package className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center justify-end gap-2 py-1">
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 px-2 py-1 rounded-md">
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

          <div className="flex items-center gap-1 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 p-1 rounded-md">
            <button
              onClick={() => setStockFilter('all')}
              className={`px-3 py-1.5 rounded text-sm font-bold transition-colors ${
                stockFilter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-800 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-700'
              }`}
            >
              Todos
            </button>
            <button
              onClick={() => setStockFilter('alert')}
              className={`px-3 py-1.5 rounded text-sm font-bold transition-colors ${
                stockFilter === 'alert'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-800 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-zinc-700'
              }`}
            >
              Alertas ({alertItemsCount})
            </button>
          </div>
        </div>
      </div>

      {/* Product List */}
      <div className="flex flex-col gap-1.5">
        {filteredProducts.length > 0 ? (
          filteredProducts.map((p) => {
            const isLowStock = p.quantity <= p.minQuantity;
            const assetVal = p.quantity * p.purchasePrice;
            const isHighlighted = p.id === highlightedItemId;

            return (
              <div
                key={p.id}
                onClick={() => handleOpenDetail(p)}
                className={`p-2.5 rounded-md flex flex-col md:flex-row items-start md:items-center justify-between gap-2 transition-[border-color,box-shadow,background-color] duration-150 cursor-pointer hover:border-blue-500/70 hover:shadow-md ${
                  isHighlighted
                    ? 'border-2 border-blue-500 ring-2 ring-blue-400/40 bg-blue-50/60 dark:bg-blue-950/40 shadow-lg shadow-blue-500/20'
                    : 'border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 shadow-sm'
                }`}
                title="Clique para ver os detalhes completos deste produto"
              >
                {/* Main Product Info */}
                <div className="flex items-start sm:items-center gap-2 flex-1 min-w-0">
                  <div className="bg-gray-100 dark:bg-zinc-700 p-1.5 rounded font-mono font-bold text-gray-800 dark:text-gray-200 text-sm shrink-0 text-center">
                    {p.sku}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-sm sm:text-base font-bold text-gray-900 dark:text-white truncate hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                        {p.name}
                      </h3>
                      {isHighlighted && (
                        <span className="bg-blue-600 text-white text-xs font-black px-2 py-0.5 rounded-full flex items-center gap-1 shrink-0 animate-pulse">
                          <Sparkles className="w-3.5 h-3.5" /> Registrado via IA
                        </span>
                      )}
                      <span className="bg-gray-100 dark:bg-zinc-700 text-gray-700 dark:text-gray-300 text-xs font-bold px-2 py-0.5 rounded">
                        {p.category}
                      </span>
                      {isLowStock ? (
                        <span className="bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-xs font-bold px-2 py-0.5 rounded flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                          Reposição urgente
                        </span>
                      ) : (
                        <span className="bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-bold px-2 py-0.5 rounded">
                          OK
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm text-gray-600 dark:text-gray-400 font-medium mt-1 tabular-nums">
                      <span>Custo: <strong className="text-gray-900 dark:text-gray-200">{formatBRL(p.purchasePrice)}</strong></span>
                      <span>Venda: <strong className="text-blue-600 dark:text-blue-400 font-bold">{formatBRL(p.salePrice)}</strong></span>
                      <span>Patrimônio: <strong className="text-gray-900 dark:text-gray-200">{formatBRL(assetVal)}</strong></span>
                      <span className="text-xs text-blue-600 dark:text-blue-400 font-bold ml-1 hidden sm:inline underline underline-offset-2">
                        Ver detalhes →
                      </span>
                    </div>
                  </div>
                </div>

                {/* Stock Controls & Actions */}
                <div className="flex items-center gap-2 w-full md:w-auto justify-between md:justify-end shrink-0">
                  {/* Quantity quick adjustments */}
                  <div className="flex items-center gap-1 bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 p-1 rounded-md">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onAdjustStock(p.id, -1);
                      }}
                      className="p-1 hover:bg-gray-200 dark:hover:bg-zinc-700 text-gray-700 dark:text-gray-300 rounded transition-colors pressable"
                      title="Diminuir 1 unidade"
                    >
                      <MinusCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                    </button>
                    <span className="text-sm font-black px-2 text-gray-900 dark:text-white tabular-nums">
                      {p.quantity} <span className="text-xs font-medium text-gray-500 dark:text-gray-400">{p.unit}</span>
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onAdjustStock(p.id, 1);
                      }}
                      className="p-1 hover:bg-gray-200 dark:hover:bg-zinc-700 text-gray-700 dark:text-gray-300 rounded transition-colors"
                      title="Adicionar 1 unidade"
                    >
                      <PlusCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenDetail(p);
                      }}
                      className="p-2 hover:bg-blue-50 dark:hover:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded border border-gray-200 dark:border-zinc-700 transition-colors shadow-xs"
                      title="Abrir Tela de Detalhes"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenEdit(p);
                      }}
                      className="p-2 hover:bg-gray-100 dark:hover:bg-zinc-700 text-gray-700 dark:text-gray-300 rounded border border-gray-200 dark:border-zinc-700 transition-colors"
                      title="Editar Produto"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={async (e) => {
                        e.stopPropagation();
                        if (await askConfirm(`Tem certeza que deseja apagar "${p.name}"?`)) {
                          onDeleteProduct(p.id);
                        }
                      }}
                      className="p-2 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-rose-600 dark:text-rose-400 rounded border border-gray-200 dark:border-zinc-700 transition-colors"
                      title="Eliminar Produto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-8 rounded-md text-center flex flex-col items-center justify-center gap-2">
            <Package className="w-10 h-10 text-gray-400 dark:text-gray-500" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">Nenhum produto encontrado</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm">
              Tente ajustar sua busca ou cadastre um novo produto clicando no botão acima.
            </p>
          </div>
        )}
      </div>

      {/* Add/Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 modal-backdrop-enter">
          <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 w-full max-w-md rounded-xl shadow-2xl flex flex-col overflow-hidden max-h-[90dvh] modal-surface-enter">
            <div className="flex items-center justify-between p-3.5 border-b border-gray-100 dark:border-zinc-700 bg-gray-50 dark:bg-zinc-750">
              <h3 className="text-base font-black text-gray-900 dark:text-white">
                {editingProduct ? 'Editar Produto' : 'Cadastrar Novo Produto'}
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
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Código / SKU</label>
                  <input
                    type="text"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    required
                    className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Categoria</label>
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Ex: Bebidas, Mercearia"
                    required
                    className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Nome do Produto</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Arroz 5kg, Coca-Cola 2L"
                  required
                  className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Quantidade</label>
                  <input
                    type="number"
                    min="0"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    required
                    className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Mínimo Alerta</label>
                  <input
                    type="number"
                    min="0"
                    value={minQuantity}
                    onChange={(e) => setMinQuantity(Number(e.target.value))}
                    required
                    className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Unidade (Escreva)</label>
                  <input
                    type="text"
                    list="unit-suggestions"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="Ex: un, kg, L, cx, pct"
                    required
                    className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                  <datalist id="unit-suggestions">
                    <option value="un" />
                    <option value="kg" />
                    <option value="L" />
                    <option value="cx" />
                    <option value="pct" />
                    <option value="par" />
                    <option value="garrafa" />
                    <option value="lata" />
                    <option value="m" />
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Preço Custo (MT/KZ/$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={purchasePrice}
                    onChange={(e) => setPurchasePrice(Number(e.target.value))}
                    required
                    className="bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-gray-700 dark:text-gray-300">Preço Venda (MT/KZ/$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={salePrice}
                    onChange={(e) => setSalePrice(Number(e.target.value))}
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
                  {editingProduct ? 'Salvar Alterações' : 'Cadastrar Produto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={detailProduct ? products.find((p) => p.id === detailProduct.id) || detailProduct : null}
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setDetailProduct(null);
        }}
        onEdit={(p) => {
          setIsDetailModalOpen(false);
          handleOpenEdit(p);
        }}
        onDelete={(id) => {
          onDeleteProduct(id);
          setIsDetailModalOpen(false);
          setDetailProduct(null);
        }}
        onAdjustStock={onAdjustStock}
        transactions={transactions}
        onOpenQuickSale={onOpenQuickSale}
      />
    </div>
  );
};
