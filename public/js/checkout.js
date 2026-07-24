async function prefillFromAccount() {
  try {
    const { loggedIn, customer } = await API.get("/api/customer/me");
    if (!loggedIn) return;
    const form = document.querySelector("#checkout-form");
    if (customer.name) form.customer_name.value = customer.name;
    if (customer.phone) form.phone.value = customer.phone;
    if (customer.address) form.address.value = customer.address;
    if (customer.city) form.city.value = customer.city;
  } catch (err) {
    // pas connecté, on continue en commande invité
  }
}

function renderSummary() {
  const items = CartStore.getAll();
  const lines = document.querySelector("#summary-lines");
  lines.innerHTML = items
    .map(
      (i) => `<div class="line"><span>${i.name}${i.size ? " (" + i.size + ")" : ""} × ${i.quantity}</span><span>${formatPrice(i.price * i.quantity)}</span></div>`
    )
    .join("");
  document.querySelector("#summary-total").textContent = formatPrice(CartStore.total());
}

document.querySelector("#checkout-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const items = CartStore.getAll();
  if (items.length === 0) {
    showToast("Votre panier est vide.");
    return;
  }
  const form = e.target;
  const data = Object.fromEntries(new FormData(form).entries());
  data.items = items.map((i) => ({
    product_id: i.product_id,
    size: i.size,
    quantity: i.quantity,
  }));

  const btn = document.querySelector("#submit-btn");
  btn.disabled = true;
  btn.textContent = "Envoi en cours…";

  try {
    const result = await API.post("/api/orders", data);
    CartStore.clear();
    document.querySelector("main").innerHTML = `
      <div class="empty-state" style="padding:100px 20px;">
        <h2 style="font-family:var(--display);color:var(--ink);">Merci, ${data.customer_name} !</h2>
        <p>Votre commande n°${result.order_id} a bien été enregistrée.<br/>
        Notre équipe vous contactera au ${data.phone} pour confirmer la livraison.</p>
        <a href="/" class="btn" style="margin-top:20px;">Retour à l'accueil</a>
      </div>
    `;
  } catch (err) {
    showToast(err.error || "Une erreur est survenue.");
    btn.disabled = false;
    btn.textContent = "Confirmer la commande";
  }
});

renderSummary();
prefillFromAccount();
