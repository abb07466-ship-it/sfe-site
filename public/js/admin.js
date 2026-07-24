let categories = [];

async function checkAuth() {
  const { isAdmin } = await API.get("/api/auth/me");
  if (isAdmin) {
    document.querySelector("#login-view").style.display = "none";
    document.querySelector("#app-view").style.display = "flex";
    await loadCategories();
    showView("products");
  } else {
    document.querySelector("#login-view").style.display = "flex";
    document.querySelector("#app-view").style.display = "none";
  }
}

document.querySelector("#login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());
  try {
    await API.post("/api/auth/login", data);
    checkAuth();
  } catch (err) {
    document.querySelector("#login-error").textContent = err.error || "Erreur de connexion.";
  }
});

document.querySelector("#logout-btn").addEventListener("click", async () => {
  await API.post("/api/auth/logout", {});
  checkAuth();
});

document.querySelectorAll(".admin-sidebar nav a[data-view]").forEach((a) => {
  a.addEventListener("click", (e) => {
    e.preventDefault();
    document.querySelectorAll(".admin-sidebar nav a").forEach((el) => el.classList.remove("active"));
    a.classList.add("active");
    showView(a.dataset.view);
  });
});

function showView(name) {
  ["dashboard", "products", "orders", "categories"].forEach((v) => {
    document.querySelector(`#view-${v}`).style.display = v === name ? "block" : "none";
  });
  if (name === "dashboard") loadDashboard();
  if (name === "products") loadProducts();
  if (name === "orders") loadOrders();
  if (name === "categories") renderCategories();
}

/* ---------------- Dashboard ---------------- */
async function loadDashboard() {
  const stats = await API.get("/api/admin/stats");

  const statCards = [
    { label: "Ventes totales", value: formatPrice(stats.total_revenue) },
    { label: "Commandes", value: stats.orders_count },
    { label: "Panier moyen", value: formatPrice(stats.avg_order_value) },
    { label: "Clients inscrits", value: stats.customers_count },
  ];
  document.querySelector("#stat-grid").innerHTML = statCards
    .map((s) => `<div class="stat-card"><div class="stat-value">${s.value}</div><div class="stat-label">${s.label}</div></div>`)
    .join("");

  document.querySelector("#top-products-tbody").innerHTML = stats.top_products.length
    ? stats.top_products
        .map(
          (p) => `<tr><td>${escapeHtml(p.product_name)}</td><td>${p.quantity_sold}</td><td>${formatPrice(p.revenue)}</td></tr>`
        )
        .join("")
    : `<tr><td colspan="3" class="admin-sub">Aucune vente pour l'instant.</td></tr>`;

  document.querySelector("#recent-orders-tbody").innerHTML = stats.recent_orders.length
    ? stats.recent_orders
        .map(
          (o) => `<tr><td>#${o.id}</td><td>${escapeHtml(o.customer_name)}</td><td>${formatPrice(o.total)}</td><td>${o.status}</td></tr>`
        )
        .join("")
    : `<tr><td colspan="4" class="admin-sub">Aucune commande pour l'instant.</td></tr>`;

  document.querySelector("#low-stock-tbody").innerHTML = stats.low_stock_products.length
    ? stats.low_stock_products
        .map((p) => `<tr><td>${escapeHtml(p.name)}</td><td class="stock-low">${p.stock}</td></tr>`)
        .join("")
    : `<tr><td colspan="2" class="admin-sub">Aucun produit en stock faible.</td></tr>`;
}

/* ---------------- Categories ---------------- */
async function loadCategories() {
  categories = await API.get("/api/categories");
}

function renderCategories() {
  const tbody = document.querySelector("#categories-tbody");
  tbody.innerHTML = categories
    .map(
      (c) => `<tr><td>${c.name}</td><td>${c.slug}</td>
      <td class="a-actions"><button class="del" data-id="${c.id}">Supprimer</button></td></tr>`
    )
    .join("");
}

document.querySelector("#add-category-btn").addEventListener("click", async () => {
  const input = document.querySelector("#new-category-input");
  const name = input.value.trim();
  if (!name) return;
  try {
    await API.post("/api/categories", { name });
    input.value = "";
    await loadCategories();
    renderCategories();
    showToast("Catégorie ajoutée.");
  } catch (err) {
    showToast(err.error || "Erreur.");
  }
});

document.querySelector("#categories-tbody").addEventListener("click", async (e) => {
  const btn = e.target.closest("button.del");
  if (!btn) return;
  if (!confirm("Supprimer cette catégorie ?")) return;
  await API.del(`/api/categories/${btn.dataset.id}`);
  await loadCategories();
  renderCategories();
});

/* ---------------- Products ---------------- */
let productSearch = "";

async function loadProducts() {
  const products = await API.get("/api/products?" + new URLSearchParams({ search: productSearch }));
  const tbody = document.querySelector("#products-tbody");
  tbody.innerHTML = products
    .map(
      (p) => `
    <tr>
      <td class="a-move">
        <button class="move-up" data-id="${p.id}" title="Faire remonter">▲</button>
        <button class="move-down" data-id="${p.id}" title="Faire descendre">▼</button>
      </td>
      <td><img src="${p.image_url || ""}" /></td>
      <td>${p.name}</td>
      <td>${p.category_name || "—"}</td>
      <td>${formatPrice(p.price)}</td>
      <td class="${p.stock <= 5 ? "stock-low" : ""}">${p.stock}</td>
      <td class="a-actions">
        <button class="edit" data-id="${p.id}">Modifier</button>
        <button class="del" data-id="${p.id}">Supprimer</button>
      </td>
    </tr>`
    )
    .join("");
}

document.querySelector("#product-search").addEventListener("input", (e) => {
  productSearch = e.target.value.trim();
  clearTimeout(window._pTimer);
  window._pTimer = setTimeout(loadProducts, 250);
});

document.querySelector("#products-tbody").addEventListener("click", async (e) => {
  const editBtn = e.target.closest("button.edit");
  const delBtn = e.target.closest("button.del");
  const upBtn = e.target.closest("button.move-up");
  const downBtn = e.target.closest("button.move-down");
  if (upBtn) {
    await API.put(`/api/products/${upBtn.dataset.id}/move`, { direction: "up" });
    loadProducts();
    return;
  }
  if (downBtn) {
    await API.put(`/api/products/${downBtn.dataset.id}/move`, { direction: "down" });
    loadProducts();
    return;
  }
  if (editBtn) {
    const products = await API.get("/api/products?" + new URLSearchParams({ search: productSearch }));
    const p = products.find((x) => x.id == editBtn.dataset.id);
    openProductModal(p);
  }
  if (delBtn) {
    if (!confirm("Supprimer ce produit ?")) return;
    await API.del(`/api/products/${delBtn.dataset.id}`);
    loadProducts();
  }
});

document.querySelector("#add-product-btn").addEventListener("click", () => openProductModal(null));

function openProductModal(product) {
  const isEdit = !!product;
  const root = document.querySelector("#modal-root");
  root.innerHTML = `
    <div class="a-modal-backdrop">
      <div class="a-modal">
        <h2>${isEdit ? "Modifier le produit" : "Nouveau produit"}</h2>
        <form id="product-form">
          <div class="a-field">
            <label>Nom</label>
            <input type="text" name="name" value="${product ? escapeHtml(product.name) : ""}" required />
          </div>
          <div class="a-field">
            <label>Description</label>
            <textarea name="description" rows="3">${product ? escapeHtml(product.description || "") : ""}</textarea>
          </div>
          <div class="a-field-row">
            <div class="a-field">
              <label>Prix (DT)</label>
              <input type="number" step="0.01" name="price" value="${product ? product.price : ""}" required />
            </div>
            <div class="a-field">
              <label>Ancien prix (promo)</label>
              <input type="number" step="0.01" name="old_price" value="${product && product.old_price ? product.old_price : ""}" />
            </div>
          </div>
          <div class="a-field">
            <label>Catégorie</label>
            <select name="category_id">
              <option value="">—</option>
              ${categories.map((c) => `<option value="${c.id}" ${product && product.category_id == c.id ? "selected" : ""}>${c.name}</option>`).join("")}
            </select>
          </div>
          <div class="a-field">
            <label>URL de l'image</label>
            <input type="text" name="image_url" value="${product ? escapeHtml(product.image_url || "") : ""}" />
          </div>
          <div class="a-field-row">
            <div class="a-field">
              <label>Tailles (séparées par virgule)</label>
              <input type="text" name="sizes" value="${product ? escapeHtml(product.sizes || "") : ""}" placeholder="S,M,L,XL" />
            </div>
            <div class="a-field">
              <label>Couleurs</label>
              <input type="text" name="colors" value="${product ? escapeHtml(product.colors || "") : ""}" placeholder="Noir,Blanc" />
            </div>
          </div>
          <div class="a-field-row">
            <div class="a-field">
              <label>Stock</label>
              <input type="number" name="stock" value="${product ? product.stock : 0}" />
            </div>
            <div class="a-field">
              <label>Mis en avant ?</label>
              <select name="featured">
                <option value="0" ${product && !product.featured ? "selected" : ""}>Non</option>
                <option value="1" ${product && product.featured ? "selected" : ""}>Oui</option>
              </select>
            </div>
          </div>
          <div class="a-modal-actions">
            <button type="button" class="a-btn ghost" id="modal-cancel">Annuler</button>
            <button type="submit" class="a-btn ochre">${isEdit ? "Enregistrer" : "Créer"}</button>
          </div>
        </form>
      </div>
    </div>
  `;

  document.querySelector("#modal-cancel").addEventListener("click", closeModal);
  document.querySelector("#product-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    try {
      if (isEdit) {
        await API.put(`/api/products/${product.id}`, data);
      } else {
        await API.post("/api/products", data);
      }
      closeModal();
      loadProducts();
      showToast(isEdit ? "Produit mis à jour." : "Produit créé.");
    } catch (err) {
      showToast(err.error || "Erreur.");
    }
  });
}

function closeModal() {
  document.querySelector("#modal-root").innerHTML = "";
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ---------------- Orders ---------------- */
async function loadOrders() {
  const orders = await API.get("/api/orders");
  const tbody = document.querySelector("#orders-tbody");
  const statuses = ["nouvelle", "en préparation", "expédiée", "livrée", "annulée"];
  tbody.innerHTML = orders
    .map(
      (o) => `
    <tr>
      <td>#${o.id}</td>
      <td>${escapeHtml(o.customer_name)}</td>
      <td>${escapeHtml(o.phone)}</td>
      <td>${escapeHtml(o.address)}${o.city ? ", " + escapeHtml(o.city) : ""}</td>
      <td>${formatPrice(o.total)}</td>
      <td>
        <select class="status-select" data-id="${o.id}">
          ${statuses.map((s) => `<option value="${s}" ${o.status === s ? "selected" : ""}>${s}</option>`).join("")}
        </select>
      </td>
      <td class="a-actions">
        <a href="/invoice.html?order=${o.id}&type=facture" target="_blank">Facture</a>
        <a href="/invoice.html?order=${o.id}&type=recu" target="_blank">Reçu</a>
      </td>
      <td class="a-actions"><button class="edit" data-toggle="${o.id}">Détails</button></td>
    </tr>
    <tr class="order-details" id="details-${o.id}" style="display:none;">
      <td colspan="8" style="background:#faf9f5;">
        ${o.items.map((it) => `${it.product_name}${it.size ? " (" + it.size + ")" : ""} × ${it.quantity} — ${formatPrice(it.unit_price * it.quantity)}`).join("<br/>")}
        ${o.notes ? `<br/><em>Note: ${escapeHtml(o.notes)}</em>` : ""}
      </td>
    </tr>`
    )
    .join("");
}

document.querySelector("#orders-tbody").addEventListener("change", async (e) => {
  if (!e.target.classList.contains("status-select")) return;
  await API.put(`/api/orders/${e.target.dataset.id}/status`, { status: e.target.value });
  showToast("Statut mis à jour.");
});

document.querySelector("#orders-tbody").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-toggle]");
  if (!btn) return;
  const row = document.querySelector(`#details-${btn.dataset.toggle}`);
  row.style.display = row.style.display === "none" ? "table-row" : "none";
});

checkAuth();
