/* app.js — Your Store (front-end only)
   Features: SPA hash routing, seeded products, search, filters, sort, pagination,
   multi-language (EN/UR), mock register/login (localStorage), admin CRUD (localStorage),
   cart (session-like via localStorage), orders saved to localStorage,
   Easypaisa on Delivery (demo: generates easypaisa_ref per order)
*/

// ---------- Constants / helpers ----------
const LS_PRODUCTS = 'yourstore_products';
const LS_USERS = 'yourstore_users';
const LS_SESSION = 'yourstore_session'; // stores {userId}
const LS_CART = 'yourstore_cart'; // map id -> {id, qty}
const LS_ORDERS = 'yourstore_orders';
const LS_LANG = 'yourstore_lang';

const app = document.getElementById('app');
let currentLang = localStorage.getItem(LS_LANG) || 'en';

function t_en(key){
  const map = {
    products:"Products", cart:"Cart", login:"Login", admin:"Admin", welcome:"Welcome to Your Store", shopnow:"Shop Now",
    featured:"Featured", search_placeholder: 'Search products, brands and more', view:'View', add_to_cart:'Add to cart',
    details:'Details', proceed:'Proceed to Checkout', total:'Total', place_order:'Place Order', empty_cart:'Your cart is empty. Shop now.',
    easypaisa:'Easypaisa on Delivery', cod:'Cash on Delivery'
  };
  return map[key] || key;
}
function t_ur(key){
  const map = {
    products:"مصنوعات", cart:"کارٹ", login:"لاگ ان", admin:"ایڈمن", welcome:"آپ کی اسٹور میں خوش آمدید", shopnow:"اب خریداری کریں",
    featured:"نمایاں", search_placeholder: 'مصنوعات، برانڈز تلاش کریں', view:'دیکھیں', add_to_cart:'کارٹ میں شامل کریں',
    details:'تفصیل', proceed:'چیک آؤٹ کریں', total:'کل', place_order:'آرڈر کریں', empty_cart:'آپ کا کارٹ خالی ہے۔ خریداری کریں۔',
    easypaisa:'ایزی پیسہ (ڈلیوری پر)', cod:'نقد / کیش آن ڈیلیوری'
  };
  return map[key] || key;
}
function t(key){ return currentLang === 'ur' ? t_ur(key) : t_en(key); }

function fmt(n){ return Number(n).toLocaleString(); }
function esc(s){ return s ? String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') : ''; }
function uid(){ return 'id' + Date.now() + Math.floor(Math.random()*999); }

// ---------- seeded data (only used if localStorage empty) ----------
const seedProducts = [
  {id:1, title_en:'Wireless Headphones', title_ur:'وائرلیس ہیڈ فون', desc_en:'Comfortable wireless headphones', desc_ur:'آرام دہ وائرلیس ہیڈ فون', category:'Electronics', price:3999, img:'https://via.placeholder.com/400x300?text=Headphones', stock:10},
  {id:2, title_en:'Smartphone X12', title_ur:'اسمارٹ فون X12', desc_en:'6.5" display, 64MP camera', desc_ur:'6.5\" ڈسپلے، 64MP کیمرہ', category:'Mobiles', price:24999, img:'https://via.placeholder.com/400x300?text=Smartphone', stock:8},
  {id:3, title_en:'Gaming Mouse', title_ur:'گیمنگ ماؤس', desc_en:'RGB gaming mouse', desc_ur:'RGB گیمنگ ماؤس', category:'Electronics', price:1499, img:'https://via.placeholder.com/400x300?text=Mouse', stock:25},
  {id:4, title_en:"Men's Sneakers", title_ur:'مردانہ جوتے', desc_en:'Comfortable sneakers', desc_ur:'آرام دہ جوتے', category:'Fashion', price:2999, img:'https://via.placeholder.com/400x300?text=Sneakers', stock:15},
  {id:5, title_en:'Mechanical Keyboard', title_ur:'میکانیکل کی بورڈ', desc_en:'Tactile mechanical switches', desc_ur:'میکانیکل سوئچز', category:'Electronics', price:5999, img:'https://via.placeholder.com/400x300?text=Keyboard', stock:12}
];
const defaultAdmin = { id: 'u_admin', name:'Admin', email:'admin@yourstore.test', password:'password123', isAdmin:true };

// ---------- storage helpers ----------
function loadProducts(){
  const raw = localStorage.getItem(LS_PRODUCTS);
  if(raw) return JSON.parse(raw);
  localStorage.setItem(LS_PRODUCTS, JSON.stringify(seedProducts));
  return seedProducts.slice();
}
function saveProducts(list){ localStorage.setItem(LS_PRODUCTS, JSON.stringify(list)); }
function loadUsers(){
  const raw = localStorage.getItem(LS_USERS);
  if(raw) return JSON.parse(raw);
  localStorage.setItem(LS_USERS, JSON.stringify([defaultAdmin]));
  return [defaultAdmin];
}
function saveUsers(u){ localStorage.setItem(LS_USERS, JSON.stringify(u)); }
function loadSession(){ const raw = localStorage.getItem(LS_SESSION); return raw ? JSON.parse(raw) : null; }
function saveSession(s){ localStorage.setItem(LS_SESSION, JSON.stringify(s)); }
function clearSession(){ localStorage.removeItem(LS_SESSION); }
function loadCart(){ const raw = localStorage.getItem(LS_CART); return raw ? JSON.parse(raw) : {}; }
function saveCart(c){ localStorage.setItem(LS_CART, JSON.stringify(c)); updateCartCount(); }
function loadOrders(){ const raw = localStorage.getItem(LS_ORDERS); return raw ? JSON.parse(raw) : []; }
function saveOrders(o){ localStorage.setItem(LS_ORDERS, JSON.stringify(o)); }
function setLang(code){ currentLang = code; localStorage.setItem(LS_LANG, code); applyLangUI(); renderCurrent(); }

// ---------- in-memory vars ----------
let products = loadProducts();
let users = loadUsers();
let session = loadSession(); // {userId}
let cart = loadCart();
let orders = loadOrders();

// ---------- UI helpers ----------
const cartCountEl = () => document.getElementById('cartCount');
function updateCartCount(){ const count = Object.values(cart).reduce((s,i)=>s+i.qty,0); const el = cartCountEl(); if(!el) return; if(count>0){ el.style.display='inline-block'; el.textContent=count; } else el.style.display='none'; }
updateCartCount();

function applyLangUI(){
  document.querySelectorAll('[data-lang]').forEach(el => {
    const key = el.getAttribute('data-lang');
    el.textContent = t(key);
  });
  const search = document.getElementById('globalSearch'); if(search) search.placeholder = t('search_placeholder');
}
function getCurrentUser(){ if(!session) return null; return users.find(u=>u.id === session.userId) || null; }
function refreshAuthUI(){
  const user = getCurrentUser();
  const loginLink = document.getElementById('loginLink');
  const adminLink = document.getElementById('adminLink');
  const ordersLink = document.getElementById('myOrdersLink');
  if(user){
    loginLink.style.display='none';
    ordersLink.style.display='inline-block';
    if(user.isAdmin) adminLink.style.display='inline-block'; else adminLink.style.display='none';
  } else {
    loginLink.style.display='inline-block';
    adminLink.style.display='none';
    ordersLink.style.display='none';
  }
}

// ---------- Router ----------
function router(){
  const hash = location.hash || '#/';
  const route = hash.split('?')[0];
  if(route === '#/') return renderHome();
  if(route === '#/products') return renderProducts();
  if(route === '#/product') return renderProductDetail();
  if(route === '#/cart') return renderCart();
  if(route === '#/checkout') return renderCheckout();
  if(route === '#/login') return renderLogin();
  if(route === '#/register') return renderRegister();
  if(route === '#/admin') return renderAdmin();
  if(route === '#/orders') return renderOrders();
  renderNotFound();
}
window.addEventListener('hashchange', ()=>{ router(); applyLangUI(); refreshAuthUI(); updateCartCount(); });
window.addEventListener('load', ()=>{
  document.getElementById('searchBtn').addEventListener('click', ()=> {
    const q = document.getElementById('globalSearch').value.trim();
    location.hash = '#/products?q=' + encodeURIComponent(q);
  });
  document.getElementById('langToggle').addEventListener('click', ()=> { setLang(currentLang==='en'?'ur':'en'); });
  applyLangUI();
  refreshAuthUI();
  router();
});

// ---------- Renderers ----------

function renderHome(){
  app.innerHTML = `
    <section class="grid">
      <div class="card banner">
        <div class="hero">
          <h2>${t('welcome')}</h2>
          <p class="muted">A demo Daraz-style front-end — client-side only. Use Admin to add products, and Checkout to place orders.</p>
          <div style="margin-top:12px"><a class="btn" href="#/products">${t('shopnow')}</a></div>
        </div>
        <div class="side">
          <div class="card small">${t('featured')}</div>
          <div class="card small">Seller offers</div>
        </div>
      </div>

      <div class="card">
        <h3>${t('featured')}</h3>
        <div class="products-grid" id="featuredGrid"></div>
      </div>
    </section>
  `;
  const grid = document.getElementById('featuredGrid');
  products.slice(0,6).forEach(p=>{
    const title = currentLang==='en'?p.title_en:p.title_ur;
    const el = document.createElement('div'); el.className='product card';
    el.innerHTML = `<img src="${p.img}" alt="${esc(title)}"><h4>${esc(title)}</h4><div class="price">Rs ${fmt(p.price)}</div><div style="margin-top:8px"><a class="btn small" href="#/product?id=${p.id}">${t('view')}</a></div>`;
    grid.appendChild(el);
  });
}

function renderProducts(){
  const params = new URLSearchParams(location.hash.split('?')[1]||'');
  const q = (params.get('q')||'').toLowerCase();
  const cat = params.get('cat')||'';
  const sort = params.get('sort')||'';
  const page = parseInt(params.get('page')||'1',10);
  const perPage = 8;

  let filtered = products.filter(p => {
    const title = (currentLang==='en'? (p.title_en||'') : (p.title_ur||'')).toLowerCase();
    return title.includes(q) || (p.category||'').toLowerCase().includes(q);
  });
  if(cat) filtered = filtered.filter(p=>p.category === cat);
  if(sort==='price_asc') filtered.sort((a,b)=>a.price-b.price);
  if(sort==='price_desc') filtered.sort((a,b)=>b.price-a.price);

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total/perPage));
  const pageItems = filtered.slice((page-1)*perPage, page*perPage);
  const categories = Array.from(new Set(products.map(p=>p.category)));

  app.innerHTML = `
    <div class="two-col grid">
      <aside class="filters card">
        <h4>Filters</h4>
        <div style="margin-top:8px">
          <label class="small">${t('search_placeholder')}</label>
          <input id="filterSearch" value="${esc(q)}" placeholder="${esc(t('search_placeholder'))}" />
        </div>
        <div style="margin-top:8px">
          <label class="small">Category</label>
          <select id="filterCat"><option value="">All</option>${categories.map(c=>`<option ${c===cat?'selected':''} value="${esc(c)}">${esc(c)}</option>`).join('')}</select>
        </div>
        <div style="margin-top:8px">
          <label class="small">Sort by</label>
          <select id="filterSort"><option value="">Choose</option><option ${sort==='price_asc'?'selected':''} value="price_asc">Price: Low → High</option><option ${sort==='price_desc'?'selected':''} value="price_desc">Price: High → Low</option></select>
        </div>
        <div style="margin-top:12px"><button id="applyFilters" class="btn">Apply</button></div>
      </aside>

      <section>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <h3>${t('products')} <span class="muted">(${total} items)</span></h3>
          <div><a href="#/cart" class="btn secondary">${t('cart')}</a></div>
        </div>

        <div class="products-grid">
          ${pageItems.map(p=>{
            const title = currentLang==='en'?p.title_en:p.title_ur;
            return `<div class="product card">
              <a href="#/product?id=${p.id}"><img src="${p.img}" alt="${esc(title)}"></a>
              <h4>${esc(title)}</h4>
              <div class="muted small">${esc(p.category)} • ${p.stock} left</div>
              <div class="price">Rs ${fmt(p.price)}</div>
              <div style="margin-top:8px"><button data-id="${p.id}" class="btn add-to-cart">${t('add_to_cart')}</button> <a class="small" href="#/product?id=${p.id}">${t('details')}</a></div>
            </div>`;
          }).join('')}
        </div>

        <div style="margin-top:12px;display:flex;gap:8px;align-items:center">
          ${renderPagination(page, totalPages, q, cat, sort)}
        </div>
      </section>
    </div>
  `;

  document.getElementById('applyFilters').addEventListener('click', ()=>{
    const s = document.getElementById('filterSearch').value.trim();
    const c = document.getElementById('filterCat').value;
    const so = document.getElementById('filterSort').value;
    const parts = [];
    if(s) parts.push('q='+encodeURIComponent(s));
    if(c) parts.push('cat='+encodeURIComponent(c));
    if(so) parts.push('sort='+encodeURIComponent(so));
    location.hash = '#/products?' + parts.join('&');
  });

  document.querySelectorAll('.add-to-cart').forEach(b => b.addEventListener('click', ()=> addToCart(parseInt(b.dataset.id,10))));
}

function renderProductDetail(){
  const params = new URLSearchParams(location.hash.split('?')[1]||'');
  const id = parseInt(params.get('id')||'0',10);
  const p = products.find(x=>x.id===id);
  if(!p){ app.innerHTML = '<div class="card"><h3>Product not found</h3></div>'; return; }
  const title = currentLang==='en'?p.title_en:p.title_ur;
  const desc = currentLang==='en'?p.desc_en:p.desc_ur;
  app.innerHTML = `
    <div class="card" style="display:grid;grid-template-columns:320px 1fr;gap:16px">
      <div><img src="${p.img}" alt="${esc(title)}" style="width:100%;height:320px;object-fit:contain"></div>
      <div>
        <h2>${esc(title)}</h2>
        <div class="muted small">${esc(p.category)} • ${p.stock} in stock</div>
        <div class="price" style="margin-top:8px">Rs ${fmt(p.price)}</div>
        <p style="margin-top:12px">${esc(desc)}</p>
        <div style="margin-top:12px;display:flex;gap:8px">
          <button id="addToCartBtn" class="btn">${t('add_to_cart')}</button>
          <a href="#/checkout" class="btn secondary">${t('place_order')}</a>
        </div>
      </div>
    </div>
  `;
  document.getElementById('addToCartBtn').addEventListener('click', ()=> addToCart(p.id));
}

function renderCart(){
  const items = Object.values(cart).map(ci => ({ ...products.find(p=>p.id===ci.id), qty:ci.qty }));
  app.innerHTML = `
    <div class="card">
      <h3>${t('cart')}</h3>
      ${items.length === 0 ? `<p class="muted">${t('empty_cart')} <a href="#/products">${t('shopnow')}</a></p>` : ''}
      ${items.length > 0 ? `
        <table>
          <thead><tr><th>Product</th><th>Price</th><th>Qty</th><th>Subtotal</th><th></th></tr></thead>
          <tbody>
            ${items.map(it=>{
              const title = currentLang==='en'?it.title_en:it.title_ur;
              return `<tr data-id="${it.id}"><td style="display:flex;gap:8px;align-items:center"><img src="${it.img}" style="width:64px;height:44px;object-fit:contain"> <div><strong>${esc(title)}</strong><div class="muted small">${esc(it.category)}</div></div></td><td>Rs ${fmt(it.price)}</td><td><input class="qty" type="number" min="1" value="${it.qty}" style="width:70px"></td><td>Rs ${fmt(it.price*it.qty)}</td><td><button class="btn secondary remove">Remove</button></td></tr>`;
            }).join('')}
          </tbody>
        </table>
        <div style="display:flex;justify-content:end;gap:12px;margin-top:12px"><div class="muted">${t('total')}:</div><div class="price">Rs ${fmt(items.reduce((s,i)=>s+i.price*i.qty,0))}</div></div>
        <div style="margin-top:12px;display:flex;gap:8px;justify-content:flex-end"><a class="btn" href="#/checkout">${t('proceed')}</a></div>
      ` : '' }
    </div>
  `;

  document.querySelectorAll('.remove').forEach(b => b.addEventListener('click', ()=> {
    const id = parseInt(b.closest('tr').dataset.id,10);
    delete cart[id];
    saveCart(cart);
    renderCart();
  }));
  document.querySelectorAll('.qty').forEach(input => input.addEventListener('change', ()=>{
    const id = parseInt(input.closest('tr').dataset.id,10);
    const v = Math.max(1, parseInt(input.value,10) || 1);
    cart[id].qty = v; saveCart(cart); renderCart();
  }));
}

function renderCheckout(){
  const user = getCurrentUser();
  if(!user){ location.hash = '#/login'; return; }
  const items = Object.values(cart).map(ci=>({ ...products.find(p=>p.id===ci.id), qty:ci.qty }));
  if(items.length === 0){ app.innerHTML = '<div class="card"><h3>Checkout</h3><p class="muted">Your cart is empty. <a href="#/products">Shop now</a></p></div>'; return; }
  const total = items.reduce((s,i)=>s+i.price*i.qty,0);
  app.innerHTML = `
    <div class="card">
      <h3>Checkout</h3>
      <form id="checkoutForm">
        <div style="display:grid;gap:8px">
          <label>Full name</label><input name="name" value="${esc(user.name || '')}" required>
          <label>Address</label><textarea name="address" required></textarea>
          <label>Phone</label><input name="phone" required>
          <label>Payment method</label>
          <select name="payment_method">
            <option value="cod">${t('cod')}</option>
            <option value="easypaisa_on_delivery">${t('easypaisa')}</option>
          </select>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:8px">
            <button type="submit" class="btn">${t('place_order')}</button>
            <a href="#/cart" class="btn secondary">Back to cart</a>
          </div>
        </div>
      </form>
    </div>
  `;
  document.getElementById('checkoutForm').addEventListener('submit', e=>{
    e.preventDefault();
    const fd = new FormData(e.target);
    const pm = fd.get('payment_method');
    // build order
    const itemsForOrder = items.map(it=>({ id: it.id, title_en: it.title_en || it.title_en, title_ur: it.title_ur || it.title_ur, price: it.price, qty: it.qty }));
    const totalAmount = total;
    const order = {
      id: uid(),
      userId: user.id,
      items: itemsForOrder,
      total: totalAmount,
      payment_method: pm,
      easypaisa_ref: pm === 'easypaisa_on_delivery' ? 'EASY-' + uid().slice(3,11).toUpperCase() : null,
      status: 'pending',
      name: fd.get('name'),
      address: fd.get('address'),
      phone: fd.get('phone'),
      created_at: new Date().toISOString()
    };
    orders.unshift(order); saveOrders(orders);
    cart = {}; saveCart(cart);
    alert('Order placed! Reference: ' + (order.easypaisa_ref || 'N/A') + ' (demo)');
    location.hash = '#/orders';
  });
}

function renderLogin(){
  app.innerHTML = `
    <div class="card center">
      <h3>${t('login')}</h3>
      <form id="loginForm">
        <label>Email</label><input name="email" type="email" required>
        <label>Password</label><input name="password" type="password" required>
        <div style="margin-top:8px;display:flex;gap:8px">
          <button class="btn">Login</button>
          <a href="#/register" class="btn secondary">Register</a>
        </div>
      </form>
    </div>
  `;
  document.getElementById('loginForm').addEventListener('submit', e=>{
    e.preventDefault();
    const fd = new FormData(e.target);
    const email = fd.get('email'); const pass = fd.get('password');
    const user = users.find(u=>u.email === email && u.password === pass);
    if(user){
      session = { userId: user.id }; saveSession(session);
      refreshAuthUI(); alert('Logged in (demo)'); location.hash = '#/';
    } else { alert('Invalid credentials (demo)'); }
  });
}

function renderRegister(){
  app.innerHTML = `
    <div class="card center">
      <h3>Register</h3>
      <form id="regForm">
        <label>Name</label><input name="name" required>
        <label>Email</label><input name="email" type="email" required>
        <label>Password</label><input name="password" type="password" required>
        <div style="margin-top:8px;display:flex;gap:8px">
          <button class="btn">Register</button>
          <a href="#/login" class="btn secondary">Login</a>
        </div>
      </form>
    </div>
  `;
  document.getElementById('regForm').addEventListener('submit', e=>{
    e.preventDefault();
    const fd = new FormData(e.target);
    const name = fd.get('name'), email = fd.get('email'), pass = fd.get('password');
    if(users.find(u=>u.email===email)){ alert('Email already exists'); return; }
    const newUser = { id: uid(), name, email, password: pass, isAdmin:false };
    users.push(newUser); saveUsers(users);
    session = { userId: newUser.id }; saveSession(session); refreshAuthUI();
    alert('Registered & logged in (demo)'); location.hash = '#/';
  });
}

function renderOrders(){
  const user = getCurrentUser();
  if(!user){ location.hash = '#/login'; return; }
  const userOrders = orders.filter(o => o.userId === user.id);
  app.innerHTML = `
    <div class="card">
      <h3>Your Orders</h3>
      ${userOrders.length===0?'<p class="muted">No orders yet.</p>':'<div>' + userOrders.map(o=>`<div style="border-bottom:1px solid #eee;padding:8px 0"><strong>Order ${esc(o.id)}</strong> — ${esc(o.created_at)} — <em>${esc(o.payment_method)}</em><div>Total: Rs ${fmt(o.total)}</div><div>Ref: ${esc(o.easypaisa_ref || 'N/A')}</div></div>`).join('') + '</div>'}
    </div>
  `;
}

function renderAdmin(){
  const user = getCurrentUser();
  if(!user || !user.isAdmin){ alert('Admin only (demo)'); location.hash = '#/login'; return; }
  app.innerHTML = `
    <div class="card">
      <h3>Admin — Manage Products</h3>
      <form id="productForm">
        <input name="id" type="hidden">
        <label>Title (EN)</label><input name="title_en" required>
        <label>Title (UR)</label><input name="title_ur" required>
        <label>Category</label><input name="category" required>
        <label>Price</label><input name="price" type="number" required>
        <label>Stock</label><input name="stock" type="number" required>
        <label>Image URL</label><input name="img" placeholder="https://...">
        <label>Description (EN)</label><textarea name="desc_en"></textarea>
        <label>Description (UR)</label><textarea name="desc_ur"></textarea>
        <div style="margin-top:8px;display:flex;gap:8px"><button class="btn">Save Product</button><a class="btn secondary" href="#/products">Back to products</a></div>
      </form>

      <div style="margin-top:12px">
        <h4>Existing Products</h4>
        <table>
          <thead><tr><th>Title</th><th>Category</th><th>Price</th><th>Stock</th><th></th></tr></thead>
          <tbody id="adminProductsList"></tbody>
        </table>
      </div>
    </div>
  `;
  function refresh(){
    const tbody = document.getElementById('adminProductsList');
    tbody.innerHTML = products.map(p => `<tr data-id="${p.id}"><td>${esc(currentLang==='en'?p.title_en:p.title_ur)}</td><td>${esc(p.category)}</td><td>Rs ${fmt(p.price)}</td><td>${p.stock}</td><td><button class="btn secondary edit">Edit</button> <button class="btn secondary del">Delete</button></td></tr>`).join('');
    tbody.querySelectorAll('.del').forEach(b=>b.addEventListener('click', ()=> {
      const id = parseInt(b.closest('tr').dataset.id,10);
      products = products.filter(x=>x.id!==id); saveProducts(products); refresh();
    }));
    tbody.querySelectorAll('.edit').forEach(b=>b.addEventListener('click', ()=> {
      const id = parseInt(b.closest('tr').dataset.id,10);
      const p = products.find(x=>x.id===id);
      const form = document.getElementById('productForm');
      form.id.value = p.id;
      form.title_en.value = p.title_en || p.title;
      form.title_ur.value = p.title_ur || p.title;
      form.category.value = p.category;
      form.price.value = p.price;
      form.stock.value = p.stock;
      form.img.value = p.img;
      form.desc_en.value = p.desc_en || '';
      form.desc_ur.value = p.desc_ur || '';
      window.scrollTo({top:0,behavior:'smooth'});
    }));
  }
  document.getElementById('productForm').addEventListener('submit', e=>{
    e.preventDefault();
    const fd = new FormData(e.target);
    const id = fd.get('id');
    const obj = {
      id: id ? parseInt(id,10) : (products.length ? Math.max(...products.map(p=>p.id))+1 : 1),
      title_en: fd.get('title_en'),
      title_ur: fd.get('title_ur'),
      category: fd.get('category'),
      price: Number(fd.get('price')||0),
      stock: Number(fd.get('stock')||0),
      img: fd.get('img') || 'https://via.placeholder.com/400x300?text=Product',
      desc_en: fd.get('desc_en')||'',
      desc_ur: fd.get('desc_ur')||''
    };
    // if exists update else create
    const exists = products.find(p=>p.id===obj.id);
    if(exists){
      products = products.map(p=>p.id===obj.id?obj:p);
    } else { products.unshift(obj); }
    saveProducts(products);
    e.target.reset();
    refresh();
  });
  refresh();
}

function renderNotFound(){ app.innerHTML = '<div class="card"><h3>Page not found</h3></div>'; }

function renderPagination(page, totalPages, q, cat, sort){
  let out = '';
  if(page>1) out += `<a class="btn secondary" href="#/products?page=${page-1}${q?('&q='+encodeURIComponent(q)):''}${cat?('&cat='+encodeURIComponent(cat)):''}${sort?('&sort='+encodeURIComponent(sort)):''}">Prev</a>`;
  out += ` <div class="muted small">Page ${page} of ${totalPages}</div>`;
  if(page<totalPages) out += `<a class="btn" href="#/products?page=${page+1}${q?('&q='+encodeURIComponent(q)):''}${cat?('&cat='+encodeURIComponent(cat)):''}${sort?('&sort='+encodeURIComponent(sort)):''}">Next</a>`;
  return out;
}

// ---------- Actions ----------
function addToCart(id){
  const p = products.find(x=>x.id===id);
  if(!p) return alert('Product not found');
  if(!cart[id]) cart[id] = { id:id, qty:0 };
  cart[id].qty += 1;
  saveCart(cart);
  alert('Added to cart');
}

function saveCart(c){ cart = c; saveCartLS(c); updateCartCount(); }
function saveCartLS(c){ localStorage.setItem(LS_CART, JSON.stringify(c)); }
function saveOrders(o){ orders = o; localStorage.setItem(LS_ORDERS, JSON.stringify(o)); }
function saveProducts(p){ products = p; localStorage.setItem(LS_PRODUCTS, JSON.stringify(p)); }

// small wrappers to keep naming consistent
function saveSession(sess){ session = sess; if(sess) localStorage.setItem(LS_SESSION, JSON.stringify(sess)); else localStorage.removeItem(LS_SESSION); refreshAuthUI(); }
function loadInitial(){ products = loadProducts(); users = loadUsers(); session = loadSession(); cart = loadCart(); orders = loadOrders(); updateCartCount(); applyLangUI(); refreshAuthUI(); }

// helpers that read/write LS directly for used functions
function loadProducts(){ const raw = localStorage.getItem(LS_PRODUCTS); return raw ? JSON.parse(raw) : seedProducts.slice(); }
function loadUsers(){ const raw = localStorage.getItem(LS_USERS); return raw ? JSON.parse(raw) : [defaultAdmin]; }
function loadSession(){ const raw = localStorage.getItem(LS_SESSION); return raw ? JSON.parse(raw) : null; }
function loadCart(){ const raw = localStorage.getItem(LS_CART); return raw ? JSON.parse(raw) : {}; }
function loadOrders(){ const raw = localStorage.getItem(LS_ORDERS); return raw ? JSON.parse(raw) : []; }

// initialize (ensure default storage exists)
(function init(){
  if(!localStorage.getItem(LS_PRODUCTS)) localStorage.setItem(LS_PRODUCTS, JSON.stringify(seedProducts));
  if(!localStorage.getItem(LS_USERS)) localStorage.setItem(LS_USERS, JSON.stringify([defaultAdmin]));
  if(!localStorage.getItem(LS_ORDERS)) localStorage.setItem(LS_ORDERS, JSON.stringify([]));
  if(!localStorage.getItem(LS_CART)) localStorage.setItem(LS_CART, JSON.stringify({}));
  if(!localStorage.getItem(LS_LANG)) localStorage.setItem(LS_LANG, currentLang);
  // load all
  products = loadProducts(); users = loadUsers(); session = loadSession(); cart = loadCart(); orders = loadOrders();
  applyLangUI(); refreshAuthUI(); updateCartCount();
  // show admin console hint (admin credentials)
  console.log('Demo admin: email=admin@yourstore.test password=password123');
})();
