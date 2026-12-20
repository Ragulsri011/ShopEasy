(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const cash = (n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Number(n || 0));
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fallbackImage = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 640 480'%3E%3Crect width='640' height='480' fill='%23F2F7FF'/%3E%3Ccircle cx='320' cy='220' r='94' fill='%236D9FF5' opacity='.16'/%3E%3Cpath d='M267 250h106l-9-63h-88z' fill='%23101828' opacity='.82'/%3E%3Cpath d='M283 188c0-23 15-42 37-42s37 19 37 42' fill='none' stroke='%23101828' stroke-width='13'/%3E%3Ctext x='320' y='355' font-family='Arial,sans-serif' font-size='19' fill='%23667085' text-anchor='middle'%3ETHOUGHTFULLY PICKED BY SHOPEASY%3C/text%3E%3C/svg%3E";
  const store = {
    get(key, defaultValue) { try { const value = localStorage.getItem(`techpro.${key}`); return value ? JSON.parse(value) : defaultValue; } catch { return defaultValue; } },
    set(key, value) { try { localStorage.setItem(`techpro.${key}`, JSON.stringify(value)); } catch {} },
  };
  const s = {
    products: [...(window.techProCatalog || [])], user: null, query: "", category: "All", deals: false, sort: "featured",
    wishlist: new Set(store.get("wishlist", [])), localCart: store.get("cart", []), serverCart: [], serverMode: false,
    productId: "", imageIndex: 0, focusBeforeDialog: null, heroIndex: 0,
  };
  const views = Object.fromEntries($$("[data-view]").map((v) => [v.dataset.view, v]));
  let toastTimer;

  function toast(message, type = "success") {
    const box = document.createElement("div"); box.className = `toast toast-${type}`;
    box.innerHTML = `<span aria-hidden="true">${type === "error" ? "!" : "✓"}</span><p>${esc(message)}</p><button type="button" aria-label="Dismiss">×</button>`;
    $("#toastRegion").replaceChildren(box); requestAnimationFrame(() => box.classList.add("visible"));
    $("button", box).onclick = () => box.remove(); clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { box.classList.remove("visible"); setTimeout(() => box.remove(), 220); }, 3600);
  }
  function normalize(p, i = 0) {
    const base = s.products[i % Math.max(s.products.length, 1)] || {};
    const price = Number(p.price ?? base.price ?? 0);
    const image = p.image || base.image || fallbackImage;
    const isDemo = String(p._id || p.id || "").startsWith("tp-");
    return { ...base, ...p, id: String(p._id || p.id || base.id || `pick-${i}`), title: p.title || base.title || "A good everyday pick", category: p.category || base.category || "Everyday", description: p.description || base.description || "Thoughtfully picked by ShopEasy.", price, compareAtPrice: Number(p.compareAtPrice || base.compareAtPrice || price * 1.14), rating: Number(p.rating || base.rating || 4.7), reviewCount: Number(p.reviewCount || base.reviewCount || 64), stock: Number(p.stock ?? base.stock ?? 0), image, images: Array.isArray(p.images) && p.images.length ? p.images : (isDemo && base.images?.length ? base.images : [image]), demo: isDemo, featured: Boolean(p.featured ?? base.featured), bestSeller: Boolean(p.bestSeller ?? base.bestSeller), newest: Boolean(p.newest ?? base.newest), badge: p.badge || base.badge || "GOOD PICK" };
  }
  function wireImages(root = document) {
    $$('img[data-safe-image]', root).forEach((img) => {
      if (img.dataset.safe) return; img.dataset.safe = "1";
      img.addEventListener("error", () => { if (!img.dataset.failed) { img.dataset.failed = "1"; img.src = fallbackImage; } });
    });
  }
  function allCart() { return s.serverMode ? s.serverCart : s.localCart; }
  function countCart() { return allCart().reduce((n, item) => n + Number(item.quantity || 0), 0); }
  function subtotal(items = allCart()) { return items.reduce((n, item) => n + Number(item.product.price || 0) * item.quantity, 0); }
  function savings(items = allCart()) { return items.reduce((n, item) => n + Math.max(0, (item.product.compareAtPrice || item.product.price) - item.product.price) * item.quantity, 0); }
  function shipping(items = allCart()) { const sum = subtotal(items); return sum > 0 && sum < 75 ? 7.95 : 0; }
  function cartTotal(items = allCart()) { return subtotal(items) + shipping(items); }
  function product(id) { return s.products.find((p) => p.id === String(id)); }
  function updateCount() { const count = countCart(); $("#cartCount").textContent = String(count); $("#cartButton").setAttribute("aria-label", `Open shopping bag, ${count} ${count === 1 ? "item" : "items"}`); $("#cartLineCount").textContent = count ? `(${count})` : ""; }
  function stars(p) { return `<span class="rating-stars" aria-label="Rated ${p.rating} out of 5">★★★★★</span><span class="rating-count">${p.rating.toFixed(1)} <span>(${p.reviewCount})</span></span>`; }

  function card(p, compact = false) {
    const discount = Math.round((1 - p.price / Math.max(p.compareAtPrice, p.price)) * 100);
    const saved = s.wishlist.has(p.id);
    return `<article class="product-card${compact ? " compact-card" : ""}" data-product-id="${esc(p.id)}"><div class="product-media"><button class="wishlist-button${saved ? " is-favorite" : ""}" data-action="wishlist" type="button" aria-label="${saved ? "Remove from" : "Add to"} wishlist" aria-pressed="${saved}">${saved ? "♥" : "♡"}</button><button class="quick-view-button" data-action="quick" type="button">Quick view <span>↗</span></button><button class="product-image-button" data-action="details" type="button" aria-label="View ${esc(p.title)}"><img data-safe-image src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy"></button><span class="product-badge">${esc(p.badge)}</span></div><div class="product-info"><span class="product-category">${esc(p.category)}</span><button class="product-title" data-action="details" type="button">${esc(p.title)}</button><div class="product-rating">${stars(p)}</div><div class="product-price-row"><div><strong>${cash(p.price)}</strong><del>${cash(p.compareAtPrice)}</del><span class="discount-tag">−${discount}%</span></div><span class="stock-note${p.stock < 6 ? " stock-low" : ""}">${p.stock < 1 ? "Sold out" : p.stock < 6 ? `Only ${p.stock} left` : "Ready to go"}</span></div><button class="add-button" data-action="add" type="button" ${p.stock < 1 ? "disabled" : ""}><span>${p.stock < 1 ? "Out of stock" : "Add to bag"}</span><b>+</b></button></div></article>`;
  }
  function renderProducts() {
    const query = s.query.toLowerCase();
    let list = s.products.filter((p) => (!query || `${p.title} ${p.description} ${p.category}`.toLowerCase().includes(query)) && (s.category === "All" || p.category === s.category) && (!s.deals || p.compareAtPrice > p.price));
    if (s.sort === "price-asc") list = [...list].sort((a, b) => a.price - b.price);
    if (s.sort === "price-desc") list = [...list].sort((a, b) => b.price - a.price);
    if (s.sort === "rating") list = [...list].sort((a, b) => b.rating - a.rating);
    if (s.sort === "newest") list = [...list].sort((a, b) => Number(b.newest) - Number(a.newest));
    const filtered = Boolean(s.query || s.category !== "All" || s.deals);
    const featured = filtered ? list.slice(0, 4) : s.products.filter((p) => p.featured).slice(0, 4);
    $("#productGrid").innerHTML = list.map((p) => card(p)).join("");
    $("#featuredGrid").innerHTML = featured.map((p) => card(p, true)).join("");
    $("#trendingGrid").innerHTML = s.products.filter((p) => p.bestSeller).slice(0, 4).map((p) => card(p, true)).join("");
    $("#productTotal").textContent = `${list.length} ${list.length === 1 ? "good thing" : "good things"}${s.query ? ` for “${s.query}”` : ""}`;
    $("#emptyState").hidden = list.length > 0;
    $("#featuredHeading").textContent = filtered ? "A few good matches." : "A good place to start.";
    $$(".filter-chip").forEach((button) => button.classList.toggle("active", button.dataset.category === s.category && !s.deals));
    ["#productGrid", "#featuredGrid", "#trendingGrid"].forEach((id) => wireImages($(id)));
  }
  function normalizeRemote(payload) {
    return (payload?.items || []).map((item, i) => { const p = normalize({ ...(item.product || {}), id: item.product?._id || item.product?.id }, i); return { id: item.id, productId: p.id, product: p, quantity: Number(item.quantity || 1) }; });
  }
  async function loadCart() {
    if (s.user) { try { const { data } = await window.shopApi.get("/cart"); s.serverCart = normalizeRemote(data.cart); s.serverMode = true; } catch { s.serverMode = false; } }
    else s.serverMode = false;
    updateCount();
  }
  async function add(p, quantity = 1) {
    if (!p || p.stock < 1) return toast("That one's all gone for now.", "error");
    if (s.user && s.serverMode && !p.demo) {
      try { const { data } = await window.shopApi.post("/cart", { productId: p.id, quantity }); s.serverCart = normalizeRemote(data.cart); }
      catch (error) { toast(window.shopApiErrorMessage(error), "error"); return false; }
    } else {
      const entry = s.localCart.find((item) => item.productId === p.id);
      if (Number(entry?.quantity || 0) + quantity > p.stock || Number(entry?.quantity || 0) + quantity > 99) return toast(`Only ${p.stock} available right now.`, "error");
      if (entry) entry.quantity += quantity; else s.localCart.push({ id: p.id, productId: p.id, product: p, quantity });
      store.set("cart", s.localCart);
    }
    updateCount(); renderDrawer(); toast(`${p.title} added to your bag.`); return true;
  }
  async function changeItem(id, action) {
    const items = allCart(), entry = items.find((item) => String(item.id) === String(id)); if (!entry) return;
    const next = entry.quantity + (action === "increase" ? 1 : -1);
    if (s.serverMode) {
      try { const { data } = action === "remove" || next < 1 ? await window.shopApi.delete(`/cart/${entry.id}`) : await window.shopApi.put(`/cart/${entry.id}`, { quantity: next }); s.serverCart = normalizeRemote(data.cart); }
      catch (error) { toast(window.shopApiErrorMessage(error), "error"); return; }
    } else {
      if (action === "remove" || next < 1) s.localCart = s.localCart.filter((item) => String(item.id) !== String(id));
      else if (next > entry.product.stock || next > 99) return toast(`Only ${entry.product.stock} available right now.`, "error");
      else entry.quantity = next;
      store.set("cart", s.localCart);
    }
    updateCount(); if (route() === "cart") renderCart(); renderDrawer();
  }
  function cartRow(item, compact = false) {
    const p = item.product;
    return `<article class="${compact ? "drawer-item" : "cart-item"}" data-cart-id="${esc(item.id)}"><img data-safe-image src="${esc(p.image || fallbackImage)}" alt="${esc(p.title)}"><div class="cart-item-main"><span class="product-category">${esc(p.category)}</span><h3>${esc(p.title)}</h3><span class="cart-unit-price">${cash(p.price)} each</span><div class="quantity-control"><button type="button" data-cart-action="decrease" aria-label="Decrease ${esc(p.title)} quantity">−</button><span>${item.quantity}</span><button type="button" data-cart-action="increase" aria-label="Increase ${esc(p.title)} quantity" ${item.quantity >= p.stock ? "disabled" : ""}>+</button></div></div><div class="cart-item-end"><b>${cash(p.price * item.quantity)}</b><button type="button" class="remove-item" data-cart-action="remove">Remove</button></div></article>`;
  }
  function renderCart() {
    const items = allCart(), sum = subtotal(items), remaining = Math.max(0, 75 - sum);
    $("#cartCountLabel").textContent = items.length ? `${countCart()} ${countCart() === 1 ? "thoughtful find" : "thoughtful finds"} in your bag` : "It looks like your bag is waiting for something good.";
    $("#cartItems").innerHTML = items.length ? items.map((item) => cartRow(item)).join("") : `<div class="cart-empty"><span>✳</span><h2>Nothing in your bag yet.</h2><p>There are good things waiting to be found.</p><a class="button button-dark" href="#shop" data-route="shop">Go find something good <span>↗</span></a></div>`;
    $("#cartSubtotal").textContent = cash(sum); $("#cartSavings").textContent = `−${cash(savings(items))}`; $("#cartShipping").textContent = shipping(items) ? cash(shipping(items)) : "On us"; $("#cartTotalFinal").textContent = cash(sum + shipping(items));
    $("#cartDeliveryTitle").textContent = remaining ? "You're almost there" : "Delivery's on us"; $("#cartDeliveryMessage").textContent = remaining ? `Add ${cash(remaining)} more for free delivery.` : "Your order qualifies for free delivery."; $("#cartDeliveryFill").style.width = `${Math.min(100, sum / 75 * 100)}%`;
    $("#checkoutButton").disabled = !items.length; $("#emptyBagButton").hidden = !items.length; wireImages($("#cartItems"));
  }
  function renderDrawer() {
    const items = allCart(); $("#drawerItems").innerHTML = items.length ? items.map((item) => cartRow(item, true)).join("") : `<div class="drawer-empty"><span>✳</span><h3>Your bag is taking a breather.</h3><p>Take a look around. You might find something good.</p><button class="button button-outline" type="button" data-close-drawer>Keep looking <span>↗</span></button></div>`;
    $("#drawerSubtotal").textContent = cash(subtotal(items)); $("#drawerCheckout").disabled = !items.length; wireImages($("#drawerItems"));
  }
  function drawer(open) {
    if (open) { s.focusBeforeDialog = document.activeElement; renderDrawer(); $("#cartDrawer").hidden = false; $("#drawerScrim").hidden = false; requestAnimationFrame(() => { $("#cartDrawer").classList.add("open"); $("#drawerScrim").classList.add("visible"); $("#closeDrawer").focus(); }); document.body.classList.add("no-scroll"); }
    else { $("#cartDrawer").classList.remove("open"); $("#drawerScrim").classList.remove("visible"); setTimeout(() => { $("#cartDrawer").hidden = true; $("#drawerScrim").hidden = true; }, 230); document.body.classList.remove("no-scroll"); s.focusBeforeDialog?.focus?.(); }
  }
  function quick(open) {
    if (open) { s.focusBeforeDialog = document.activeElement; $("#quickView").hidden = false; $("#modalScrim").hidden = false; requestAnimationFrame(() => { $("#quickView").classList.add("open"); $("#modalScrim").classList.add("visible"); $("#closeQuickView").focus(); }); document.body.classList.add("no-scroll"); }
    else { $("#quickView").classList.remove("open"); $("#modalScrim").classList.remove("visible"); setTimeout(() => { $("#quickView").hidden = true; $("#modalScrim").hidden = true; }, 220); document.body.classList.remove("no-scroll"); s.focusBeforeDialog?.focus?.(); }
  }
  function quickContent(p) {
    $("#quickViewContent").innerHTML = `<div class="quick-product"><div class="quick-media"><img data-safe-image src="${esc(p.images[s.imageIndex] || p.image)}" alt="${esc(p.title)}"><div class="quick-thumbnails">${p.images.map((src, i) => `<button type="button" data-image-index="${i}" class="${i === s.imageIndex ? "active" : ""}" aria-label="View product image ${i + 1}"><img data-safe-image src="${esc(src)}" alt=""></button>`).join("")}</div></div><div class="quick-copy"><span class="eyebrow eyebrow-plain">${esc(p.category)} · ${esc(p.badge)}</span><h2>${esc(p.title)}</h2><div class="product-rating">${stars(p)}</div><div class="quick-price"><b>${cash(p.price)}</b><del>${cash(p.compareAtPrice)}</del></div><p>${esc(p.description)}</p><span class="quick-stock">${p.stock < 6 ? `${p.stock} in stock — a popular one` : "In stock · ready to go"}</span><button class="button button-dark quick-add" data-action="add" type="button">Add to bag <span>+</span></button><button class="text-link quick-details" data-action="details" type="button">See all the details <span>↗</span></button></div></div>`; wireImages($("#quickViewContent"));
  }
  function productContent(p) {
    const discount = Math.round((1 - p.price / Math.max(p.compareAtPrice, p.price)) * 100);
    return `<div class="detail-gallery"><div class="detail-main-image"><img data-safe-image id="detailImage" src="${esc(p.images[0] || p.image)}" alt="${esc(p.title)}"><span class="detail-image-badge">${esc(p.badge)}</span></div><div class="detail-thumbnails">${p.images.map((src, i) => `<button type="button" data-detail-image="${i}" class="${i ? "" : "active"}" aria-label="View product image ${i + 1}"><img data-safe-image src="${esc(src)}" alt=""></button>`).join("")}</div></div><div class="detail-copy"><span class="eyebrow eyebrow-plain">${esc(p.category.toUpperCase())} · CURATED BY SHOPEASY</span><h1>${esc(p.title)}<span class="heading-period">.</span></h1><div class="product-rating detail-rating">${stars(p)} <a href="#reviews">Read the reviews ↓</a></div><div class="detail-price"><strong>${cash(p.price)}</strong><del>${cash(p.compareAtPrice)}</del><span class="discount-tag">Save ${discount}%</span></div><p class="detail-description">${esc(p.description)}</p><div class="detail-stock"><span class="stock-dot${p.stock < 6 ? " stock-low-dot" : ""}"></span><span>${p.stock < 1 ? "Out of stock" : p.stock < 6 ? `Just ${p.stock} left — don't wait too long` : "In stock and ready to go"}</span></div><ul class="detail-promises"><li><span>↗</span> Free delivery over $75</li><li><span>↺</span> 30-day easy returns</li><li><span>◇</span> Picked with care by ShopEasy</li></ul><div class="detail-actions"><div class="detail-quantity"><button type="button" data-detail-quantity="minus" aria-label="Decrease quantity">−</button><span id="detailQuantity">1</span><button type="button" data-detail-quantity="plus" aria-label="Increase quantity">+</button></div><button class="button button-dark detail-add" data-action="add-detail" type="button" ${p.stock < 1 ? "disabled" : ""}>Add to bag <span>+</span></button><button class="detail-wishlist${s.wishlist.has(p.id) ? " is-favorite" : ""}" data-action="wishlist-detail" type="button" aria-label="Save product">${s.wishlist.has(p.id) ? "♥" : "♡"}</button></div><div class="detail-demo-note"><span>ⓘ</span><p>Thoughtful gear, personally picked. Checkout is a demo and no payment is taken.</p></div><div class="detail-description-long"><h2>A little more to love.</h2><p>${esc(p.description)} We choose products for the small, everyday moments that add up. This one earned its place for thoughtful design, dependable performance, and a genuinely lovely feel in use.</p></div><div class="detail-review" id="reviews"><span class="eyebrow eyebrow-plain">GOOD WORDS</span><h2>“One of those things you use every day and wonder how you managed without.”</h2><p>— Sample customer note · Verified purchase</p></div></div>`;
  }
  function route() { const hash = location.hash.replace(/^#\/?/, ""); return hash.startsWith("product/") ? hash : hash || "home"; }
  function go(target, shopScroll = false) {
    if (target === "login" || target === "signup") {
      const hash = `#${target}`;
      if (location.hash === hash) show(target); else location.hash = hash;
      return;
    }
    const value = target === "shop" ? "home" : target; const hash = `#${value}`;
    if (location.hash === hash) show(value); else location.hash = hash;
    if (shopScroll || target === "shop") setTimeout(() => $("#shop").scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  }
  function show(value = route()) {
    const authMode = value === "signup" ? "signup" : "login";
    let [name, id] = value.split("/");
    if (name === "login" || name === "signup") { name = "account"; id = ""; }
    if (!s.user && ["home", "product", "cart", "checkout", "confirmation"].includes(name)) {
      name = "account"; id = "";
      if (location.hash !== "#account") history.replaceState(null, "", "#account");
    }
    if (!views[name]) { location.hash = "#home"; return; }
    document.body.classList.toggle("auth-required", !s.user);
    Object.entries(views).forEach(([key, node]) => { node.hidden = key !== name; });
    if (name === "account" && !s.user) {
      $$(".auth-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.authMode === authMode));
      $("#loginForm").hidden = authMode !== "login"; $("#signupForm").hidden = authMode !== "signup";
    }
    if (name === "product") {
      const p = product(id); if (!p) { go("shop", true); return; }
      s.productId = p.id; s.imageIndex = 0; $("#productBreadcrumb").textContent = p.title; $("#productDetail").innerHTML = productContent(p);
      $("#relatedGrid").innerHTML = s.products.filter((item) => item.id !== p.id && (item.category === p.category || item.bestSeller)).slice(0, 4).map((item) => card(item, true)).join(""); wireImages($("#productDetail")); wireImages($("#relatedGrid"));
      document.title = `${p.title} — ShopEasy`;
    } else {
      if (name === "cart") renderCart(); if (name === "checkout") renderCheckout(); if (name === "account") renderAccount(); if (name === "confirmation") renderConfirmation();
      document.title = ({ home: "ShopEasy — thoughtful technology, made easy", cart: "Your bag — ShopEasy", checkout: "Checkout — ShopEasy", account: s.user ? "Your account — ShopEasy" : authMode === "signup" ? "Create an account — ShopEasy" : "Sign in — ShopEasy", confirmation: "Order confirmed — ShopEasy" })[name] || "ShopEasy";
    }
    $("#categoryNav").classList.remove("mobile-open"); $("#menuToggle").setAttribute("aria-expanded", "false"); window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function chooseCategory(value, deals = false) {
    s.category = value || "All"; s.deals = deals; s.query = ""; $("#searchInput").value = ""; renderProducts(); go("shop", true);
  }
  async function renderAccount() {
    const signed = Boolean(s.user); $("#guestAccount").hidden = signed; $("#signedAccount").hidden = !signed; $("#accountLabel").textContent = signed ? (s.user.name.split(" ")[0] || "Account") : "Account";
    if (!signed) { wireImages($("#guestAccount")); return; }
    $("#accountHeading").textContent = `Good to see you, ${s.user.name.split(" ")[0]}.`; $("#accountSubheading").textContent = "Here's the good stuff from your ShopEasy account.";
    $("#signedName").textContent = s.user.name; $("#signedEmail").textContent = s.user.email; $("#signedAvatar").textContent = s.user.name.split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toUpperCase();
    try {
      const { data } = await window.shopApi.get("/orders"); const orders = data.orders || [];
      $("#ordersList").innerHTML = orders.length ? orders.map((order) => `<article class="order-card"><div><span>ORDER ${esc(String(order._id || "").slice(-8).toUpperCase())}</span><b>${new Date(order.createdAt).toLocaleDateString()}</b></div><div><b>${(order.items || []).length} ${(order.items || []).length === 1 ? "item" : "items"}</b><span>${cash(order.total)}</span></div><span class="order-status">${esc(order.status || "pending")}</span><div class="order-products">${(order.items || []).slice(0, 3).map((item) => `<img data-safe-image src="${esc(item.image || fallbackImage)}" alt="${esc(item.title)}">`).join("")}</div></article>`).join("") : `<div class="orders-empty"><span>✳</span><h3>Your next good find starts here.</h3><p>Once you place an order, you'll find it here.</p><a class="text-link" href="#shop" data-route="shop">Browse the collection ↗</a></div>`;
    } catch { $("#ordersList").innerHTML = `<div class="orders-empty"><span>ⓘ</span><h3>Order history is taking a moment.</h3><p>Try again in a little while.</p></div>`; }
    wireImages($("#ordersList"));
  }
  let lastOrder = store.get("lastOrder", null);
  function renderConfirmation() {
    const order = lastOrder || store.get("lastOrder", null);
    $("#confirmationOrder").innerHTML = order ? `<div><span>Confirmation</span><b>${esc(order.number || "TP-DEMO")}</b></div><div><span>Items</span><b>${Number(order.itemCount || 0)} ${Number(order.itemCount || 0) === 1 ? "item" : "items"}</b></div><div><span>Demo total</span><b>${cash(order.total)}</b></div>` : `<div><span>Confirmation</span><b>TP-DEMO</b></div><div><span>Status</span><b>Demo order</b></div>`;
  }
  function renderCheckout() {
    const items = allCart(); $("#checkoutItems").innerHTML = items.map((item) => `<div class="checkout-mini-item"><img data-safe-image src="${esc(item.product.image || fallbackImage)}" alt=""><span>${esc(item.product.title)} <small>× ${item.quantity}</small></span><b>${cash(item.product.price * item.quantity)}</b></div>`).join("");
    $("#checkoutSubtotal").textContent = cash(subtotal(items)); $("#checkoutShipping").textContent = shipping(items) ? cash(shipping(items)) : "On us"; $("#checkoutTotal").textContent = cash(cartTotal(items));
    if (s.user) { const f = $("#checkoutForm").elements; f.fullName.value ||= s.user.name || ""; f.email.value ||= s.user.email || ""; f.phone.value ||= s.user.phone || ""; }
    wireImages($("#checkoutItems"));
  }
  async function loadProducts() {
    try { const { data } = await window.shopApi.get("/products", { params: { limit: 50 } }); if (Array.isArray(data.products) && data.products.length) s.products = data.products.map(normalize); } catch { /* A curated local catalog remains available offline. */ }
    renderProducts(); if (route().startsWith("product/")) show(route());
  }
  async function login(event) {
    event.preventDefault(); const form = event.currentTarget, button = $("button[type=submit]", form), label = button.innerHTML; button.disabled = true; button.textContent = "Signing you in…"; $("#loginNotice").textContent = "";
    try { const { data } = await window.shopApi.post("/auth/login", { email: $("#userEmail").value.trim(), password: $("#userPass").value, rememberMe: $("#rememberMe").checked }); s.user = data.user; await loadCart(); form.reset(); toast(`Good to see you, ${s.user.name.split(" ")[0]}.`); go("home"); }
    catch (error) { $("#loginNotice").textContent = window.shopApiErrorMessage(error); }
    finally { button.disabled = false; button.innerHTML = label; }
  }
  async function signup(event) {
    event.preventDefault(); const form = event.currentTarget, button = $("button[type=submit]", form), label = button.innerHTML;
    if ($("#spass").value !== $("#confirmPass").value) { $("#signupNotice").textContent = "Those passwords don't match yet."; return; }
    button.disabled = true; button.textContent = "Making your account…"; $("#signupNotice").textContent = "";
    try { const { data } = await window.shopApi.post("/auth/register", { name: $("#sname").value.trim(), email: $("#semail").value.trim(), phone: $("#sphone").value.trim(), password: $("#spass").value, confirmPassword: $("#confirmPass").value }); s.user = data.user; await loadCart(); form.reset(); toast("Your ShopEasy account is ready."); go("home"); }
    catch (error) { $("#signupNotice").textContent = window.shopApiErrorMessage(error); }
    finally { button.disabled = false; button.innerHTML = label; }
  }
  async function checkout(event) {
    event.preventDefault(); const items = allCart(); if (!items.length) return toast("Your bag is empty. Find something good first.", "error");
    const form = event.currentTarget; if (!form.reportValidity()) return; const button = $("#placeOrderButton"); button.disabled = true; button.textContent = "Putting it together…"; $("#checkoutNotice").textContent = "";
    const values = new FormData(form); const shippingAddress = { fullName: String(values.get("fullName")).trim(), phone: String(values.get("phone")).trim(), line1: String(values.get("line1")).trim(), city: String(values.get("city")).trim(), postalCode: String(values.get("postalCode")).trim(), country: String(values.get("country")).trim() };
    try {
      let order;
      if (s.user && s.serverMode && items.every((item) => !item.product.demo)) { const { data } = await window.shopApi.post("/orders", { shippingAddress }); order = data.order; }
      else { order = { _id: `TP-${Date.now().toString(36).toUpperCase()}`, items: items.map((item) => ({ title: item.product.title, quantity: item.quantity })), total: cartTotal(items), createdAt: new Date().toISOString() }; s.localCart = []; store.set("cart", []); }
      lastOrder = { number: String(order._id || "TP-DEMO").startsWith("TP-") ? order._id : String(order._id).slice(-8).toUpperCase(), total: Number(order.total ?? cartTotal(items)), itemCount: items.reduce((n, item) => n + item.quantity, 0), createdAt: order.createdAt };
      store.set("lastOrder", lastOrder); if (s.serverMode) s.serverCart = []; updateCount(); form.reset(); form.elements.country.value = "United States"; go("confirmation");
    } catch (error) { $("#checkoutNotice").textContent = window.shopApiErrorMessage(error); }
    finally { button.disabled = false; button.innerHTML = "Place demo order <span>→</span>"; }
  }
  const heroSlides = [
    ["THE GOOD GEAR EDIT", "A little more<br>joy in your <em>everyday.</em>", "Thoughtfully picked tech that makes the everyday feel a little more extraordinary.", "photo-1505740420928-5e560c06d30e"],
    ["SOUND GOOD · FEEL GOOD", "Make room for<br>your <em>own world.</em>", "Find the headphones, speakers, and earbuds that make your favorite things sound even better.", "photo-1590658268037-6bf12165a8df"],
    ["NEW FINDS, GOOD FEELING", "Little upgrades.<br><em>Better days.</em>", "Meet clever everyday essentials that earn their place in your bag, on your desk, and in your routine.", "photo-1602143407151-7111542de6e8"],
  ];
  function nextHero() { s.heroIndex = (s.heroIndex + 1) % heroSlides.length; const item = heroSlides[s.heroIndex]; $(".hero .eyebrow").innerHTML = `<i></i> ${item[0]}`; $("#heroTitle").innerHTML = item[1]; $(".hero-copy > p").textContent = item[2]; $(".hero-art").style.setProperty("--hero-photo", `url('https://images.unsplash.com/${item[3]}?auto=format&fit=crop&w=1400&q=85')`); $(".hero-pagination .current").textContent = String(s.heroIndex + 1).padStart(2, "0"); $(".hero").classList.remove("hero-changing"); requestAnimationFrame(() => $(".hero").classList.add("hero-changing")); }

  document.addEventListener("click", async (event) => {
    const passwordToggle = event.target.closest("[data-password-toggle]"); if (passwordToggle) { const input = document.getElementById(passwordToggle.getAttribute("aria-controls")); if (!input) return; const visible = input.type === "password"; input.type = visible ? "text" : "password"; passwordToggle.textContent = visible ? "Hide" : "Show"; passwordToggle.setAttribute("aria-pressed", String(visible)); passwordToggle.setAttribute("aria-label", `${visible ? "Hide" : "Show"} password`); return; }
    const deal = event.target.closest("[data-deals]"); if (deal) { event.preventDefault(); chooseCategory("All", true); return; }
    const routeLink = event.target.closest("[data-route]"); if (routeLink) { event.preventDefault(); go(routeLink.dataset.route, routeLink.dataset.route === "shop"); return; }
    const categoryLink = event.target.closest("[data-category]"); if (categoryLink) { event.preventDefault(); chooseCategory(categoryLink.dataset.category); return; }
    if (event.target.closest("#accountButton")) return go(s.user ? "account" : "login");
    if (event.target.closest("#cartButton")) return drawer(true);
    if (event.target.closest("#closeDrawer, #drawerScrim, [data-close-drawer]")) return drawer(false);
    if (event.target.closest("#closeQuickView, #modalScrim")) return quick(false);
    if (event.target.closest("#drawerCheckout")) { drawer(false); return go("checkout"); }
    if (event.target.closest("#checkoutButton")) return go("checkout");
    if (event.target.closest("#emptyBagButton")) { if (s.serverMode) { for (const item of [...s.serverCart]) await changeItem(item.id, "remove"); } else { s.localCart = []; store.set("cart", []); updateCount(); renderCart(); renderDrawer(); } return; }
    if (event.target.closest("#menuToggle")) { const open = $("#categoryNav").classList.toggle("mobile-open"); $("#menuToggle").setAttribute("aria-expanded", String(open)); return; }
    if (event.target.closest("#heroNext")) return nextHero();
    if (event.target.closest("#backToTop")) return window.scrollTo({ top: 0, behavior: "smooth" });
    if (event.target.closest("#clearFilters")) { s.category = "All"; s.deals = false; s.query = ""; $("#searchInput").value = ""; renderProducts(); return; }
    const auth = event.target.closest("[data-auth-mode]"); if (auth) { const mode = auth.dataset.authMode; history.replaceState(null, "", `#${mode}`); $$(".auth-tab").forEach((b) => b.classList.toggle("active", b === auth)); $("#loginForm").hidden = mode !== "login"; $("#signupForm").hidden = mode !== "signup"; document.title = mode === "signup" ? "Create an account — ShopEasy" : "Sign in — ShopEasy"; return; }
    const cartAction = event.target.closest("[data-cart-action]"); if (cartAction) return changeItem(cartAction.closest("[data-cart-id]").dataset.cartId, cartAction.dataset.cartAction);
    const thumb = event.target.closest("[data-detail-image]"); if (thumb) { const p = product(s.productId); $("#detailImage").src = p.images[Number(thumb.dataset.detailImage)] || p.image; $$("[data-detail-image]").forEach((b) => b.classList.toggle("active", b === thumb)); return; }
    const quickThumb = event.target.closest("[data-image-index]"); if (quickThumb) { s.imageIndex = Number(quickThumb.dataset.imageIndex); quickContent(product(s.productId)); return; }
    const quantity = event.target.closest("[data-detail-quantity]"); if (quantity) { const p = product(s.productId), n = Number($("#detailQuantity").textContent); $("#detailQuantity").textContent = String(Math.max(1, Math.min(p.stock || 1, quantity.dataset.detailQuantity === "plus" ? n + 1 : n - 1))); return; }
    const action = event.target.closest("[data-action]"); if (!action) return;
    const p = product(action.closest("[data-product-id]")?.dataset.productId || s.productId); if (!p) return;
    if (action.dataset.action === "details") { if (!$("#quickView").hidden) quick(false); s.productId = p.id; go(`product/${p.id}`); return; }
    if (action.dataset.action === "quick") { s.productId = p.id; s.imageIndex = 0; quickContent(p); quick(true); return; }
    if (action.dataset.action === "wishlist" || action.dataset.action === "wishlist-detail") {
      if (s.wishlist.has(p.id)) { s.wishlist.delete(p.id); toast("Removed from your saved things."); } else { s.wishlist.add(p.id); toast("Saved for another look."); }
      store.set("wishlist", [...s.wishlist]); renderProducts(); if (!$("#quickView").hidden) quickContent(p); if (route().startsWith("product/")) show(route()); return;
    }
    if (action.dataset.action === "add" || action.dataset.action === "add-detail") {
      const ok = await add(p, action.dataset.action === "add-detail" ? Number($("#detailQuantity")?.textContent || 1) : 1);
      if (ok) { action.classList.add("added"); action.innerHTML = action.dataset.action === "add-detail" ? "Added <span>✓</span>" : "<span>Added</span><b>✓</b>"; if (!$("#quickView").hidden) { quick(false); drawer(true); } if (route().startsWith("product/")) $("#detailQuantity").textContent = "1"; setTimeout(() => { if (action.isConnected) { action.classList.remove("added"); action.innerHTML = action.dataset.action === "add-detail" ? "Add to bag <span>+" : "<span>Add to bag</span><b>+"; } }, 1300); }
    }
  });
  $("#searchForm").addEventListener("submit", (e) => { e.preventDefault(); s.query = $("#searchInput").value.trim(); s.category = "All"; s.deals = false; renderProducts(); go("shop", true); });
  $("#searchInput").addEventListener("input", (e) => { s.query = e.target.value.trim(); s.category = "All"; s.deals = false; renderProducts(); if (s.query && !route().startsWith("home")) go("shop", true); else if (s.query) setTimeout(() => $("#shopHeading").scrollIntoView({ behavior: "smooth", block: "start" }), 80); });
  $("#sortSelect").addEventListener("change", (e) => { s.sort = e.target.value; renderProducts(); });
  $("#loginForm").addEventListener("submit", login); $("#signupForm").addEventListener("submit", signup); $("#checkoutForm").addEventListener("submit", checkout);
  $("#forgotLink").addEventListener("click", async () => { const email = $("#userEmail").value.trim(); if (!email) { $("#loginNotice").textContent = "Enter your email first and we'll send a reset link if available."; return; } try { const { data } = await window.shopApi.post("/auth/forgot-password", { email }); $("#loginNotice").textContent = data.message; } catch (error) { $("#loginNotice").textContent = window.shopApiErrorMessage(error); } });
  $("#logoutButton").addEventListener("click", async () => { try { await window.shopApi.post("/auth/logout"); } catch {} s.user = null; s.serverMode = false; s.serverCart = []; updateCount(); toast("You've signed out. Come back any time."); go("home"); });
  function subscribe(form, input) { form.addEventListener("submit", (e) => { e.preventDefault(); const email = $(input).value.trim().toLowerCase(), list = store.get("newsletter", []); if (!list.includes(email)) list.push(email); store.set("newsletter", list); form.reset(); toast("You're on the list. We'll keep it lovely and occasional."); }); }
  subscribe($("#newsletterForm"), "#newsletterEmail"); subscribe($("#footerNewsletterForm"), "#footerEmail");
  window.addEventListener("hashchange", () => show());
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { if (!$("#cartDrawer").hidden) drawer(false); if (!$("#quickView").hidden) quick(false); } if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) { e.preventDefault(); $("#searchInput").focus(); } });
  if ("IntersectionObserver" in window) { const observer = new IntersectionObserver((entries) => entries.forEach((entry) => { if (entry.isIntersecting) { entry.target.classList.add("revealed"); observer.unobserve(entry.target); } }), { threshold: 0.08 }); $$(".section-wrap, .editorial-banner, .offer-banner, .review-section, .new-arrival-banner").forEach((el) => { el.classList.add("reveal-on-scroll"); observer.observe(el); }); }
  let heroTimer = setInterval(nextHero, 8500); $("#heroNext").addEventListener("focus", () => clearInterval(heroTimer));
  async function boot() {
    try { const { data } = await window.shopApi.get("/auth/me"); s.user = data.user; } catch { s.user = null; }
    await Promise.all([loadProducts(), loadCart()]); const initial = location.hash.replace(/^#\/?/, "") || (s.user ? "home" : "login"); if (!location.hash) history.replaceState(null, "", `#${initial}`); show(initial);
  }
  boot();
})();
