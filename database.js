const { DatabaseSync } = require('node:sqlite');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'vastre.db');
const raw = new DatabaseSync(dbPath);
raw.exec('PRAGMA journal_mode = WAL;');

// Thin wrapper so the rest of the app can keep using the familiar
// db.prepare(sql).run/get/all(...) pattern (same shape as better-sqlite3).
const db = {
  exec: (sql) => raw.exec(sql),
  prepare: (sql) => {
    const stmt = raw.prepare(sql);
    return {
      run: (...params) => stmt.run(...params),
      get: (...params) => stmt.get(...params),
      all: (...params) => stmt.all(...params),
    };
  },
  // Simple manual transaction helper (node:sqlite has no built-in .transaction()).
  transaction: (fn) => {
    return (...args) => {
      raw.exec('BEGIN');
      try {
        const result = fn(...args);
        raw.exec('COMMIT');
        return result;
      } catch (err) {
        raw.exec('ROLLBACK');
        throw err;
      }
    };
  },
};

// ---------- Schema ----------
db.exec(`
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price INTEGER NOT NULL,
  mrp INTEGER NOT NULL,
  description TEXT DEFAULT '',
  color TEXT DEFAULT '#c9a24b',
  image_path TEXT DEFAULT '',
  stock INTEGER DEFAULT 20,
  rating REAL DEFAULT 4.3,
  reviews INTEGER DEFAULT 50,
  active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_code TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT, state TEXT, pincode TEXT, address_type TEXT,
  payment_method TEXT NOT NULL,
  payment_status TEXT DEFAULT 'pending',
  order_status TEXT DEFAULT 'placed',
  subtotal INTEGER NOT NULL,
  delivery_fee INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id),
  product_id INTEGER NOT NULL,
  product_name TEXT NOT NULL,
  price INTEGER NOT NULL,
  qty INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL
);
`);

// ---------- Seed default admin (only if none exists) ----------
const adminCount = db.prepare('SELECT COUNT(*) AS c FROM admins').get().c;
if (adminCount === 0) {
  const defaultUser = process.env.ADMIN_USER || 'admin';
  const defaultPass = process.env.ADMIN_PASS || 'vastre@123';
  const hash = bcrypt.hashSync(defaultPass, 10);
  db.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)').run(defaultUser, hash);
  console.log(`\nAdmin account created -> username: ${defaultUser} / password: ${defaultPass}`);
  console.log('IMPORTANT: change this password after first login.\n');
}

// ---------- Seed products (only if table empty) ----------
const productCount = db.prepare('SELECT COUNT(*) AS c FROM products').get().c;
if (productCount === 0) {
  const seed = [
    ["Rosé Trail Evening Gown","Gowns",2799,4999,"#e2a2b6"],
    ["Champagne Sequin Gown","Gowns",3299,5999,"#c9a24b"],
    ["Midnight Bloom Gown","Gowns",2499,4499,"#8a9b7c"],
    ["Banarasi Silk Saree","Sarees",1899,3499,"#b98fae"],
    ["Chiffon Floral Saree","Sarees",999,1899,"#d98c6b"],
    ["Organza Zari Saree","Sarees",2199,3999,"#7c93b0"],
    ["Bridal Maroon Lehenga","Lehengas",4999,8999,"#c96f6f"],
    ["Pastel Georgette Lehenga","Lehengas",3599,6499,"#a68a52"],
    ["Anarkali Kurti Set","Kurtis",1299,2199,"#e2a2b6"],
    ["Cotton Printed Kurti","Kurtis",699,1199,"#c9a24b"],
    ["Straight-Cut Ethnic Set","Kurtis",1099,1899,"#8a9b7c"],
    ["Satin Wrap Midi Dress","Western Wear",1599,2799,"#b98fae"],
    ["Floral Sundress","Western Wear",999,1699,"#d98c6b"],
    ["Blush Off-Shoulder Gown","Gowns",2999,5499,"#7c93b0"],
    ["Gold Zari Border Saree","Sarees",1599,2899,"#c96f6f"],
    ["Tiered Ruffle Dress","Western Wear",1399,2399,"#a68a52"],
  ];
  const insert = db.prepare(`INSERT INTO products (name, category, price, mrp, color, rating, reviews) VALUES (?,?,?,?,?,?,?)`);
  const tx = db.transaction((rows) => {
    for (const r of rows) {
      insert.run(r[0], r[1], r[2], r[3], r[4], Number((4 + Math.random()*0.8).toFixed(1)), Math.floor(50 + Math.random()*1200));
    }
  });
  tx(seed);
  console.log('Seeded starter catalog of 16 products.');
}

module.exports = db;
