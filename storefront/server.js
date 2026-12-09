const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const session = require('express-session');
const path = require('path');

const app = express();
const db = new sqlite3.Database('./store.db');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'local_dev_secret_key_9812',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 86400000 }
}));

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    price REAL NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    image TEXT NOT NULL,
    stock INTEGER NOT NULL
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    items TEXT NOT NULL,
    total REAL NOT NULL,
    address TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  )`);

  db.get("SELECT COUNT(*) AS count FROM products", (err, row) => {
    if (row.count === 0) {
      const stmt = db.prepare("INSERT INTO products (title, price, category, description, image, stock) VALUES (?, ?, ?, ?, ?, ?)");
      const items = [
        ["Heavyweight Canvas Tote", 38.00, "Bags", "18oz unbleached cotton duck canvas with reinforced web handles and interior slip pocket.", "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=600&q=80", 24],
        ["Ceramic Pour-Over Dripper", 29.50, "Kitchen", "Ribbed stoneware cone designed for even extraction. Fits standard 02 paper filters.", "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80", 15],
        ["Merino Ribbed Beanie", 32.00, "Apparel", "100% extra-fine merino wool knit in a dense fisherman rib. Naturally breathable.", "https://images.unsplash.com/photo-1576871337632-b9aef4c17ab9?auto=format&fit=crop&w=600&q=80", 40],
        ["Brass Desk Ruler 30cm", 24.00, "Stationery", "Solid unlacquered brass straightedge with deep etched metric and imperial markings.", "https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=600&q=80", 18],
        ["Linen Kitchen Apron", 46.00, "Kitchen", "Washed European flax linen with cross-back straps and deep front utility pockets.", "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=600&q=80", 12],
        ["Stoneware Mug Set", 42.00, "Kitchen", "Pair of wheel-thrown 10oz mugs finished in a speckled matte oatmeal glaze.", "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=600&q=80", 20]
      ];
      items.forEach(item => stmt.run(item));
      stmt.finalize();
    }
  });
});

app.get('/api/products', (req, res) => {
  db.all("SELECT * FROM products", [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.get('/api/products/:id', (req, res) => {
  db.get("SELECT * FROM products WHERE id = ?", [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(row);
  });
});

app.post('/api/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: "All fields required" });
  const hash = bcrypt.hashSync(password, 10);
  db.run("INSERT INTO users (name, email, password) VALUES (?, ?, ?)", [name, email, hash], function(err) {
    if (err) return res.status(400).json({ error: "Email already registered" });
    req.session.userId = this.lastID;
    req.session.userName = name;
    res.json({ id: this.lastID, name, email });
  });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  db.get("SELECT * FROM users WHERE email = ?", [email], (err, user) => {
    if (err || !user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    req.session.userId = user.id;
    req.session.userName = user.name;
    res.json({ id: user.id, name: user.name, email: user.email });
  });
});

app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ ok: true });
});

app.get('/api/me', (req, res) => {
  if (!req.session.userId) return res.json(null);
  res.json({ id: req.session.userId, name: req.session.userName });
});

app.post('/api/orders', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: "Login required to place order" });
  const { items, total, address } = req.body;
  if (!items || !items.length || !address) return res.status(400).json({ error: "Invalid order data" });

  db.run(
    "INSERT INTO orders (user_id, items, total, address) VALUES (?, ?, ?, ?)",
    [req.session.userId, JSON.stringify(items), total, address],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      items.forEach(item => {
        db.run("UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?", [item.qty, item.id]);
      });
      res.json({ orderId: this.lastID });
    }
  );
});

app.get('/api/orders', (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: "Unauthorized" });
  db.all("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC", [req.session.userId], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows.map(r => ({ ...r, items: JSON.parse(r.items) })));
  });
});

app.listen(5000, () => {
  console.log('Running on http://localhost:5000');
});
