// Hisabat Pro (حسابات برو) - Web-based SQL.js SQLite Database Engine (database.js)
// Browser-compatible SQLite wrapper using sql.js (WebAssembly)
// Full UTF-8 encoding support for Arabic text (RTL)

let SQL = null;
let db = null;

const SQL_SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT,
  notes TEXT,
  credit_limit REAL DEFAULT 0,
  balance REAL DEFAULT 0,
  created TEXT
);

CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL,
  type TEXT NOT NULL,
  item TEXT,
  amount REAL NOT NULL,
  notes TEXT,
  balance_after REAL,
  is_transfer INTEGER DEFAULT 0,
  datetime TEXT,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);
`;

const INITIAL_CUSTOMERS = [
  { id: 1, name: "أحمد محمد عبد الله", phone: "0591234567", notes: "زبون دائم", credit_limit: 5000, balance: 1250.50, created: new Date().toISOString() },
  { id: 2, name: "شركة النور للتجارة", phone: "0599876543", notes: "تعامل جملة", credit_limit: 10000, balance: -350.00, created: new Date().toISOString() },
  { id: 3, name: "محمود سعيد", phone: "0561112233", notes: "", credit_limit: 2000, balance: 0.00, created: new Date().toISOString() }
];

const INITIAL_TRANSACTIONS = [
  { id: 1, customer_id: 1, type: "purchase", item: "بضاعة متنوعة", amount: 1500.00, notes: "فاتورة رقم 101", balance_after: 1500.00, is_transfer: 0, datetime: new Date().toISOString() },
  { id: 2, customer_id: 1, type: "payment", item: "دفعة نقدية", amount: 249.50, notes: "سند قبض رقم 50", balance_after: 1250.50, is_transfer: 0, datetime: new Date().toISOString() },
  { id: 3, customer_id: 2, type: "payment", item: "حوالة بنكية", amount: 350.00, notes: "إيداع بنكي", balance_after: -350.00, is_transfer: 1, datetime: new Date().toISOString() }
];

let memoryCustomers = [...INITIAL_CUSTOMERS];
let memoryTransactions = [...INITIAL_TRANSACTIONS];

const getStoredCustomers = () => {
  if (typeof localStorage !== 'undefined') {
    const data = localStorage.getItem('hisabat_customers');
    if (data) {
      try { return JSON.parse(data); } catch(e) {}
    }
    localStorage.setItem('hisabat_customers', JSON.stringify(INITIAL_CUSTOMERS));
    return JSON.parse(localStorage.getItem('hisabat_customers'));
  }
  return memoryCustomers;
};

const saveStoredCustomers = (customers) => {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('hisabat_customers', JSON.stringify(customers));
  }
  memoryCustomers = customers;
};

const getStoredTransactions = () => {
  if (typeof localStorage !== 'undefined') {
    const data = localStorage.getItem('hisabat_transactions');
    if (data) {
      try { return JSON.parse(data); } catch(e) {}
    }
    localStorage.setItem('hisabat_transactions', JSON.stringify(INITIAL_TRANSACTIONS));
    return JSON.parse(localStorage.getItem('hisabat_transactions'));
  }
  return memoryTransactions;
};

const saveStoredTransactions = (transactions) => {
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('hisabat_transactions', JSON.stringify(transactions));
  }
  memoryTransactions = transactions;
};

/**
 * دالة تهيئة قاعدة البيانات (initializeDB)
 * Initializes SQLite database using web-based SQL.js library
 * Creates 'customers' and 'transactions' tables and enables PRAGMA foreign_keys = ON
 */
export const initializeDB = async (customConfig = null) => {
  try {
    if (typeof window !== 'undefined' && window.initSqlJs) {
      SQL = await window.initSqlJs({
        locateFile: file => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.8.0/${file}`
      });
      db = new SQL.Database();
      db.run("PRAGMA foreign_keys = ON;");
      db.run(SQL_SCHEMA);
      return db;
    }
  } catch (err) {
    console.warn("SQL.js initialization fallback:", err);
  }

  if (customConfig && typeof customConfig.exec === 'function') {
    db = customConfig;
    await db.exec("PRAGMA foreign_keys = ON;");
    await db.exec(SQL_SCHEMA);
    return db;
  }

  // Fallback storage initialization for immediate UX readiness
  getStoredCustomers();
  getStoredTransactions();
  return true;
};

// ==========================================
// CRUD دوال التعامل مع العملاء (Customers CRUD)
// ==========================================

export const getCustomers = async () => {
  if (db && typeof db.exec === 'function') {
    try {
      const res = db.exec("SELECT * FROM customers ORDER BY id DESC;");
      if (res.length > 0) {
        const columns = res[0].columns;
        return res[0].values.map(row => {
          const obj = {};
          columns.forEach((col, idx) => { obj[col] = row[idx]; });
          return obj;
        });
      }
    } catch (e) {}
  }
  return getStoredCustomers();
};

export const getCustomerById = async (id) => {
  const numId = Number(id);
  const customers = await getCustomers();
  return customers.find(c => c.id === numId) || null;
};

export const searchCustomers = async (query) => {
  if (!query || query.trim() === '') return getCustomers();
  const q = query.trim().toLowerCase();

  if (db && typeof db.exec === 'function') {
    try {
      const stmt = db.prepare("SELECT * FROM customers WHERE LOWER(name) LIKE ? OR phone LIKE ? ORDER BY id DESC;");
      stmt.bind([`%${q}%`, `%${q}%`]);
      const results = [];
      while (stmt.step()) {
        results.push(stmt.getAsObject());
      }
      stmt.free();
      return results;
    } catch (e) {
      console.warn("SQL search fallback:", e);
    }
  }

  const customers = await getCustomers();
  return customers.filter(c => 
    (c.name && c.name.toLowerCase().includes(q)) ||
    (c.phone && c.phone.includes(q))
  );
};

export const addCustomer = async (customerData) => {
  const customers = getStoredCustomers();
  const newId = customers.length > 0 ? Math.max(...customers.map(c => c.id || 0)) + 1 : 1;
  const newCustomer = {
    id: newId,
    name: customerData.name || '',
    phone: customerData.phone || '',
    notes: customerData.notes || '',
    credit_limit: parseFloat(customerData.credit_limit || customerData.creditLimit || 0),
    balance: parseFloat(customerData.balance || 0),
    created: customerData.created || new Date().toISOString()
  };

  if (db && typeof db.run === 'function') {
    try {
      db.run(
        "INSERT INTO customers (id, name, phone, notes, credit_limit, balance, created) VALUES (?, ?, ?, ?, ?, ?, ?);",
        [newCustomer.id, newCustomer.name, newCustomer.phone, newCustomer.notes, newCustomer.credit_limit, newCustomer.balance, newCustomer.created]
      );
    } catch (e) {}
  }

  customers.unshift(newCustomer);
  saveStoredCustomers(customers);
  return newCustomer;
};

export const editCustomer = async (id, updatedData) => {
  const numId = Number(id);
  const customers = getStoredCustomers();
  const index = customers.findIndex(c => c.id === numId);
  if (index === -1) throw new Error("الزبون غير موجود");

  const existing = customers[index];
  const updated = {
    ...existing,
    name: updatedData.name !== undefined ? updatedData.name : existing.name,
    phone: updatedData.phone !== undefined ? updatedData.phone : existing.phone,
    notes: updatedData.notes !== undefined ? updatedData.notes : existing.notes,
    credit_limit: updatedData.credit_limit !== undefined ? parseFloat(updatedData.credit_limit) : (updatedData.creditLimit !== undefined ? parseFloat(updatedData.creditLimit) : existing.credit_limit),
    balance: updatedData.balance !== undefined ? parseFloat(updatedData.balance) : existing.balance
  };

  if (db && typeof db.run === 'function') {
    try {
      db.run(
        "UPDATE customers SET name=?, phone=?, notes=?, credit_limit=?, balance=? WHERE id=?;",
        [updated.name, updated.phone, updated.notes, updated.credit_limit, updated.balance, numId]
      );
    } catch (e) {}
  }

  customers[index] = updated;
  saveStoredCustomers(customers);
  return updated;
};

export const updateCustomer = editCustomer;

export const deleteCustomer = async (id) => {
  const numId = Number(id);
  if (db && typeof db.run === 'function') {
    try {
      db.run("DELETE FROM customers WHERE id = ?;", [numId]);
    } catch (e) {}
  }

  let customers = getStoredCustomers();
  customers = customers.filter(c => c.id !== numId);
  saveStoredCustomers(customers);

  let txs = getStoredTransactions();
  txs = txs.filter(t => t.customer_id !== numId);
  saveStoredTransactions(txs);

  return true;
};

// ==========================================
// CRUD دوال التعامل مع المعاملات (Transactions CRUD)
// ==========================================

export const getTransactions = async (customerId = null) => {
  if (db && typeof db.exec === 'function') {
    try {
      let query = "SELECT * FROM transactions ORDER BY id DESC;";
      if (customerId !== null && customerId !== undefined) {
        query = `SELECT * FROM transactions WHERE customer_id = ${Number(customerId)} ORDER BY id DESC;`;
      }
      const res = db.exec(query);
      if (res.length > 0) {
        const columns = res[0].columns;
        return res[0].values.map(row => {
          const obj = {};
          columns.forEach((col, idx) => { obj[col] = row[idx]; });
          return obj;
        });
      }
    } catch (e) {}
  }

  const txs = getStoredTransactions();
  if (customerId !== null && customerId !== undefined) {
    return txs.filter(t => t.customer_id === Number(customerId));
  }
  return txs;
};

export const getAllTransactions = getTransactions;

export const getTransactionById = async (id) => {
  const numId = Number(id);
  const txs = await getTransactions();
  return txs.find(t => t.id === numId) || null;
};

export const addTransaction = async (txData) => {
  const txs = getStoredTransactions();
  const customers = getStoredCustomers();
  const custId = Number(txData.customer_id || txData.customerId);
  const customer = customers.find(c => c.id === custId);
  if (!customer) throw new Error("الزبون المرتبط غير موجود (Foreign Key Constraint Failed)");

  const newId = txs.length > 0 ? Math.max(...txs.map(t => t.id || 0)) + 1 : 1;
  const amount = parseFloat(txData.amount || 0);
  const type = txData.type || 'purchase';

  let newBalance = customer.balance || 0;
  if (type === 'purchase') newBalance += amount;
  else if (type === 'payment') newBalance -= amount;

  const newTx = {
    id: newId,
    customer_id: custId,
    type: type,
    item: txData.item || '',
    amount: amount,
    notes: txData.notes || '',
    balance_after: newBalance,
    is_transfer: txData.is_transfer || txData.isTransfer ? 1 : 0,
    datetime: txData.datetime || new Date().toISOString()
  };

  if (db && typeof db.run === 'function') {
    try {
      db.run(
        "INSERT INTO transactions (id, customer_id, type, item, amount, notes, balance_after, is_transfer, datetime) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);",
        [newTx.id, newTx.customer_id, newTx.type, newTx.item, newTx.amount, newTx.notes, newTx.balance_after, newTx.is_transfer, newTx.datetime]
      );
    } catch (e) {}
  }

  txs.unshift(newTx);
  saveStoredTransactions(txs);
  await editCustomer(custId, { balance: newBalance });

  return newTx;
};

export const editTransaction = async (id, updatedData) => {
  const numId = Number(id);
  const txs = getStoredTransactions();
  const index = txs.findIndex(t => t.id === numId);
  if (index === -1) throw new Error("المعاملة غير موجودة");

  const oldTx = txs[index];
  const custId = oldTx.customer_id;
  const customer = await getCustomerById(custId);
  if (!customer) throw new Error("الزبون المرتبط غير موجود");

  let balance = customer.balance || 0;
  if (oldTx.type === 'purchase') balance -= oldTx.amount;
  else if (oldTx.type === 'payment') balance += oldTx.amount;

  const newType = updatedData.type !== undefined ? updatedData.type : oldTx.type;
  const newAmount = updatedData.amount !== undefined ? parseFloat(updatedData.amount) : oldTx.amount;

  if (newType === 'purchase') balance += newAmount;
  else if (newType === 'payment') balance -= newAmount;

  const updatedTx = {
    ...oldTx,
    type: newType,
    item: updatedData.item !== undefined ? updatedData.item : oldTx.item,
    amount: newAmount,
    notes: updatedData.notes !== undefined ? updatedData.notes : oldTx.notes,
    balance_after: balance,
    is_transfer: updatedData.is_transfer !== undefined ? (updatedData.is_transfer ? 1 : 0) : (updatedData.isTransfer !== undefined ? (updatedData.isTransfer ? 1 : 0) : oldTx.is_transfer),
    datetime: updatedData.datetime !== undefined ? updatedData.datetime : oldTx.datetime
  };

  if (db && typeof db.run === 'function') {
    try {
      db.run(
        "UPDATE transactions SET type=?, item=?, amount=?, notes=?, balance_after=?, is_transfer=?, datetime=? WHERE id=?;",
        [updatedTx.type, updatedTx.item, updatedTx.amount, updatedTx.notes, updatedTx.balance_after, updatedTx.is_transfer, updatedTx.datetime, numId]
      );
    } catch (e) {}
  }

  txs[index] = updatedTx;
  saveStoredTransactions(txs);
  await editCustomer(custId, { balance: balance });

  return updatedTx;
};

export const updateTransaction = editTransaction;

export const deleteTransaction = async (id) => {
  const numId = Number(id);
  const tx = await getTransactionById(numId);
  if (!tx) return false;

  const customer = await getCustomerById(tx.customer_id);
  if (customer) {
    let balance = customer.balance || 0;
    if (tx.type === 'purchase') balance -= tx.amount;
    else if (tx.type === 'payment') balance += tx.amount;
    await editCustomer(customer.id, { balance: balance });
  }

  if (db && typeof db.run === 'function') {
    try {
      db.run("DELETE FROM transactions WHERE id = ?;", [numId]);
    } catch (e) {}
  }

  let txs = getStoredTransactions();
  txs = txs.filter(t => t.id !== numId);
  saveStoredTransactions(txs);

  return true;
};

// ==========================================
// إحصائيات لوحة التحكم (Dashboard Stats Functions)
// ==========================================

export const getTotalCustomers = async () => {
  const customers = await getCustomers();
  return customers.length;
};

export const getTotalDebt = async () => {
  const customers = await getCustomers();
  return customers.reduce((sum, c) => sum + ((c.balance || 0) > 0 ? (c.balance || 0) : 0), 0);
};

export const getTodaySales = async () => {
  const txs = await getTransactions();
  const today = new Date().toISOString().slice(0, 10);
  return txs
    .filter(t => t.type === 'purchase' && t.datetime && t.datetime.slice(0, 10) === today)
    .reduce((sum, t) => sum + (t.amount || 0), 0);
};

export const getTodayPayments = async () => {
  const txs = await getTransactions();
  const today = new Date().toISOString().slice(0, 10);
  return txs
    .filter(t => t.type === 'payment' && t.datetime && t.datetime.slice(0, 10) === today)
    .reduce((sum, t) => sum + (t.amount || 0), 0);
};

export const getTotalPurchases = async () => {
  const txs = await getTransactions();
  return txs
    .filter(t => t.type === 'purchase')
    .reduce((sum, t) => sum + (t.amount || 0), 0);
};

export const getDebtorsCount = async () => {
  const customers = await getCustomers();
  return customers.filter(c => (c.balance || 0) > 0.01).length;
};

export default {
  initializeDB,
  getCustomers,
  getCustomerById,
  searchCustomers,
  addCustomer,
  editCustomer,
  updateCustomer,
  deleteCustomer,
  getTransactions,
  getAllTransactions,
  getTransactionById,
  addTransaction,
  editTransaction,
  updateTransaction,
  deleteTransaction,
  getTotalCustomers,
  getTotalDebt,
  getTodaySales,
  getTodayPayments,
  getTotalPurchases,
  getDebtorsCount
};
