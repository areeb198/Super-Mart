const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Auth
  login: (data) => ipcRenderer.invoke('login', data),

  // Users
  getUsers: () => ipcRenderer.invoke('get-users'),
  addUser: (user) => ipcRenderer.invoke('add-user', user),
  updateUser: (user) => ipcRenderer.invoke('update-user', user),
  deleteUser: (id) => ipcRenderer.invoke('delete-user', id),

  // Settings
  getSettings: () => ipcRenderer.invoke('get-settings'),
  updateSettings: (settings) => ipcRenderer.invoke('update-settings', settings),

  // Categories
  getCategories: () => ipcRenderer.invoke('get-categories'),
  addCategory: (cat) => ipcRenderer.invoke('add-category', cat),
  deleteCategory: (id) => ipcRenderer.invoke('delete-category', id),

  // Brands
  getBrands: () => ipcRenderer.invoke('get-brands'),
  addBrand: (brand) => ipcRenderer.invoke('add-brand', brand),

  // Products
  getProducts: () => ipcRenderer.invoke('get-products'),
  getProductByBarcode: (barcode) => ipcRenderer.invoke('get-product-by-barcode', barcode),
  searchProducts: (query) => ipcRenderer.invoke('search-products', query),
  addProduct: (product) => ipcRenderer.invoke('add-product', product),
  updateProduct: (product) => ipcRenderer.invoke('update-product', product),
  deleteProduct: (id) => ipcRenderer.invoke('delete-product', id),
  updateStock: (data) => ipcRenderer.invoke('update-stock', data),
  getStockAlerts: () => ipcRenderer.invoke('get-stock-alerts'),

  // Customers
  getCustomers: () => ipcRenderer.invoke('get-customers'),
  searchCustomers: (query) => ipcRenderer.invoke('search-customers', query),
  getCustomer: (id) => ipcRenderer.invoke('get-customer', id),
  addCustomer: (customer) => ipcRenderer.invoke('add-customer', customer),
  updateCustomer: (customer) => ipcRenderer.invoke('update-customer', customer),

  // Sales
  createSale: (sale) => ipcRenderer.invoke('create-sale', sale),
  getSales: (params) => ipcRenderer.invoke('get-sales', params),
  getSaleItems: (saleId) => ipcRenderer.invoke('get-sale-items', saleId),
  getDailySales: () => ipcRenderer.invoke('get-daily-sales'),
  returnSale: (data) => ipcRenderer.invoke('return-sale', data),

  // Purchases
  createPurchase: (purchase) => ipcRenderer.invoke('create-purchase', purchase),
  getPurchases: (params) => ipcRenderer.invoke('get-purchases', params),

  // Suppliers
  getSuppliers: () => ipcRenderer.invoke('get-suppliers'),
  addSupplier: (supplier) => ipcRenderer.invoke('add-supplier', supplier),
  updateSupplier: (supplier) => ipcRenderer.invoke('update-supplier', supplier),
  paySupplier: (data) => ipcRenderer.invoke('pay-supplier', data),

  // Khata
  getKhataEntries: (customerId) => ipcRenderer.invoke('get-khata-entries', customerId),
  addKhataPayment: (data) => ipcRenderer.invoke('add-khata-payment', data),
  getCustomerStatement: (customerId) => ipcRenderer.invoke('get-customer-statement', customerId),
  getAllBalances: () => ipcRenderer.invoke('get-all-balances'),
  getAgeWiseReceivables: () => ipcRenderer.invoke('get-age-wise-receivables'),

  // Expenses
  getExpenses: (params) => ipcRenderer.invoke('get-expenses', params),
  addExpense: (expense) => ipcRenderer.invoke('add-expense', expense),
  getExpenseCategories: () => ipcRenderer.invoke('get-expense-categories'),
  getDailyExpenses: () => ipcRenderer.invoke('get-daily-expenses'),

  // Reports
  getSalesSummary: (params) => ipcRenderer.invoke('get-sales-summary', params),
  getCategoryWiseSales: (params) => ipcRenderer.invoke('get-category-wise-sales', params),
  getTopProducts: (params) => ipcRenderer.invoke('get-top-products', params),
  getProfitReport: (params) => ipcRenderer.invoke('get-profit-report', params),
  getPaymentMethodReport: (params) => ipcRenderer.invoke('get-payment-method-report', params),

  // Dashboard
  getDashboardData: () => ipcRenderer.invoke('get-dashboard-data'),

  // Holds
  holdCart: (data) => ipcRenderer.invoke('hold-cart', data),
  getHeldCarts: () => ipcRenderer.invoke('get-held-carts'),
  recallCart: (slotNumber) => ipcRenderer.invoke('recall-cart', slotNumber),
  deleteHeldCart: (slotNumber) => ipcRenderer.invoke('delete-held-cart', slotNumber),

  // Invoice
  generateInvoiceNumber: () => ipcRenderer.invoke('generate-invoice-number'),
  generatePurchaseInvoice: () => ipcRenderer.invoke('generate-purchase-invoice'),

  // Backup
  backupDatabase: () => ipcRenderer.invoke('backup-database'),
  restoreDatabase: () => ipcRenderer.invoke('restore-database')
});
