'use client';

import React, { useState, useRef, useEffect } from 'react';
import { askConfirm } from '@/components/Feedback';
import { ViewTab, Product, Transaction, Debt, MyDebt } from '@/types/business';
import {
  Settings,
  ArrowLeft,
  Download,
  Trash2,
  Save,
  CheckCircle2,
  Building,
  HardDrive,
  Upload,
  FileSpreadsheet,
  ShieldCheck,
  FileJson,
  AlertTriangle,
  RefreshCw,
  Eye,
  Check,
} from 'lucide-react';
import { supabaseService } from '@/lib/supabaseService';

interface RestoredDataPayload {
  products?: Product[];
  transactions?: Transaction[];
  debts?: Debt[];
  myDebts?: MyDebt[];
}

interface SettingsViewProps {
  onBackToDashboard: () => void;
  setActiveTab: (tab: ViewTab) => void;
  onResetData: () => void;
  onRestoreData?: (data: RestoredDataPayload) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  onBackToDashboard,
  onResetData,
  onRestoreData,
}) => {
  const [storeName, setStoreName] = useState('Gestão de Estoque & Vendas');
  const [currency, setCurrency] = useState('MT (Meticais)');
  const [taxRate, setTaxRate] = useState(0);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Backup statistics
  const [stats, setStats] = useState({
    productsCount: 0,
    transactionsCount: 0,
    debtsCount: 0,
    myDebtsCount: 0,
    totalStockUnits: 0,
    lastBackupDate: '',
  });

  // Restore Preview State
  const [restorePreview, setRestorePreview] = useState<{
    fileName: string;
    version?: string;
    exportDate?: string;
    storeName?: string;
    products: Product[];
    transactions: Transaction[];
    debts: Debt[];
    myDebts: MyDebt[];
  } | null>(null);

  const [isRestoring, setIsRestoring] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isSavingDb, setIsSavingDb] = useState(false);

  const refreshStats = async () => {
    if (typeof window === 'undefined') return;
    try {
      const products: Product[] = JSON.parse(localStorage.getItem('business_products') || '[]');
      const transactions: Transaction[] = JSON.parse(localStorage.getItem('business_transactions') || '[]');
      const debts: Debt[] = JSON.parse(localStorage.getItem('business_debts') || '[]');
      const myDebts: MyDebt[] = JSON.parse(localStorage.getItem('business_mydebts') || '[]');
      const savedStore = localStorage.getItem('business_store_name');
      const savedCurrency = localStorage.getItem('business_currency');
      const savedTax = localStorage.getItem('business_tax_rate');
      const lastBackup = localStorage.getItem('business_last_backup_time') || '';

      if (savedStore) setStoreName(savedStore);
      if (savedCurrency) setCurrency(savedCurrency);
      if (savedTax) setTaxRate(Number(savedTax));

      // Try to load latest settings from Supabase database if connected
      if (supabaseService.isReady()) {
        const dbSettings = await supabaseService.fetchSettings();
        if (dbSettings) {
          if (dbSettings.storeName) {
            setStoreName(dbSettings.storeName);
            localStorage.setItem('business_store_name', dbSettings.storeName);
          }
          if (dbSettings.currency) {
            setCurrency(dbSettings.currency);
            localStorage.setItem('business_currency', dbSettings.currency);
          }
          if (dbSettings.taxRate !== undefined) {
            setTaxRate(dbSettings.taxRate);
            localStorage.setItem('business_tax_rate', String(dbSettings.taxRate));
          }
        }
      }

      const totalStock = products.reduce((acc, p) => acc + (Number(p.quantity) || 0), 0);

      setStats({
        productsCount: products.length,
        transactionsCount: transactions.length,
        debtsCount: debts.length,
        myDebtsCount: myDebts.length,
        totalStockUnits: totalStock,
        lastBackupDate: lastBackup,
      });
    } catch (e) {
      console.error('Erro ao ler estatísticas e configurações:', e);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      refreshStats();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingDb(true);

    if (typeof window !== 'undefined') {
      localStorage.setItem('business_store_name', storeName);
      localStorage.setItem('business_currency', currency);
      localStorage.setItem('business_tax_rate', String(taxRate));
    }

    // Save directly to Supabase settings table if connected
    if (supabaseService.isReady()) {
      await supabaseService.saveSettings({
        storeName,
        currency,
        taxRate,
      });
    }

    setIsSavingDb(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  // 1. Professional Full JSON Backup
  const handleExportFullJSON = () => {
    if (typeof window === 'undefined') return;
    try {
      const products: Product[] = JSON.parse(localStorage.getItem('business_products') || '[]');
      const transactions: Transaction[] = JSON.parse(localStorage.getItem('business_transactions') || '[]');
      const debts: Debt[] = JSON.parse(localStorage.getItem('business_debts') || '[]');
      const myDebts: MyDebt[] = JSON.parse(localStorage.getItem('business_mydebts') || '[]');

      const now = new Date();
      const isoDate = now.toISOString();
      const formattedTimestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);

      const backupPayload = {
        metadata: {
          software: 'Smart Business Suite Enterprise',
          version: '2.5.0',
          exportDate: isoDate,
          storeName: storeName,
          currency: currency,
          taxRate: taxRate,
          summary: {
            totalProducts: products.length,
            totalTransactions: transactions.length,
            totalClientDebts: debts.length,
            totalCompanyDebts: myDebts.length,
          },
        },
        data: {
          products,
          transactions,
          debts,
          myDebts,
        },
      };

      const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(backupPayload, null, 2));
      const downloadAnchor = document.createElement('a');
      const safeStoreSlug = storeName.toLowerCase().replace(/[^a-z0-9]/g, '_') || 'empresa';
      downloadAnchor.setAttribute('href', dataStr);
      downloadAnchor.setAttribute('download', `backup_${safeStoreSlug}_${formattedTimestamp}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      localStorage.setItem('business_last_backup_time', now.toLocaleString('pt-MZ'));
      refreshStats();

      setFeedbackMessage({
        type: 'success',
        text: 'Cópia de segurança profissional em formato JSON gerada e descarregada com sucesso!',
      });
      setTimeout(() => setFeedbackMessage(null), 4000);
    } catch (err: any) {
      setFeedbackMessage({
        type: 'error',
        text: `Falha ao gerar backup: ${err.message || err}`,
      });
    }
  };

  // 2. Export Structured CSV (Excel & Spreadsheets)
  const handleExportCSV = () => {
    if (typeof window === 'undefined') return;
    try {
      const products: Product[] = JSON.parse(localStorage.getItem('business_products') || '[]');
      if (products.length === 0) {
        setFeedbackMessage({
          type: 'error',
          text: 'Nenhum produto cadastrado para exportação em folha de cálculo.',
        });
        return;
      }

      const headers = [
        'Código / ID',
        'SKU',
        'Nome do Produto',
        'Categoria Comercial',
        'Descrição',
        'Estoque Atual',
        'Estoque Mínimo',
        'Unidade',
        'Preço de Custo (Compra)',
        'Preço de Venda',
        'Via de Pagamento / Aquisição',
        'Valor Total em Estoque (Custo)',
        'Valor Total em Estoque (Venda)',
      ];

      const rows = products.map((p) => {
        const qty = Number(p.quantity) || 0;
        const buyPrice = Number(p.purchasePrice) || 0;
        const sellPrice = Number(p.salePrice) || 0;
        const totalCostVal = (qty * buyPrice).toFixed(2);
        const totalSaleVal = (qty * sellPrice).toFixed(2);

        const escapeCell = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;

        return [
          escapeCell(p.id),
          escapeCell(p.sku || ''),
          escapeCell(p.name),
          escapeCell(p.category || ''),
          escapeCell(p.description || ''),
          escapeCell(qty),
          escapeCell(p.minQuantity || 5),
          escapeCell(p.unit || 'un'),
          escapeCell(buyPrice.toFixed(2)),
          escapeCell(sellPrice.toFixed(2)),
          escapeCell(p.paymentMethod || 'Numerário'),
          escapeCell(totalCostVal),
          escapeCell(totalSaleVal),
        ].join(';');
      });

      const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const safeStoreSlug = storeName.toLowerCase().replace(/[^a-z0-9]/g, '_') || 'empresa';
      const formattedTimestamp = new Date().toISOString().slice(0, 10);
      link.setAttribute('href', url);
      link.setAttribute('download', `produtos_${safeStoreSlug}_${formattedTimestamp}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      setFeedbackMessage({
        type: 'success',
        text: 'Folha de produtos (CSV/Excel) descarregada com sucesso com codificação UTF-8!',
      });
      setTimeout(() => setFeedbackMessage(null), 4000);
    } catch (err: any) {
      setFeedbackMessage({
        type: 'error',
        text: `Erro ao exportar CSV: ${err.message || err}`,
      });
    }
  };

  // 3. Handle File Upload & Validation for Restore
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);

        // Support both new Enterprise format and legacy flat format
        let incomingProducts: Product[] = [];
        let incomingTransactions: Transaction[] = [];
        let incomingDebts: Debt[] = [];
        let incomingMyDebts: MyDebt[] = [];
        let incomingStoreName = '';
        let incomingDate = '';
        let incomingVersion = '';

        if (parsed.data && parsed.metadata) {
          incomingProducts = Array.isArray(parsed.data.products) ? parsed.data.products : [];
          incomingTransactions = Array.isArray(parsed.data.transactions) ? parsed.data.transactions : [];
          incomingDebts = Array.isArray(parsed.data.debts) ? parsed.data.debts : [];
          incomingMyDebts = Array.isArray(parsed.data.myDebts) ? parsed.data.myDebts : [];
          incomingStoreName = parsed.metadata.storeName || '';
          incomingDate = parsed.metadata.exportDate || '';
          incomingVersion = parsed.metadata.version || '2.5.0';
        } else if (Array.isArray(parsed.products) || Array.isArray(parsed.transactions)) {
          incomingProducts = Array.isArray(parsed.products) ? parsed.products : [];
          incomingTransactions = Array.isArray(parsed.transactions) ? parsed.transactions : [];
          incomingDebts = Array.isArray(parsed.debts) ? parsed.debts : [];
          incomingMyDebts = Array.isArray(parsed.myDebts) ? parsed.myDebts : [];
          incomingDate = parsed.exportDate || '';
          incomingVersion = '1.0 (Legado)';
        } else {
          throw new Error('Formato de arquivo inválido. O arquivo selecionado não contém uma estrutura de backup reconhecida.');
        }

        setRestorePreview({
          fileName: file.name,
          version: incomingVersion,
          exportDate: incomingDate,
          storeName: incomingStoreName,
          products: incomingProducts,
          transactions: incomingTransactions,
          debts: incomingDebts,
          myDebts: incomingMyDebts,
        });
      } catch (err: any) {
        setFeedbackMessage({
          type: 'error',
          text: `Não foi possível ler o arquivo: ${err.message || 'Arquivo corrompido ou formato não suportado.'}`,
        });
      }
    };

    reader.readAsText(file);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // 4. Confirm and Apply Restore
  const handleConfirmRestore = async (mergeMode: 'replace' | 'merge') => {
    if (!restorePreview) return;
    setIsRestoring(true);

    try {
      let finalProducts = [...restorePreview.products];
      let finalTransactions = [...restorePreview.transactions];
      let finalDebts = [...restorePreview.debts];
      let finalMyDebts = [...restorePreview.myDebts];

      if (mergeMode === 'merge') {
        const currentProducts: Product[] = JSON.parse(localStorage.getItem('business_products') || '[]');
        const currentTransactions: Transaction[] = JSON.parse(localStorage.getItem('business_transactions') || '[]');
        const currentDebts: Debt[] = JSON.parse(localStorage.getItem('business_debts') || '[]');
        const currentMyDebts: MyDebt[] = JSON.parse(localStorage.getItem('business_mydebts') || '[]');

        // Merge products by id or sku/name
        const prodMap = new Map<string, Product>();
        currentProducts.forEach((p) => prodMap.set(p.id, p));
        restorePreview.products.forEach((p) => prodMap.set(p.id, p));
        finalProducts = Array.from(prodMap.values());

        // Merge transactions by id
        const txMap = new Map<string, Transaction>();
        currentTransactions.forEach((t) => txMap.set(t.id, t));
        restorePreview.transactions.forEach((t) => txMap.set(t.id, t));
        finalTransactions = Array.from(txMap.values());

        // Merge debts
        const debtMap = new Map<string, Debt>();
        currentDebts.forEach((d) => debtMap.set(d.id, d));
        restorePreview.debts.forEach((d) => debtMap.set(d.id, d));
        finalDebts = Array.from(debtMap.values());

        // Merge my debts
        const myDebtMap = new Map<string, MyDebt>();
        currentMyDebts.forEach((d) => myDebtMap.set(d.id, d));
        restorePreview.myDebts.forEach((d) => myDebtMap.set(d.id, d));
        finalMyDebts = Array.from(myDebtMap.values());
      }

      // Save to localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem('business_products', JSON.stringify(finalProducts));
        localStorage.setItem('business_transactions', JSON.stringify(finalTransactions));
        localStorage.setItem('business_debts', JSON.stringify(finalDebts));
        localStorage.setItem('business_mydebts', JSON.stringify(finalMyDebts));

        if (restorePreview.storeName && mergeMode === 'replace') {
          localStorage.setItem('business_store_name', restorePreview.storeName);
          setStoreName(restorePreview.storeName);
        }
      }

      // Update parent React state
      if (onRestoreData) {
        onRestoreData({
          products: finalProducts,
          transactions: finalTransactions,
          debts: finalDebts,
          myDebts: finalMyDebts,
        });
      }

      // Cloud Sync if ready
      if (supabaseService.isReady()) {
        try {
          await supabaseService.syncAllToSupabase(finalProducts, finalTransactions, finalDebts, finalMyDebts);
        } catch (syncErr) {
          console.warn('Sincronização em nuvem pós-restauração:', syncErr);
        }
      }

      setRestorePreview(null);
      refreshStats();

      setFeedbackMessage({
        type: 'success',
        text: `Restauração concluída com sucesso! ${finalProducts.length} produtos e ${finalTransactions.length} movimentações atualizados.`,
      });
      setTimeout(() => setFeedbackMessage(null), 5000);
    } catch (err: any) {
      setFeedbackMessage({
        type: 'error',
        text: `Erro ao aplicar restauração: ${err.message || err}`,
      });
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <div className="flex flex-col gap-2 pb-20 w-full max-w-4xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white dark:bg-zinc-800 p-2.5 rounded-md border border-gray-200 dark:border-zinc-700 shadow-sm">
        <div className="flex items-center gap-2">
          <button
            onClick={onBackToDashboard}
            className="p-1.5 bg-gray-100 dark:bg-zinc-700 hover:bg-gray-200 dark:hover:bg-zinc-600 text-gray-800 dark:text-white rounded-md transition-colors"
            title="Voltar ao Painel"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
              <Settings className="w-5 h-5 text-blue-600" />
              Configurações & Cópia de Segurança
            </h1>
            <p className="text-xs font-semibold text-gray-600 dark:text-gray-400">
              Personalize parâmetros do seu negócio e gerencie backups profissionais
            </p>
          </div>
        </div>
      </div>

      {savedSuccess && (
        <div className="bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 p-2 rounded-md flex items-center gap-2 text-sm font-bold shadow-xs banner-enter">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          Configurações salvas com sucesso!
        </div>
      )}

      {feedbackMessage && (
        <div
          className={`p-2.5 rounded-md border text-xs font-bold flex items-center gap-2 banner-enter ${
            feedbackMessage.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-300'
          }`}
        >
          {feedbackMessage.type === 'success' ? (
            <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          )}
          <span>{feedbackMessage.text}</span>
        </div>
      )}

      {/* Main Store Settings Form */}
      <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md p-3 shadow-sm flex flex-col gap-2">
        <h2 className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-2 pb-2 border-b border-gray-100 dark:border-zinc-700">
          <Building className="w-4 h-4 text-blue-600" />
          Informações do Estabelecimento
        </h2>

        <form onSubmit={handleSaveSettings} className="flex flex-col gap-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Nome da Loja / Negócio</label>
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-xs font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Moeda Principal</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-xs font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
              >
                <option value="MT (Meticais)">MT (Meticais)</option>
                <option value="KZ (Kwanzas)">KZ (Kwanzas)</option>
                <option value="$ (Dólar)">$ (Dólar USD)</option>
                <option value="R$ (Real)">R$ (Real BRL)</option>
                <option value="€ (Euro)">€ (Euro)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">Taxa de Imposto / IVA (%)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value))}
                className="w-full bg-gray-50 dark:bg-zinc-900 border border-gray-200 dark:border-zinc-700 text-gray-900 dark:text-white text-xs font-semibold p-2 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={isSavingDb}
              className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold py-1.5 px-3 rounded-md text-xs transition-colors shadow-xs disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSavingDb ? 'Gravando...' : 'Salvar Alterações'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Professional Backup & Restore Suite */}
      <div className="bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-md p-3 shadow-sm flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-700 pb-2">
          <h2 className="text-sm font-black text-gray-900 dark:text-white flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-blue-600" />
            Cópia de Segurança & Recuperação de Dados
          </h2>
          <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" /> Proteção Total
          </span>
        </div>

        {/* Data Status Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-gray-50 dark:bg-zinc-900 p-2.5 rounded-md border border-gray-200 dark:border-zinc-700">
          <div className="flex flex-col">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Produtos</span>
            <span className="text-base font-black text-gray-900 dark:text-white">{stats.productsCount} itens</span>
            <span className="text-xs text-gray-500 dark:text-gray-400">({stats.totalStockUnits} un. em estoque)</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Transações</span>
            <span className="text-base font-black text-gray-900 dark:text-white">{stats.transactionsCount}</span>
            <span className="text-xs text-gray-500 dark:text-gray-400">vendas & despesas</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Dívidas Clientes</span>
            <span className="text-base font-black text-gray-900 dark:text-white">{stats.debtsCount}</span>
            <span className="text-xs text-gray-500 dark:text-gray-400">a receber</span>
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Contas a Pagar</span>
            <span className="text-base font-black text-gray-900 dark:text-white">{stats.myDebtsCount}</span>
            <span className="text-xs text-gray-500 dark:text-gray-400">fornecedores</span>
          </div>
        </div>

        {stats.lastBackupDate && (
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
            Último backup descarregado: <span className="font-bold text-gray-800 dark:text-gray-200">{stats.lastBackupDate}</span>
          </p>
        )}

        {/* Action 1: Export Complete JSON Backup */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 p-3 bg-blue-50/50 dark:bg-blue-950/20 rounded-md border border-blue-200 dark:border-blue-900/40">
          <div className="flex items-start gap-2.5">
            <div className="p-2 bg-blue-100 dark:bg-blue-900/60 rounded-md text-blue-700 dark:text-blue-300 shrink-0">
              <FileJson className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                Cópia de Segurança Completa (Arquivo JSON)
              </h3>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Gera um arquivo de segurança criptografado com a estrutura completa: estoque, histórico contábil, clientes, vendas e dívidas.
              </p>
            </div>
          </div>
          <button
            onClick={handleExportFullJSON}
            className="flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-3.5 rounded-md text-xs transition-colors shadow-xs shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Descarregar Backup (.json)</span>
          </button>
        </div>

        {/* Action 2: Export CSV / Excel Table */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 p-3 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-md border border-emerald-200 dark:border-emerald-900/40">
          <div className="flex items-start gap-2.5">
            <div className="p-2 bg-emerald-100 dark:bg-emerald-900/60 rounded-md text-emerald-700 dark:text-emerald-300 shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                Exportar Folha de Estoque (Excel / CSV)
              </h3>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Exporta a relação completa de produtos, preços de custo, margens de venda e valores totais para abrir no Microsoft Excel ou Google Planilhas.
              </p>
            </div>
          </div>
          <button
            onClick={handleExportCSV}
            className="flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-3.5 rounded-md text-xs transition-colors shadow-xs shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Exportar para Excel (.csv)</span>
          </button>
        </div>

        {/* Action 3: Restore Data from Backup File */}
        <div className="flex flex-col gap-2.5 p-3 bg-purple-50/50 dark:bg-purple-950/20 rounded-md border border-purple-200 dark:border-purple-900/40">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="flex items-start gap-2.5">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/60 rounded-md text-purple-700 dark:text-purple-300 shrink-0">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                  Restaurar Cópia de Segurança
                </h3>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Carregue um arquivo JSON gerado anteriormente para recuperar dados em caso de troca de aparelho ou auditoria.
                </p>
              </div>
            </div>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleFileSelect}
                className="hidden"
                id="backup-file-upload"
              />
              <label
                htmlFor="backup-file-upload"
                className="cursor-pointer flex items-center justify-center gap-1.5 bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-3.5 rounded-md text-xs transition-colors shadow-xs shrink-0"
              >
                <Upload className="w-4 h-4" />
                <span>Selecionar Ficheiro JSON</span>
              </label>
            </div>
          </div>

          {/* Modal / Preview Box if a file was selected */}
          {restorePreview && (
            <div className="mt-2 p-3 bg-white dark:bg-zinc-900 rounded-md border border-purple-300 dark:border-purple-800 flex flex-col gap-2 modal-surface-enter">
              <div className="flex items-center justify-between border-b border-gray-100 dark:border-zinc-800 pb-2">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-purple-600" />
                  <span className="text-xs font-bold text-gray-900 dark:text-white">
                    Pré-visualização do Ficheiro: <span className="text-purple-600">{restorePreview.fileName}</span>
                  </span>
                </div>
                <button
                  onClick={() => setRestorePreview(null)}
                  className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                >
                  Cancelar
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="bg-gray-50 dark:bg-zinc-800 p-2 rounded">
                  <span className="block text-xs text-gray-500 font-bold">Produtos no Arquivo</span>
                  <span className="font-black text-gray-900 dark:text-white">{restorePreview.products.length} itens</span>
                </div>
                <div className="bg-gray-50 dark:bg-zinc-800 p-2 rounded">
                  <span className="block text-xs text-gray-500 font-bold">Movimentações</span>
                  <span className="font-black text-gray-900 dark:text-white">{restorePreview.transactions.length} registros</span>
                </div>
                <div className="bg-gray-50 dark:bg-zinc-800 p-2 rounded">
                  <span className="block text-xs text-gray-500 font-bold">Dívidas Clientes</span>
                  <span className="font-black text-gray-900 dark:text-white">{restorePreview.debts.length} contas</span>
                </div>
                <div className="bg-gray-50 dark:bg-zinc-800 p-2 rounded">
                  <span className="block text-xs text-gray-500 font-bold">Data de Emissão</span>
                  <span className="font-black text-gray-900 dark:text-white truncate">
                    {restorePreview.exportDate ? new Date(restorePreview.exportDate).toLocaleDateString('pt-MZ') : 'Desconhecida'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-gray-100 dark:border-zinc-800">
                <button
                  onClick={() => handleConfirmRestore('merge')}
                  disabled={isRestoring}
                  className="px-3 py-1.5 bg-gray-100 dark:bg-zinc-800 hover:bg-gray-200 dark:hover:bg-zinc-700 text-gray-900 dark:text-white text-xs font-bold rounded-md transition-colors"
                >
                  {isRestoring ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Mesclar com Dados Atuais'}
                </button>
                <button
                  onClick={async () => {
                    if (await askConfirm('Atenção: A opção Substituir irá sobrescrever os dados atuais com os do arquivo. Deseja continuar?', 'Substituir')) {
                      handleConfirmRestore('replace');
                    }
                  }}
                  disabled={isRestoring}
                  className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-md transition-colors shadow-xs"
                >
                  {isRestoring ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : 'Substituir Dados Atuais'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Action 4: Clear Data */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 p-2.5 bg-rose-50 dark:bg-rose-950/40 rounded-md border border-rose-200 dark:border-rose-900/50">
          <div>
            <h3 className="text-xs font-bold text-rose-900 dark:text-rose-300">Limpar Registros</h3>
            <p className="text-xs text-rose-700 dark:text-rose-400">Apaga todos os registros de estoque, vendas, despesas e dívidas locais.</p>
          </div>
          <button
            onClick={async () => {
              if (await askConfirm('ATENÇÃO CRÍTICA: Deseja realmente apagar todos os registros do aplicativo? Certifique-se de que já descarregou uma cópia de segurança antes.')) {
                onResetData();
                refreshStats();
              }
            }}
            className="flex items-center justify-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold py-1.5 px-3 rounded-md text-xs transition-colors shadow-xs shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Limpar Todos os Dados</span>
          </button>
        </div>
      </div>
    </div>
  );
};
