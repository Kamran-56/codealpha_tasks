function getCart() {
  return JSON.parse(localStorage.getItem('kestrel_cart') || '[]');
}

function saveCart(cart) {
  localStorage.setItem('kestrel_cart', JSON.stringify(cart));
  updateNav();
}

function addToCart(product) {
  const cart = getCart();
  const existing = cart.find(i => i.id === product.id);
  if (existing) {
    if (existing.qty < product.stock) existing.qty += 1;
  } else {
    cart.push({ id: product.id, title: product.title, price: product.price, image: product.image, qty: 1 });
  }
  saveCart(cart);
}

async function updateNav() {
  const cart = getCart();
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartLink = document.getElementById('nav-cart');
  if (cartLink) cartLink.textContent = `Cart (${count})`;

  const res = await fetch('/api/me');
  const user = await res.json();
  const accLink = document.getElementById('nav-account');
  if (accLink) accLink.textContent = user ? user.name : 'Account';
  return user;
}

async function initCatalog() {
  const grid = document.getElementById('product-grid');
  if (!grid) return;

  const res = await fetch('/api/products');
  const products = await res.json();

  function render(category) {
    const filtered = category === 'All' ? products : products.filter(p => p.category === category);
    grid.innerHTML = filtered.map(p => `
      <a href="product.html?id=${p.id}" class="card">
        <img src="${p.image}" alt="${p.title}" class="card-img">
        <div class="card-meta">
          <span class="card-title">${p.title}</span>
          <span class="card-price">$${p.price.toFixed(2)}</span>
        </div>
        <span class="card-cat">${p.category}</span>
      </a>
    `).join('');
  }

  render('All');

  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      render(btn.dataset.cat);
    });
  });
}

async function initProductDetail() {
  const container = document.getElementById('product-container');
  if (!container) return;

  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const res = await fetch(`/api/products/${id}`);
  if (!res.ok) {
    container.innerHTML = '<p>Product not found.</p>';
    return;
  }

  const p = await res.json();
  container.innerHTML = `
    <div class="product-detail">
      <img src="${p.image}" alt="${p.title}" class="detail-img">
      <div class="detail-info">
        <span class="card-cat">${p.category}</span>
        <h1>${p.title}</h1>
        <div class="detail-price">$${p.price.toFixed(2)}</div>
        <p class="detail-desc">${p.description}</p>
        <p style="font-size: 13px; color: var(--muted); margin-bottom: 20px;">
          ${p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}
        </p>
        <button class="btn" id="add-btn" ${p.stock === 0 ? 'disabled' : ''}>
          ${p.stock === 0 ? 'Sold Out' : 'Add to Cart'}
        </button>
      </div>
    </div>
  `;

  const addBtn = document.getElementById('add-btn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      addToCart(p);
      addBtn.textContent = 'Added';
      setTimeout(() => { addBtn.textContent = 'Add to Cart'; }, 1000);
    });
  }
}

function initCart() {
  const list = document.getElementById('cart-items');
  if (!list) return;

  function renderCart() {
    const cart = getCart();
    const subtotalEl = document.getElementById('subtotal');
    const totalEl = document.getElementById('total');
    const checkoutBtn = document.getElementById('checkout-btn');

    if (cart.length === 0) {
      list.innerHTML = '<p style="color: var(--muted);">Your cart is empty.</p>';
      subtotalEl.textContent = '$0.00';
      totalEl.textContent = '$0.00';
      checkoutBtn.disabled = true;
      return;
    }

    checkoutBtn.disabled = false;
    let total = 0;

    list.innerHTML = cart.map((item, idx) => {
      total += item.price * item.qty;
      return `
        <div class="cart-item">
          <img src="${item.image}" alt="${item.title}">
          <div class="cart-item-info">
            <div style="font-weight: 500;">${item.title}</div>
            <div style="color: var(--muted); font-size: 14px;">$${item.price.toFixed(2)}</div>
            <div class="qty-controls">
              <button class="qty-btn" onclick="changeQty(${idx}, -1)">-</button>
              <span style="font-size: 14px; min-width: 20px; text-align: center;">${item.qty}</span>
              <button class="qty-btn" onclick="changeQty(${idx}, 1)">+</button>
              <button class="btn-outline" style="margin-left: 12px; padding: 3px 8px;" onclick="removeItem(${idx})">Remove</button>
            </div>
          </div>
          <div style="font-variant-numeric: tabular-nums;">$${(item.price * item.qty).toFixed(2)}</div>
        </div>
      `;
    }).join('');

    subtotalEl.textContent = `$${total.toFixed(2)}`;
    totalEl.textContent = `$${total.toFixed(2)}`;
  }

  window.changeQty = (idx, delta) => {
    const cart = getCart();
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    saveCart(cart);
    renderCart();
  };

  window.removeItem = (idx) => {
    const cart = getCart();
    cart.splice(idx, 1);
    saveCart(cart);
    renderCart();
  };

  renderCart();

  document.getElementById('checkout-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('cart-message');
    const cart = getCart();
    const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    const address = document.getElementById('address').value.trim();

    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: cart, total, address })
    });

    const data = await res.json();
    if (!res.ok) {
      msg.innerHTML = `<div class="notice error">${data.error}. <a href="account.html" style="text-decoration: underline;">Sign in here</a>.</div>`;
      return;
    }

    saveCart([]);
    renderCart();
    document.getElementById('address').value = '';
    msg.innerHTML = `<div class="notice">Order #${data.orderId} confirmed. View details in your <a href="account.html" style="text-decoration: underline;">account</a>.</div>`;
  });
}

async function initAccount() {
  const authView = document.getElementById('auth-view');
  if (!authView) return;

  const profileView = document.getElementById('profile-view');
  const msg = document.getElementById('account-message');
  const user = await updateNav();

  if (user) {
    authView.style.display = 'none';
    profileView.style.display = 'block';
    document.getElementById('welcome-title').textContent = `Welcome, ${user.name}`;

    const res = await fetch('/api/orders');
    const orders = await res.json();
    const list = document.getElementById('orders-list');

    if (orders.length === 0) {
      list.innerHTML = '<p style="color: var(--muted);">No orders placed yet.</p>';
    } else {
      list.innerHTML = orders.map(o => `
        <div class="order-card">
          <div class="order-head">
            <span>Order #${o.id} &mdash; ${new Date(o.created_at).toLocaleDateString()}</span>
            <span>Total: $${o.total.toFixed(2)}</span>
          </div>
          <div style="font-size: 14px; margin-bottom: 8px;">
            ${o.items.map(i => `${i.qty} &times; ${i.title}`).join(', ')}
          </div>
          <div style="font-size: 13px; color: var(--muted);">Ship to: ${o.address}</div>
        </div>
      `).join('');
    }
  } else {
    authView.style.display = 'grid';
    profileView.style.display = 'none';
  }

  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();
    if (!res.ok) {
      msg.innerHTML = `<div class="notice error">${data.error}</div>`;
      return;
    }
    window.location.reload();
  });

  document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const password = document.getElementById('reg-password').value;

    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });

    const data = await res.json();
    if (!res.ok) {
      msg.innerHTML = `<div class="notice error">${data.error}</div>`;
      return;
    }
    window.location.reload();
  });

  document.getElementById('logout-btn').addEventListener('click', async () => {
    await fetch('/api/logout', { method: 'POST' });
    window.location.reload();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  updateNav();
  initCatalog();
  initProductDetail();
  initCart();
  initAccount();
});
