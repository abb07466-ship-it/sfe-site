const path = require("path");
const Database = require("better-sqlite3");

const dbPath = path.join(__dirname, "..", "data", "sfe.db");
require("fs").mkdirSync(path.join(__dirname, "..", "data"), { recursive: true });

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");

db.exec(`
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  price REAL NOT NULL,
  old_price REAL,
  category_id INTEGER REFERENCES categories(id),
  image_url TEXT,
  sizes TEXT DEFAULT '',
  colors TEXT DEFAULT '',
  stock INTEGER DEFAULT 0,
  featured INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  city TEXT,
  notes TEXT,
  total REAL NOT NULL,
  status TEXT DEFAULT 'nouvelle',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id),
  product_name TEXT NOT NULL,
  size TEXT,
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT,
  auth_provider TEXT DEFAULT 'local',
  google_id TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
`);

/* ---------- Migrations légères (pour les bases déjà existantes) ---------- */
function columnExists(table, column) {
  return db
    .prepare(`PRAGMA table_info(${table})`)
    .all()
    .some((c) => c.name === column);
}

if (!columnExists("products", "sort_order")) {
  db.exec(`ALTER TABLE products ADD COLUMN sort_order INTEGER DEFAULT 0`);
  db.exec(`UPDATE products SET sort_order = id`);
}

if (!columnExists("orders", "customer_id")) {
  db.exec(`ALTER TABLE orders ADD COLUMN customer_id INTEGER REFERENCES customers(id)`);
}

module.exports = db;
