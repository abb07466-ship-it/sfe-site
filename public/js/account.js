const statusLabels = {
  "nouvelle": "Nouvelle",
  "en préparation": "En préparation",
  "expédiée": "Expédiée",
  "livrée": "Livrée",
  "annulée": "Annulée",
};

async function checkAccountAuth() {
  const { loggedIn, customer } = await API.get("/api/customer/me");
  if (loggedIn) {
    document.querySelector("#auth-view").style.display = "none";
    document.querySelector("#app-view").style.display = "block";
    document.querySelector("#account-name").textContent = customer.name;
    document.querySelector("#account-email").textContent = customer.email;
    loadMyOrders();
  } else {
    document.querySelector("#auth-view").style.display = "block";
    document.querySelector("#app-view").style.display = "none";
  }
}

/* ---------------- Tabs ---------------- */
document.querySelectorAll(".account-tabs button").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".account-tabs button").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    const isLogin = btn.dataset.tab === "login";
    document.querySelector("#login-form").style.display = isLogin ? "block" : "none";
    document.querySelector("#register-form").style.display = isLogin ? "none" : "block";
  });
});

/* ---------------- Login / Register / Logout ---------------- */
document.querySelector("#login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());
  document.querySelector("#login-error").textContent = "";
  try {
    await API.post("/api/customer/login", data);
    checkAccountAuth();
  } catch (err) {
    document.querySelector("#login-error").textContent = err.error || "Erreur de connexion.";
  }
});

document.querySelector("#register-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());
  document.querySelector("#register-error").textContent = "";
  try {
    await API.post("/api/customer/register", data);
    checkAccountAuth();
  } catch (err) {
    document.querySelector("#register-error").textContent = err.error || "Erreur lors de la création du compte.";
  }
});

document.querySelector("#logout-btn").addEventListener("click", async () => {
  await API.post("/api/customer/logout", {});
  checkAccountAuth();
});

/* ---------------- My orders ---------------- */
async function loadMyOrders() {
  const orders = await API.get("/api/customer/orders");
  const list = document.querySelector("#my-orders-list");
  const empty = document.querySelector("#my-orders-empty");

  if (orders.length === 0) {
    list.innerHTML = "";
    empty.style.display = "block";
    return;
  }
  empty.style.display = "none";

  list.innerHTML = orders
    .map(
      (o) => `
    <div class="my-order-card">
      <div class="row1">
        <span class="num">Commande #${o.id}</span>
        <span class="status">${statusLabels[o.status] || o.status}</span>
      </div>
      <div class="meta">${new Date(o.created_at).toLocaleDateString("fr-FR")} · ${formatPrice(o.total)}</div>
      <div class="items">
        ${o.items.map((it) => `${it.product_name}${it.size ? " (" + it.size + ")" : ""} × ${it.quantity}`).join("<br/>")}
      </div>
      <div class="docs">
        <a href="/invoice.html?order=${o.id}&type=facture" target="_blank">Facture</a>
        <a href="/invoice.html?order=${o.id}&type=recu" target="_blank">Reçu</a>
      </div>
    </div>`
    )
    .join("");
}

checkAccountAuth();
