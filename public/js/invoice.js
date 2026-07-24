const params = new URLSearchParams(location.search);
const orderId = params.get("order");
const docType = params.get("type") === "recu" ? "recu" : "facture";

const docLabels = {
  facture: { title: "Facture", note: "Document commercial — Paiement à la livraison" },
  recu: { title: "Reçu", note: "Reçu de commande — SFE Vestiaire essentiel" },
};

function renderInvoice(order) {
  const label = docLabels[docType];
  document.title = `SFE — ${label.title} #${order.id}`;

  const rows = order.items
    .map(
      (it) => `
    <tr>
      <td>${it.product_name}${it.size ? " (" + it.size + ")" : ""}</td>
      <td class="num">${it.quantity}</td>
      <td class="num">${formatPrice(it.unit_price)}</td>
      <td class="num">${formatPrice(it.unit_price * it.quantity)}</td>
    </tr>`
    )
    .join("");

  document.querySelector("#invoice-content").innerHTML = `
    <div class="invoice-sheet">
      <div class="invoice-head">
        <div class="logo">SF<span style="color:var(--ochre);">E</span></div>
        <div class="doc-type">
          <h1>${label.title}</h1>
          <p>N° ${order.id} · ${new Date(order.created_at).toLocaleDateString("fr-FR")}</p>
        </div>
      </div>

      <div class="invoice-parties">
        <div>
          <h4>Vendeur</h4>
          <p>SFE — Vestiaire essentiel</p>
          <p>Tunisie</p>
        </div>
        <div>
          <h4>Client</h4>
          <p>${order.customer_name}</p>
          <p>${order.phone}</p>
          <p>${order.address}${order.city ? ", " + order.city : ""}</p>
        </div>
      </div>

      <table class="invoice-table">
        <thead>
          <tr><th>Article</th><th class="num">Qté</th><th class="num">Prix unit.</th><th class="num">Total</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>

      <div class="invoice-totals">
        <div class="line grand"><span>Total à payer</span><span>${formatPrice(order.total)}</span></div>
      </div>

      <div class="invoice-foot">
        ${label.note} · Statut de la commande : ${order.status}
      </div>
    </div>
  `;
}

async function loadInvoice() {
  const content = document.querySelector("#invoice-content");
  if (!orderId) {
    content.innerHTML = '<div class="empty-state">Commande introuvable.</div>';
    return;
  }
  try {
    const order = await API.get(`/api/orders/${encodeURIComponent(orderId)}`);
    renderInvoice(order);
  } catch (err) {
    content.innerHTML = `<div class="empty-state">${err.error || "Impossible d'afficher ce document."}</div>`;
  }
}

document.querySelector("#print-btn").addEventListener("click", () => window.print());

loadInvoice();
