let currentCategory = "";
let currentSearch = "";

function productCardHtml(p) {
  const onSale = p.old_price && p.old_price > p.price;
  return `
    <a href="/product.html?slug=${encodeURIComponent(p.slug)}" class="product-card">
      <div class="thumb">
        ${onSale ? '<span class="badge-sale">Promo</span>' : ""}
        <img src="${p.image_url || ""}" alt="${p.name}" loading="lazy" />
      </div>
      <div class="info">
        <div class="cat">${p.category_name || ""}</div>
        <h3>${p.name}</h3>
        <div class="price-row">
          <span class="price">${formatPrice(p.price)}</span>
          ${onSale ? `<span class="price-old">${formatPrice(p.old_price)}</span>` : ""}
        </div>
      </div>
    </a>
  `;
}

async function loadCategories() {
  const cats = await API.get("/api/categories");
  const list = document.querySelector("#category-list");
  cats.forEach((c) => {
    const li = document.createElement("li");
    li.innerHTML = `<a href="#" data-slug="${c.slug}">${c.name}</a>`;
    list.appendChild(li);
  });
  list.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    e.preventDefault();
    list.querySelectorAll("a").forEach((el) => el.classList.remove("active"));
    a.classList.add("active");
    currentCategory = a.dataset.slug;
    loadProducts();
  });
}

async function loadProducts() {
  const params = new URLSearchParams();
  if (currentCategory) params.set("category", currentCategory);
  if (currentSearch) params.set("search", currentSearch);
  const products = await API.get("/api/products?" + params.toString());
  const grid = document.querySelector("#product-grid");
  const empty = document.querySelector("#empty-state");
  const count = document.querySelector("#result-count");
  count.textContent = products.length + (products.length > 1 ? " articles" : " article");
  if (products.length === 0) {
    grid.innerHTML = "";
    empty.style.display = "block";
    return;
  }
  empty.style.display = "none";
  grid.innerHTML = products.map(productCardHtml).join("");
}

document.querySelector("#search-input").addEventListener("input", (e) => {
  currentSearch = e.target.value.trim();
  clearTimeout(window._searchTimer);
  window._searchTimer = setTimeout(loadProducts, 250);
});

loadCategories();
loadProducts();
