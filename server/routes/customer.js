const express = require("express");
const db = require("../db");
const { hashPassword, verifyPassword } = require("../utils/password");
const { requireCustomer } = require("../middleware/auth");

const router = express.Router();

function publicCustomer(c) {
  if (!c) return null;
  return { id: c.id, name: c.name, email: c.email, phone: c.phone, address: c.address, city: c.city };
}

// POST /api/customer/register
router.post("/register", (req, res) => {
  const { name, email, password, phone, address, city } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ error: "Nom, email et mot de passe sont obligatoires." });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "Le mot de passe doit contenir au moins 6 caractères." });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = db.prepare("SELECT id FROM customers WHERE email = ?").get(normalizedEmail);
  if (existing) {
    return res.status(400).json({ error: "Un compte existe déjà avec cet email." });
  }

  const password_hash = hashPassword(password);
  const info = db
    .prepare(
      `INSERT INTO customers (name, email, password_hash, auth_provider, phone, address, city)
       VALUES (?, ?, ?, 'local', ?, ?, ?)`
    )
    .run(name, normalizedEmail, password_hash, phone || "", address || "", city || "");

  req.session.customerId = info.lastInsertRowid;
  const customer = db.prepare("SELECT * FROM customers WHERE id = ?").get(info.lastInsertRowid);
  res.json({ ok: true, customer: publicCustomer(customer) });
});

// POST /api/customer/login
router.post("/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email et mot de passe requis." });
  }
  const normalizedEmail = email.trim().toLowerCase();
  const customer = db.prepare("SELECT * FROM customers WHERE email = ?").get(normalizedEmail);

  if (!customer || customer.auth_provider !== "local" || !verifyPassword(password, customer.password_hash)) {
    return res.status(401).json({ error: "Email ou mot de passe incorrect." });
  }

  req.session.customerId = customer.id;
  res.json({ ok: true, customer: publicCustomer(customer) });
});

// POST /api/customer/logout
router.post("/logout", (req, res) => {
  if (req.session) req.session.customerId = null;
  res.json({ ok: true });
});

// GET /api/customer/me
router.get("/me", (req, res) => {
  if (!req.session || !req.session.customerId) {
    return res.json({ loggedIn: false });
  }
  const customer = db.prepare("SELECT * FROM customers WHERE id = ?").get(req.session.customerId);
  if (!customer) {
    req.session.customerId = null;
    return res.json({ loggedIn: false });
  }
  res.json({ loggedIn: true, customer: publicCustomer(customer) });
});

// GET /api/customer/orders (les commandes du client connecté)
router.get("/orders", requireCustomer, (req, res) => {
  const orders = db
    .prepare("SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC")
    .all(req.session.customerId);
  const itemsStmt = db.prepare("SELECT * FROM order_items WHERE order_id = ?");
  const withItems = orders.map((o) => ({ ...o, items: itemsStmt.all(o.id) }));
  res.json(withItems);
});

module.exports = router;
