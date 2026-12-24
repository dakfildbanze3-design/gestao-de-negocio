import { supabaseService } from './supabaseService';
import { Product, Transaction, Debt, MyDebt, ViewTab } from '@/types/business';

export interface ActionCommand {
  action?: string;
  tipo?: string;
  type?: string;
  data?: {
    product_id?: string;
    product_name?: string;
    produto?: string;
    name?: string;
    quantity?: number;
    quantidade?: number;
    quantityToAdd?: number;
    price?: number;
    unit_price?: number;
    valor?: number;
    amount?: number;
    salePrice?: number;
    purchasePrice?: number;
    customer?: string;
    cliente?: string;
    clientName?: string;
    supplier?: string;
    fornecedor?: string;
    creditorName?: string;
    category?: string;
    categoria?: string;
    description?: string;
    descricao?: string;
    payment_method?: string;
    paymentMethod?: string;
    formaPagamento?: string;
    date?: string;
    data?: string;
    unit?: string;
    phone?: string;
    id?: string;
    [key: string]: any;
  };
  // Allow flat params for direct AI compatibility
  [key: string]: any;
}

export interface ActionResult {
  success: boolean;
  message?: string;
  error?: string;
  actionType?: string;
  data?: any;
}

export interface ExecutionContext {
  user?: any;
  products: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  transactions: Transaction[];
  setTransactions: React.Dispatch<React.SetStateAction<Transaction[]>>;
  debts: Debt[];
  setDebts: React.Dispatch<React.SetStateAction<Debt[]>>;
  myDebts: MyDebt[];
  setMyDebts: React.Dispatch<React.SetStateAction<MyDebt[]>>;
  setActiveTab?: (tab: ViewTab | string | any) => void;
  setHighlightedItemId?: (id: string | null) => void;
}

/**
 * Sanitizes and inspects input to prevent dangerous commands or SQL injection attempts
 */
function isDangerousInput(value: any): boolean {
  if (!value) return false;
  const str = String(value).toLowerCase();
  const dangerousPatterns = [
    'drop table',
    'delete from',
    'insert into',
    'select * from',
    'update ',
    '<script>',
    'javascript:',
    'union select',
    'exec(',
    'eval(',
  ];
  return dangerousPatterns.some((pattern) => str.includes(pattern));
}

/**
 * Normalizes action data from either flat command or nested command.data
 */
function normalizeData(command: ActionCommand) {
  const d = command.data || {};
  return {
    productId: command.product_id || d.product_id || command.productId || d.productId,
    productName: command.product_name || d.product_name || command.produto || d.produto || command.name || d.name || command.productName || d.productName,
    newName: command.new_name || d.new_name || command.newName || d.newName || command.novo_nome || d.novo_nome,
    color: command.color || d.color || command.cor || d.cor,
    quantity: command.quantity !== undefined ? command.quantity : (d.quantity !== undefined ? d.quantity : (command.quantidade !== undefined ? command.quantidade : d.quantidade)),
    quantityToAdd: command.quantityToAdd !== undefined ? command.quantityToAdd : d.quantityToAdd,
    unitPrice: command.unit_price !== undefined ? command.unit_price : (d.unit_price !== undefined ? d.unit_price : (command.unitPrice !== undefined ? command.unitPrice : (d.unitPrice !== undefined ? d.unitPrice : (command.price !== undefined ? command.price : (d.price !== undefined ? d.price : (command.valor !== undefined ? command.valor : d.valor)))))),
    price: command.price !== undefined ? command.price : (d.price !== undefined ? d.price : (command.unit_price !== undefined ? command.unit_price : (d.unit_price !== undefined ? d.unit_price : (command.valor !== undefined ? command.valor : (d.valor !== undefined ? d.valor : (command.amount !== undefined ? command.amount : d.amount)))))),
    total: command.total !== undefined ? command.total : (d.total !== undefined ? d.total : (command.amount !== undefined ? command.amount : d.amount)),
    amount: command.amount !== undefined ? command.amount : (d.amount !== undefined ? d.amount : (command.valor !== undefined ? command.valor : (d.valor !== undefined ? d.valor : (command.price !== undefined ? command.price : d.price)))),
    salePrice: command.salePrice !== undefined ? command.salePrice : (d.salePrice !== undefined ? d.salePrice : (command.sale_price !== undefined ? command.sale_price : (d.sale_price !== undefined ? d.sale_price : (command.preco_venda !== undefined ? command.preco_venda : d.preco_venda)))),
    purchasePrice: command.purchasePrice !== undefined ? command.purchasePrice : (d.purchasePrice !== undefined ? d.purchasePrice : (command.purchase_price !== undefined ? command.purchase_price : (d.purchase_price !== undefined ? d.purchase_price : (command.preco_custo !== undefined ? command.preco_custo : (d.preco_custo !== undefined ? d.preco_custo : (command.preco_compra !== undefined ? command.preco_compra : d.preco_compra)))))),
    minQuantity: command.minQuantity !== undefined ? command.minQuantity : (d.minQuantity !== undefined ? d.minQuantity : (command.min_quantity !== undefined ? command.min_quantity : (d.min_quantity !== undefined ? d.min_quantity : (command.estoque_minimo !== undefined ? command.estoque_minimo : d.estoque_minimo)))),
    customer: command.customer || d.customer || command.cliente || d.cliente || command.clientName || d.clientName,
    supplier: command.supplier || d.supplier || command.fornecedor || d.fornecedor || command.creditorName || d.creditorName,
    category: command.category || d.category || command.categoria || d.categoria,
    description: command.description || d.description || command.descricao || d.descricao,
    paymentMethod: command.payment_method || d.payment_method || command.paymentMethod || d.paymentMethod || command.formaPagamento || d.formaPagamento,
    date: command.date || d.date || command.data || d.data,
    unit: command.unit || d.unit || 'un',
    phone: command.phone || d.phone,
    id: command.id || d.id,
  };
}

/**
 * Finds matching products in stock based on product_name and color
 */
function findMatchingProducts(products: Product[], productName: string, color?: string): Product[] {
  if (!products || products.length === 0) return [];

  const cleanStr = (s: string) =>
    s
      .toLowerCase()
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

  const normSearchName = cleanStr(productName);
  const stem = normSearchName.replace(/(es|s)$/, '');

  const normColor = color ? cleanStr(color) : '';
  const colorStem = normColor ? normColor.replace(/(a|o|as|os)$/, '') : '';

  return products.filter((p) => {
    const pName = cleanStr(p.name);
    const pCat = cleanStr(p.category || '');

    const nameMatch =
      pName.includes(normSearchName) ||
      normSearchName.includes(pName) ||
      (stem.length >= 3 && pName.includes(stem)) ||
      (pName.length >= 3 && stem.includes(pName));

    if (!nameMatch) return false;

    if (colorStem) {
      const colorMatch =
        pName.includes(normColor) ||
        pName.includes(colorStem) ||
        pCat.includes(normColor) ||
        pCat.includes(colorStem);

      return colorMatch;
    }

    return true;
  });
}

/**
 * Action Engine Executor: Interprets structured JSON commands, validates authentication
 * and required fields, and executes safe database and state changes.
 */
export async function executeAction(
  command: ActionCommand,
  ctx: ExecutionContext
): Promise<ActionResult> {
  const actionType = (command.action || command.tipo || command.type || '').toUpperCase().trim();

  // 1. SECURITY & AUTHENTICATION VALIDATION
  if (!ctx.user && supabaseService.isReady()) {
    return {
      success: false,
      actionType,
      error: 'Usuário não autenticado. Por favor, faça login para registrar ações no banco de dados.',
    };
  }

  // 2. DANGEROUS COMMAND / INPUT SANITIZATION
  if (isDangerousInput(JSON.stringify(command))) {
    return {
      success: false,
      actionType,
      error: 'Comando recusado por conter caracteres ou instruções inválidas.',
    };
  }

  const payload = normalizeData(command);

  switch (actionType) {
    // ==========================================
    // ACTION 1: REGISTER_SALE
    // ==========================================
    case 'REGISTER_SALE': {
      const productName = payload.productName;
      const color = payload.color;
      const qty = payload.quantity !== undefined && payload.quantity !== null ? Number(payload.quantity) : 1;
      const unitPrice = payload.unitPrice !== undefined && payload.unitPrice !== null ? Number(payload.unitPrice) : (payload.price !== undefined && payload.price !== null ? Number(payload.price) : undefined);

      if (!productName || !productName.trim()) {
        return { success: false, actionType, error: 'Nome do produto não informado para registrar a venda.' };
      }

      if (isNaN(qty) || qty <= 0) {
        return { success: false, actionType, error: 'Quantidade vendida deve ser maior que zero.' };
      }

      // Search matching products in Supabase / Local Context
      const matchingProducts = findMatchingProducts(ctx.products, productName, color);

      const userDisplayName = ctx.user?.user_metadata?.full_name || ctx.user?.email?.split('@')[0] || '';
      const nameGreeting = (userDisplayName && userDisplayName !== 'Minha Conta') ? `${userDisplayName}, ` : '';

      if (matchingProducts.length === 0) {
        const colorDesc = color ? ` da cor '${color}'` : '';
        return {
          success: false,
          actionType,
          error: `${nameGreeting}o produto '${productName}'${colorDesc} que pretende registar não se encontra disponível no seu estoque. O senhor ou a senhora poderia dizer-me quantas peças possui na sua loja para que eu possa registar primeiro no estoque e depois concluir a venda, evitando assim qualquer confusão na gestão da sua loja?`,
        };
      }

      if (matchingProducts.length > 1) {
        const colorDesc = color ? ` (${color})` : '';
        return {
          success: false,
          actionType,
          error: `${nameGreeting}foram encontrados múltiplos produtos compatíveis com '${productName}'${colorDesc}. Por favor, especifique exatamente qual produto deseja registar.`,
        };
      }

      const targetProduct = matchingProducts[0];

      // Check stock availability
      if (targetProduct.quantity < qty) {
        return {
          success: false,
          actionType,
          error: `${nameGreeting}o estoque atual do produto '${targetProduct.name}' é de apenas ${targetProduct.quantity} unidade(s), o que é insuficiente para registar esta venda de ${qty} unidade(s). O senhor ou a senhora poderia dizer-me quantas peças possui atualmente na sua loja para podermos atualizar o estoque e registar a venda sem confusões?`,
        };
      }

      const price = unitPrice !== undefined && !isNaN(unitPrice) ? unitPrice : targetProduct.salePrice;
      const totalAmount = payload.total !== undefined && !isNaN(Number(payload.total)) ? Number(payload.total) : qty * price;
      const txDate = payload.date || new Date().toISOString();
      const txCategory = payload.category || targetProduct.category || 'Venda de Produtos';
      const newTxId = `tx-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`;

      // 1. Update Stock
      const updatedProduct: Product = {
        ...targetProduct,
        quantity: targetProduct.quantity - qty,
      };

      ctx.setProducts((prev) => prev.map((p) => (p.id === targetProduct.id ? updatedProduct : p)));
      if (supabaseService.isReady()) {
        const savedProd = await supabaseService.upsertProduct(updatedProduct);
        if (!savedProd) {
          return { success: false, actionType, error: 'Erro ao atualizar o estoque no banco de dados Supabase.' };
        }
      }

      // 2. Register Cash Movement (Sale Transaction)
      const newTx: Transaction = {
        id: newTxId,
        date: txDate,
        type: 'income',
        category: txCategory,
        description: payload.description || `Venda: ${qty}x ${targetProduct.name}${color ? ` (${color})` : ''}${payload.customer ? ` (Cliente: ${payload.customer})` : ''}`,
        amount: totalAmount,
        paymentMethod: payload.paymentMethod || 'M-Pesa',
        productId: targetProduct.id,
        quantity: qty,
      };

      ctx.setTransactions((prev) => [newTx, ...prev]);
      if (supabaseService.isReady()) {
        const savedTx = await supabaseService.upsertTransaction(newTx);
        if (!savedTx) {
          return { success: false, actionType, error: 'Erro ao registrar a transação financeira no banco de dados Supabase.' };
        }
      }

      if (ctx.setActiveTab) ctx.setActiveTab('cashflow');
      if (ctx.setHighlightedItemId) ctx.setHighlightedItemId(newTxId);

      const colorLabel = color ? ` (${color})` : '';
      const unitCost = targetProduct.purchasePrice || 0;
      const profitPerUnit = price - unitCost;
      const totalProfit = profitPerUnit * qty;
      const clientLabel = payload.customer ? `\n• **Cliente**: ${payload.customer}` : '';

      const detailedMsg = `• **Venda Registrada com Sucesso!**\n• **Produto**: ${targetProduct.name}${colorLabel}\n• **Quantidade Vendida**: ${qty} ${targetProduct.unit || 'un'}\n• **Preço Unitário de Venda**: ${price} MT\n• **Preço de Custo Unitário**: ${unitCost} MT\n• **Valor Total da Venda**: ${totalAmount} MT\n• **Lucro Estimado**: ${totalProfit >= 0 ? `+${totalProfit}` : totalProfit} MT\n• **Estoque Restante**: ${updatedProduct.quantity} ${targetProduct.unit || 'un'}\n• **Forma de Pagamento**: ${newTx.paymentMethod}\n• **Categoria**: ${txCategory}${clientLabel}\n• **Data/Hora**: ${new Date(txDate).toLocaleString('pt-MZ')}\n\n[👉 Ver produto no Estoque](product:${targetProduct.id})`;

      return {
        success: true,
        actionType,
        message: detailedMsg,
        data: {
          productName: targetProduct.name,
          color,
          quantity: qty,
          unitPrice: price,
          total: totalAmount,
        },
      };
    }

    // ==========================================
    // ACTION 2: REGISTER_PRODUCT
    // ==========================================
    case 'REGISTER_PRODUCT': {
      const name = payload.productName;
      if (!name || !name.trim()) {
        return { success: false, actionType, error: 'Nome do produto não informado para realizar o cadastro.' };
      }

      const salePrice = payload.salePrice !== undefined ? Number(payload.salePrice) : (payload.price !== undefined ? Number(payload.price) : 0);
      const purchasePrice = payload.purchasePrice !== undefined ? Number(payload.purchasePrice) : (payload.unitPrice !== undefined ? Number(payload.unitPrice) : 0);
      const initialQty = payload.quantity !== undefined ? Number(payload.quantity) : (payload.quantityToAdd !== undefined ? Number(payload.quantityToAdd) : 1);
      const category = payload.category && payload.category.trim() ? payload.category.trim() : 'Geral';
      const unit = payload.unit && payload.unit.trim() ? payload.unit.trim() : 'un';
      const minQuantity = payload.minQuantity !== undefined ? Number(payload.minQuantity) : 5;
      const paymentMethod = payload.paymentMethod || 'Numerário';
      
      // Professional concise description
      const description = payload.description && payload.description.trim() 
        ? payload.description.trim() 
        : `${name.trim()} - Categoria ${category}, unidade ${unit}. Produto cadastrado no catálogo.`;

      if (salePrice < 0 || purchasePrice < 0 || initialQty < 0) {
        return { success: false, actionType, error: 'Valores e quantidades não podem ser negativos.' };
      }

      const newProdId = `prod-${Date.now()}`;
      const newProduct: Product = {
        id: newProdId,
        sku: `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
        name: name.trim(),
        category,
        quantity: initialQty,
        minQuantity,
        purchasePrice,
        salePrice,
        unit,
        description,
        paymentMethod,
      };

      ctx.setProducts((prev) => [newProduct, ...prev]);
      if (supabaseService.isReady()) {
        await supabaseService.upsertProduct(newProduct);
      }

      // If initial stock was purchased (cost > 0), record the acquisition expense into transactions
      if (purchasePrice > 0 && initialQty > 0) {
        const totalPurchaseAmount = purchasePrice * initialQty;
        const newExpenseTx: Transaction = {
          id: `tx-buy-${Date.now()}`,
          date: new Date().toISOString().split('T')[0],
          type: 'expense',
          category: 'Compra de Estoque',
          description: `Compra inicial de estoque: ${initialQty}x ${newProduct.name}`,
          amount: totalPurchaseAmount,
          paymentMethod,
          productId: newProdId,
          quantity: initialQty,
        };
        ctx.setTransactions((prev) => [newExpenseTx, ...prev]);
        if (supabaseService.isReady()) {
          await supabaseService.upsertTransaction(newExpenseTx);
        }
      }

      if (ctx.setHighlightedItemId) ctx.setHighlightedItemId(newProdId);

      const profitUnit = salePrice - purchasePrice;
      const profitMarginPercent = salePrice > 0 ? Math.round((profitUnit / salePrice) * 100) : 0;
      const totalStockValue = salePrice * initialQty;

      const msg = `• **Produto Cadastrado com Sucesso!**\n• **Nome**: ${newProduct.name}\n• **Código SKU**: ${newProduct.sku}\n• **Quantidade**: ${newProduct.quantity} ${newProduct.unit}\n• **Estoque Mínimo (Alerta)**: ${newProduct.minQuantity} ${newProduct.unit}\n• **Preço de Custo**: ${newProduct.purchasePrice} MT\n• **Preço de Venda**: ${newProduct.salePrice} MT\n• **Lucro Estimado por Unidade**: ${profitUnit >= 0 ? `+${profitUnit}` : profitUnit} MT (${profitMarginPercent}% de margem)\n• **Valor Total em Estoque**: ${totalStockValue} MT\n• **Categoria**: ${newProduct.category}\n• **Via de Pagamento / Aquisição**: ${paymentMethod}\n• **Descrição**: ${description}\n\n[👉 Ver produto no Estoque](product:${newProduct.id})`;

      return {
        success: true,
        actionType,
        message: msg,
        data: newProduct,
      };
    }

    // ==========================================
    // ACTION 2.5: UPDATE_PRODUCT / CORRECT_PRODUCT
    // ==========================================
    case 'UPDATE_PRODUCT':
    case 'CORRECT_PRODUCT':
    case 'EDIT_PRODUCT': {
      const searchName = payload.productName;
      if (!searchName || !searchName.trim()) {
        return { success: false, actionType, error: 'Nome do produto não informado para realizar a correção ou atualização.' };
      }

      let targetProduct = ctx.products.find(
        (p) => p.id === payload.productId || p.sku.toLowerCase() === searchName.toLowerCase().trim()
      );

      if (!targetProduct) {
        const matches = findMatchingProducts(ctx.products, searchName, payload.color);
        if (matches.length === 1) {
          targetProduct = matches[0];
        } else if (matches.length > 1) {
          return {
            success: false,
            actionType,
            error: `Foram encontrados múltiplos produtos correspondentes a '${searchName}'. Por favor, seja mais específico.`,
          };
        } else {
          targetProduct = ctx.products.find(
            (p) =>
              p.name.toLowerCase().includes(searchName.toLowerCase().trim()) ||
              searchName.toLowerCase().trim().includes(p.name.toLowerCase())
          );
        }
      }

      if (!targetProduct) {
        return { success: false, actionType, error: `Produto '${searchName}' não foi encontrado para atualização/correção.` };
      }

      const updatedName = payload.newName && payload.newName.trim() ? payload.newName.trim() : (payload.productName && payload.productName.trim() !== targetProduct.name && !payload.salePrice && !payload.purchasePrice && !payload.quantity ? payload.productName.trim() : targetProduct.name);
      const updatedSalePrice = payload.salePrice !== undefined && !isNaN(Number(payload.salePrice)) ? Number(payload.salePrice) : (payload.price !== undefined && !isNaN(Number(payload.price)) ? Number(payload.price) : targetProduct.salePrice);
      const updatedPurchasePrice = payload.purchasePrice !== undefined && !isNaN(Number(payload.purchasePrice)) ? Number(payload.purchasePrice) : (payload.unitPrice !== undefined && !isNaN(Number(payload.unitPrice)) ? Number(payload.unitPrice) : targetProduct.purchasePrice);
      const updatedQty = payload.quantity !== undefined && !isNaN(Number(payload.quantity)) ? Number(payload.quantity) : targetProduct.quantity;
      const updatedMinQty = payload.minQuantity !== undefined && !isNaN(Number(payload.minQuantity)) ? Number(payload.minQuantity) : targetProduct.minQuantity;
      const updatedCategory = payload.category && payload.category.trim() ? payload.category.trim() : targetProduct.category;
      const updatedUnit = payload.unit && payload.unit.trim() ? payload.unit.trim() : targetProduct.unit;
      const updatedDesc = payload.description && payload.description.trim() ? payload.description.trim() : targetProduct.description;
      const updatedPaymentMethod = payload.paymentMethod || targetProduct.paymentMethod || 'Numerário';

      const updatedProduct: Product = {
        ...targetProduct,
        name: updatedName,
        salePrice: updatedSalePrice,
        purchasePrice: updatedPurchasePrice,
        quantity: updatedQty,
        minQuantity: updatedMinQty,
        category: updatedCategory,
        unit: updatedUnit,
        description: updatedDesc,
        paymentMethod: updatedPaymentMethod,
      };

      ctx.setProducts((prev) => prev.map((p) => (p.id === targetProduct.id ? updatedProduct : p)));
      if (supabaseService.isReady()) {
        const saved = await supabaseService.upsertProduct(updatedProduct);
        if (!saved && ctx.user) {
          console.warn('[SUPABASE] Erro ao persistir correção de produto no Supabase.');
        }
      }

      if (ctx.setHighlightedItemId) ctx.setHighlightedItemId(updatedProduct.id);

      const profitUnit = updatedSalePrice - updatedPurchasePrice;
      const profitMarginPercent = updatedSalePrice > 0 ? Math.round((profitUnit / updatedSalePrice) * 100) : 0;
      const totalStockValue = updatedSalePrice * updatedQty;

      const msg = `• **Produto Corrigido e Atualizado com Sucesso no Banco de Dados!**\n• **Nome**: ${updatedProduct.name}\n• **Código SKU**: ${updatedProduct.sku}\n• **Quantidade em Estoque**: ${updatedProduct.quantity} ${updatedProduct.unit}\n• **Estoque Mínimo (Alerta)**: ${updatedProduct.minQuantity} ${updatedProduct.unit}\n• **Preço de Custo**: ${updatedProduct.purchasePrice} MT\n• **Preço de Venda**: ${updatedProduct.salePrice} MT\n• **Lucro Calculado por Unidade**: ${profitUnit >= 0 ? `+${profitUnit}` : profitUnit} MT (${profitMarginPercent}% de margem)\n• **Valor Total em Estoque**: ${totalStockValue} MT\n• **Categoria**: ${updatedProduct.category}\n• **Via de Pagamento**: ${updatedPaymentMethod}\n• **Descrição**: ${updatedDesc || 'Sem descrição'}\n\n[👉 Ver produto no Estoque](product:${updatedProduct.id})`;

      return {
        success: true,
        actionType,
        message: msg,
        data: updatedProduct,
      };
    }

    // ==========================================
    // ACTION 3: REGISTER_EXPENSE
    // ==========================================
    case 'REGISTER_EXPENSE': {
      const amount = payload.amount !== undefined ? Number(payload.amount) : (payload.price !== undefined ? Number(payload.price) : undefined);

      if (amount === undefined || isNaN(amount) || amount <= 0) {
        return { success: false, actionType, error: 'Valor da despesa não informado' };
      }

      const newTxId = `tx-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`;
      const newTx: Transaction = {
        id: newTxId,
        date: payload.date || new Date().toISOString(),
        type: 'expense',
        category: payload.category || 'Outras Despesas',
        description: payload.description || `Despesa registrada${payload.supplier ? ` (Fornecedor: ${payload.supplier})` : ''}`,
        amount,
        paymentMethod: payload.paymentMethod || 'Dinheiro',
      };

      ctx.setTransactions((prev) => [newTx, ...prev]);
      if (supabaseService.isReady()) {
        await supabaseService.upsertTransaction(newTx);
      }

      if (ctx.setActiveTab) ctx.setActiveTab('expenses');
      if (ctx.setHighlightedItemId) ctx.setHighlightedItemId(newTxId);

      return {
        success: true,
        actionType,
        message: `Despesa de ${amount} MT registrada com sucesso`,
        data: newTx,
      };
    }

    // ==========================================
    // ACTION 4: UPDATE_STOCK / ADJUST_STOCK
    // ==========================================
    case 'UPDATE_STOCK':
    case 'ADJUST_STOCK': {
      const productName = payload.productName;
      if (!productName || !productName.trim()) {
        return { success: false, actionType, error: 'Nome do produto não informado para ajuste de estoque.' };
      }

      // Use advanced matching algorithm (normalizing accents, plurals, color, and SKU/ID)
      let targetProduct = ctx.products.find(
        (p) => p.id === payload.productId || p.sku.toLowerCase() === productName.toLowerCase().trim()
      );

      if (!targetProduct) {
        const matches = findMatchingProducts(ctx.products, productName, payload.color);
        if (matches.length === 1) {
          targetProduct = matches[0];
        } else if (matches.length > 1) {
          return {
            success: false,
            actionType,
            error: `Foram encontrados múltiplos produtos correspondentes a '${productName}'. Por favor, especifique com maior precisão o nome ou código SKU do produto.`,
          };
        } else {
          // Fallback direct fuzzy check
          targetProduct = ctx.products.find(
            (p) =>
              p.name.toLowerCase().includes(productName.toLowerCase()) ||
              productName.toLowerCase().includes(p.name.toLowerCase())
          );
        }
      }

      if (!targetProduct) {
        return { success: false, actionType, error: `Produto '${productName}' não encontrado no seu estoque.` };
      }

      const delta = payload.quantityToAdd !== undefined && payload.quantityToAdd !== null ? Number(payload.quantityToAdd) : (payload.quantity !== undefined && payload.quantity !== null ? Number(payload.quantity) : 0);

      if (isNaN(delta) || delta === 0) {
        return { success: false, actionType, error: 'Quantidade de ajuste de estoque inválida.' };
      }

      const newQty = Math.max(0, targetProduct.quantity + delta);
      const updatedProduct: Product = {
        ...targetProduct,
        quantity: newQty,
      };

      ctx.setProducts((prev) => prev.map((p) => (p.id === targetProduct.id ? updatedProduct : p)));
      if (supabaseService.isReady()) {
        const saved = await supabaseService.upsertProduct(updatedProduct);
        if (!saved && ctx.user) {
          console.warn('[SUPABASE] Falha ao persistir atualização de estoque no Supabase. Verifique a sessão e permissões RLS.');
        }
      }

      // Record inventory movement expense if adding stock with cost
      if (delta > 0 && targetProduct.purchasePrice > 0) {
        const movementCost = delta * targetProduct.purchasePrice;
        const newTxId = `tx-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`;
        const newTx: Transaction = {
          id: newTxId,
          date: payload.date || new Date().toISOString(),
          type: 'expense',
          category: 'Compras de Estoque',
          description: `Reposição de Estoque: +${delta}x ${targetProduct.name}`,
          amount: movementCost,
          paymentMethod: payload.paymentMethod || 'Dinheiro',
          productId: targetProduct.id,
          quantity: delta,
        };
        ctx.setTransactions((prev) => [newTx, ...prev]);
        if (supabaseService.isReady()) {
          await supabaseService.upsertTransaction(newTx);
        }
      }

      if (ctx.setActiveTab) ctx.setActiveTab('inventory');
      if (ctx.setHighlightedItemId) ctx.setHighlightedItemId(targetProduct.id);

      return {
        success: true,
        actionType,
        message: `Estoque de '${targetProduct.name}' atualizado para ${newQty} unidades com sucesso`,
        data: updatedProduct,
      };
    }

    // ==========================================
    // ACTION 5: REGISTER_CUSTOMER / REGISTER_DEBT
    // ==========================================
    case 'REGISTER_CUSTOMER':
    case 'REGISTER_DEBT': {
      const customer = payload.customer;
      const amount = payload.amount !== undefined ? Number(payload.amount) : (payload.price !== undefined ? Number(payload.price) : undefined);

      if (!customer || !customer.trim()) {
        return { success: false, actionType, error: 'Nome do cliente não informado.' };
      }

      if (amount === undefined || isNaN(amount) || amount <= 0) {
        return { success: false, actionType, error: 'Valor da dívida do cliente não informado.' };
      }

      const newDebtId = `debt-${Date.now()}`;
      const newDebt: Debt = {
        id: newDebtId,
        clientName: customer.trim(),
        amount,
        description: payload.description || 'Dívida registrada via IA',
        phone: payload.phone || '',
        date: payload.date || new Date().toISOString().slice(0, 10),
        status: 'pending',
      };

      ctx.setDebts((prev) => [newDebt, ...prev]);
      if (supabaseService.isReady()) {
        await supabaseService.upsertDebt(newDebt);
      }

      if (ctx.setActiveTab) ctx.setActiveTab('debts');
      if (ctx.setHighlightedItemId) ctx.setHighlightedItemId(newDebtId);

      return {
        success: true,
        actionType,
        message: `Dívida do cliente '${customer}' (${amount} MT) registrada com sucesso`,
        data: newDebt,
      };
    }

    // ==========================================
    // ACTION 6: REGISTER_MY_DEBT
    // ==========================================
    case 'REGISTER_MY_DEBT': {
      const supplier = payload.supplier;
      const amount = payload.amount !== undefined ? Number(payload.amount) : (payload.price !== undefined ? Number(payload.price) : undefined);

      if (!supplier || !supplier.trim()) {
        return { success: false, actionType, error: 'Nome do fornecedor não informado.' };
      }

      if (amount === undefined || isNaN(amount) || amount <= 0) {
        return { success: false, actionType, error: 'Valor da conta a pagar não informado.' };
      }

      const newMyDebtId = `mydebt-${Date.now()}`;
      const newMyDebt: MyDebt = {
        id: newMyDebtId,
        creditorName: supplier.trim(),
        amount,
        description: payload.description || 'Conta a pagar registrada via IA',
        phone: payload.phone || '',
        date: payload.date || new Date().toISOString().slice(0, 10),
        status: 'pending',
      };

      ctx.setMyDebts((prev) => [newMyDebt, ...prev]);
      if (supabaseService.isReady()) {
        await supabaseService.upsertMyDebt(newMyDebt);
      }

      if (ctx.setActiveTab) ctx.setActiveTab('mydebts');
      if (ctx.setHighlightedItemId) ctx.setHighlightedItemId(newMyDebtId);

      return {
        success: true,
        actionType,
        message: `Conta a pagar a '${supplier}' (${amount} MT) registrada com sucesso`,
        data: newMyDebt,
      };
    }

    // ==========================================
    // ACTION 7: REGISTER_INCOME
    // ==========================================
    case 'REGISTER_INCOME': {
      const amount = payload.amount !== undefined ? Number(payload.amount) : (payload.price !== undefined ? Number(payload.price) : undefined);

      if (amount === undefined || isNaN(amount) || amount <= 0) {
        return { success: false, actionType, error: 'Valor da receita não informado' };
      }

      const newTxId = `tx-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`;
      const newTx: Transaction = {
        id: newTxId,
        date: payload.date || new Date().toISOString(),
        type: 'income',
        category: payload.category || 'Outras Receitas',
        description: payload.description || 'Receita registrada via IA',
        amount,
        paymentMethod: payload.paymentMethod || 'M-Pesa',
      };

      ctx.setTransactions((prev) => [newTx, ...prev]);
      if (supabaseService.isReady()) {
        await supabaseService.upsertTransaction(newTx);
      }

      if (ctx.setActiveTab) ctx.setActiveTab('cashflow');
      if (ctx.setHighlightedItemId) ctx.setHighlightedItemId(newTxId);

      return {
        success: true,
        actionType,
        message: `Receita de ${amount} MT registrada com sucesso`,
        data: newTx,
      };
    }

    // ==========================================
    // ACTION 8: DELETE_PRODUCT
    // ==========================================
    case 'DELETE_PRODUCT': {
      const productName = payload.productName;
      const targetId = payload.id || payload.productId;

      const targetProduct = ctx.products.find(
        (p) =>
          (targetId && p.id === targetId) ||
          (productName && p.name.toLowerCase().includes(productName.toLowerCase()))
      );

      if (!targetProduct) {
        return { success: false, actionType, error: `Produto não encontrado para remoção.` };
      }

      ctx.setProducts((prev) => prev.filter((p) => p.id !== targetProduct.id));
      if (supabaseService.isReady()) {
        await supabaseService.deleteProduct(targetProduct.id);
      }

      return {
        success: true,
        actionType,
        message: `Produto '${targetProduct.name}' removido do estoque com sucesso`,
      };
    }

    // ==========================================
    // ACTION 9: DELETE_TRANSACTION
    // ==========================================
    case 'DELETE_TRANSACTION': {
      const txId = payload.id;
      const desc = payload.description;

      const targetTx = ctx.transactions.find(
        (t) => (txId && t.id === txId) || (desc && t.description.toLowerCase().includes(desc.toLowerCase()))
      );

      if (!targetTx) {
        return { success: false, actionType, error: 'Transação não encontrada para exclusão.' };
      }

      ctx.setTransactions((prev) => prev.filter((t) => t.id !== targetTx.id));
      if (supabaseService.isReady()) {
        await supabaseService.deleteTransaction(targetTx.id);
      }

      return {
        success: true,
        actionType,
        message: 'Transação removida com sucesso',
      };
    }

    default: {
      return {
        success: false,
        actionType,
        error: `Ação '${actionType || 'DESCONHECIDA'}' não reconhecida pelo Action Engine.`,
      };
    }
  }
}
