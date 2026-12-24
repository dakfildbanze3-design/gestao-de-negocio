'use client';

import React, { useState } from 'react';
import { Product } from '@/types/business';
import { X } from 'lucide-react';

interface AddProductModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddProduct: (product: Omit<Product, 'id'>) => void;
  categories?: string[];
}

export const AddProductModal: React.FC<AddProductModalProps> = ({
  isOpen,
  onClose,
  onAddProduct,
  categories = ['Geral', 'Bebidas', 'Mercearia', 'Limpeza', 'Diversos'],
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Geral');
  const [quantity, setQuantity] = useState(10);
  const [minQuantity, setMinQuantity] = useState(5);
  const [purchasePrice, setPurchasePrice] = useState(0);
  const [salePrice, setSalePrice] = useState(0);
  const [unit, setUnit] = useState('un');
  const [paymentMethod, setPaymentMethod] = useState('Numerário');
  const [description, setDescription] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onAddProduct({
      sku: `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
      name: name.trim(),
      category: category.trim() || 'Geral',
      quantity: Number(quantity) || 0,
      minQuantity: Number(minQuantity) || 5,
      purchasePrice: Number(purchasePrice) || 0,
      salePrice: Number(salePrice) || 0,
      unit: unit.trim() || 'un',
      paymentMethod,
      description: description.trim() || `${name.trim()} - Categoria ${category.trim() || 'Geral'}, unidade ${unit.trim() || 'un'}.`,
    });

    // Reset form & close
    setName('');
    setCategory('Geral');
    setQuantity(10);
    setMinQuantity(5);
    setPurchasePrice(0);
    setSalePrice(0);
    setUnit('un');
    setPaymentMethod('Numerário');
    setDescription('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 modal-backdrop-enter"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 w-full max-w-md rounded-xl shadow-2xl flex flex-col overflow-hidden max-h-[90dvh] modal-surface-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-3.5 border-b border-gray-100 dark:border-zinc-800 bg-gray-50 dark:bg-zinc-800/80 shrink-0">
          <h3 className="text-base font-black tracking-[-0.02em] text-gray-900 dark:text-white">
            Registar Novo Produto
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-200 dark:hover:bg-zinc-700 rounded-lg transition-colors pressable"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
              Nome do Produto *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Coca-Cola 2L, Arroz 5kg"
              required
              className="bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2.5 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                Categoria
              </label>
              <input
                type="text"
                list="modal-categories"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Ex: Bebidas"
                className="bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2.5 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
              <datalist id="modal-categories">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                Unidade
              </label>
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="Ex: un, kg, L, cx"
                className="bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2.5 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                Quantidade em Estoque
              </label>
              <input
                type="number"
                min="0"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                required
                className="bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2.5 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                Mínimo para Alerta
              </label>
              <input
                type="number"
                min="0"
                value={minQuantity}
                onChange={(e) => setMinQuantity(Number(e.target.value))}
                required
                className="bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2.5 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                Preço de Custo (MT)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(Number(e.target.value))}
                required
                className="bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2.5 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                Preço de Venda (MT) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={salePrice}
                onChange={(e) => setSalePrice(Number(e.target.value))}
                required
                className="bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2.5 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
              Via de Pagamento / Aquisição
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2.5 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
            >
              <option value="Numerário">Numerário (Dinheiro Vivo)</option>
              <option value="M-Pesa">M-Pesa</option>
              <option value="e-Mola">e-Mola</option>
              <option value="Conta Móvel">Conta Móvel</option>
              <option value="Transferência Bancária">Transferência Bancária</option>
              <option value="Cartão POS / Débito">Cartão POS / Débito</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
              Descrição do Produto
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descrição comercial simples e profissional..."
              className="bg-gray-50 dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-sm font-semibold p-2.5 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 mt-2 pt-3 border-t border-gray-100 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm font-bold text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg text-sm font-bold bg-blue-600 hover:bg-blue-700 text-white transition-colors shadow-sm"
            >
              Registar Produto
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
