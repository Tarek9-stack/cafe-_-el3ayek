const TAX_RATE = 0.14;
const CURRENCY = 'EGP';
const STORAGE_KEY = 'cafe_manager_v1';
const USERS = {
  elayek:   { password: 'el7ot', role: 'admin' },
  cashier: { password: '1234',     role: 'cashier' }
};

const ITEM_IMAGES = {
  'espresso': 'https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?auto=format&fit=crop&w=1600&q=95',
  'cappuccino': 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=1600&q=95',
  'turkish coffee': 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=1600&q=95',
  'tea': 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=1600&q=95',
  'iced latte': 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=1600&q=95',
  'orange juice': 'https://images.unsplash.com/photo-1613478223719-2ab802602423?auto=format&fit=crop&w=1600&q=95',
  'cheesecake': 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=1600&q=95',
  'chocolate cake': 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1600&q=95',
  'club sandwich': 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=1600&q=95'
};

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1600&q=95';

const $ = (sel) => document.querySelector(sel);
const money = (n) => Number(n).toFixed(2);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function getItemImage(name) {
  return ITEM_IMAGES[String(name || '').trim().toLowerCase()] || FALLBACK_IMAGE;
}

function injectVisualEffects() {
  if ($('#cafe-visual-fx')) return;
  const style = document.createElement('style');
  style.id = 'cafe-visual-fx';
  style.textContent = `
    @keyframes fxCardIn {
      from { opacity: 0; transform: translateY(14px) scale(0.98); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    @keyframes fxGlowPulse {
      0%, 100% { box-shadow: 0 10px 26px rgba(0, 0, 0, 0.25); }
      50% { box-shadow: 0 14px 34px rgba(230, 157, 92, 0.22); }
    }
    .item {
      position: relative;
      overflow: hidden;
      display: flex !important;
      flex-direction: column;
      gap: 6px;
      padding: 0 0 12px 0 !important;
      border-radius: 16px;
      animation: fxCardIn 0.42s cubic-bezier(0.22, 1, 0.36, 1) both;
      transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease, border-color 0.25s ease;
    }
    .item:hover:not(:disabled) {
      transform: translateY(-5px) scale(1.015);
      box-shadow: 0 16px 32px rgba(0, 0, 0, 0.35);
    }
    .item:active:not(:disabled) {
      transform: scale(0.97);
    }
    .item-media {
      position: relative;
      width: 100%;
      height: 128px;
      overflow: hidden;
      background: rgba(0, 0, 0, 0.25);
    }
    .item-media::after {
      content: "";
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, rgba(0, 0, 0, 0.05) 30%, rgba(0, 0, 0, 0.52) 100%);
      pointer-events: none;
    }
    .item-media img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), filter 0.35s ease;
    }
    .item:hover:not(:disabled) .item-media img {
      transform: scale(1.1);
      filter: contrast(1.06) saturate(1.1);
    }
    .item > b,
    .item > span,
    .item > small {
      padding: 0 12px;
    }
    .box {
      animation: fxCardIn 0.35s ease both, fxGlowPulse 7s ease-in-out infinite;
    }
    .btn.p {
      transition: transform 0.2s ease, filter 0.2s ease, box-shadow 0.2s ease;
    }
    .btn.p:hover {
      filter: brightness(1.08);
      transform: translateY(-1px);
      box-shadow: 0 8px 20px rgba(230, 157, 92, 0.28);
    }
  `;
  document.head.appendChild(style);
}

function seedData() {
  const starter = [
    ['Espresso', 'Hot Drinks', 35, 100], ['Cappuccino', 'Hot Drinks', 50, 100],
    ['Turkish Coffee', 'Hot Drinks', 30, 100], ['Tea', 'Hot Drinks', 20, 100],
    ['Iced Latte', 'Cold Drinks', 60, 80], ['Orange Juice', 'Cold Drinks', 45, 50],
    ['Cheesecake', 'Desserts', 70, 20], ['Chocolate Cake', 'Desserts', 65, 20],
    ['Club Sandwich', 'Food', 85, 30]
  ];
  return {
    items: starter.map((x, i) => ({ id: i + 1, name: x[0], category: x[1], price: x[2], stock: x[3] })),
    orders: [], nextOrderId: 1, nextItemId: starter.length + 1
  };
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.items)) return data;
    }
  } catch (e) {}
  return seedData();
}

function saveData() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(db)); } catch (e) {}
}

let db = loadData();
let user = null;
let tab = 'order';
let activeCategory = 'All';
let search = '';
let cart = {};
let tableNo = '';
let receipt = null;
let toastMsg = '';
let confirmDeleteId = 0;
let loginError = '';
let form = blankForm();

function blankForm() { return { id: 0, name: '', category: '', price: '', stock: '' }; }

function notify(message) {
  toastMsg = message;
  render();
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => { toastMsg = ''; render(); }, 2500);
}

function login() {
  const name = $('#lu').value.trim();
  const account = USERS[name];
  if (account && account.password === $('#lp').value) {
    user = { name, role: account.role };
    tab = 'order';
    loginError = '';
  } else {
    loginError = 'Incorrect username or password.';
  }
  render();
}

function logout() { user = null; cart = {}; tableNo = ''; render(); }
function setTab(t) { tab = t; confirmDeleteId = 0; render(); }
function setCategory(c) { activeCategory = c; render(); }

function changeQty(id, delta) {
  const item = db.items.find((i) => i.id === id);
  if (!item) return;
  const qty = (cart[id] || 0) + delta;
  if (qty > item.stock) return notify('Only ' + item.stock + ' of ' + item.name + ' in stock.');
  if (qty <= 0) delete cart[id]; else cart[id] = qty;
  render();
}

function cartTotals() {
  const subtotal = Object.keys(cart).reduce((sum, id) => {
    const it = db.items.find((i) => i.id === Number(id));
    return sum + it.price * cart[id];
  }, 0);
  const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
  return { subtotal, tax, total: subtotal + tax };
}

function checkout() {
  const ids = Object.keys(cart).map(Number);
  if (!ids.length) return notify('Add some items first.');
  if (!/^\d+$/.test(tableNo)) return notify('Enter a valid table number.');

  for (const id of ids) {
    const it = db.items.find((i) => i.id === id);
    if (!it || it.stock < cart[id]) return notify('Not enough stock: ' + (it ? it.name : 'item removed'));
  }

  const lines = ids.map((id) => {
    const it = db.items.find((i) => i.id === id);
    it.stock -= cart[id];
    return { name: it.name, price: it.price, qty: cart[id] };
  });
  const t = cartTotals();
  const now = new Date();
  const order = {
    id: db.nextOrderId++, table: Number(tableNo), cashier: user.name,
    date: now.toLocaleDateString('en-CA'), time: now.toLocaleTimeString('en-GB').slice(0, 5),
    lines, subtotal: t.subtotal, tax: t.tax, total: t.total
  };
  db.orders.push(order);
  saveData();
  cart = {}; tableNo = ''; receipt = order;
  render();
}

function editItem(id) { form = Object.assign({}, db.items.find((i) => i.id === id)); confirmDeleteId = 0; render(); }
function resetForm() { form = blankForm(); render(); }

function saveItem() {
  const name = form.name.trim(), category = form.category.trim();
  const price = parseFloat(form.price), stock = parseInt(form.stock, 10);
  if (!name || !category) return notify('Name and category are required.');
  if (isNaN(price) || price < 0 || isNaN(stock) || stock < 0) return notify('Price and stock must be positive numbers.');
  if (db.items.some((i) => i.name.toLowerCase() === name.toLowerCase() && i.id !== form.id)) return notify('An item with this name already exists.');

  if (form.id) Object.assign(db.items.find((i) => i.id === form.id), { name, category, price, stock });
  else db.items.push({ id: db.nextItemId++, name, category, price, stock });
  saveData();
  form = blankForm();
  notify('Item saved.');
}

function deleteItem(id) {
  if (confirmDeleteId !== id) { confirmDeleteId = id; return render(); }
  db.items = db.items.filter((i) => i.id !== id);
  delete cart[id];
  confirmDeleteId = 0;
  saveData();
  notify('Item deleted.');
}

function loginView() {
  return `<div class="login box">
    <h1>☕ Café Tarek@mahmoud☕</h1>
    <p class="mu" style="text-align:center">Sign in to continue</p>
    <form onsubmit="login(); return false">
      <p><label class="mu">Username</label><input id="lu" autocomplete="username" autofocus></p>
      <p><label class="mu">Password</label><input id="lp" type="password" autocomplete="current-password"></p>
      <button class="btn p" style="width:100%">Sign in</button>
      ${loginError ? `<p class="err">${loginError}</p>` : ''}
    </form>
  </div>`;
}

function cardsHTML() {
  const q = search.trim().toLowerCase();
  const list = db.items.filter((i) =>
    (activeCategory === 'All' || i.category === activeCategory) && (!q || i.name.toLowerCase().includes(q)));
  if (!list.length) return '<p class="mu">No items found.</p>';
  return list.map((i, idx) => {
    const left = i.stock - (cart[i.id] || 0);
    const imgSrc = getItemImage(i.name);
    return `<button class="item" style="animation-delay:${(idx * 0.04).toFixed(2)}s" ${left < 1 ? 'disabled' : ''} onclick="changeQty(${i.id}, 1)">
      <div class="item-media"><img src="${esc(imgSrc)}" alt="${esc(i.name)}" loading="lazy" onerror="this.onerror=null;this.src='${esc(FALLBACK_IMAGE)}';"></div>
      <b>${esc(i.name)}</b><span>${money(i.price)} ${CURRENCY}</span>
      <small class="${left <= 5 ? 'low' : ''}">${left < 1 ? 'Out of stock' : left + ' left'}</small></button>`;
  }).join('');
}

function orderView() {
  const cats = ['All', ...new Set(db.items.map((i) => i.category))];
  const rows = Object.keys(cart).map((id) => {
    const it = db.items.find((i) => i.id === Number(id));
    return `<div class="line"><div><b>${esc(it.name)}</b><small>${money(it.price)} × ${cart[id]}</small></div>
      <div class="qty"><button onclick="changeQty(${id}, -1)">−</button><span>${cart[id]}</span>
      <button onclick="changeQty(${id}, 1)">+</button></div><strong>${money(it.price * cart[id])}</strong></div>`;
  }).join('') || '<p class="mu">No items in this order yet.</p>';
  const t = cartTotals();

  return `<div class="g2">
    <div class="box">
      <div class="toolbar"><input placeholder="Search menu…" value="${esc(search)}"
        oninput="search = this.value; $('#cards').innerHTML = cardsHTML()"></div>
      <div class="chips">${cats.map((c) => `<button class="chip${c === activeCategory ? ' on' : ''}"
        data-c="${esc(c)}" onclick="setCategory(this.dataset.c)">${esc(c)}</button>`).join('')}</div>
      <div class="cards" id="cards">${cardsHTML()}</div>
    </div>
    <div class="box">
      <h3>Current order</h3>
      <label class="mu">Table number</label>
      <input inputmode="numeric" value="${esc(tableNo)}" oninput="tableNo = this.value">
      <div style="margin:8px 0">${rows}</div>
      <div class="tot"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
      <div class="tot"><span>Tax (${TAX_RATE * 100}%)</span><span>${money(t.tax)}</span></div>
      <div class="tot big"><span>Total</span><span>${money(t.total)} ${CURRENCY}</span></div>
      <div class="row"><button class="btn" onclick="cart = {}; render()">Clear</button>
        <button class="btn p" onclick="checkout()">Checkout</button></div>
    </div>
  </div>`;
}

function menuView() {
  const rows = db.items.map((i) => `<tr><td>${esc(i.name)}</td><td>${esc(i.category)}</td>
    <td>${money(i.price)}</td><td class="${i.stock <= 5 ? 'low' : ''}">${i.stock}</td>
    <td><button class="btn" onclick="editItem(${i.id})">Edit</button>
    <button class="btn d" onclick="deleteItem(${i.id})">${confirmDeleteId === i.id ? 'Confirm delete?' : 'Delete'}</button></td></tr>`).join('');
  return `<div class="box"><h3>${form.id ? 'Edit item' : 'Add new item'}</h3>
    <div class="fm">
      <div><label>Name</label><input value="${esc(form.name)}" oninput="form.name = this.value"></div>
      <div><label>Category</label><input value="${esc(form.category)}" oninput="form.category = this.value"></div>
      <div><label>Price</label><input inputmode="decimal" value="${esc(form.price)}" oninput="form.price = this.value"></div>
      <div><label>Stock</label><input inputmode="numeric" value="${esc(form.stock)}" oninput="form.stock = this.value"></div>
    </div>
    <button class="btn p" onclick="saveItem()">${form.id ? 'Save changes' : 'Add item'}</button>
    <button class="btn" onclick="resetForm()">New</button></div>
    <div class="box tw" style="margin-top:12px"><table>
      <tr><th>Item</th><th>Category</th><th>Price</th><th>Stock</th><th></th></tr>${rows}</table></div>`;
}

function reportView() {
  const today = new Date().toLocaleDateString('en-CA');
  const todays = db.orders.filter((o) => o.date === today);
  const revenue = todays.reduce((s, o) => s + o.total, 0);
  const sold = {};
  todays.forEach((o) => o.lines.forEach((l) => { sold[l.name] = (sold[l.name] || 0) + l.qty; }));
  const top = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const max = top.length ? top[0][1] : 1;
  const low = db.items.filter((i) => i.stock <= 5).sort((a, b) => a.stock - b.stock);
  const recent = db.orders.slice(-8).reverse();

  return `<div class="stats">
      <div class="box stat"><small>Orders today</small><b>${todays.length}</b></div>
      <div class="box stat"><small>Revenue today (${CURRENCY})</small><b>${money(revenue)}</b></div>
      <div class="box stat"><small>Average order</small><b>${todays.length ? money(revenue / todays.length) : '0.00'}</b></div>
    </div>
    <div class="g2 even">
      <div class="box"><h3>Top sellers today</h3>${top.map((t) => `<div class="bar"><span>${esc(t[0])}</span>
        <i style="width:${Math.max(6, t[1] / max * 100)}%"></i><b>${t[1]}</b></div>`).join('') || '<p class="mu">No sales yet.</p>'}</div>
      <div class="box"><h3>Low stock</h3>${low.map((i) => `<div class="tot"><span>${esc(i.name)}</span>
        <b class="low">${i.stock}</b></div>`).join('') || '<p class="mu">All items are well stocked.</p>'}</div>
    </div>
    <div class="box tw" style="margin-top:12px"><h3>Recent orders</h3><table>
      <tr><th>#</th><th>Table</th><th>Date</th><th>Cashier</th><th>Total</th></tr>
      ${recent.map((o) => `<tr><td>${o.id}</td><td>${o.table}</td><td>${o.date} ${o.time}</td>
        <td>${esc(o.cashier)}</td><td>${money(o.total)}</td></tr>`).join('') || '<tr><td colspan="5" class="mu">No orders yet.</td></tr>'}
    </table></div>`;
}

function receiptView() {
  const o = receipt;
  return `<div class="modal"><div class="box">
    <h3 style="text-align:center">☕ Receipt #${o.id}</h3>
    <p class="mu" style="text-align:center;margin-top:-6px">Table ${o.table} · ${o.date} ${o.time}</p>
    ${o.lines.map((l) => `<div class="tot"><span>${esc(l.name)} × ${l.qty}</span><span>${money(l.price * l.qty)}</span></div>`).join('')}
    <div class="tot" style="border-top:1px dashed var(--ln);margin-top:6px"><span>Subtotal</span><span>${money(o.subtotal)}</span></div>
    <div class="tot"><span>Tax</span><span>${money(o.tax)}</span></div>
    <div class="tot big"><span>Total</span><span>${money(o.total)} ${CURRENCY}</span></div>
    <button class="btn p" style="width:100%;margin-top:12px" onclick="receipt = null; render()">Done</button>
  </div></div>`;
}

function render() {
  injectVisualEffects();
  const app = $('#app');
  if (!user) { app.innerHTML = loginView(); return; }

  const isAdmin = user.role === 'admin';
  const tabs = [['order', '🧾 Orders']];
  if (isAdmin) tabs.push(['menu', '📋 Menu'], ['report', '📊 Reports']);
  const view = tab === 'menu' && isAdmin ? menuView() : tab === 'report' && isAdmin ? reportView() : orderView();

  app.innerHTML = `<header><h1>☕ Café El3ayek</h1>
      <div><small>${esc(user.name)} (${isAdmin ? 'Admin' : 'Cashier'})</small>
      <button class="btn" onclick="logout()">Sign out</button></div></header>
    <nav>${tabs.map((t) => `<button class="${tab === t[0] ? 'on' : ''}" onclick="setTab('${t[0]}')">${t[1]}</button>`).join('')}</nav>
    ${view}${receipt ? receiptView() : ''}${toastMsg ? `<div class="toast">${esc(toastMsg)}</div>` : ''}`;
}

render();