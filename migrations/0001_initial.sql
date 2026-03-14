CREATE TABLE receipts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  purchase_date TEXT,
  purchase_time TEXT,
  store_name TEXT NOT NULL,
  total_amount INTEGER,
  tax_amount INTEGER,
  payment_method TEXT,
  raw_extracted_text TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE receipt_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  receipt_id INTEGER NOT NULL REFERENCES receipts(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL,
  quantity INTEGER DEFAULT 1,
  unit_price INTEGER,
  subtotal INTEGER
);
