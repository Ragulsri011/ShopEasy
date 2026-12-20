const container = document.querySelector(".container");
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));
let searchTimer;

async function loadProducts(query = "") {
  try {
    const { data } = await window.shopApi.get("/products", { params: { limit: 50, ...(query ? { q: query } : {}) } });
    container.innerHTML = data.products.map((product) => `
      <article class="card" data-product-id="${escapeHtml(product._id)}">
        <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.title)}" loading="lazy">
        <p>${escapeHtml(product.title)}</p><p>$${Number(product.price).toFixed(2)}</p>
        <p>★ ${Number(product.rating || 0).toFixed(1)}</p>
        <button class="add-cart" ${product.stock < 1 ? "disabled" : ""}>${product.stock < 1 ? "Out of stock" : "Add to cart"}</button>
      </article>`).join("") || "<p>No products are available yet.</p>";
  } catch (error) {
    container.innerHTML = `<p>${escapeHtml(window.shopApiErrorMessage(error))}</p>`;
  }
}

async function loadCurrentUser() {
  try {
    const { data } = await window.shopApi.get("/auth/me");
    document.querySelector("nav h2").textContent = `ShopEase · ${data.user.name}`;
    await loadProducts();
  } catch {
    window.location.href = "./login.html";
  }
}

document.querySelector("nav button")?.addEventListener("click", async () => {
  try { await window.shopApi.post("/auth/logout"); } catch { /* Session is checked again when a page loads. */ }
  window.location.href = "./index.html#login";
});

container?.addEventListener("click", async (event) => {
  const button = event.target.closest(".add-cart");
  if (!button || button.disabled) return;
  button.disabled = true;
  try {
    await window.shopApi.post("/cart", { productId: button.closest(".card").dataset.productId, quantity: 1 });
    button.textContent = "Added ✓";
  } catch (error) {
    button.textContent = window.shopApiErrorMessage(error);
  } finally {
    setTimeout(() => { if (button.isConnected) { button.disabled = false; button.textContent = "Add to cart"; } }, 1200);
  }
});

document.querySelector("#searchInput")?.addEventListener("input", (event) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => loadProducts(event.target.value.trim()), 250);
});

loadCurrentUser();
