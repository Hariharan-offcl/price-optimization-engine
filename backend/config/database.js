const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, '../database.sqlite');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to SQLite database:', err.message);
  } else {
    console.log('Connected to the SQLite database.');
  }
});

// Initialize database schema and mock data
const initDB = () => {
  db.serialize(() => {
    // Products Table
    db.run(`CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      sku TEXT UNIQUE NOT NULL,
      category TEXT,
      price REAL NOT NULL,
      cost REAL NOT NULL,
      inventory INTEGER NOT NULL,
      elasticity REAL,
      status TEXT
    )`);

    // Check if empty and seed
    db.get("SELECT count(*) as count FROM products", (err, row) => {
      if (!err && row.count === 0) {
        console.log('Seeding mock products data...');
        const stmt = db.prepare(`INSERT INTO products (name, sku, category, price, cost, inventory, elasticity, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
        
        stmt.run('UltraHD Smart TV', 'TV-001', 'Electronics', 899.99, 650.00, 42, -1.8, 'Healthy');
        stmt.run('Wireless Earbuds X', 'AU-042', 'Audio', 129.99, 45.00, 156, -2.4, 'Optimize');
        stmt.run('Pro-Gaming Mouse', 'PC-991', 'Computing', 79.99, 25.00, 89, -1.2, 'Stable');
        stmt.run('Smart Home Hub', 'SH-202', 'Home', 199.99, 120.00, 31, -1.5, 'Out of Stock');
        
        stmt.finalize();
      }
    });
  });
};

initDB();

module.exports = db;
