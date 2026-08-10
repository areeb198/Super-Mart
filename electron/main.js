const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');

let mainWindow;
let db;
let DB_PATH;

async function initDatabase() {
  const SQL = await initSqlJs();
  DB_PATH = path.join(app.getPath('userData'), 'supermart.db');

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  db.run("PRAGMA journal_mode = WAL");
  db.run("PRAGMA foreign_keys = ON");
  createTables();
  seedDefaultData();
  saveDB();
}

function saveDB() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function createTables() {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'cashier',
    phone TEXT,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_login DATETIME
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS shop_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_name TEXT DEFAULT 'Super Mart',
    address TEXT,
    phone TEXT,
    logo TEXT,
    ntn TEXT,
    gst_number TEXT,
    gst_rate REAL DEFAULT 17.0,
    pst_rate REAL DEFAULT 0.0,
    tax_inclusive INTEGER DEFAULT 0,
    receipt_size TEXT DEFAULT 'A6',
    receipt_prefix TEXT DEFAULT 'BILL',
    receipt_footer TEXT DEFAULT 'Thank you for shopping with us!',
    currency TEXT DEFAULT 'PKR',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    name_urdu TEXT,
    description TEXT,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS brands (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    company TEXT,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    company TEXT,
    phone TEXT,
    address TEXT,
    cnic TEXT,
    outstanding_balance REAL DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    name_urdu TEXT,
    barcode TEXT UNIQUE,
    category_id INTEGER,
    brand_id INTEGER,
    purchase_price REAL DEFAULT 0,
    sale_price REAL DEFAULT 0,
    wholesale_price REAL DEFAULT 0,
    unit TEXT DEFAULT 'Piece',
    tax_rate REAL DEFAULT 0,
    min_stock INTEGER DEFAULT 10,
    current_stock INTEGER DEFAULT 0,
    expiry_date TEXT,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    cnic TEXT,
    address TEXT,
    shop_location TEXT,
    photo TEXT,
    credit_limit REAL DEFAULT 50000,
    current_balance REAL DEFAULT 0,
    is_active INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_number TEXT UNIQUE NOT NULL,
    customer_id INTEGER,
    user_id INTEGER NOT NULL,
    subtotal REAL DEFAULT 0,
    discount REAL DEFAULT 0,
    tax_amount REAL DEFAULT 0,
    total REAL DEFAULT 0,
    paid_amount REAL DEFAULT 0,
    change_amount REAL DEFAULT 0,
    payment_method TEXT DEFAULT 'cash',
    status TEXT DEFAULT 'completed',
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    sale_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER DEFAULT 1,
    unit_price REAL DEFAULT 0,
    discount REAL DEFAULT 0,
    tax_amount REAL DEFAULT 0,
    total REAL DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS purchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_number TEXT UNIQUE NOT NULL,
    supplier_id INTEGER,
    user_id INTEGER NOT NULL,
    subtotal REAL DEFAULT 0,
    discount REAL DEFAULT 0,
    tax_amount REAL DEFAULT 0,
    total REAL DEFAULT 0,
    paid_amount REAL DEFAULT 0,
    status TEXT DEFAULT 'completed',
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS purchase_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    purchase_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER DEFAULT 1,
    unit_price REAL DEFAULT 0,
    discount REAL DEFAULT 0,
    tax_amount REAL DEFAULT 0,
    total REAL DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS khata_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    amount REAL DEFAULT 0,
    reference_id INTEGER,
    reference_type TEXT,
    description TEXT,
    balance_after REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    description TEXT,
    amount REAL DEFAULT 0,
    receipt TEXT,
    user_id INTEGER NOT NULL,
    is_recurring INTEGER DEFAULT 0,
    recurring_period TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS expense_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    is_active INTEGER DEFAULT 1
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS stock_adjustments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    adjustment_type TEXT NOT NULL,
    quantity INTEGER DEFAULT 0,
    reason TEXT,
    user_id INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS holds (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slot_number INTEGER NOT NULL,
    cart_data TEXT NOT NULL,
    customer_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);
}

function seedDefaultData() {
  try {
    const r = db.exec("SELECT COUNT(*) as count FROM shop_settings");
    if (!r || !r[0] || r[0].values.length === 0 || r[0].values[0][0] === 0) {
      db.run("INSERT INTO shop_settings (shop_name, address, phone) VALUES (?, ?, ?)", ['Super Mart', 'Main Market, Lahore', '0300-1234567']);
    }
  } catch(e) { console.error('shop_settings seed error:', e); }

  try {
    const u = db.exec("SELECT COUNT(*) as count FROM users");
    if (!u || !u[0] || u[0].values.length === 0 || u[0].values[0][0] === 0) {
      const hash = bcrypt.hashSync('admin123', 10);
      const hash2 = bcrypt.hashSync('cashier123', 10);
      db.run("INSERT INTO users (username, password, full_name, role) VALUES (?, ?, ?, ?)", ['admin', hash, 'Shop Owner', 'admin']);
      db.run("INSERT INTO users (username, password, full_name, role) VALUES (?, ?, ?, ?)", ['cashier', hash2, 'Cashier', 'cashier']);
      console.log('Users seeded successfully');
    }
  } catch(e) { console.error('users seed error:', e); }

  try {
    const c = db.exec("SELECT COUNT(*) as count FROM categories");
    if (!c || !c[0] || c[0].values.length === 0 || c[0].values[0][0] === 0) {
      const cats = [['Grocery', 'grocery'], ['Dairy', 'dairy'], ['Beverages', 'beverages'], ['Snacks', 'snacks'], ['Personal Care', 'personal care'], ['Household', 'household'], ['Stationery', 'stationery'], ['Frozen Food', 'frozen food']];
      cats.forEach(cat => db.run("INSERT INTO categories (name, name_urdu) VALUES (?, ?)", cat));
    }
  } catch(e) { console.error('categories seed error:', e); }

  try {
    const e = db.exec("SELECT COUNT(*) as count FROM expense_categories");
    if (!e || !e[0] || e[0].values.length === 0 || e[0].values[0][0] === 0) {
      ['Rent', 'Utilities', 'Salaries', 'Transport', 'Maintenance', 'Office Supplies', 'Miscellaneous'].forEach(c => {
        db.run("INSERT INTO expense_categories (name) VALUES (?)", [c]);
      });
    }
  } catch(err) { console.error('expense_categories seed error:', err); }

  try {
    const verify = db.exec("SELECT username FROM users");
    console.log('Seeded users:', JSON.stringify(verify));
  } catch(e) { console.error('verify error:', e); }
}

function queryAll(sql, params = []) {
  try {
    const stmt = db.prepare(sql);
    let bound = false;
    if (params && params.length > 0) {
      bound = stmt.bind(params);
    }
    const results = [];
    while (stmt.step()) {
      results.push(stmt.getAsObject());
    }
    stmt.free();
    return results;
  } catch(e) {
    console.error('queryAll error:', e.message, 'SQL:', sql, 'Params:', JSON.stringify(params));
    return [];
  }
}

function queryOne(sql, params = []) {
  const results = queryAll(sql, params);
  return results.length > 0 ? results[0] : null;
}

function runQuery(sql, params = []) {
  try {
    db.run(sql, params);
    const lastId = db.exec("SELECT last_insert_rowid() as id");
    return lastId[0] ? lastId[0].values[0][0] : null;
  } catch(e) {
    console.error('runQuery error:', e.message, 'SQL:', sql, 'Params:', JSON.stringify(params));
    return null;
  }
}

function runSave(sql, params = []) {
  db.run(sql, params);
  saveDB();
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    icon: path.join(__dirname, '..', 'public', 'icon.png'),
    title: 'SuperMart Management System',
    autoHideMenuBar: true
  });

  const isDev = !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:3000');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'build', 'index.html'));
  }

  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(async () => {
  await initDatabase();
  createWindow();
});

app.on('window-all-closed', () => {
  if (db) saveDB();
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// ==================== IPC HANDLERS ====================

ipcMain.handle('login', async (event, { username, password }) => {
  console.log('Login attempt:', username);
  
  // Debug: list all users using db.exec (which we know works)
  let allUsersDebug = [];
  try {
    const r = db.exec("SELECT id, username, password, is_active FROM users");
    if (r && r[0]) {
      allUsersDebug = r[0].values.map(row => ({
        id: row[0], username: row[1], hasPassword: !!row[2], is_active: row[3]
      }));
    }
    console.log('DB users (exec):', JSON.stringify(allUsersDebug));
  } catch(e) { console.error('Debug exec error:', e); }
  
  // Now try the parameterized query
  let user = null;
  try {
    const stmt = db.prepare('SELECT * FROM users WHERE username = ? AND is_active = 1');
    const bindResult = stmt.bind([username]);
    console.log('Bind result:', bindResult, 'for username:', username);
    
    if (stmt.step()) {
      user = stmt.getAsObject();
      console.log('Found user via prepare:', user.username);
    } else {
      console.log('No user found via prepare step');
    }
    stmt.free();
  } catch(e) {
    console.error('Login query error:', e.message);
  }
  
  if (!user) return { success: false, message: 'User not found' };
  if (!bcrypt.compareSync(password, user.password)) return { success: false, message: 'Invalid password' };
  db.run('UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = ?', [user.id]);
  saveDB();
  return { success: true, user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role } };
});

ipcMain.handle('get-users', () => {
  return queryAll('SELECT id, username, full_name, role, phone, is_active, created_at, last_login FROM users');
});

ipcMain.handle('add-user', (event, user) => {
  const hash = bcrypt.hashSync(user.password, 10);
  runQuery('INSERT INTO users (username, password, full_name, role, phone) VALUES (?, ?, ?, ?, ?)', [user.username, hash, user.full_name, user.role, user.phone]);
  saveDB();
  return { success: true };
});

ipcMain.handle('update-user', (event, user) => {
  if (user.password) {
    const hash = bcrypt.hashSync(user.password, 10);
    db.run('UPDATE users SET full_name=?, role=?, phone=?, is_active=?, password=? WHERE id=?', [user.full_name, user.role, user.phone, user.is_active, hash, user.id]);
  } else {
    db.run('UPDATE users SET full_name=?, role=?, phone=?, is_active=? WHERE id=?', [user.full_name, user.role, user.phone, user.is_active, user.id]);
  }
  saveDB();
  return { success: true };
});

ipcMain.handle('delete-user', (event, id) => {
  db.run('UPDATE users SET is_active = 0 WHERE id = ?', [id]);
  saveDB();
  return { success: true };
});

ipcMain.handle('get-settings', () => {
  return queryOne('SELECT * FROM shop_settings LIMIT 1');
});

ipcMain.handle('update-settings', (event, s) => {
  db.run(`UPDATE shop_settings SET shop_name=?, address=?, phone=?, logo=?, ntn=?, gst_number=?, gst_rate=?, pst_rate=?, tax_inclusive=?, receipt_size=?, receipt_prefix=?, receipt_footer=?, currency=? WHERE id=?`,
    [s.shop_name, s.address, s.phone, s.logo, s.ntn, s.gst_number, s.gst_rate, s.pst_rate, s.tax_inclusive, s.receipt_size, s.receipt_prefix, s.receipt_footer, s.currency, s.id]);
  saveDB();
  return { success: true };
});

ipcMain.handle('get-categories', () => {
  return queryAll('SELECT * FROM categories WHERE is_active = 1');
});

ipcMain.handle('add-category', (event, cat) => {
  runQuery('INSERT INTO categories (name, name_urdu, description) VALUES (?, ?, ?)', [cat.name, cat.name_urdu, cat.description]);
  saveDB();
  return { success: true };
});

ipcMain.handle('delete-category', (event, id) => {
  db.run('UPDATE categories SET is_active = 0 WHERE id = ?', [id]);
  saveDB();
  return { success: true };
});

ipcMain.handle('get-brands', () => {
  return queryAll('SELECT * FROM brands WHERE is_active = 1');
});

ipcMain.handle('add-brand', (event, brand) => {
  runQuery('INSERT INTO brands (name, company) VALUES (?, ?)', [brand.name, brand.company]);
  saveDB();
  return { success: true };
});

ipcMain.handle('get-products', () => {
  return queryAll(`SELECT p.*, c.name as category_name, b.name as brand_name FROM products p LEFT JOIN categories c ON p.category_id = c.id LEFT JOIN brands b ON p.brand_id = b.id WHERE p.is_active = 1`);
});

ipcMain.handle('get-product-by-barcode', (event, barcode) => {
  return queryOne(`SELECT p.*, c.name as category_name, b.name as brand_name FROM products p LEFT JOIN categories c ON p.category_id = c.id LEFT JOIN brands b ON p.brand_id = b.id WHERE p.barcode = ? AND p.is_active = 1`, [barcode]);
});

ipcMain.handle('search-products', (event, query) => {
  const q = `%${query}%`;
  return queryAll(`SELECT p.*, c.name as category_name, b.name as brand_name FROM products p LEFT JOIN categories c ON p.category_id = c.id LEFT JOIN brands b ON p.brand_id = b.id WHERE p.is_active = 1 AND (p.name LIKE ? OR p.barcode LIKE ? OR p.name_urdu LIKE ?)`, [q, q, q]);
});

ipcMain.handle('add-product', (event, p) => {
  runQuery(`INSERT INTO products (name, name_urdu, barcode, category_id, brand_id, purchase_price, sale_price, wholesale_price, unit, tax_rate, min_stock, current_stock, expiry_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [p.name, p.name_urdu, p.barcode, p.category_id || null, p.brand_id || null, p.purchase_price, p.sale_price, p.wholesale_price, p.unit, p.tax_rate, p.min_stock, p.current_stock, p.expiry_date || null]);
  saveDB();
  return { success: true };
});

ipcMain.handle('update-product', (event, p) => {
  db.run(`UPDATE products SET name=?, name_urdu=?, barcode=?, category_id=?, brand_id=?, purchase_price=?, sale_price=?, wholesale_price=?, unit=?, tax_rate=?, min_stock=?, current_stock=?, expiry_date=? WHERE id=?`,
    [p.name, p.name_urdu, p.barcode, p.category_id || null, p.brand_id || null, p.purchase_price, p.sale_price, p.wholesale_price, p.unit, p.tax_rate, p.min_stock, p.current_stock, p.expiry_date || null, p.id]);
  saveDB();
  return { success: true };
});

ipcMain.handle('delete-product', (event, id) => {
  db.run('UPDATE products SET is_active = 0 WHERE id = ?', [id]);
  saveDB();
  return { success: true };
});

ipcMain.handle('update-stock', (event, { product_id, quantity, type, reason, user_id }) => {
  const product = queryOne('SELECT current_stock FROM products WHERE id = ?', [product_id]);
  let newStock = product.current_stock;
  if (type === 'add') newStock += parseInt(quantity);
  else if (type === 'subtract') newStock -= parseInt(quantity);
  else if (type === 'set') newStock = parseInt(quantity);

  db.run('UPDATE products SET current_stock = ? WHERE id = ?', [newStock, product_id]);
  runQuery('INSERT INTO stock_adjustments (product_id, adjustment_type, quantity, reason, user_id) VALUES (?, ?, ?, ?, ?)', [product_id, type, quantity, reason, user_id]);
  saveDB();
  return { success: true, newStock };
});

ipcMain.handle('get-stock-alerts', () => {
  return queryAll(`SELECT p.*, c.name as category_name FROM products p LEFT JOIN categories c ON p.category_id = c.id WHERE p.is_active = 1 AND (p.current_stock <= p.min_stock OR (p.expiry_date IS NOT NULL AND p.expiry_date <= date('now', '+30 days')))`);
});

ipcMain.handle('get-customers', () => {
  return queryAll('SELECT * FROM customers WHERE is_active = 1 ORDER BY name');
});

ipcMain.handle('search-customers', (event, query) => {
  const q = `%${query}%`;
  return queryAll('SELECT * FROM customers WHERE is_active = 1 AND (name LIKE ? OR phone LIKE ? OR cnic LIKE ?)', [q, q, q]);
});

ipcMain.handle('get-customer', (event, id) => {
  return queryOne('SELECT * FROM customers WHERE id = ?', [id]);
});

ipcMain.handle('add-customer', (event, c) => {
  runQuery('INSERT INTO customers (name, phone, cnic, address, shop_location, credit_limit) VALUES (?, ?, ?, ?, ?, ?)', [c.name, c.phone, c.cnic, c.address, c.shop_location, c.credit_limit]);
  saveDB();
  return { success: true };
});

ipcMain.handle('update-customer', (event, c) => {
  db.run('UPDATE customers SET name=?, phone=?, cnic=?, address=?, shop_location=?, credit_limit=?, is_active=? WHERE id=?', [c.name, c.phone, c.cnic, c.address, c.shop_location, c.credit_limit, c.is_active, c.id]);
  saveDB();
  return { success: true };
});

ipcMain.handle('create-sale', (event, sale) => {
  const saleId = runQuery(`INSERT INTO sales (invoice_number, customer_id, user_id, subtotal, discount, tax_amount, total, paid_amount, change_amount, payment_method, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [sale.invoice_number, sale.customer_id || null, sale.user_id, sale.subtotal, sale.discount, sale.tax_amount, sale.total, sale.paid_amount, sale.change_amount, sale.payment_method, sale.status || 'completed', sale.notes || null]);

  sale.items.forEach(item => {
    runQuery(`INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, discount, tax_amount, total) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [saleId, item.product_id, item.quantity, item.unit_price, item.discount, item.tax_amount, item.total]);
    db.run('UPDATE products SET current_stock = current_stock - ? WHERE id = ?', [item.quantity, item.product_id]);
  });

  if (sale.customer_id && sale.payment_method === 'credit') {
    const creditAmount = sale.total - sale.paid_amount;
    db.run('UPDATE customers SET current_balance = current_balance + ? WHERE id = ?', [creditAmount, sale.customer_id]);
    runQuery(`INSERT INTO khata_entries (customer_id, type, amount, reference_id, reference_type, description, balance_after) VALUES (?, 'credit', ?, ?, 'sale', ?, 0)`,
      [sale.customer_id, creditAmount, saleId, `Sale Invoice: ${sale.invoice_number}`]);
  }

  saveDB();
  return { success: true, saleId };
});

ipcMain.handle('get-sales', (event, { from, to }) => {
  if (from && to) {
    return queryAll(`SELECT s.*, c.name as customer_name, u.full_name as user_name FROM sales s LEFT JOIN customers c ON s.customer_id = c.id LEFT JOIN users u ON s.user_id = u.id WHERE date(s.created_at) BETWEEN ? AND ? ORDER BY s.created_at DESC`, [from, to]);
  }
  return queryAll(`SELECT s.*, c.name as customer_name, u.full_name as user_name FROM sales s LEFT JOIN customers c ON s.customer_id = c.id LEFT JOIN users u ON s.user_id = u.id ORDER BY s.created_at DESC LIMIT 500`);
});

ipcMain.handle('get-sale-items', (event, saleId) => {
  return queryAll(`SELECT si.*, p.name as product_name, p.barcode FROM sale_items si LEFT JOIN products p ON si.product_id = p.id WHERE si.sale_id = ?`, [saleId]);
});

ipcMain.handle('get-daily-sales', () => {
  return queryOne(`SELECT COALESCE(SUM(total), 0) as total_sales, COALESCE(SUM(paid_amount), 0) as cash_collected, COUNT(*) as transaction_count FROM sales WHERE date(created_at) = date('now') AND status = 'completed'`);
});

ipcMain.handle('return-sale', (event, { saleId, items, userId }) => {
  const sale = queryOne('SELECT * FROM sales WHERE id = ?', [saleId]);
  db.run(`UPDATE sales SET status = 'returned' WHERE id = ?`, [saleId]);

  items.forEach(item => {
    db.run('UPDATE products SET current_stock = current_stock + ? WHERE id = ?', [item.quantity, item.product_id]);
    runQuery('INSERT INTO stock_adjustments (product_id, adjustment_type, quantity, reason, user_id) VALUES (?, "add", ?, ?, ?)', [item.product_id, item.quantity, `Return from invoice ${sale.invoice_number}`, userId]);
  });

  if (sale.customer_id) {
    const returnAmount = items.reduce((sum, i) => sum + i.total, 0);
    db.run('UPDATE customers SET current_balance = current_balance - ? WHERE id = ?', [returnAmount, sale.customer_id]);
    runQuery(`INSERT INTO khata_entries (customer_id, type, amount, reference_id, reference_type, description, balance_after) VALUES (?, 'return', ?, ?, 'sale_return', ?, 0)`,
      [sale.customer_id, returnAmount, saleId, `Return from Invoice: ${sale.invoice_number}`]);
  }
  saveDB();
  return { success: true };
});

ipcMain.handle('create-purchase', (event, purchase) => {
  const purchaseId = runQuery(`INSERT INTO purchases (invoice_number, supplier_id, user_id, subtotal, discount, tax_amount, total, paid_amount, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [purchase.invoice_number, purchase.supplier_id || null, purchase.user_id, purchase.subtotal, purchase.discount, purchase.tax_amount, purchase.total, purchase.paid_amount, 'completed', purchase.notes || null]);

  purchase.items.forEach(item => {
    runQuery(`INSERT INTO purchase_items (purchase_id, product_id, quantity, unit_price, discount, tax_amount, total) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [purchaseId, item.product_id, item.quantity, item.unit_price, item.discount, item.tax_amount, item.total]);
    db.run('UPDATE products SET current_stock = current_stock + ? WHERE id = ?', [item.quantity, item.product_id]);
  });

  if (purchase.supplier_id) {
    const pendingAmount = purchase.total - purchase.paid_amount;
    db.run('UPDATE suppliers SET outstanding_balance = outstanding_balance + ? WHERE id = ?', [pendingAmount, purchase.supplier_id]);
  }
  saveDB();
  return { success: true, purchaseId };
});

ipcMain.handle('get-purchases', (event, { from, to }) => {
  if (from && to) {
    return queryAll(`SELECT p.*, s.name as supplier_name, u.full_name as user_name FROM purchases p LEFT JOIN suppliers s ON p.supplier_id = s.id LEFT JOIN users u ON p.user_id = u.id WHERE date(p.created_at) BETWEEN ? AND ? ORDER BY p.created_at DESC`, [from, to]);
  }
  return queryAll(`SELECT p.*, s.name as supplier_name, u.full_name as user_name FROM purchases p LEFT JOIN suppliers s ON p.supplier_id = s.id LEFT JOIN users u ON p.user_id = u.id ORDER BY p.created_at DESC LIMIT 200`);
});

ipcMain.handle('get-suppliers', () => {
  return queryAll('SELECT * FROM suppliers WHERE is_active = 1 ORDER BY name');
});

ipcMain.handle('add-supplier', (event, s) => {
  runQuery('INSERT INTO suppliers (name, company, phone, address, cnic) VALUES (?, ?, ?, ?, ?)', [s.name, s.company, s.phone, s.address, s.cnic]);
  saveDB();
  return { success: true };
});

ipcMain.handle('update-supplier', (event, s) => {
  db.run('UPDATE suppliers SET name=?, company=?, phone=?, address=?, cnic=? WHERE id=?', [s.name, s.company, s.phone, s.address, s.cnic, s.id]);
  saveDB();
  return { success: true };
});

ipcMain.handle('pay-supplier', (event, { supplierId, amount }) => {
  db.run('UPDATE suppliers SET outstanding_balance = outstanding_balance - ? WHERE id = ?', [amount, supplierId]);
  saveDB();
  return { success: true };
});

ipcMain.handle('get-khata-entries', (event, customerId) => {
  return queryAll('SELECT * FROM khata_entries WHERE customer_id = ? ORDER BY created_at DESC', [customerId]);
});

ipcMain.handle('add-khata-payment', (event, { customerId, amount }) => {
  const customer = queryOne('SELECT current_balance FROM customers WHERE id = ?', [customerId]);
  const newBalance = customer.current_balance - amount;
  db.run('UPDATE customers SET current_balance = ? WHERE id = ?', [newBalance, customerId]);
  runQuery(`INSERT INTO khata_entries (customer_id, type, amount, description, balance_after) VALUES (?, 'payment', ?, 'Payment received', ?)`, [customerId, amount, newBalance]);
  saveDB();
  return { success: true, newBalance };
});

ipcMain.handle('get-customer-statement', (event, customerId) => {
  const customer = queryOne('SELECT * FROM customers WHERE id = ?', [customerId]);
  const entries = queryAll('SELECT * FROM khata_entries WHERE customer_id = ? ORDER BY created_at ASC', [customerId]);
  return { customer, entries };
});

ipcMain.handle('get-all-balances', () => {
  return queryAll('SELECT id, name, phone, current_balance, credit_limit FROM customers WHERE is_active = 1 AND current_balance > 0 ORDER BY current_balance DESC');
});

ipcMain.handle('get-age-wise-receivables', () => {
  return queryAll(`SELECT c.name, c.phone, k.amount, k.created_at, CAST(julianday('now') - julianday(k.created_at) AS INTEGER) as days_old FROM khata_entries k JOIN customers c ON k.customer_id = c.id WHERE k.type = 'credit' AND c.current_balance > 0 ORDER BY days_old DESC`);
});

ipcMain.handle('get-expenses', (event, { from, to }) => {
  if (from && to) {
    return queryAll(`SELECT e.*, u.full_name as user_name FROM expenses e LEFT JOIN users u ON e.user_id = u.id WHERE date(e.created_at) BETWEEN ? AND ? ORDER BY e.created_at DESC`, [from, to]);
  }
  return queryAll(`SELECT e.*, u.full_name as user_name FROM expenses e LEFT JOIN users u ON e.user_id = u.id ORDER BY e.created_at DESC LIMIT 200`);
});

ipcMain.handle('add-expense', (event, expense) => {
  runQuery('INSERT INTO expenses (category, description, amount, receipt, user_id, is_recurring, recurring_period) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [expense.category, expense.description, expense.amount, expense.receipt || null, expense.user_id, expense.is_recurring || 0, expense.recurring_period || null]);
  saveDB();
  return { success: true };
});

ipcMain.handle('get-expense-categories', () => {
  return queryAll('SELECT * FROM expense_categories WHERE is_active = 1');
});

ipcMain.handle('get-daily-expenses', () => {
  return queryAll(`SELECT category, SUM(amount) as total FROM expenses WHERE date(created_at) = date('now') GROUP BY category`);
});

ipcMain.handle('get-sales-summary', (event, { from, to }) => {
  return queryOne(`SELECT COALESCE(SUM(total), 0) as total_sales, COALESCE(SUM(discount), 0) as total_discount, COALESCE(SUM(tax_amount), 0) as total_tax, COALESCE(SUM(paid_amount), 0) as total_collected, COALESCE(SUM(CASE WHEN payment_method = 'credit' THEN total - paid_amount ELSE 0 END), 0) as total_credit, COUNT(*) as transaction_count FROM sales WHERE date(created_at) BETWEEN ? AND ? AND status = 'completed'`, [from, to]);
});

ipcMain.handle('get-category-wise-sales', (event, { from, to }) => {
  return queryAll(`SELECT c.name as category, SUM(si.total) as total_sales, SUM(si.quantity) as quantity_sold FROM sale_items si JOIN products p ON si.product_id = p.id JOIN categories c ON p.category_id = c.id JOIN sales s ON si.sale_id = s.id WHERE date(s.created_at) BETWEEN ? AND ? AND s.status = 'completed' GROUP BY c.name ORDER BY total_sales DESC`, [from, to]);
});

ipcMain.handle('get-top-products', (event, { from, to, limit }) => {
  return queryAll(`SELECT p.name, p.barcode, SUM(si.quantity) as qty_sold, SUM(si.total) as total_sales FROM sale_items si JOIN products p ON si.product_id = p.id JOIN sales s ON si.sale_id = s.id WHERE date(s.created_at) BETWEEN ? AND ? AND s.status = 'completed' GROUP BY p.id ORDER BY total_sales DESC LIMIT ?`, [from, to, limit || 20]);
});

ipcMain.handle('get-profit-report', (event, { from, to }) => {
  return queryAll(`SELECT p.name, SUM(si.quantity) as qty_sold, SUM(si.total) as revenue, SUM(si.quantity * p.purchase_price) as cost, SUM(si.total) - SUM(si.quantity * p.purchase_price) as profit FROM sale_items si JOIN products p ON si.product_id = p.id JOIN sales s ON si.sale_id = s.id WHERE date(s.created_at) BETWEEN ? AND ? AND s.status = 'completed' GROUP BY p.id ORDER BY profit DESC`, [from, to]);
});

ipcMain.handle('get-payment-method-report', (event, { from, to }) => {
  return queryAll(`SELECT payment_method, SUM(total) as total_amount, COUNT(*) as count FROM sales WHERE date(created_at) BETWEEN ? AND ? AND status = 'completed' GROUP BY payment_method`, [from, to]);
});

ipcMain.handle('backup-database', async () => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Backup Database',
    defaultPath: path.join(app.getPath('desktop'), `supermart_backup_${new Date().toISOString().split('T')[0]}.db`),
    filters: [{ name: 'Database', extensions: ['db'] }]
  });
  if (!result.canceled) {
    saveDB();
    fs.copyFileSync(DB_PATH, result.filePath);
    return { success: true, path: result.filePath };
  }
  return { success: false };
});

ipcMain.handle('restore-database', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Restore Database',
    filters: [{ name: 'Database', extensions: ['db'] }],
    properties: ['openFile']
  });
  if (!result.canceled && result.filePaths.length > 0) {
    saveDB();
    fs.copyFileSync(result.filePaths[0], DB_PATH);
    const SQL = await initSqlJs();
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
    return { success: true };
  }
  return { success: false };
});

ipcMain.handle('hold-cart', (event, { slotNumber, cartData, customerId }) => {
  db.run('DELETE FROM holds WHERE slot_number = ?', [slotNumber]);
  runQuery('INSERT INTO holds (slot_number, cart_data, customer_id) VALUES (?, ?, ?)', [slotNumber, JSON.stringify(cartData), customerId || null]);
  saveDB();
  return { success: true };
});

ipcMain.handle('get-held-carts', () => {
  return queryAll('SELECT * FROM holds ORDER BY slot_number');
});

ipcMain.handle('recall-cart', (event, slotNumber) => {
  const hold = queryOne('SELECT * FROM holds WHERE slot_number = ?', [slotNumber]);
  if (hold) {
    db.run('DELETE FROM holds WHERE slot_number = ?', [slotNumber]);
    saveDB();
    return { success: true, cartData: JSON.parse(hold.cart_data), customerId: hold.customer_id };
  }
  return { success: false };
});

ipcMain.handle('delete-held-cart', (event, slotNumber) => {
  db.run('DELETE FROM holds WHERE slot_number = ?', [slotNumber]);
  saveDB();
  return { success: true };
});

ipcMain.handle('get-dashboard-data', () => {
  const dailySales = queryOne(`SELECT COALESCE(SUM(total), 0) as total, COUNT(*) as count FROM sales WHERE date(created_at) = date('now') AND status = 'completed'`);
  const dailyExpenses = queryOne(`SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE date(created_at) = date('now')`);
  const totalReceivables = queryOne(`SELECT COALESCE(SUM(current_balance), 0) as total FROM customers WHERE is_active = 1 AND current_balance > 0`);
  const totalPayables = queryOne(`SELECT COALESCE(SUM(outstanding_balance), 0) as total FROM suppliers WHERE is_active = 1 AND outstanding_balance > 0`);
  const lowStock = queryOne(`SELECT COUNT(*) as count FROM products WHERE is_active = 1 AND current_stock <= min_stock`);
  const totalProducts = queryOne(`SELECT COUNT(*) as count FROM products WHERE is_active = 1`);
  const recentSales = queryAll(`SELECT s.*, c.name as customer_name FROM sales s LEFT JOIN customers c ON s.customer_id = c.id WHERE s.status = 'completed' ORDER BY s.created_at DESC LIMIT 5`);

  return {
    dailySales: dailySales?.total || 0,
    dailyTransactions: dailySales?.count || 0,
    dailyExpenses: dailyExpenses?.total || 0,
    netProfit: (dailySales?.total || 0) - (dailyExpenses?.total || 0),
    totalReceivables: totalReceivables?.total || 0,
    totalPayables: totalPayables?.total || 0,
    lowStockCount: lowStock?.count || 0,
    totalProducts: totalProducts?.count || 0,
    recentSales
  };
});

ipcMain.handle('generate-invoice-number', () => {
  const settings = queryOne('SELECT receipt_prefix FROM shop_settings LIMIT 1');
  const today = new Date().toISOString().split('T')[0].replace(/-/g, '');
  const count = queryOne(`SELECT COUNT(*) as count FROM sales WHERE date(created_at) = date('now')`);
  const num = String((count?.count || 0) + 1).padStart(4, '0');
  return `${settings?.receipt_prefix || 'BILL'}-${today}-${num}`;
});

ipcMain.handle('generate-purchase-invoice', () => {
  const today = new Date().toISOString().split('T')[0].replace(/-/g, '');
  const count = queryOne(`SELECT COUNT(*) as count FROM purchases WHERE date(created_at) = date('now')`);
  const num = String((count?.count || 0) + 1).padStart(4, '0');
  return `PUR-${today}-${num}`;
});
