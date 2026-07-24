const express = require("express");
const db = require("../db");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

function slugify(str) {
  return str
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

// GET /api/categories
router.get("/categories", (req, res) => {
  const cats = db.prepare("SELECT * FROM categories ORDER BY name").all();
  res.json(cats);
});

router.post("/categories", requireAdmin, (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: "Le nom est obligatoire." });
  const slug = slugify(name);
  try {
    const info = db
      .prepare("INSERT INTO categories (name, slug) VALUES (?, ?)")
      .run(name, slug);
    res.json({ id: info.lastInsertRowid, name, slug });
  } catch (e) {
    res.status(400).json({ error: "Cette catégorie existe déjà." });
  }
});

router.delete("/categories/:id", requireAdmin, (req, res) => {
  db.prepare("DELETE FROM categories WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

// GET /api/products?category=slug&search=...&featured=1
router.get("/products", (req, res) => {
  const { category, search, featured } = req.query;
  let sql = `
    SELECT p.*, c.name AS category_name, c.slug AS category_slug
    FROM products p LEFT JOIN categories c ON p.category_id = c.id
    WHERE 1=1
  `;
  const params = [];
  if (category) {
    sql += " AND c.slug = ?";
    params.push(category);
  }
  if (search) {
    sql += " AND p.name LIKE ?";
    params.push(`%${search}%`);
  }
  if (featured) {
    sql += " AND p.featured = 1";
  }
  sql += " ORDER BY p.sort_order ASC, p.created_at DESC";
  const rows = db.prepare(sql).all(...params);
  res.json(rows);
});

// GET /api/products/:slug
router.get("/products/:slug", (req, res) => {
  const row = db
    .prepare(
      `SELECT p.*, c.name AS category_name, c.slug AS category_slug
       FROM products p LEFT JOIN categories c ON p.category_id = c.id
       WHERE p.slug = ?`
    )
    .get(req.params.slug);
  if (!row) return res.status(404).json({ error: "Produit introuvable." });
  res.json(row);
});

// POST /api/products (admin)
router.post("/products", requireAdmin, (req, res) => {
  const {
    name,
    description,
    price,
    old_price,
    category_id,
    image_url,
    sizes,
    colors,
    stock,
    featured,
  } = req.body;

  if (!name || !price) {
    return res.status(400).json({ error: "Le nom et le prix sont obligatoires." });
  }

  const slug = slugify(name) + "-" + Date.now().toString(36);
  const maxOrder = db.prepare("SELECT MAX(sort_order) AS m FROM products").get();
  const nextOrder = (maxOrder && maxOrder.m ? maxOrder.m : 0) + 1;

  const info = db
    .prepare(
      `INSERT INTO products
      (name, slug, description, price, old_price, category_id, image_url, sizes, colors, stock, featured, sort_order)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
    )
    .run(
      name,
      slug,
      description || "",
      price,
      old_price || null,
      category_id || null,
      image_url || "",
      sizes || "",
      colors || "",
      stock || 0,
      featured ? 1 : 0,
      nextOrder
    );

  res.json({ id: info.lastInsertRowid, slug });
});

// PUT /api/products/:id (admin)
router.put("/products/:id", requireAdmin, (req, res) => {
  const {
    name,
    description,
    price,
    old_price,
    category_id,
    image_url,
    sizes,
    colors,
    stock,
    featured,
  } = req.body;

  db.prepare(
    `UPDATE products SET
      name=?, description=?, price=?, old_price=?, category_id=?,
      image_url=?, sizes=?, colors=?, stock=?, featured=?
     WHERE id=?`
  ).run(
    name,
    description || "",
    price,
    old_price || null,
    category_id || null,
    image_url || "",
    sizes || "",
    colors || "",
    stock || 0,
    featured ? 1 : 0,
    req.params.id
  );

  res.json({ ok: true });
});

// PUT /api/products/:id/move (admin) — body: { direction: "up" | "down" }
// Permet à l'admin de choisir l'ordre d'affichage des produits sur le site.
router.put("/products/:id/move", requireAdmin, (req, res) => {
  const { direction } = req.body;
  const all = db.prepare("SELECT id, sort_order FROM products ORDER BY sort_order ASC, id ASC").all();
  const index = all.findIndex((p) => p.id == req.params.id);
  if (index === -1) return res.status(404).json({ error: "Produit introuvable." });

  const targetIndex = direction === "up" ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= all.length) {
    return res.json({ ok: true }); // déjà en première/dernière position
  }

  const current = all[index];
  const target = all[targetIndex];

  const update = db.prepare("UPDATE products SET sort_order = ? WHERE id = ?");
  const swap = db.transaction(() => {
    update.run(target.sort_order, current.id);
    update.run(current.sort_order, target.id);
  });
  swap();

  res.json({ ok: true });
});

// DELETE /api/products/:id (admin)
router.delete("/products/:id", requireAdmin, (req, res) => {
  db.prepare("DELETE FROM products WHERE id = ?").run(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
