export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  minQuantity: number;
  purchasePrice: number;
  salePrice: number;
  unit: string;
  description?: string;
  paymentMethod?: string;
}

export interface Transaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: 'income' | 'expense';
  category: string;
  description: string;
  amount: number;
  paymentMethod: string;
  productId?: string;
  quantity?: number;
}

export interface Debt {
  id: string;
  clientName: string;
  phone?: string;
  amount: number;
  description: string;
  date: string;
  status: 'pending' | 'paid';
  dueDate?: string;
}

export interface MyDebt {
  id: string;
  creditorName: string;
  phone?: string;
  amount: number;
  description: string;
  date: string;
  status: 'pending' | 'paid';
  dueDate?: string;
}

export type ViewTab = 'dashboard' | 'inventory' | 'cashflow' | 'expenses' | 'reports' | 'debts' | 'mydebts' | 'settings' | 'quicksale' | 'chat';
