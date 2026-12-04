// Airah's Beauty: rendering, filters, cart drawer, checkout, account and admin.

document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);
  const money = (n) => "$" + n.toFixed(2);
  const FREE_SHIPPING_MIN = 100;
  const SHIPPING_FEE = 12;

  $("year").textContent = new Date().getFullYear();

  // ---------- Mobile menu ----------
  const toggle = $("menu-toggle");
  const mobileMenu = $("mobile-menu");
  toggle.addEventListener("click", () => {
    const open = mobileMenu.classList.toggle("hidden") === false;
    toggle.setAttribute("aria-expanded", String(open));
    mobileMenu.classList.toggle("flex", open);
  });
  mobileMenu.querySelectorAll("a").forEach((a) =>
    a.addEventListener("click", () => {
      mobileMenu.classList.add("hidden");
      mobileMenu.classList.remove("flex");
      toggle.setAttribute("aria-expanded", "false");
    })
  );

  // ---------- Toast ----------
  let toastTimer;
  function toast(message) {
    const el = $("toast");
    el.textContent = message;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2200);
  }

  // ---------- Catalog ----------
  const grid = $("product-grid");
  const state = { search: "", category: "all", price: "all", sort: "featured" };

  function matchesPrice(p) {
    if (state.price === "under40") return p.price < 40;
    if (state.price === "40to60") return p.price >= 40 && p.price <= 60;
    if (state.price === "over60") return p.price > 60;
    return true;
  }

  function filteredProducts() {
    const q = state.search.trim().toLowerCase();
    let list = PRODUCTS.filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      const matchCat = state.category === "all" || p.category === state.category;
      return matchSearch && matchCat && matchesPrice(p);
    });

    if (state.sort === "low") list.sort((a, b) => a.price - b.price);
    else if (state.sort === "high") list.sort((a, b) => b.price - a.price);
    else if (state.sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    else list.sort((a, b) => a.featured - b.featured);

    return list;
  }

  function productVisual(p) {
    const shadeStyle = `--shade:${p.shade}`;
    if (p.visual === "palette") return `<div class="swatch palette" style="${shadeStyle}"></div>`;
    if (p.visual === "round") return `<div class="swatch round" style="${shadeStyle}"></div>`;
    if (p.visual === "brush") return `<div class="swatch brush" style="${shadeStyle}"></div>`;
    return `<div class="swatch" style="${shadeStyle}"></div>`;
  }

  function renderCatalog() {
    const list = filteredProducts();
    const stock = Store.getStock();
    grid.innerHTML = "";

    list.forEach((p) => {
      const left = stock[p.id] ?? 0;
      const soldOut = left <= 0;
      const card = document.createElement("article");
      card.className = "product-card";
      card.innerHTML = `
        <div class="product-visual">
          <span class="badge">${p.tag}</span>
          ${productVisual(p)}
        </div>
        <div class="p-6 flex flex-col flex-1">
          <p class="text-xs uppercase tracking-widest text-rose-700">${p.category}</p>
          <h3 class="font-semibold text-lg mt-1">${p.name}</h3>
          <p class="text-sm text-stone-500 mt-1 flex-1">${p.description}</p>
          <div class="flex items-center justify-between mt-5">
            <span class="text-xl font-bold">${money(p.price)}</span>
            <button data-add="${p.id}" class="bg-stone-900 hover:bg-rose-800 disabled:bg-stone-300 text-white text-sm font-semibold px-4 py-2 rounded-full transition" ${soldOut ? "disabled" : ""}>
              ${soldOut ? "Sold Out" : "Quick Add"}
            </button>
          </div>
          <p class="text-xs mt-3 ${left <= 5 && !soldOut ? "text-rose-700 font-semibold" : "text-stone-400"}">
            ${soldOut ? "Out of stock" : left <= 5 ? `Only ${left} left` : `SKU ${p.sku}`}
          </p>
        </div>
      `;
      grid.appendChild(card);
    });

    $("result-count").textContent = `${list.length} formula${list.length === 1 ? "" : "s"}`;
    $("empty-state").classList.toggle("hidden", list.length > 0);
  }

  // Catalog events
  $("search").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderCatalog();
  });
  $("category").addEventListener("change", (e) => {
    state.category = e.target.value;
    renderCatalog();
  });
  $("price").addEventListener("change", (e) => {
    state.price = e.target.value;
    renderCatalog();
  });
  $("sort").addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderCatalog();
  });

  // Quick Add (event delegation)
  grid.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-add]");
    if (!btn) return;
    const result = Store.addToCart(btn.dataset.add, 1);
    if (result.ok) {
      toast("Added to your bag");
      renderCart();
    } else {
      toast(result.reason);
    }
  });

  // Category shortcut links in header and hero
  document.querySelectorAll("[data-filter]").forEach((link) =>
    link.addEventListener("click", () => {
      state.category = link.dataset.filter;
      state.search = "";
      $("search").value = "";
      $("category").value = state.category;
      renderCatalog();
    })
  );

  // ---------- Bag drawer ----------
  const drawer = $("cart-drawer");
  const overlay = $("cart-overlay");

  function openCart() {
    overlay.classList.remove("hidden");
    drawer.classList.remove("translate-x-full");
  }
  function closeCart() {
    overlay.classList.add("hidden");
    drawer.classList.add("translate-x-full");
  }

  $("open-cart").addEventListener("click", openCart);
  $("close-cart").addEventListener("click", closeCart);
  overlay.addEventListener("click", closeCart);

  function cartDetails() {
    return Store.getCart()
      .map((i) => {
        const product = getProductById(i.id);
        return product ? { ...product, qty: i.qty } : null;
      })
      .filter(Boolean);
  }

  function renderCart() {
    const items = cartDetails();
    const count = items.reduce((n, i) => n + i.qty, 0);
    const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);

    $("cart-count").textContent = count;
    $("cart-subtotal").textContent = money(subtotal);
    $("checkout-btn").disabled = items.length === 0;

    const note =
      subtotal >= FREE_SHIPPING_MIN || subtotal === 0
        ? subtotal === 0
          ? ""
          : "You've unlocked free shipping!"
        : `Add ${money(FREE_SHIPPING_MIN - subtotal)} more for free shipping (otherwise ${money(SHIPPING_FEE)}).`;
    $("cart-shipping-note").textContent = note;

    const box = $("cart-items");
    if (items.length === 0) {
      box.innerHTML = `<p class="text-center text-stone-500 py-16">Your bag is empty.</p>`;
      return;
    }

    box.innerHTML = items
      .map(
        (i) => `
        <div class="flex gap-4 items-center border-b border-stone-100 pb-4">
          <div class="w-16 h-16 rounded-xl bg-stone-100 flex items-center justify-center">
            <span class="w-6 h-10 rounded-full" style="background:${i.shade}"></span>
          </div>
          <div class="flex-1">
            <p class="font-semibold text-sm">${i.name}</p>
            <p class="text-xs text-stone-500">${money(i.price)}</p>
            <div class="flex items-center gap-2 mt-2">
              <button data-dec="${i.id}" class="w-7 h-7 rounded-full border border-stone-300" aria-label="Decrease">&minus;</button>
              <span class="text-sm w-6 text-center">${i.qty}</span>
              <button data-inc="${i.id}" class="w-7 h-7 rounded-full border border-stone-300" aria-label="Increase">+</button>
              <button data-remove="${i.id}" class="ml-auto text-xs text-rose-700 hover:underline">Remove</button>
            </div>
          </div>
          <p class="font-semibold text-sm">${money(i.price * i.qty)}</p>
        </div>`
      )
      .join("");
  }

  $("cart-items").addEventListener("click", (e) => {
    const t = e.target;
    const cart = Store.getCart();
    if (t.dataset.inc) {
      const item = cart.find((i) => i.id === t.dataset.inc);
      Store.updateQty(t.dataset.inc, item.qty + 1);
    } else if (t.dataset.dec) {
      const item = cart.find((i) => i.id === t.dataset.dec);
      Store.updateQty(t.dataset.dec, item.qty - 1);
    } else if (t.dataset.remove) {
      Store.removeFromCart(t.dataset.remove);
    } else {
      return;
    }
    renderCart();
    renderCatalog();
  });

  $("checkout-btn").addEventListener("click", () => {
    closeCart();
    showCheckout();
  });

  // ---------- Checkout ----------
  const checkoutSection = $("checkout");
  const catalogSection = $("catalog");

  function showSection(which) {
    ["home", "catalog", "checkout", "account", "admin"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle("hidden", id !== which && !(which === "shop" && (id === "home" || id === "catalog")));
    });
  }

  function showCheckout() {
    if (cartDetails().length === 0) return toast("Your bag is empty");
    renderCheckoutSummary();
    showSection("checkout");
    document.querySelector("header").scrollIntoView({ behavior: "smooth" });
  }

  function backToShop() {
    showSection("shop");
    renderCatalog();
  }

  $("back-to-shop").addEventListener("click", backToShop);

  function renderCheckoutSummary() {
    const items = cartDetails();
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const shipping = subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE;
    $("checkout-summary").innerHTML = `
      <h3 class="font-semibold mb-3">Order summary</h3>
      <ul class="text-sm space-y-2 mb-4">
        ${items.map((i) => `<li class="flex justify-between"><span>${i.name} &times; ${i.qty}</span><span>${money(i.price * i.qty)}</span></li>`).join("")}
      </ul>
      <div class="border-t border-stone-200 pt-3 text-sm space-y-1">
        <div class="flex justify-between"><span>Subtotal</span><span>${money(subtotal)}</span></div>
        <div class="flex justify-between"><span>Shipping</span><span>${shipping === 0 ? "Free" : money(shipping)}</span></div>
        <div class="flex justify-between font-bold text-base pt-1"><span>Total</span><span>${money(subtotal + shipping)}</span></div>
      </div>`;
  }

  // Payment option toggle (show or hide card fields)
  const cardFields = $("card-fields");
  document.querySelectorAll('input[name="payment"]').forEach((r) =>
    r.addEventListener("change", () => {
      cardFields.classList.toggle("hidden", r.value !== "card" || !r.checked);
    })
  );

  // Simple validators
  const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  const isPhone = (v) => /^\+?[0-9\s-]{7,15}$/.test(v);
  const isCard = (v) => /^\d{16}$/.test(v.replace(/\s/g, ""));
  const isExp = (v) => /^(0[1-9]|1[0-2])\/\d{2}$/.test(v);
  const isCvc = (v) => /^\d{3,4}$/.test(v);

  function setErr(id, bad) {
    const field = $(id);
    field.classList.toggle("invalid", bad);
    const msg = document.querySelector(`.error[data-for="${id}"]`);
    if (msg) msg.classList.toggle("hidden", !bad);
  }

  $("checkout-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const payment = document.querySelector('input[name="payment"]:checked').value;

    const values = {
      name: $("ck-name").value.trim(),
      phone: $("ck-phone").value.trim(),
      email: $("ck-email").value.trim(),
      address: $("ck-address").value.trim(),
      card: $("ck-card").value.trim(),
      exp: $("ck-exp").value.trim(),
      cvc: $("ck-cvc").value.trim(),
    };

    const checks = {
      "ck-name": values.name.length > 0,
      "ck-phone": isPhone(values.phone),
      "ck-email": isEmail(values.email),
      "ck-address": values.address.length > 0,
    };
    if (payment === "card") {
      checks["ck-card"] = isCard(values.card);
      checks["ck-exp"] = isExp(values.exp);
      checks["ck-cvc"] = isCvc(values.cvc);
    }

    let valid = true;
    Object.entries(checks).forEach(([id, ok]) => {
      setErr(id, !ok);
      if (!ok) valid = false;
    });
    if (!valid) return;

    // Build order items and totals
    const items = cartDetails().map((i) => ({ id: i.id, name: i.name, price: i.price, qty: i.qty }));
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const shipping = subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE;

    // Stock check at the moment of purchase
    const stock = Store.getStock();
    const short = items.find((i) => i.qty > (stock[i.id] ?? 0));
    if (short) return toast(`Sorry, ${short.name} is no longer available in that quantity.`);

    const order = Store.placeOrder({
      customer: { name: values.name, phone: values.phone, email: values.email, address: values.address },
      payment,
      items,
    });

    // Store only the card's last 4 digits for display (demo)
    e.target.reset();
    cardFields.classList.remove("hidden");
    showSection("account");
    renderAccount();
    renderAdmin();
    renderCatalog();
    renderCart();
    toast(`Order ${order.id} placed! Thank you.`);
    document.querySelector("#account").scrollIntoView({ behavior: "smooth" });
  });

  // ---------- Account ----------
  function renderAccount() {
    const user = Store.getUser();
    const box = $("account-box");
    const ordersBox = $("orders-box");

    if (!user) {
      box.innerHTML = `
        <h3 class="font-semibold text-lg mb-1">Sign in</h3>
        <p class="text-sm text-stone-500 mb-6">Save your details and track orders (demo sign-in, stored in this browser).</p>
        <form id="login-form" class="space-y-4" novalidate>
          <input id="login-name" type="text" placeholder="Full name" class="w-full border border-stone-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-rose-400" />
          <input id="login-email" type="email" placeholder="Email" class="w-full border border-stone-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-rose-400" />
          <p id="login-error" class="hidden text-red-600 text-sm">Enter a name and a valid email.</p>
          <button class="w-full bg-stone-900 hover:bg-rose-800 text-white font-semibold py-2.5 rounded-full transition">Sign in</button>
        </form>`;
      $("login-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const name = $("login-name").value.trim();
        const email = $("login-email").value.trim();
        if (!name || !isEmail(email)) {
          $("login-error").classList.remove("hidden");
          return;
        }
        Store.login(name, email);
        renderAccount();
        toast(`Welcome, ${name}!`);
      });
      ordersBox.innerHTML = "";
      return;
    }

    box.innerHTML = `
      <div class="flex items-center justify-between flex-wrap gap-4">
        <div>
          <p class="text-sm text-stone-500">Signed in as</p>
          <p class="font-semibold text-lg">${user.name}</p>
          <p class="text-sm text-stone-500">${user.email}</p>
        </div>
        <button id="logout-btn" class="border border-stone-300 hover:border-rose-700 hover:text-rose-700 px-5 py-2 rounded-full text-sm transition">Sign out</button>
      </div>`;
    $("logout-btn").addEventListener("click", () => {
      Store.logout();
      renderAccount();
      toast("Signed out");
    });

    const orders = Store.getOrders().filter((o) => o.customer.email === user.email);
    ordersBox.innerHTML = `
      <h3 class="font-serif text-2xl font-bold mb-4">Your orders</h3>
      ${
        orders.length === 0
          ? `<p class="text-stone-500 text-sm">No orders yet.</p>`
          : orders
              .map(
                (o) => `
          <div class="bg-white border border-stone-200 rounded-xl p-5 mb-4">
            <div class="flex justify-between flex-wrap gap-2 text-sm">
              <span class="font-semibold">${o.id}</span>
              <span class="text-stone-500">${new Date(o.date).toLocaleDateString()}</span>
            </div>
            <p class="text-sm mt-2">${o.items.map((i) => `${i.name} &times; ${i.qty}`).join(", ")}</p>
            <div class="flex justify-between text-sm mt-3">
              <span class="text-rose-700">${o.status}</span>
              <span class="font-semibold">${money(o.total)}</span>
            </div>
          </div>`
              )
              .join("")
      }`;
  }

  // ---------- Admin ----------
  function renderAdmin() {
    const orders = Store.getOrders();
    const stock = Store.getStock();
    const revenue = orders.reduce((s, o) => s + o.total, 0);
    const codCount = orders.filter((o) => o.payment === "cod").length;

    $("admin-box").innerHTML = `
      <div class="grid sm:grid-cols-3 gap-4 mb-8">
        <div class="bg-stone-50 rounded-xl p-5"><p class="text-xs uppercase text-stone-500">Orders</p><p class="text-3xl font-bold">${orders.length}</p></div>
        <div class="bg-stone-50 rounded-xl p-5"><p class="text-xs uppercase text-stone-500">Revenue</p><p class="text-3xl font-bold">${money(revenue)}</p></div>
        <div class="bg-stone-50 rounded-xl p-5"><p class="text-xs uppercase text-stone-500">Cash on Delivery</p><p class="text-3xl font-bold">${codCount}</p></div>
      </div>

      <h3 class="font-semibold mb-3">Stock levels</h3>
      <div class="overflow-x-auto mb-8">
        <table class="w-full text-sm">
          <thead class="text-left text-stone-500 border-b">
            <tr><th class="py-2">Product</th><th>SKU</th><th>Stock</th><th>Update</th></tr>
          </thead>
          <tbody>
            ${PRODUCTS.map(
              (p) => `
              <tr class="border-b border-stone-100">
                <td class="py-2">${p.name}</td>
                <td class="text-stone-500">${p.sku}</td>
                <td class="font-semibold ${stock[p.id] <= 5 ? "text-rose-700" : ""}">${stock[p.id] ?? 0}</td>
                <td><button data-restock="${p.id}" class="text-rose-700 hover:underline">+10 restock</button></td>
              </tr>`
            ).join("")}
          </tbody>
        </table>
      </div>

      <h3 class="font-semibold mb-3">Recent orders</h3>
      ${
        orders.length === 0
          ? `<p class="text-stone-500 text-sm">No orders yet.</p>`
          : `<div class="overflow-x-auto"><table class="w-full text-sm">
              <thead class="text-left text-stone-500 border-b">
                <tr><th class="py-2">Order</th><th>Customer</th><th>Payment</th><th>Status</th><th class="text-right">Total</th></tr>
              </thead>
              <tbody>
                ${orders
                  .slice(0, 10)
                  .map(
                    (o) => `
                  <tr class="border-b border-stone-100">
                    <td class="py-2 font-mono">${o.id}</td>
                    <td>${o.customer.name}<br /><span class="text-stone-400 text-xs">${o.customer.phone}</span></td>
                    <td>${o.payment === "cod" ? "COD" : "Card"}</td>
                    <td>${o.status}</td>
                    <td class="text-right font-semibold">${money(o.total)}</td>
                  </tr>`
                  )
                  .join("")}
              </tbody>
            </table></div>`
      }`;

    $("admin-box").querySelectorAll("[data-restock]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const id = btn.dataset.restock;
        Store.setStock(id, (Store.getStock()[id] ?? 0) + 10);
        renderAdmin();
        renderCatalog();
        toast("Stock updated");
      })
    );
  }

  // ---------- Navigation between sections ----------
  function showSectionBy(hash) {
    if (hash === "#account") {
      showSection("account");
      renderAccount();
    } else if (hash === "#admin") {
      showSection("admin");
      renderAdmin();
    } else if (hash === "#checkout") {
      showCheckout();
    } else {
      showSection("shop");
      renderCatalog();
    }
  }

  // Intercept header/hero anchor links that point at a view
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute("href");
    if (hash === "#account" || hash === "#admin") {
      e.preventDefault();
      history.replaceState(null, "", hash);
      showSectionBy(hash);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (hash === "#catalog" || hash === "#home") {
      // Shop views: make sure the storefront is visible again
      if (!document.getElementById("catalog").classList.contains("hidden") && !document.getElementById("checkout").classList.contains("hidden")) {
        showSectionBy("#shop");
      }
      if (document.getElementById("account").classList.contains("hidden") === false ||
          document.getElementById("admin").classList.contains("hidden") === false) {
        e.preventDefault();
        showSectionBy("#shop");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  });

  // Initial render
  renderCatalog();
  renderCart();
  renderAccount();
  renderAdmin();
  showSection("shop");
});