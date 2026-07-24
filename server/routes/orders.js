const express = require("express");
const db = require("../db");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

// POST /api/orders  (checkout, client-side, pas besoin d'être admin)
router.post("/orders", (req, res) => {
  const { customer_name, phone, address, city, notes, items } = req.body;

  if (!customer_name || !phone || !address || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Merci de remplir tous les champs et d'avoir au moins un article." });
  }

  const productStmt = db.prepare("SELECT * FROM products WHERE id = ?");
  let total = 0;
  const validItems = [];

  for (const it of items) {
    const p = productStmt.get(it.product_id);
    if (!p) continue;
    const qty = Math.max(1, parseInt(it.quantity) || 1);
    total += p.price * qty;
    validItems.push({
      product_id: p.id,
      product_name: p.name,
      size: it.size || "",
      quantity: qty,
      unit_price: p.price,
    });
  }

  if (validItems.length === 0) {
    return res.status(400).json({ error: "Panier invalide." });
  }

  const customerId = (req.session && req.session.customerId) || null;

  const insertOrder = db.prepare(
    `INSERT INTO orders (customer_name, phone, address, city, notes, total, customer_id)
     VALUES (?,?,?,?,?,?,?)`
  );
  const orderInfo = insertOrder.run(customer_name, phone, address, city || "", notes || "", total, customerId);
  const orderId = orderInfo.lastInsertRowid;

  const insertItem = db.prepare(
    `INSERT INTO order_items (order_id, product_id, product_name, size, quantity, unit_price)
     VALUES (?,?,?,?,?,?)`
  );
  validItems.forEach((it) =>
    insertItem.run(orderId, it.product_id, it.product_name, it.size, it.quantity, it.unit_price)
  );

  res.json({ ok: true, order_id: orderId, total });
});

// GET /api/orders (admin)
router.get("/orders", requireAdmin, (req, res) => {
  const orders = db.prepare("SELECT * FROM orders ORDER BY created_at DESC").all();
  const itemsStmt = db.prepare("SELECT * FROM order_items WHERE order_id = ?");
  const withItems = orders.map((o) => ({ ...o, items: itemsStmt.all(o.id) }));
  res.json(withItems);
});

// GET /api/orders/:id (admin, ou le client propriétaire de la commande — utilisé pour facture/reçu)
router.get("/orders/:id", (req, res) => {
  const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(req.params.id);
  if (!order) return res.status(404).json({ error: "Commande introuvable." });

  const isAdmin = !!(req.session && req.session.isAdmin);
  const isOwner = !!(req.session && req.session.customerId && order.customer_id === req.session.customerId);
  if (!isAdmin && !isOwner) {
    return res.status(401).json({ error: "Non autorisé." });
  }

  const items = db.prepare("SELECT * FROM order_items WHERE order_id = ?").all(order.id);
  res.json({ ...order, items });
});

// PUT /api/orders/:id/status (admin)
router.put("/orders/:id/status", requireAdmin, (req, res) => {
  const { status } = req.body;
  db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, req.params.id);
  res.json({ ok: true });
});

module.exports = router;
