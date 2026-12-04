// Storage layer: cart, orders, account and stock, all kept in localStorage.
// Swap these functions for real API calls when a backend is added.

const Store = (() => {
  const KEYS = {
    cart: "ab_cart",
    orders: "ab_orders",
    user: "ab_user",
    stock: "ab_stock",
  };

  const read = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  };

  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));

  // ---------- Stock ----------
  // Stock is seeded from products.js the first time, then tracked here.
  function getStock() {
    let stock = read(KEYS.stock, null);
    if (!stock) {
      stock = {};
      PRODUCTS.forEach((p) => (stock[p.id] = p.stock));
      write(KEYS.stock, stock);
    }
    return stock;
  }

  function setStock(productId, qty) {
    const stock = getStock();
    stock[productId] = Math.max(0, qty);
    write(KEYS.stock, stock);
  }

  // ---------- Cart ----------
  // Cart items: [{ id, qty }]
  function getCart() {
    return read(KEYS.cart, []);
  }

  function saveCart(cart) {
    write(KEYS.cart, cart);
  }

  function addToCart(productId, qty = 1) {
    const cart = getCart();
    const item = cart.find((i) => i.id === productId);
    const stock = getStock()[productId] ?? 0;
    const current = item ? item.qty : 0;

    if (current + qty > stock) {
      return { ok: false, reason: `Only ${stock} left in stock.` };
    }

    if (item) item.qty += qty;
    else cart.push({ id: productId, qty });
    saveCart(cart);
    return { ok: true };
  }

  function updateQty(productId, qty) {
    const cart = getCart();
    const item = cart.find((i) => i.id === productId);
    if (!item) return;
    const stock = getStock()[productId] ?? 0;
    item.qty = Math.min(Math.max(1, qty), stock);
    saveCart(cart);
  }

  function removeFromCart(productId) {
    saveCart(getCart().filter((i) => i.id !== productId));
  }

  function clearCart() {
    saveCart([]);
  }

  // ---------- Orders ----------
  function getOrders() {
    return read(KEYS.orders, []);
  }

  function placeOrder({ customer, payment, items }) {
    const orders = getOrders();
    const order = {
      id: "ABO-" + Date.now().toString().slice(-6),
      date: new Date().toISOString(),
      status: payment === "cod" ? "Awaiting courier (COD)" : "Paid (demo)",
      customer,
      payment,
      items,
      total: items.reduce((sum, i) => sum + i.price * i.qty, 0),
    };

    // Reduce stock for each purchased item
    items.forEach((i) => {
      const current = getStock()[i.id] ?? 0;
      setStock(i.id, current - i.qty);
    });

    orders.unshift(order);
    write(KEYS.orders, orders);
    clearCart();
    return order;
  }

  // ---------- Account (demo only) ----------
  function getUser() {
    return read(KEYS.user, null);
  }

  function login(name, email) {
    const user = { name, email, joined: new Date().toISOString() };
    write(KEYS.user, user);
    return user;
  }

  function logout() {
    localStorage.removeItem(KEYS.user);
  }

  return {
    getStock,
    setStock,
    getCart,
    addToCart,
    updateQty,
    removeFromCart,
    clearCart,
    getOrders,
    placeOrder,
    getUser,
    login,
    logout,
  };
})();