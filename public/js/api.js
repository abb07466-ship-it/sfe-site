const API = {
  async get(url) {
    const res = await fetch(url);
    if (!res.ok) throw await res.json().catch(() => ({ error: "Erreur serveur" }));
    return res.json();
  },
  async post(url, body) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "include",
    });
    if (!res.ok) throw await res.json().catch(() => ({ error: "Erreur serveur" }));
    return res.json();
  },
  async put(url, body) {
    const res = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "include",
    });
    if (!res.ok) throw await res.json().catch(() => ({ error: "Erreur serveur" }));
    return res.json();
  },
  async del(url) {
    const res = await fetch(url, { method: "DELETE", credentials: "include" });
    if (!res.ok) throw await res.json().catch(() => ({ error: "Erreur serveur" }));
    return res.json();
  },
};

function formatPrice(n) {
  return Number(n).toFixed(2) + " DT";
}

function showToast(msg) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove("show"), 2200);
}
