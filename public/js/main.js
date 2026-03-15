let allProducts = [];
let activeCategory = 'All';
let searchQuery = '';
let sortBy = 'newest';

// ── Init ──────────────────────────────────────────────────────────────────
async function init() {
  await loadProducts();
  await loadCategories();
  setupEvents();
}

async function loadProducts() {
  try {
    const res = await fetch('/api/products');
    const data = await res.json();
    allProducts = data.products;

    // Update hero text from settings
    if (data.settings) {
      const s = data.settings;
      if (s.heroTitle) document.getElementById('heroTitle').textContent = s.heroTitle;
      if (s.heroSubtitle) document.getElementById('heroSubtitle').textContent = s.heroSubtitle;
      if (s.siteName) {
        document.querySelectorAll('.logo').forEach(el => {
          el.innerHTML = s.siteName.replace(/(.{4})(.*)/, '$1<span>$2</span>') ;
        });
      }
    }

    // Stats
    document.getElementById('statProducts').textContent = allProducts.length + '+';
    renderProducts();
  } catch (e) {
    console.error('Failed to load products', e);
  }
}

async function loadCategories() {
  try {
    const res = await fetch('/api/categories');
    const data = await res.json();
    const tabs = document.getElementById('categoryTabs');
    const footerCats = document.getElementById('footerCats');

    tabs.innerHTML = '';
    data.categories.forEach(cat => {
      const btn = document.createElement('button');
      btn.className = 'tab' + (cat === 'All' ? ' active' : '');
      btn.dataset.cat = cat;
      btn.textContent = cat === 'All' ? 'All Deals' : cat;
      btn.onclick = () => setCategory(cat);
      tabs.appendChild(btn);
    });

    if (footerCats) {
      footerCats.innerHTML = data.categories
        .filter(c => c !== 'All')
        .map(c => `<li><a href="#" onclick="setCategory('${c}');scrollToProducts();return false">${c}</a></li>`)
        .join('');
    }
  } catch (e) {}
}

function setupEvents() {
  document.getElementById('searchInput').addEventListener('input', e => {
    searchQuery = e.target.value.trim();
    renderProducts();
  });
  document.getElementById('searchBtn').addEventListener('click', () => {
    searchQuery = document.getElementById('searchInput').value.trim();
    renderProducts();
  });
  document.getElementById('sortSelect').addEventListener('change', e => {
    sortBy = e.target.value;
    renderProducts();
  });
  document.getElementById('searchInput').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      searchQuery = e.target.value.trim();
      renderProducts();
    }
  });
}

function setCategory(cat) {
  activeCategory = cat;
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.cat === cat));
  renderProducts();
}

function renderProducts() {
  let products = [...allProducts];

  // Filter
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    products = products.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  }
  if (activeCategory !== 'All') {
    products = products.filter(p => p.category === activeCategory);
  }

  // Sort
  if (sortBy === 'rating') products.sort((a, b) => b.rating - a.rating);
  else if (sortBy === 'discount') {
    products.sort((a, b) => {
      const da = parseInt(a.discount) || 0;
      const db = parseInt(b.discount) || 0;
      return db - da;
    });
  }
  // newest is default (array order)

  const grid = document.getElementById('productsGrid');
  const empty = document.getElementById('emptyState');
  const count = document.getElementById('resultsCount');

  if (products.length === 0) {
    grid.innerHTML = '';
    empty.style.display = 'block';
    count.textContent = '';
    return;
  }

  empty.style.display = 'none';
  count.textContent = `Showing ${products.length} deal${products.length !== 1 ? 's' : ''}`;
  grid.innerHTML = products.map((p, i) => renderCard(p, i)).join('');
}

function renderCard(p, i) {
  const stars = '★'.repeat(Math.round(p.rating)) + '☆'.repeat(5 - Math.round(p.rating));
  return `
  <div class="product-card" style="animation-delay:${i * 0.05}s" onclick="openModal('${p.id}')">
    <div class="card-image">
      <img src="${p.image}" alt="${p.name}" onerror="this.src='https://via.placeholder.com/400x300/1a1a24/666?text=No+Image'">
      ${p.badge ? `<span class="card-badge">${p.badge}</span>` : ''}
      ${p.discount ? `<span class="card-discount">${p.discount}</span>` : ''}
    </div>
    <div class="card-body">
      <div class="card-category">${p.category}</div>
      <div class="card-name">${p.name}</div>
      <div class="card-desc">${p.description}</div>
      ${p.rating ? `
      <div class="card-rating">
        <span class="stars">${stars}</span>
        <span class="rating-count">${p.rating} (${Number(p.reviews).toLocaleString()})</span>
      </div>` : ''}
      <div class="card-footer">
        <div class="price-wrap">
          <div class="price">${p.price}</div>
          ${p.originalPrice ? `<div class="original-price">${p.originalPrice}</div>` : ''}
        </div>
        <button class="buy-btn" onclick="event.stopPropagation(); trackClick('${p.id}', '${p.affiliateLink}')">
          Buy Now →
        </button>
      </div>
    </div>
  </div>`;
}

function openModal(id) {
  const p = allProducts.find(x => x.id === id);
  if (!p) return;
  const stars = '★'.repeat(Math.round(p.rating)) + '☆'.repeat(5 - Math.round(p.rating));
  document.getElementById('modalContent').innerHTML = `
    <img src="${p.image}" alt="${p.name}" onerror="this.src='https://via.placeholder.com/600x280/1a1a24/666?text=No+Image'">
    <div class="modal-body">
      <div class="modal-category">${p.category} ${p.badge ? `· ${p.badge}` : ''}</div>
      <div class="modal-title">${p.name}</div>
      <div class="modal-desc">${p.description}</div>
      ${p.rating ? `<div class="card-rating" style="margin-bottom:16px"><span class="stars">${stars}</span> <span class="rating-count">${p.rating} · ${Number(p.reviews).toLocaleString()} reviews</span></div>` : ''}
      <div class="modal-price-row">
        <span class="modal-price">${p.price}</span>
        ${p.originalPrice ? `<span class="modal-orig">${p.originalPrice}</span>` : ''}
        ${p.discount ? `<span class="modal-disc">${p.discount}</span>` : ''}
      </div>
      <button class="buy-btn modal-buy" onclick="trackClick('${p.id}', '${p.affiliateLink}')">
        🛒 Get This Deal →
      </button>
    </div>`;
  document.getElementById('productModal').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal(e) {
  if (!e || e.target === document.getElementById('productModal') || e.target.classList.contains('modal-close')) {
    document.getElementById('productModal').classList.remove('open');
    document.body.style.overflow = '';
  }
}

async function trackClick(id, link) {
  try {
    await fetch(`/api/click/${id}`, { method: 'POST' });
  } catch (e) {}
  window.open(link, '_blank', 'noopener');
}

async function subscribe() {
  const email = document.getElementById('emailInput').value.trim();
  const msg = document.getElementById('subscribeMsg');
  const btn = document.getElementById('subscribeBtn');
  if (!email) { msg.textContent = 'Please enter your email.'; msg.style.color = '#ef4444'; return; }
  btn.disabled = true; btn.textContent = 'Subscribing…';
  try {
    const res = await fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    msg.textContent = data.message || (data.success ? '✅ Subscribed!' : 'Something went wrong');
    msg.style.color = data.success ? '#22c55e' : '#ef4444';
    if (data.success) document.getElementById('emailInput').value = '';
  } catch (e) {
    msg.textContent = 'Network error. Try again.';
    msg.style.color = '#ef4444';
  }
  btn.disabled = false; btn.textContent = 'Subscribe Free';
}

function scrollToProducts() {
  document.getElementById('products').scrollIntoView({ behavior: 'smooth' });
}

function resetFilters() {
  searchQuery = '';
  activeCategory = 'All';
  document.getElementById('searchInput').value = '';
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.cat === 'All'));
  renderProducts();
}

// Key listener for modal close
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(e); });

init();
