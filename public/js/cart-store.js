const CART_KEY = "sfe_cart";

const CartStore = {
  getAll() {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY)) || [];
    } catch {
      return [];
    }
  },
  save(items) {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    CartStore.updateBadge();
  },
  add(product, size, quantity) {
    const items = CartStore.getAll();
    const existing = items.find(
      (i) => i.product_id === product.id && i.size === size
    );
    if (existing) {
      existing.quantity += quantity;
    } else {
      items.push({
        product_id: product.id,
        name: product.name,
        price: product.price,
        image_url: product.image_url,
        size: size || "",
        quantity,
      });
    }
    CartStore.save(items);
  },
  updateQuantity(index, quantity) {
    const items = CartStore.getAll();
    if (!items[index]) return;
    items[index].quantity = Math.max(1, quantity);
    CartStore.save(items);
  },
  remove(index) {
    const items = CartStore.getAll();
    items.splice(index, 1);
    CartStore.save(items);
  },
  clear() {
    CartStore.save([]);
  },
  total() {
    return CartStore.getAll().reduce((sum, i) => sum + i.price * i.quantity, 0);
  },
  count() {
    return CartStore.getAll().reduce((sum, i) => sum + i.quantity, 0);
  },
  updateBadge() {
    const badge = document.querySelector("#cart-count");
    if (badge) badge.textContent = CartStore.count();
  },
};

document.addEventListener("DOMContentLoaded", CartStore.updateBadge);
