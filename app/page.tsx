'use client';

import React, { useState, useEffect, useRef } from 'react';
import { notify, FeedbackHost } from '@/components/Feedback';
import { Product, Transaction, Debt, MyDebt, ViewTab } from '@/types/business';
import { supabaseService } from '@/lib/supabaseService';
import { User } from '@supabase/supabase-js';
import { SidebarNav } from '@/components/SidebarNav';
import { RestockAlertsBanner } from '@/components/RestockAlertsBanner';
import { DashboardView } from '@/components/DashboardView';
import { InventoryView } from '@/components/InventoryView';
import { CashFlowView } from '@/components/CashFlowView';
import { ExpensesView } from '@/components/ExpensesView';
import { ReportsView } from '@/components/ReportsView';
import { DebtsView } from '@/components/DebtsView';
import { MyDebtsView } from '@/components/MyDebtsView';
import { SettingsView } from '@/components/SettingsView';
import { MenuDrawer } from '@/components/MenuDrawer';
import { PwaInstallBanner } from '@/components/PwaInstallBanner';
import { QuickSaleModal } from '@/components/QuickSaleModal';
import { RestockModal } from '@/components/RestockModal';
import { UpgradeModal } from '@/components/UpgradeModal';
import { AddProductModal } from '@/components/AddProductModal';
import { FeedbackModal } from '@/components/FeedbackModal';
import { ProductDetailModal } from '@/components/ProductDetailModal';
import { ChatView } from '@/components/ChatView';
import { AuthView } from '@/components/AuthView';
import { OnboardingScreen, OnboardingResult } from '@/components/OnboardingScreen';
import { executeAction } from '@/lib/actionExecutor';
import { Menu, Package } from 'lucide-react';

export default function Home() {
  const [activeTab, setActiveTab] = useState<ViewTab>('dashboard');
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('business_dark_mode') === 'true';
    }
    return false;
  });

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('login');
  const [showOnboarding, setShowOnboarding] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('business_onboarding_completed') !== 'true';
    }
    return false;
  });
  const [initialStorePrefs, setInitialStorePrefs] = useState(() => {
    if (typeof window !== 'undefined') {
      return {
        storeName: localStorage.getItem('business_store_name') || '',
        currency: localStorage.getItem('business_currency') || 'MZN',
        taxRate: Number(localStorage.getItem('business_tax_rate') || '0') || 0,
      };
    }
    return { storeName: '', currency: 'MZN', taxRate: 0 };
  });

  const isReloadingRef = useRef<boolean>(false);
  const lastLoadedUserIdRef = useRef<string | null>(null);

  const handleOpenAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthInitialMode(mode);
    setIsAuthModalOpen(true);
  };

  // State initialized with empty arrays (no simulation data)
  const [products, setProducts] = useState<Product[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [myDebts, setMyDebts] = useState<MyDebt[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isMenuDrawerOpen, setIsMenuDrawerOpen] = useState(false);
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);

  const handleCompleteOnboarding = async (result: OnboardingResult) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('business_onboarding_completed', 'true');
      localStorage.setItem('business_store_name', result.storeName);
      localStorage.setItem('business_segment', result.segment);
      localStorage.setItem('business_currency', result.currency);
      localStorage.setItem('business_tax_rate', String(result.taxRate));
    }
    setInitialStorePrefs({
      storeName: result.storeName,
      currency: result.currency,
      taxRate: result.taxRate,
    });
    if (user && supabaseService.isReady()) {
      supabaseService
        .saveSettings({
          storeName: result.storeName,
          currency: result.currency,
          taxRate: result.taxRate,
        })
        .catch(() => null);
    }
    setShowOnboarding(false);
    if (result.openAuthAfter) {
      handleOpenAuth('register');
    }
  };

  const handleSkipOnboarding = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('business_onboarding_completed', 'true');
    }
    setShowOnboarding(false);
  };

  // Helper to ensure user is authenticated before any registration
  const ensureAuthenticated = (): boolean => {
    if (!user || !supabaseService.isReady()) {
      setIsAuthModalOpen(true);
      notify('Atenção: Os registros devem ser salvos diretamente no banco de dados. Por favor, faça login ou crie uma conta.');
      return false;
    }
    return true;
  };

  const handleLoginSuccess = async () => {
    setIsAuthModalOpen(false);
    if (supabaseService.isReady()) {
      const currentUser = await supabaseService.getCurrentUser();
      setUser(currentUser);
      if (currentUser) {
        await reloadUserDataFromDatabase(currentUser);
        setActiveTab('dashboard');
      }
    }
  };

  const handleSignOut = async () => {
    await supabaseService.signOut();
    setUser(null);
    setProducts([]);
    setTransactions([]);
    setDebts([]);
    setMyDebts([]);
    setActiveTab('dashboard');
    setIsAuthModalOpen(true);
    lastLoadedUserIdRef.current = null;
  };

  // Function to reload user data strictly from Supabase
  const reloadUserDataFromDatabase = async (targetUser?: User | null) => {
    try {
      if (supabaseService.isReady()) {
        const currentUser = targetUser !== undefined ? targetUser : (await supabaseService.getCurrentUser());
        if (currentUser && currentUser.id) {
          if (isReloadingRef.current || lastLoadedUserIdRef.current === currentUser.id) {
            return;
          }
          isReloadingRef.current = true;
          console.log('[AUTH] carregando dados');

          const [spProducts, spTx, spDebts, spMyDebts, spSettings] = await Promise.all([
            supabaseService.fetchProducts().catch(() => null),
            supabaseService.fetchTransactions().catch(() => null),
            supabaseService.fetchDebts().catch(() => null),
            supabaseService.fetchMyDebts().catch(() => null),
            supabaseService.fetchSettings().catch(() => null),
          ]);

          if (spProducts !== null) setProducts(spProducts);
          if (spTx !== null) setTransactions(spTx);
          if (spDebts !== null) setDebts(spDebts);
          if (spMyDebts !== null) setMyDebts(spMyDebts);

          if (spSettings && typeof window !== 'undefined') {
            if (spSettings.storeName) localStorage.setItem('business_store_name', spSettings.storeName);
            if (spSettings.currency) localStorage.setItem('business_currency', spSettings.currency);
            if (spSettings.taxRate !== undefined) localStorage.setItem('business_tax_rate', String(spSettings.taxRate));
          }

          lastLoadedUserIdRef.current = currentUser.id;
          console.log('[AUTH] dados carregados');
        }
      }
    } catch (err) {
      console.error('Error reloading user data:', err);
    } finally {
      isReloadingRef.current = false;
      setIsLoaded(true);
    }
  };

  // Check auth and load data strictly from database using a single Auth listener
  useEffect(() => {
    let mounted = true;

    if (typeof window !== 'undefined') {
      // Never get stuck on loading screen if Supabase isn't configured or is unreachable
      if (!supabaseService.isReady()) {
        setAuthLoading(false);
        setIsLoaded(true);
        return () => {
          mounted = false;
        };
      }

      const fallbackTimer = setTimeout(() => {
        if (mounted) {
          setAuthLoading(false);
          setIsLoaded(true);
        }
      }, 3000);

      const sub = supabaseService.onAuthStateChange((event, session) => {
        clearTimeout(fallbackTimer);
        if (!mounted) return;
        const newUser = session?.user || null;

        if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
          if (newUser) {
            setUser(newUser);
            if (lastLoadedUserIdRef.current !== newUser.id) {
              reloadUserDataFromDatabase(newUser);
            }
            setAuthLoading(false);
            setIsLoaded(true);
          } else if (event === 'INITIAL_SESSION' && !newUser) {
            setUser(null);
            setAuthLoading(false);
            setIsLoaded(true);
          }
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          setProducts([]);
          setTransactions([]);
          setDebts([]);
          setMyDebts([]);
          setActiveTab('dashboard');
          setIsAuthModalOpen(true);
          setAuthLoading(false);
          setIsLoaded(true);
          lastLoadedUserIdRef.current = null;
        }
      });

      return () => {
        mounted = false;
        clearTimeout(fallbackTimer);
        if (sub && typeof sub.unsubscribe === 'function') {
          sub.unsubscribe();
        }
      };
    }
  }, []);

  const handleToggleDarkMode = () => {
    const nextMode = !isDarkMode;
    setIsDarkMode(nextMode);
    if (typeof window !== 'undefined') {
      localStorage.setItem('business_dark_mode', String(nextMode));
    }
  };

  // Modal states
  const [isQuickSaleOpen, setIsQuickSaleOpen] = useState(false);
  const [quickSaleInitialProductId, setQuickSaleInitialProductId] = useState<string | undefined>(undefined);
  const [isRestockOpen, setIsRestockOpen] = useState(false);
  const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
  const [selectedRestockProduct, setSelectedRestockProduct] = useState<Product | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // User details from database (no simulated defaults)
  const registeredUserName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.email ||
    'Minha Conta';

  const avatarUrl =
    user?.user_metadata?.avatar_url ||
    user?.user_metadata?.picture ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(
      registeredUserName
    )}&background=2563eb&color=fff&bold=true`;

  // Products low in stock
  const lowStockProducts = products.filter((p) => p.quantity <= p.minQuantity);

  // Handlers for Inventory
  const handleAddProduct = async (newProd: Omit<Product, 'id'>) => {
    if (!ensureAuthenticated()) return;
    const productWithId: Product = {
      ...newProd,
      id: `prod-${Date.now()}`,
    };
    setProducts((prev) => [productWithId, ...prev]);
    await supabaseService.upsertProduct(productWithId);
  };

  const handleUpdateProduct = async (updatedProd: Product) => {
    if (!ensureAuthenticated()) return;
    setProducts((prev) =>
      prev.map((p) => (p.id === updatedProd.id ? updatedProd : p))
    );
    await supabaseService.upsertProduct(updatedProd);
  };

  const handleDeleteProduct = async (id: string) => {
    if (!ensureAuthenticated()) return;
    setProducts((prev) => prev.filter((p) => p.id !== id));
    await supabaseService.deleteProduct(id);
  };

  const handleAdjustStock = async (id: string, delta: number, isSale = false, customPaymentMethod?: string) => {
    if (!ensureAuthenticated()) return;
    const targetProduct = products.find((p) => p.id === id);
    if (!targetProduct) return;

    if (delta < 0 && Math.abs(delta) > targetProduct.quantity) {
      notify('Quantidade em estoque insuficiente!');
      return;
    }

    const updatedQty = Math.max(0, targetProduct.quantity + delta);
    const updatedProd = { ...targetProduct, quantity: updatedQty };

    setProducts((prev) =>
      prev.map((p) => (p.id === id ? updatedProd : p))
    );

    await supabaseService.upsertProduct(updatedProd);

    // If it's a sale (-delta), automatically record income in Cash Flow
    if (isSale && delta < 0) {
      const qtySold = Math.abs(delta);
      const saleAmount = targetProduct.salePrice * qtySold;
      const newTx: Transaction = {
        id: `tx-${Date.now()}`,
        date: new Date().toISOString(),
        type: 'income',
        category: targetProduct.category || 'Venda de Produtos',
        description: `Venda de ${qtySold}x ${targetProduct.name}`,
        amount: saleAmount,
        paymentMethod: customPaymentMethod || 'M-Pesa',
        productId: targetProduct.id,
        quantity: qtySold,
      };
      setTransactions((prev) => [newTx, ...prev]);
      await supabaseService.upsertTransaction(newTx);
    }
  };

  // Handlers for Cash Flow
  const handleAddTransaction = async (newTx: Omit<Transaction, 'id'>) => {
    if (!ensureAuthenticated()) return;
    const txWithId: Transaction = {
      ...newTx,
      id: `tx-${Date.now()}`,
    };
    setTransactions((prev) => [txWithId, ...prev]);
    await supabaseService.upsertTransaction(txWithId);
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!ensureAuthenticated()) return;
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    await supabaseService.deleteTransaction(id);
  };

  // Handlers for Debts
  const handleAddDebt = async (newDebt: Omit<Debt, 'id' | 'status'>) => {
    if (!ensureAuthenticated()) return;
    const debtWithId: Debt = {
      ...newDebt,
      id: `debt-${Date.now()}`,
      status: 'pending',
    };
    setDebts((prev) => [debtWithId, ...prev]);
    await supabaseService.upsertDebt(debtWithId);
  };

  const handlePayDebt = async (id: string) => {
    if (!ensureAuthenticated()) return;
    const debt = debts.find((d) => d.id === id);
    if (!debt || debt.status === 'paid') return;

    const updatedDebt: Debt = { ...debt, status: 'paid' };
    setDebts((prev) =>
      prev.map((d) => (d.id === id ? updatedDebt : d))
    );
    await supabaseService.upsertDebt(updatedDebt);

    // Record income transaction when debt is paid
    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      date: new Date().toISOString(),
      type: 'income',
      category: 'Recebimento de Dívida',
      description: `Pagamento de dívida: ${debt.clientName} (${debt.description})`,
      amount: debt.amount,
      paymentMethod: 'M-Pesa',
    };
    setTransactions((prev) => [newTx, ...prev]);
    await supabaseService.upsertTransaction(newTx);
  };

  const handleDeleteDebt = async (id: string) => {
    if (!ensureAuthenticated()) return;
    setDebts((prev) => prev.filter((d) => d.id !== id));
    await supabaseService.deleteDebt(id);
  };

  // Handlers for My Debts
  const handleAddMyDebt = async (newDebt: Omit<MyDebt, 'id' | 'status'>) => {
    if (!ensureAuthenticated()) return;
    const debtWithId: MyDebt = {
      ...newDebt,
      id: `mydebt-${Date.now()}`,
      status: 'pending',
    };
    setMyDebts((prev) => [debtWithId, ...prev]);
    await supabaseService.upsertMyDebt(debtWithId);
  };

  const handlePayMyDebt = async (id: string) => {
    if (!ensureAuthenticated()) return;
    const debt = myDebts.find((d) => d.id === id);
    if (!debt || debt.status === 'paid') return;

    const updatedDebt: MyDebt = { ...debt, status: 'paid' };
    setMyDebts((prev) =>
      prev.map((d) => (d.id === id ? updatedDebt : d))
    );
    await supabaseService.upsertMyDebt(updatedDebt);

    // Record expense transaction when my debt is paid
    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      date: new Date().toISOString(),
      type: 'expense',
      category: 'Pagamento de Dívida',
      description: `Pagamento de conta: ${debt.creditorName} (${debt.description})`,
      amount: debt.amount,
      paymentMethod: 'Transferência Bancária',
    };
    setTransactions((prev) => [newTx, ...prev]);
    await supabaseService.upsertTransaction(newTx);
  };

  const handleDeleteMyDebt = async (id: string) => {
    if (!ensureAuthenticated()) return;
    setMyDebts((prev) => prev.filter((d) => d.id !== id));
    await supabaseService.deleteMyDebt(id);
  };

  const handleResetData = () => {
    setProducts([]);
    setTransactions([]);
    setDebts([]);
    setMyDebts([]);
  };

  // Handler for Quick Sale Modal
  const handleConfirmQuickSale = async (
    productId: string,
    quantitySold: number,
    paymentMethod: string,
    customCategory?: string,
    customDate?: string
  ) => {
    if (!ensureAuthenticated()) return;
    const targetProduct = products.find((p) => p.id === productId);

    if (targetProduct) {
      // Deduct stock
      const updatedProduct = {
        ...targetProduct,
        quantity: Math.max(0, targetProduct.quantity - quantitySold)
      };
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? updatedProduct : p))
      );
      await supabaseService.upsertProduct(updatedProduct);
    }

    // Add Income Transaction
    const saleAmount = targetProduct ? targetProduct.salePrice * quantitySold : 0;
    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      date: customDate || new Date().toISOString(),
      type: 'income',
      category: customCategory || targetProduct?.category || 'Venda de Produtos',
      description: `Venda Rápida: ${quantitySold}x ${targetProduct ? targetProduct.name : productId}`,
      amount: saleAmount,
      paymentMethod,
      productId: targetProduct?.id,
      quantity: quantitySold,
    };
    setTransactions((prev) => [newTx, ...prev]);
    await supabaseService.upsertTransaction(newTx);
  };

  // Handler for Restock Modal
  const handleConfirmRestock = async (
    items: { productId: string; quantityToAdd: number }[],
    registerExpense: boolean
  ) => {
    if (!ensureAuthenticated()) return;
    let totalRestockCost = 0;
    const itemsDescriptionList: string[] = [];
    const productsToUpdate: Product[] = [];

    setProducts((prev) =>
      prev.map((p) => {
        const itemConfig = items.find((it) => it.productId === p.id);
        if (itemConfig && itemConfig.quantityToAdd > 0) {
          totalRestockCost += itemConfig.quantityToAdd * p.purchasePrice;
          itemsDescriptionList.push(`${itemConfig.quantityToAdd}x ${p.name}`);
          const updated = { ...p, quantity: p.quantity + itemConfig.quantityToAdd };
          productsToUpdate.push(updated);
          return updated;
        }
        return p;
      })
    );

    for (const prod of productsToUpdate) {
      await supabaseService.upsertProduct(prod);
    }

    if (registerExpense && totalRestockCost > 0) {
      const newExpenseTx: Transaction = {
        id: `tx-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        type: 'expense',
        category: 'Compra de Estoque',
        description: `Reposição de Estoque: ${itemsDescriptionList.join(', ')}`,
        amount: totalRestockCost,
        paymentMethod: 'Transferência Bancária',
      };
      setTransactions((prev) => [newExpenseTx, ...prev]);
      await supabaseService.upsertTransaction(newExpenseTx);
    }
  };

  const handleOpenRestockSingle = (p: Product) => {
    setSelectedRestockProduct(p);
    setIsRestockOpen(true);
  };

  const handleOpenRestockBatch = () => {
    setSelectedRestockProduct(null);
    setIsRestockOpen(true);
  };

  // Handler for actions triggered by AI commands in Chat using Action Engine
  const handleExecuteAIAction = async (rawAction: any): Promise<{ success: boolean; message: string; actionType: string }> => {
    if (!rawAction) return { success: false, actionType: 'DESCONHECIDO', message: 'Nenhuma ação foi especificada.' };

    const result = await executeAction(rawAction, {
      user,
      products,
      setProducts,
      transactions,
      setTransactions,
      debts,
      setDebts,
      myDebts,
      setMyDebts,
      setActiveTab,
      setHighlightedItemId,
    });

    if (!result.success && result.error?.includes('Usuário não autenticado')) {
      setIsAuthModalOpen(true);
    }

    return {
      success: result.success,
      actionType: result.actionType || 'DESCONHECIDO',
      message: result.message || result.error || 'Operação finalizada.',
    };
  };

  if (authLoading) {
    return (
      <div className="min-h-[100dvh] bg-gray-50 dark:bg-gray-950 flex flex-col items-center justify-center gap-4">
        <img src="/logo.png" alt="Logo" className="w-16 h-16 rounded-2xl object-cover shadow-lg animate-pulse shrink-0" />
        <div className="text-xl font-black tracking-[-0.02em] text-gray-900 dark:text-white">Gestão Inteligente</div>
        <div className="text-sm font-medium text-gray-500 animate-pulse">Carregando...</div>
      </div>
    );
  }

  return (
    <div className={`w-full flex flex-col transition-colors duration-200 ${
      activeTab === 'chat' ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden'
    } ${
      isDarkMode ? 'dark bg-zinc-950 text-gray-100' : 'bg-gray-50 text-gray-900'
    }`}>
      <main className={`flex-1 p-2 pb-[calc(8px+env(safe-area-inset-bottom))] w-full flex flex-col lg:flex-row gap-2.5 ${
        activeTab === 'chat' ? 'h-full overflow-hidden' : 'lg:h-[100dvh] lg:overflow-hidden'
      }`}>
      <FeedbackHost />

      {/* Sidebar Navigation */}
      <SidebarNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        lowStockCount={lowStockProducts.length}
        onOpenQuickSale={() => setIsQuickSaleOpen(true)}
        onOpenAddProduct={() => setIsAddProductModalOpen(true)}
        onOpenFeedback={() => setIsFeedbackModalOpen(true)}
        onOpenMenuDrawer={() => setIsMenuDrawerOpen(true)}
        user={user}
        onOpenAuth={(mode) => handleOpenAuth(mode)}
      />

      {/* Auth Modal if open */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 modal-backdrop-enter">
          <div className="relative w-full max-w-md modal-surface-enter">
            <button
              onClick={() => setIsAuthModalOpen(false)}
              className="absolute top-3 right-3 z-10 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white font-bold text-lg bg-gray-100 dark:bg-zinc-700 hover:bg-gray-200 dark:hover:bg-zinc-600 w-8 h-8 rounded-full flex items-center justify-center transition-colors pressable"
              aria-label="Fechar"
            >
              ✕
            </button>
            <AuthView
              initialMode={authInitialMode}
              onLoginSuccess={async () => {
                const currentUser = await supabaseService.getCurrentUser();
                setUser(currentUser);
                setIsAuthModalOpen(false);
              }}
            />
          </div>
        </div>
      )}

      {/* Slide-out Menu Drawer (Hidden on chat) */}
      {activeTab !== 'chat' && (
        <MenuDrawer
          isOpen={isMenuDrawerOpen}
          onClose={() => setIsMenuDrawerOpen(false)}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          lowStockCount={lowStockProducts.length}
          onOpenQuickSale={() => setIsQuickSaleOpen(true)}
          isDarkMode={isDarkMode}
          onToggleDarkMode={handleToggleDarkMode}
          onOpenUpgrade={() => setIsUpgradeModalOpen(true)}
          onOpenFeedback={() => setIsFeedbackModalOpen(true)}
          onOpenOnboarding={() => setShowOnboarding(true)}
          user={user}
          onLogout={handleSignOut}
        />
      )}

      {showOnboarding && (
        <OnboardingScreen
          isDarkMode={isDarkMode}
          initialStoreName={initialStorePrefs.storeName}
          initialCurrency={initialStorePrefs.currency}
          initialTaxRate={initialStorePrefs.taxRate}
          isAuthenticated={Boolean(user)}
          onComplete={handleCompleteOnboarding}
          onSkip={handleSkipOnboarding}
        />
      )}

      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col gap-2.5 min-w-0 ${activeTab === 'chat' ? 'h-full overflow-hidden' : 'lg:h-full lg:overflow-y-auto overscroll-contain'}`}>

        {/* Banner de Instalação PWA no topo (pode fechar com X) */}
        <PwaInstallBanner isDarkMode={isDarkMode} />

        {/* Banner de Aviso para Usuário Não Autenticado */}
        {!user && activeTab !== 'chat' && (
          <div className="bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 p-2 rounded-lg text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 shadow-xs">
            <div className="flex items-center gap-2.5 text-blue-900 dark:text-blue-200 font-semibold">
              <span className="text-base">🔐</span>
              <span>
                Modo de Consulta: Para cadastrar e sincronizar produtos, vendas e despesas diretamente no banco de dados, faça login ou crie sua conta.
              </span>
            </div>
            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1.5 rounded-lg text-xs whitespace-nowrap transition-colors shrink-0"
            >
              Entrar / Cadastrar
            </button>
          </div>
        )}

        {/* Restock Notification Banner (Dashboard only) */}
        {activeTab === 'dashboard' && (
          <RestockAlertsBanner
            lowStockProducts={lowStockProducts}
            onOpenRestockModal={handleOpenRestockBatch}
            onSelectProductToRestock={handleOpenRestockSingle}
          />
        )}

        {/* Tab Content Views */}
        <div className={`flex flex-col gap-2.5 ${activeTab === 'chat' ? 'flex-1 h-full min-h-0' : ''}`}>
          {activeTab === 'dashboard' && (
            <DashboardView
              products={products}
              transactions={transactions}
              setActiveTab={setActiveTab}
              onOpenAddProduct={() => setActiveTab('inventory')}
              onOpenAddTransaction={() => setActiveTab('cashflow')}
              onOpenProductDetail={(prod) => {
                setDetailProduct(prod);
                setIsDetailModalOpen(true);
              }}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryView
              products={products}
              transactions={transactions}
              onAddProduct={handleAddProduct}
              onUpdateProduct={handleUpdateProduct}
              onDeleteProduct={handleDeleteProduct}
              onAdjustStock={handleAdjustStock}
              onBackToDashboard={() => setActiveTab('dashboard')}
              highlightedItemId={highlightedItemId}
              onOpenProductDetail={(prod) => {
                setDetailProduct(prod);
                setIsDetailModalOpen(true);
              }}
              onOpenQuickSale={(prod) => {
                setQuickSaleInitialProductId(prod.id);
                setIsQuickSaleOpen(true);
              }}
            />
          )}

          {activeTab === 'cashflow' && (
            <CashFlowView
              transactions={transactions}
              products={products}
              onAddTransaction={handleAddTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onAdjustStock={handleAdjustStock}
              onBackToDashboard={() => setActiveTab('dashboard')}
              setActiveTab={setActiveTab}
              highlightedItemId={highlightedItemId}
            />
          )}

          {activeTab === 'expenses' && (
            <ExpensesView
              transactions={transactions}
              onAddTransaction={handleAddTransaction}
              onDeleteTransaction={handleDeleteTransaction}
              onBackToDashboard={() => setActiveTab('dashboard')}
              highlightedItemId={highlightedItemId}
            />
          )}

          {activeTab === 'debts' && (
            <DebtsView
              debts={debts}
              onAddDebt={handleAddDebt}
              onPayDebt={handlePayDebt}
              onDeleteDebt={handleDeleteDebt}
              onBackToDashboard={() => setActiveTab('dashboard')}
              setActiveTab={setActiveTab}
              highlightedItemId={highlightedItemId}
            />
          )}

          {activeTab === 'mydebts' && (
            <MyDebtsView
              myDebts={myDebts}
              onAddMyDebt={handleAddMyDebt}
              onPayMyDebt={handlePayMyDebt}
              onDeleteMyDebt={handleDeleteMyDebt}
              onBackToDashboard={() => setActiveTab('dashboard')}
              setActiveTab={setActiveTab}
              highlightedItemId={highlightedItemId}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              onBackToDashboard={() => setActiveTab('dashboard')}
              setActiveTab={setActiveTab}
              onResetData={handleResetData}
              onRestoreData={(restoredData) => {
                if (restoredData.products) setProducts(restoredData.products);
                if (restoredData.transactions) setTransactions(restoredData.transactions);
                if (restoredData.debts) setDebts(restoredData.debts);
                if (restoredData.myDebts) setMyDebts(restoredData.myDebts);
              }}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView
              products={products}
              transactions={transactions}
              onBackToDashboard={() => setActiveTab('dashboard')}
            />
          )}

          {activeTab === 'chat' && (
            <ChatView
              products={products}
              transactions={transactions}
              debts={debts}
              myDebts={myDebts}
              isDarkMode={isDarkMode}
              onBackToDashboard={() => setActiveTab('dashboard')}
              onExecuteAIAction={handleExecuteAIAction}
              user={user}
              onOpenAuth={(mode) => handleOpenAuth(mode)}
              onOpenProductDetail={(prod) => {
                setDetailProduct(prod);
                setIsDetailModalOpen(true);
              }}
              onNavigateToTab={(tab, highlightedId) => {
                setActiveTab(tab);
                if (highlightedId) setHighlightedItemId(highlightedId);
              }}
            />
          )}
        </div>
      </div>

      {/* Quick Sale Modal */}
      <QuickSaleModal
        products={products}
        isOpen={isQuickSaleOpen}
        onClose={() => {
          setIsQuickSaleOpen(false);
          setQuickSaleInitialProductId(undefined);
        }}
        onConfirmSale={handleConfirmQuickSale}
        initialProductId={quickSaleInitialProductId}
      />

      {/* Global Product Detail Modal (for Dashboard and other views) */}
      {activeTab !== 'inventory' && (
        <ProductDetailModal
          product={detailProduct ? products.find((p) => p.id === detailProduct.id) || detailProduct : null}
          isOpen={isDetailModalOpen}
          onClose={() => {
            setIsDetailModalOpen(false);
            setDetailProduct(null);
          }}
          onEdit={() => {
            setIsDetailModalOpen(false);
            setActiveTab('inventory');
          }}
          onDelete={(id) => {
            handleDeleteProduct(id);
            setIsDetailModalOpen(false);
            setDetailProduct(null);
          }}
          onAdjustStock={handleAdjustStock}
          transactions={transactions}
          onOpenQuickSale={(prod) => {
            setIsDetailModalOpen(false);
            setQuickSaleInitialProductId(prod.id);
            setIsQuickSaleOpen(true);
          }}
        />
      )}

      {/* Batch Restock Modal */}
      <RestockModal
        products={products}
        isOpen={isRestockOpen}
        onClose={() => {
          setIsRestockOpen(false);
          setSelectedRestockProduct(null);
        }}
        onConfirmRestock={handleConfirmRestock}
        initialSelectedProduct={selectedRestockProduct}
      />

      {/* Register Product Modal */}
      <AddProductModal
        isOpen={isAddProductModalOpen}
        onClose={() => setIsAddProductModalOpen(false)}
        onAddProduct={handleAddProduct}
        categories={Array.from(new Set(products.map((p) => p.category))).filter(Boolean)}
      />

      {/* Feedback Modal */}
      <FeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
        user={user}
      />

      <UpgradeModal
        isOpen={isUpgradeModalOpen}
        onClose={() => setIsUpgradeModalOpen(false)}
        isDarkMode={isDarkMode}
      />

      {/* Global Auth Modal */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 modal-backdrop-enter">
          <div className="relative w-full max-w-md modal-surface-enter">
            <button
              onClick={() => setIsAuthModalOpen(false)}
              className="absolute top-3 right-3 z-10 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-white font-bold text-lg bg-gray-100 dark:bg-zinc-700 hover:bg-gray-200 dark:hover:bg-zinc-600 w-8 h-8 rounded-full flex items-center justify-center transition-colors pressable"
              aria-label="Fechar"
            >
              ✕
            </button>
            <AuthView
              initialMode={authInitialMode}
              onLoginSuccess={handleLoginSuccess}
            />
          </div>
        </div>
      )}
      </main>
    </div>
  );
}
