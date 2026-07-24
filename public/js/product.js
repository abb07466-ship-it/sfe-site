const slug = new URLSearchParams(location.search).get("slug");
let currentProduct = null;
let selectedSize = "";

async function loadProduct() {
  const container = document.querySelector("#product-detail");
  if (!slug) {
    container.innerHTML = '<div class="empty-state">Produit introuvable.</div>';
    return;
  }
  try {
    const p = await API.get(`/api/products/${encodeURIComponent(slug)}`);
    currentProduct = p;
    const sizes = (p.sizes || "").split(",").map((s) => s.trim()).filter(Boolean);
    const onSale = p.old_price && p.old_price > p.price;
    selectedSize = sizes[0] || "";

    container.innerHTML = `
      <div class="gallery"><img src="${p.image_url || ""}" alt="${p.name}" /></div>
      <div class="info">
        <div class="cat">${p.category_name || ""}</div>
        <h1>${p.name}</h1>
        <div class="price-row">
          <span class="price">${formatPrice(p.price)}</span>
          ${onSale ? `<span class="price-old">${formatPrice(p.old_price)}</span>` : ""}
        </div>
        <p class="desc">${p.description || ""}</p>
        ${sizes.length ? `
        <div class="option-group">
          <label>Taille</label>
          <div class="option-swatches" id="size-swatches">
            ${sizes.map((s, i) => `<button class="swatch ${i === 0 ? "selected" : ""}" data-size="${s}">${s}</button>`).join("")}
          </div>
        </div>` : ""}
        <div class="qty-row">
          <div class="qty-control">
            <button id="qty-minus">−</button>
            <input type="text" id="qty-input" value="1" />
            <button id="qty-plus">+</button>
          </div>
          <span style="font-family:var(--mono);font-size:13px;color:var(--ink-soft);">${p.stock > 0 ? p.stock + " en stock" : "Rupture de stock"}</span>
        </div>
        <button class="btn btn-ochre" id="add-to-cart" ${p.stock <= 0 ? "disabled" : ""}>Ajouter au panier</button>
      </div>
    `;

    const swatches = document.querySelector("#size-swatches");
    if (swatches) {
      swatches.addEventListener("click", (e) => {
        const btn = e.target.closest(".swatch");
        if (!btn) return;
        swatches.querySelectorAll(".swatch").forEach((s) => s.classList.remove("selected"));
        btn.classList.add("selected");
        selectedSize = btn.dataset.size;
      });
    }

    const qtyInput = document.querySelector("#qty-input");
    document.querySelector("#qty-minus").addEventListener("click", () => {
      qtyInput.value = Math.max(1, parseInt(qtyInput.value || "1") - 1);
    });
    document.querySelector("#qty-plus").addEventListener("click", () => {
      qtyInput.value = parseInt(qtyInput.value || "1") + 1;
    });

    document.querySelector("#add-to-cart").addEventListener("click", () => {
      const qty = Math.max(1, parseInt(qtyInput.value) || 1);
      CartStore.add(currentProduct, selectedSize, qty);
      showToast("Ajouté au panier");
    });
  } catch (err) {
    container.innerHTML = `<div class="empty-state">${err.error || "Erreur de chargement."}</div>`;
  }
}

loadProduct();
