// Verdant Roots: catalog, bag drawer, checkout, account and navigation.

document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);
  const money = (n) => "$" + n.toFixed(2);
  const FREE_DELIVERY_MIN = 60;
  const DELIVERY_FEE = 6;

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
  const state = { search: "", concern: "all", sort: "featured" };

  function filteredProducts() {
    const q = state.search.trim().toLowerCase();
    let list = PRODUCTS.filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.concern.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      const matchConcern = state.concern === "all" || p.concern === state.concern;
      return matchSearch && matchConcern;
    });

    if (state.sort === "low") list.sort((a, b) => a.price - b.price);
    else if (state.sort === "high") list.sort((a, b) => b.price - a.price);
    else if (state.sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
    else list.sort((a, b) => a.featured - b.featured);

    return list;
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
          <div class="mini-bottle" style="--shade:${p.shade}">
            <span class="cap"></span>
            <span class="body">VR</span>
          </div>
        </div>
        <div class="p-6 flex flex-col flex-1">
          <p class="text-xs uppercase tracking-widest text-emerald-700">${p.concern}</p>
          <h3 class="font-semibold text-lg mt-1">${p.name}</h3>
          <p class="text-sm text-stone-500 mt-1 flex-1">${p.description}</p>
          <div class="flex items-center justify-between mt-5">
            <span class="text-xl font-bold">${money(p.price)}</span>
            <button data-add="${p.id}" class="bg-emerald-800 hover:bg-emerald-700 disabled:bg-stone-300 text-white text-sm font-semibold px-4 py-2 rounded-full transition" ${soldOut ? "disabled" : ""}>
              ${soldOut ? "Sold Out" : "Add to Bag"}
            </button>
          </div>
          <p class="text-xs mt-3 ${left <= 5 && !soldOut ? "text-amber-700 font-semibold" : "text-stone-400"}">
            ${soldOut ? "Out of stock" : left <= 5 ? `Only ${left} left` : `SKU ${p.sku} · 100ml`}
          </p>
        </div>
      `;
      grid.appendChild(card);
    });

    $("result-count").textContent = `${list.length} product${list.length === 1 ? "" : "s"}`;
    $("empty-state").classList.toggle("hidden", list.length > 0);
  }

  $("search").addEventListener("input", (e) => {
    state.search = e.target.value;
    renderCatalog();
  });
  $("concern").addEventListener("change", (e) => {
    state.concern = e.target.value;
    renderCatalog();
  });
  $("sort").addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderCatalog();
  });

  // Add to bag (event delegation)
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

    let note = "";
    if (subtotal > 0) {
      note =
        subtotal >= FREE_DELIVERY_MIN
          ? "You've unlocked free delivery!"
          : `Add ${money(FREE_DELIVERY_MIN - subtotal)} more for free delivery (otherwise ${money(DELIVERY_FEE)}).`;
    }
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
          <div class="mini-bottle w-16" style="--shade:${i.shade}">
            <span class="cap" style="width:24px;height:10px"></span>
            <span class="body" style="width:50px;height:58px;font-size:10px">VR</span>
          </div>
          <div class="flex-1">
            <p class="font-semibold text-sm">${i.name}</p>
            <p class="text-xs text-stone-500">${money(i.price)}</p>
            <div class="flex items-center gap-2 mt-2">
              <button data-dec="${i.id}" class="w-7 h-7 rounded-full border border-stone-300" aria-label="Decrease">&minus;</button>
              <span class="text-sm w-6 text-center">${i.qty}</span>
              <button data-inc="${i.id}" class="w-7 h-7 rounded-full border border-stone-300" aria-label="Increase">+</button>
              <button data-remove="${i.id}" class="ml-auto text-xs text-amber-700 hover:underline">Remove</button>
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

  // ---------- Views ----------
  const views = {
    shop: $("view-shop"),
    checkout: $("checkout"),
    account: $("account"),
  };

  function showView(name) {
    Object.entries(views).forEach(([key, el]) => el.classList.toggle("hidden", key !== name));
  }

  // ---------- Checkout ----------
  function showCheckout() {
    if (cartDetails().length === 0) return toast("Your bag is empty");
    renderCheckoutSummary();
    showView("checkout");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  $("back-to-shop").addEventListener("click", () => {
    showView("shop");
    renderCatalog();
  });

  function renderCheckoutSummary() {
    const items = cartDetails();
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const delivery = subtotal >= FREE_DELIVERY_MIN ? 0 : DELIVERY_FEE;
    $("checkout-summary").innerHTML = `
      <h3 class="font-semibold mb-3">Order summary</h3>
      <ul class="text-sm space-y-2 mb-4">
        ${items.map((i) => `<li class="flex justify-between"><span>${i.name} &times; ${i.qty}</span><span>${money(i.price * i.qty)}</span></li>`).join("")}
      </ul>
      <div class="border-t border-stone-200 pt-3 text-sm space-y-1">
        <div class="flex justify-between"><span>Subtotal</span><span>${money(subtotal)}</span></div>
        <div class="flex justify-between"><span>Delivery</span><span>${delivery === 0 ? "Free" : money(delivery)}</span></div>
        <div class="flex justify-between font-bold text-base pt-1"><span>Total</span><span>${money(subtotal + delivery)}</span></div>
      </div>`;
  }

  const cardFields = $("card-fields");
  document.querySelectorAll('input[name="payment"]').forEach((r) =>
    r.addEventListener("change", () => {
      cardFields.classList.toggle("hidden", r.value !== "card" || !r.checked);
    })
  );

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

    const items = cartDetails().map((i) => ({ id: i.id, name: i.name, price: i.price, qty: i.qty }));
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const delivery = subtotal >= FREE_DELIVERY_MIN ? 0 : DELIVERY_FEE;

    const stock = Store.getStock();
    const short = items.find((i) => i.qty > (stock[i.id] ?? 0));
    if (short) return toast(`Sorry, ${short.name} is no longer available in that quantity.`);

    const order = Store.placeOrder({
      customer: { name: values.name, phone: values.phone, email: values.email, address: values.address },
      payment,
      items,
    });

    // Delivery fee is included in the total for display
    order.total += delivery;
    e.target.reset();
    cardFields.classList.remove("hidden");

    showView("account");
    renderAccount();
    renderCart();
    renderCatalog();
    toast(`Order ${order.id} placed! Thank you.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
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
          <input id="login-name" type="text" placeholder="Full name" class="w-full border border-stone-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          <input id="login-email" type="email" placeholder="Email" class="w-full border border-stone-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          <p id="login-error" class="hidden text-red-600 text-sm">Enter a name and a valid email.</p>
          <button class="w-full bg-emerald-800 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-full transition">Sign in</button>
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
        <button id="logout-btn" class="border border-stone-300 hover:border-emerald-700 hover:text-emerald-700 px-5 py-2 rounded-full text-sm transition">Sign out</button>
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
              <span class="text-emerald-700">${o.status}</span>
              <span class="font-semibold">${money(o.total)}</span>
            </div>
          </div>`
              )
              .join("")
      }`;
  }

  // ---------- Navigation ----------
  // Header links that point at the account view
  document.addEventListener("click", (e) => {
    const link = e.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute("href");

    if (hash === "#account") {
      e.preventDefault();
      history.replaceState(null, "", hash);
      showView("account");
      renderAccount();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (hash === "#home" || hash === "#shop" || hash === "#benefits") {
      // Make sure the shop view is visible when using shop links
      if (!views.shop.classList.contains("hidden")) return;
      e.preventDefault();
      showView("shop");
      renderCatalog();
      const target = document.querySelector(hash);
      if (target) target.scrollIntoView({ behavior: "smooth" });
    }
  });

  // Initial render
  renderCatalog();
  renderCart();
  renderAccount();
  showView("shop");
});