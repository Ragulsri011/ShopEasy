const views = {
  signup: document.querySelector("#signupView"),
  login: document.querySelector("#loginView"),
  home: document.querySelector("#homeView"),
  cart: document.querySelector("#cartView"),
};
const styles = document.querySelector("#pageStyles");
const titles = { signup: "ShopEase · Create account", login: "ShopEase · Login", home: "ShopEase · Shop smarter", cart: "ShopEase · Your cart" };
let currentUser = null;
let productSearchTimer;

function showView(name) {
  if (!views[name]) name = "signup";
  if (["home", "cart"].includes(name) && !currentUser) name = "login";
  Object.entries(views).forEach(([key, view]) => { view.hidden = key !== name; });
  styles.href = ["home", "cart"].includes(name) ? "./home.css" : "./page.css";
  document.title = titles[name];
  if (name === "home") {
    document.querySelector("#userBadge").title = currentUser?.name ? `Signed in as ${currentUser.name}` : "Signed in";
    loadProducts();
    loadCartCount();
  }
  if (name === "cart") loadCartPage();
  window.scrollTo(0, 0);
  if (window.location.hash !== `#${name}`) history.replaceState(null, "", `#${name}`);
}

function setNotice(selector, message = "") {
  document.querySelector(selector).textContent = message;
}

function setBusy(form, busy, label) {
  const button = form.querySelector('button[type="submit"]');
  if (!button.dataset.idleLabel) button.dataset.idleLabel = button.textContent;
  button.disabled = busy;
  button.textContent = busy ? label : button.dataset.idleLabel;
}

document.addEventListener("click", (event) => {
  const link = event.target.closest("a[data-go]");
  if (!link) return;
  event.preventDefault();
  showView(link.dataset.go);
});

async function handleSignup(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const body = {
    name: document.querySelector("#sname").value.trim(),
    email: document.querySelector("#semail").value.trim().toLowerCase(),
    phone: document.querySelector("#sphone").value.trim(),
    password: document.querySelector("#spass").value,
    confirmPassword: document.querySelector("#confirmPass").value,
  };
  setNotice("#signupNotice");
  if (body.password !== body.confirmPassword) return setNotice("#signupNotice", "Passwords do not match.");
  setBusy(form, true, "Creating account…");
  try {
    const { data } = await window.shopApi.post("/auth/register", body);
    currentUser = data.user;
    form.reset();
    showView("home");
  } catch (error) {
    setNotice("#signupNotice", window.shopApiErrorMessage(error));
  } finally {
    setBusy(form, false);
  }
}

async function handleLogin(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const body = {
    email: document.querySelector("#userEmail").value.trim().toLowerCase(),
    password: document.querySelector("#userPass").value,
    rememberMe: document.querySelector("#rememberMe").checked,
  };
  setNotice("#loginNotice");
  setBusy(form, true, "Signing in…");
  try {
    const { data } = await window.shopApi.post("/auth/login", body);
    currentUser = data.user;
    form.reset();
    showView("home");
  } catch (error) {
    setNotice("#loginNotice", window.shopApiErrorMessage(error));
  } finally {
    setBusy(form, false);
  }
}

document.querySelector("#signupForm").addEventListener("submit", handleSignup);
document.querySelector("#loginForm").addEventListener("submit", handleLogin);

document.querySelector("#forgotLink").addEventListener("click", async (event) => {
  event.preventDefault();
  const email = document.querySelector("#userEmail").value.trim().toLowerCase();
  if (!email) return setNotice("#loginNotice", "Enter your email address first, then choose Forgot password?");
  const link = event.currentTarget;
  link.setAttribute("aria-disabled", "true");
  setNotice("#loginNotice", "Sending reset link…");
  try {
    const { data } = await window.shopApi.post("/auth/forgot-password", { email });
    setNotice("#loginNotice", data.message);
  } catch (error) {
    setNotice("#loginNotice", window.shopApiErrorMessage(error));
  } finally {
    link.removeAttribute("aria-disabled");
  }
});

document.querySelector("#googleButton").addEventListener("click", () => {
  setNotice("#loginNotice", "Google sign in is not configured for this project.");
});

const grid = document.querySelector("#productGrid");
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));

async function loadProducts(query = "") {
  grid.innerHTML = '<p class="loading">Loading products…</p>';
  try {
    const { data } = await window.shopApi.get("/products", { params: { limit: 50, ...(query ? { q: query } : {}) } });
    const products = data.products || [];
    document.querySelector(".product-total").textContent = `${data.pagination?.total ?? products.length} products`;
    if (!products.length) {
      grid.innerHTML = '<p class="loading">No products found. Add products in MongoDB as an admin, or run the optional sample catalog import.</p>';
      return;
    }
    grid.innerHTML = products.map((product) => `
      <article class="product-card" data-product-id="${escapeHtml(product._id)}">
        <button class="heart" aria-label="Add ${escapeHtml(product.title)} to favorites">♡</button>
        <img class="product-image" src="${escapeHtml(product.image)}" alt="${escapeHtml(product.title)}" loading="lazy">
        <h3>${escapeHtml(product.title)}</h3>
        <div class="price-row"><span class="price">$${Number(product.price).toFixed(2)}</span><span class="rating">★ ${Number(product.rating || 0).toFixed(1)}</span></div>
        <button class="add-cart" ${product.stock < 1 ? "disabled" : ""}>${product.stock < 1 ? "Out of stock" : "Add to cart&nbsp; +"}</button>
      </article>`).join("");
  } catch (error) {
    grid.innerHTML = `<p class="loading">${escapeHtml(window.shopApiErrorMessage(error))}</p>`;
  }
}

async function loadCartCount() {
  try {
    const { data } = await window.shopApi.get("/cart");
    const count = (data.cart?.items || []).reduce((sum, item) => sum + item.quantity, 0);
    document.querySelector(".cart-btn i").textContent = String(count);
  } catch {
    document.querySelector(".cart-btn i").textContent = "0";
  }
}

async function loadCartPage() {
  const list = document.querySelector("#cartItems");
  list.innerHTML = '<p class="loading">Loading your cart…</p>';
  document.querySelector("#cartNotice").textContent = "";
  try {
    const { data } = await window.shopApi.get("/cart");
    const cart = data.cart || { items: [], total: 0 };
    const items = cart.items || [];
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    document.querySelector("#cartCountLabel").textContent = `${count} ${count === 1 ? "item" : "items"} in your cart`;
    document.querySelector("#payNowButton").disabled = count === 0;
    document.querySelector("#cartSubtotalLabel").textContent = `Subtotal (${count} ${count === 1 ? "item" : "items"})`;
    document.querySelector("#cartTotalFinal").textContent = `$${Number(cart.total || 0).toFixed(2)}`;
    const total = Number(cart.total || 0);
    const deliveryMinimum = 99;
    const remaining = Math.max(0, deliveryMinimum - total);
    document.querySelector("#cartDeliveryTitle").textContent = remaining > 0 ? "Free delivery is within reach" : "Your order qualifies for FREE delivery";
    document.querySelector("#cartDeliveryMessage").textContent = remaining > 0 ? `Add $${remaining.toFixed(2)} more for free delivery.` : "Your order is eligible for free delivery.";
    document.querySelector("#cartDeliveryFill").style.width = `${Math.min(100, (total / deliveryMinimum) * 100)}%`;
    if (!items.length) {
      list.innerHTML = '<div class="cart-empty"><div aria-hidden="true">🛒</div><h2>Your cart is empty</h2><p>Add a product and it will show up here.</p><a class="button" href="#home" data-go="home">Continue shopping</a></div>';
    } else {
      list.innerHTML = items.map((item) => `
        <article class="cart-item" data-cart-item-id="${escapeHtml(item.id)}" data-quantity="${item.quantity}">
          <img src="${escapeHtml(item.product.image)}" alt="${escapeHtml(item.product.title)}" loading="lazy">
          <div class="cart-item-info"><h2>${escapeHtml(item.product.title)}</h2><span class="cart-stock">${item.product.stock > 0 ? "In stock" : "Out of stock"}</span><span class="cart-free-delivery">FREE delivery available</span><span class="cart-unit-price">$${Number(item.product.price).toFixed(2)} each</span>
            <div class="cart-quantity"><button type="button" data-cart-action="decrease" aria-label="Decrease quantity">−</button><span>${item.quantity}</span><button type="button" data-cart-action="increase" aria-label="Increase quantity">+</button></div>
          </div>
          <strong class="cart-line-total">$${Number(item.lineTotal).toFixed(2)}</strong>
          <button type="button" class="cart-remove" data-cart-action="remove" aria-label="Remove ${escapeHtml(item.product.title)} from cart">Delete</button>
        </article>`).join("");
    }
    await loadCartCount();
  } catch (error) {
    list.innerHTML = `<p class="loading">${escapeHtml(window.shopApiErrorMessage(error))}</p>`;
  }
}

document.querySelector("#cartItems").addEventListener("click", async (event) => {
  const button = event.target.closest("[data-cart-action]");
  if (!button) return;
  const row = button.closest(".cart-item");
  const itemId = row.dataset.cartItemId;
  const quantity = Number(row.dataset.quantity);
  const action = button.dataset.cartAction;
  button.disabled = true;
  try {
    if (action === "remove" || (action === "decrease" && quantity <= 1)) {
      await window.shopApi.delete(`/cart/${itemId}`);
    } else {
      await window.shopApi.put(`/cart/${itemId}`, { quantity: action === "increase" ? quantity + 1 : quantity - 1 });
    }
    await loadCartPage();
  } catch (error) {
    document.querySelector("#cartNotice").textContent = window.shopApiErrorMessage(error);
    button.disabled = false;
  }
});

document.querySelector("#payNowButton").addEventListener("click", () => {
  document.querySelector("#cartNotice").textContent = "Online payment is not set up yet. No payment was made.";
});

document.querySelector(".cart-btn").addEventListener("click", () => showView("cart"));

document.querySelector("#logoutButton").addEventListener("click", async () => {
  try { await window.shopApi.post("/auth/logout"); } catch { /* Clear the local view even if the network is down. */ }
  currentUser = null;
  showView("login");
});
document.querySelector("#menuToggle").addEventListener("click", () => document.querySelector(".main-nav").classList.toggle("open"));
document.querySelector("#searchInput").addEventListener("input", (event) => {
  const query = event.target.value.trim();
  clearTimeout(productSearchTimer);
  productSearchTimer = setTimeout(() => loadProducts(query), 250);
});
grid.addEventListener("click", async (event) => {
  const favorite = event.target.closest(".heart");
  if (favorite) {
    const selected = favorite.classList.toggle("is-favorite");
    favorite.textContent = selected ? "♥" : "♡";
    favorite.setAttribute("aria-pressed", String(selected));
    return;
  }
  const button = event.target.closest(".add-cart");
  if (!button || button.disabled) return;
  button.disabled = true;
  try {
    await window.shopApi.post("/cart", { productId: button.closest(".product-card").dataset.productId, quantity: 1 });
    button.textContent = "Added ✓";
    await loadCartCount();
  } catch (error) {
    button.textContent = window.shopApiErrorMessage(error);
    setTimeout(() => { if (button.isConnected) { button.textContent = "Add to cart +"; button.disabled = false; } }, 2000);
    return;
  }
  setTimeout(() => { if (button.isConnected) { button.textContent = "Add to cart +"; button.disabled = false; } }, 900);
});

async function boot() {
  const params = new URLSearchParams(location.search);
  const initial = location.hash.slice(1) || params.get("view") || "signup";
  if (["home", "cart"].includes(initial)) {
    try {
      const { data } = await window.shopApi.get("/auth/me");
      currentUser = data.user;
      showView(initial);
    } catch {
      showView("login");
    }
    return;
  }
  showView(initial);
}

boot();

// Show or hide password fields when the eye control is clicked.
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-toggle-password]');
  if (!button) return;
  const input = document.getElementById(button.dataset.togglePassword);
  if (!input) return;
  const showing = input.type === 'password';
  input.type = showing ? 'text' : 'password';
  button.setAttribute('aria-pressed', String(showing));
  button.setAttribute('aria-label', (showing ? 'Hide ' : 'Show ') + (input.id === 'confirmPass' ? 'confirm password' : 'password'));
});
