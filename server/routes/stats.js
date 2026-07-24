const express = require("express");
const db = require("../db");
const { requireAdmin } = require("../middleware/auth");

const router = express.Router();

// GET /api/admin/stats (admin) — tableau de bord: ventes, commandes, produits top
router.get("/admin/stats", requireAdmin, (req, res) => {
  const ordersCount = db.prepare("SELECT COUNT(*) AS n FROM orders").get().n;

  const revenueRow = db
    .prepare("SELECT COALESCE(SUM(total), 0) AS s FROM orders WHERE status != 'annulée'")
    .get();
  const totalRevenue = revenueRow.s;

  const avgOrderValue = ordersCount > 0 ? totalRevenue / ordersCount : 0;

  const ordersByStatus = db
    .prepare("SELECT status, COUNT(*) AS n FROM orders GROUP BY status")
    .all();

  const topProducts = db
    .prepare(
      `SELECT product_name,
              SUM(quantity) AS quantity_sold,
              SUM(quantity * unit_price) AS revenue
       FROM order_items
       GROUP BY product_name
       ORDER BY quantity_sold DESC
       LIMIT 5`
    )
    .all();

  const lowStockProducts = db
    .prepare("SELECT id, name, stock FROM products WHERE stock <= 5 ORDER BY stock ASC LIMIT 10")
    .all();

  const recentOrders = db
    .prepare("SELECT id, customer_name, total, status, created_at FROM orders ORDER BY created_at DESC LIMIT 5")
    .all();

  const customersCount = db.prepare("SELECT COUNT(*) AS n FROM customers").get().n;

  res.json({
    orders_count: ordersCount,
    total_revenue: totalRevenue,
    avg_order_value: avgOrderValue,
    orders_by_status: ordersByStatus,
    top_products: topProducts,
    low_stock_products: lowStockProducts,
    recent_orders: recentOrders,
    customers_count: customersCount,
  });
});

module.exports = router;
