// ==================== State ====================
let PRODUCTS = [];
let CATEGORIES = [];
let cart = JSON.parse(localStorage.getItem('shamim_cart') || '[]');
let activeCategory = 'all';
let searchQuery = '';

// ==================== Helpers ====================
const $ = (sel) => document.querySelector(sel);
const faNum = (n) => n.toLocaleString('fa-IR');
const formatPrice = (n) => faNum(n) + ' تومان';

function showToast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 2200);
}

// ==================== Fetch Data ====================
async function loadData() {
  try {
    const res = await fetch('products.json');
    const data = await res.json();
    PRODUCTS = data.products;
    CATEGORIES = data.categories;
    renderCategories();
    renderFilters();
    renderProducts();
  } catch (err) {
    console.error('خطا در بارگذاری محصولات:', err);
    $('#productGrid').innerHTML =
      '<p class="empty">خطا در بارگذاری محصولات. مطمئن شو فایل products.json درست است.</p>';
  }
}

// ==================== Render Categories ====================
const emojis = { makeup: '💄', skincare: '🧴', haircare: '💇‍♀️', fragrance: '🌸' };
function renderCategories() {
  const grid = $('#categoryGrid');
  grid.innerHTML = CATEGORIES.map(c => `
    <div class="category-card" data-cat="${c.id}">
      <span class="emoji">${emojis[c.id] || '✨'}</span>
      <h3>${c.title}</h3>
    </div>
  `).join('');

  grid.querySelectorAll('.category-card').forEach(card => {
    card.addEventListener('click', () => {
      activeCategory = card.dataset.cat;
      updateFilterButtons();
      renderProducts();
      document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
    });
  });
}

// ==================== Render Filters ====================
function renderFilters() {
  const filters = $('#filters');
  const items = [{ id: 'all', title: 'همه' }, ...CATEGORIES];
  filters.innerHTML = items.map(c => `
    <button class="filter-btn ${c.id === 'all' ? 'active' : ''}" data-cat="${c.id}">
      ${c.title}
    </button>
  `).join('');

  filters.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.cat;
      updateFilterButtons();
      renderProducts();
    });
  });
}

function updateFilterButtons() {
  document.querySelectorAll('.filter-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.cat === activeCategory);
  });
}

// ==================== Render Products ====================
function renderProducts() {
  const grid = $('#productGrid');
  const empty = $('#emptyState');

  const filtered = PRODUCTS.filter(p => {
    const matchCat = activeCategory === 'all' || p.category === activeCategory;
    const matchSearch = !searchQuery ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  if (!filtered.length) {
    grid.innerHTML = '';
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  grid.innerHTML = filtered.map(p => {
    const badgeClass =
      p.badge === 'جدید' ? 'new' : p.badge === 'ویژه' ? 'special' : '';
    return `
      <div class="product-card">
        <div class="product-image">
          ${p.badge ? `<span class="badge ${badgeClass}">${p.badge}</span>` : ''}
          <img src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.onerror=null; this.src='https://via.placeholder.com/400x400?text=No+Image';" />
        </div>
        <div class="product-body">
          <h3 class="product-name">${p.name}</h3>
          <div class="product-rating">⭐ ${faNum(p.rating)}</div>
          <div class="product-price-row">
            <span class="price">${formatPrice(p.price)}</span>
            ${p.oldPrice ? `<span class="old-price">${faNum(p.oldPrice)}</span>` : ''}
          </div>
          <button class="add-btn" data-id="${p.id}" ${!p.stock ? 'disabled' : ''}>
            ${p.stock ? 'افزودن به سبد' : 'ناموجود'}
          </button>
        </div>
      </div>
    `;
  }).join('');

  grid.querySelectorAll('.add-btn').forEach(btn => {
    btn.addEventListener('click', () => addToCart(btn.dataset.id));
  });
}

// ==================== Cart ====================
function addToCart(id) {
  const product = PRODUCTS.find(p => p.id === id);
  if (!product) return;
  const existing = cart.find(i => i.id === id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id: product.id, name: product.name, price: product.price,
                image: product.image, qty: 1 });
  }
  saveCart();
  renderCart();
  showToast(`«${product.name}» به سبد اضافه شد ✓`);
}

function removeFromCart(id) {
  cart = cart.filter(i => i.id !== id);
  saveCart();
  renderCart();
}

function saveCart() {
  localStorage.setItem('shamim_cart', JSON.stringify(cart));
}

function renderCart() {
  const items = $('#cartItems');
  const totalEl = $('#cartTotal');
  const countEl = $('#cartCount');

  const totalQty = cart.reduce((s, i) => s + i.qty, 0);
  const totalPrice = cart.reduce((s, i) => s + i.price * i.qty, 0);

  countEl.textContent = faNum(totalQty);
  totalEl.textContent = faNum(totalPrice);

  if (!cart.length) {
    items.innerHTML = '<p class="cart-empty">سبد خرید خالی است 🛍</p>';
    return;
  }

  items.innerHTML = cart.map(i => `
    <div class="cart-item">
      <img src="${i.image}" alt="${i.name}" />
      <div class="cart-item-info">
        <h4>${i.name}</h4>
        <span class="price">${formatPrice(i.price * i.qty)}</span>
        <small style="color:var(--gray)"> × ${faNum(i.qty)}</small>
      </div>
      <button data-id="${i.id}">حذف</button>
    </div>
  `).join('');

  items.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => removeFromCart(btn.dataset.id));
  });
}

// ==================== UI Events ====================
function setupUI() {
  // search toggle
  $('#searchToggle').addEventListener('click', () => {
    $('#searchBar').classList.toggle('open');
    if ($('#searchBar').classList.contains('open')) $('#searchInput').focus();
  });
  $('#searchInput').addEventListener('input', (e) => {
    searchQuery = e.target.value.trim();
    renderProducts();
  });

  // cart drawer
  const drawer = $('#cartDrawer');
  const overlay = $('#cartOverlay');
  const openCart = () => { drawer.classList.add('open'); overlay.classList.add('open'); };
  const closeCart = () => { drawer.classList.remove('open'); overlay.classList.remove('open'); };
  $('#cartToggle').addEventListener('click', openCart);
  $('#cartClose').addEventListener('click', closeCart);
  overlay.addEventListener('click', closeCart);

  // smooth scroll
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', (e) => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });
}

// ==================== Init ====================
document.addEventListener('DOMContentLoaded', () => {
  setupUI();
  renderCart();
  loadData();
});