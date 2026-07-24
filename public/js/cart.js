function renderCart() {
  const items = CartStore.getAll();
  const rowsEl = document.querySelector("#cart-rows");
  const emptyEl = document.querySelector("#cart-empty");
  const summaryEl = document.querySelector("#cart-summary");
  const actionsEl = document.querySelector("#cart-actions");

  if (items.length === 0) {
    rowsEl.innerHTML = "";
    emptyEl.style.display = "block";
    summaryEl.style.display = "none";
    actionsEl.style.display = "none";
    return;
  }

  emptyEl.style.display = "none";
  summaryEl.style.display = "flex";
  actionsEl.style.display = "flex";

  rowsEl.innerHTML = items
    .map(
      (item, i) => `
    <div class="cart-row">
      <img src="${item.image_url || ""}" alt="${item.name}" />
      <div>
        <div class="name">${item.name}</div>
        <div class="meta">${item.size ? "Taille " + item.size : ""} · ${formatPrice(item.price)}</div>
      </div>
      <div class="qty-control">
        <button data-action="minus" data-i="${i}">−</button>
        <input type="text" value="${item.quantity}" data-i="${i}" class="qty-field" />
        <button data-action="plus" data-i="${i}">+</button>
      </div>
      <div class="price">${formatPrice(item.price * item.quantity)}</div>
      <button class="remove" data-action="remove" data-i="${i}">Retirer</button>
    </div>
  `
    )
    .join("");

  document.querySelector("#cart-total").textContent = formatPrice(CartStore.total());
}

document.querySelector("#cart-rows").addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const i = parseInt(btn.dataset.i);
  const items = CartStore.getAll();
  if (btn.dataset.action === "minus") {
    CartStore.updateQuantity(i, items[i].quantity - 1);
  } else if (btn.dataset.action === "plus") {
    CartStore.updateQuantity(i, items[i].quantity + 1);
  } else if (btn.dataset.action === "remove") {
    CartStore.remove(i);
  }
  renderCart();
});

document.querySelector("#cart-rows").addEventListener("change", (e) => {
  if (!e.target.classList.contains("qty-field")) return;
  const i = parseInt(e.target.dataset.i);
  const val = Math.max(1, parseInt(e.target.value) || 1);
  CartStore.updateQuantity(i, val);
  renderCart();
});

renderCart();
