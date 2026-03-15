let isAdmin = false;
let allAdminProducts = [];
let editingId = null;

// ── Init ──────────────────────────────────────────────────────────────────
async function init() {
  const res = await fetch('/api/admin/check');
  const data = await res.json();
  isAdmin = data.isAdmin;
  if (isAdmin) {
    showPanel();
    loadDashboard();
  } else {
    document.getElementById('authWall').classList.add('show');
  }
  setupNavigation();
}

function showPanel() {
  document.getElementById('authWall').classList.remove('show');
}

function setupNavigation() {
  document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      if (!isAdmin) return;
      switchTab(tab);
    });
  });
}

function switchTab(tabName) {
  document.querySelectorAll('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.tab === tabName));
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  const el = document.getElementById('tab-' + tabName);
  if (el) el.classList.add('active');

  if (tabName === 'dashboard') loadDashboard();
  else if (tabName === 'products') loadAdminProducts();
  else if (tabName === 'subscribers') loadSubscribers();
  else if (tabName === 'settings') loadSettings();
  else if (tabName === 'add-product' && !editingId) resetForm();
}

// ── Auth ──────────────────────────────────────────────────────────────────
async function login() {
  const pwd = document.getElementById('loginPassword').value;
  const errEl = document.getElementById('loginError');
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: pwd })
  });
  const data = await res.json();
  if (data.success) {
    isAdmin = true;
    showPanel();
    loadDashboard();
  } else {
    errEl.textContent = data.message || 'Incorrect password';
  }
}

async function logout() {
  await fetch('/api/admin/logout', { method: 'POST' });
  location.reload();
}

// ── Dashboard ─────────────────────────────────────────────────────────────
async function loadDashboard() {
  const res = await fetch('/api/admin/stats');
  const data = await res.json();
  document.getElementById('statTotal').textContent = data.totalProducts;
  document.getElementById('statFeatured').textContent = data.featured;
  document.getElementById('statClicks').textContent = data.totalClicks.toLocaleString();
  document.getElementById('statSubs').textContent = data.totalSubscribers;

  // Recent products
  const prodRes = await fetch('/api/products');
  const prodData = await prodRes.json();
  allAdminProducts = prodData.products;
  const recent = prodData.products.slice(0, 5);
  document.getElementById('recentProducts').innerHTML = recent.map(p => `
    <div class="recent-item">
      <img src="${p.image}" onerror="this.src='https://via.placeholder.com/48x48/1a1a24/666?text=?'" alt="">
      <div class="recent-item-info">
        <strong>${p.name}</strong>
        <span>${p.category} · ${p.clicks || 0} clicks</span>
      </div>
      <span class="recent-item-price">${p.price}</span>
    </div>`).join('') || '<p class="no-data">No products yet.</p>';
}

// ── Products List ─────────────────────────────────────────────────────────
async function loadAdminProducts() {
  const res = await fetch('/api/products');
  const data = await res.json();
  allAdminProducts = data.products;
  renderAdminProducts(allAdminProducts);
}

function filterAdminProducts() {
  const q = document.getElementById('adminSearch').value.toLowerCase();
  const filtered = allAdminProducts.filter(p =>
    p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
  );
  renderAdminProducts(filtered);
}

function renderAdminProducts(products) {
  const el = document.getElementById('adminProductsList');
  if (!products.length) { el.innerHTML = '<p class="no-data">No products found.</p>'; return; }
  el.innerHTML = products.map(p => `
    <div class="admin-product-row">
      <img src="${p.image}" onerror="this.src='https://via.placeholder.com/56x56/1a1a24/666?text=?'" alt="">
      <div class="apr-info">
        <strong>${p.name}</strong>
        <span><span class="apr-cat">${p.category}</span>${p.featured ? ' · ⭐ Featured' : ''}</span>
      </div>
      <span class="apr-price">${p.price}</span>
      <span class="apr-clicks">👆 ${p.clicks || 0}</span>
      <div class="apr-actions">
        <button class="btn-edit" onclick="editProduct('${p.id}')">✏️ Edit</button>
        <button class="btn-delete" onclick="deleteProduct('${p.id}', '${p.name.replace(/'/g,'')}')">🗑 Delete</button>
      </div>
    </div>`).join('');
}

// ── Product Form ───────────────────────────────────────────────────────────
function resetForm() {
  editingId = null;
  document.getElementById('editingId').value = '';
  document.getElementById('formTitle').textContent = 'Add New Product';
  document.getElementById('saveBtn').textContent = 'Save Product';
  document.getElementById('cancelEditBtn').style.display = 'none';
  ['f_name','f_price','f_originalPrice','f_discount','f_description','f_affiliateLink','f_rating','f_reviews','f_imageUrl'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  document.getElementById('f_category').value = '';
  document.getElementById('f_badge').value = '';
  document.getElementById('f_featured').checked = false;
  document.getElementById('imagePreview').innerHTML = '';
  document.getElementById('formMsg').textContent = '';
}

function editProduct(id) {
  const p = allAdminProducts.find(x => x.id === id);
  if (!p) return;
  editingId = id;
  switchTab('add-product');
  document.getElementById('formTitle').textContent = 'Edit Product';
  document.getElementById('saveBtn').textContent = 'Update Product';
  document.getElementById('cancelEditBtn').style.display = 'inline-block';

  document.getElementById('f_name').value = p.name || '';
  document.getElementById('f_category').value = p.category || '';
  document.getElementById('f_badge').value = p.badge || '';
  document.getElementById('f_price').value = p.price || '';
  document.getElementById('f_originalPrice').value = p.originalPrice || '';
  document.getElementById('f_discount').value = p.discount || '';
  document.getElementById('f_rating').value = p.rating || '';
  document.getElementById('f_reviews').value = p.reviews || '';
  document.getElementById('f_affiliateLink').value = p.affiliateLink || '';
  document.getElementById('f_description').value = p.description || '';
  document.getElementById('f_imageUrl').value = p.image && !p.image.startsWith('/images/') ? p.image : '';
  document.getElementById('f_featured').checked = !!p.featured;

  if (p.image) {
    document.getElementById('imagePreview').innerHTML = `<img src="${p.image}" alt="Preview">`;
  }
}

function cancelEdit() {
  editingId = null;
  resetForm();
}

async function saveProduct() {
  const name = document.getElementById('f_name').value.trim();
  const category = document.getElementById('f_category').value;
  const price = document.getElementById('f_price').value.trim();
  const affiliateLink = document.getElementById('f_affiliateLink').value.trim();
  const description = document.getElementById('f_description').value.trim();
  const msg = document.getElementById('formMsg');

  if (!name || !category || !price || !affiliateLink || !description) {
    msg.textContent = '⚠️ Please fill all required fields.';
    msg.className = 'form-msg error';
    return;
  }

  const formData = new FormData();
  formData.append('name', name);
  formData.append('category', category);
  formData.append('price', price);
  formData.append('originalPrice', document.getElementById('f_originalPrice').value);
  formData.append('discount', document.getElementById('f_discount').value);
  formData.append('description', description);
  formData.append('affiliateLink', affiliateLink);
  formData.append('rating', document.getElementById('f_rating').value);
  formData.append('reviews', document.getElementById('f_reviews').value);
  formData.append('badge', document.getElementById('f_badge').value);
  formData.append('featured', document.getElementById('f_featured').checked);
  formData.append('imageUrl', document.getElementById('f_imageUrl').value);

  const fileInput = document.getElementById('f_imageFile');
  if (fileInput.files[0]) formData.append('image', fileInput.files[0]);

  const url = editingId ? `/api/admin/products/${editingId}` : '/api/admin/products';
  const method = editingId ? 'PUT' : 'POST';

  document.getElementById('saveBtn').disabled = true;
  document.getElementById('saveBtn').textContent = 'Saving…';

  try {
    const res = await fetch(url, { method, body: formData });
    const data = await res.json();
    if (data.success) {
      msg.textContent = editingId ? '✅ Product updated!' : '✅ Product added!';
      msg.className = 'form-msg';
      if (!editingId) resetForm();
      else { editingId = null; cancelEdit(); }
      loadDashboard();
    } else {
      msg.textContent = '❌ Failed to save.';
      msg.className = 'form-msg error';
    }
  } catch (e) {
    msg.textContent = '❌ Network error.';
    msg.className = 'form-msg error';
  }
  document.getElementById('saveBtn').disabled = false;
  document.getElementById('saveBtn').textContent = editingId ? 'Update Product' : 'Save Product';
}

async function deleteProduct(id, name) {
  if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
  const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
  const data = await res.json();
  if (data.success) loadAdminProducts();
}

// ── Subscribers ───────────────────────────────────────────────────────────
async function loadSubscribers() {
  const res = await fetch('/api/admin/stats');
  const data = await res.json();
  const el = document.getElementById('subscribersList');
  if (!data.subscribers || !data.subscribers.length) {
    el.innerHTML = '<p class="no-data">No subscribers yet. Share your site to get subscribers!</p>';
    return;
  }
  el.innerHTML = data.subscribers.map((email, i) => `
    <div class="subscriber-item">
      <span>📧 ${email}</span>
      <small>#${i + 1}</small>
    </div>`).join('');
}

function copyEmails() {
  const items = document.querySelectorAll('.subscriber-item span');
  const emails = Array.from(items).map(el => el.textContent.replace('📧 ', '').trim()).join('\n');
  if (!emails) { alert('No subscribers yet.'); return; }
  navigator.clipboard.writeText(emails).then(() => alert('✅ All emails copied!'));
}

// ── Settings ──────────────────────────────────────────────────────────────
async function loadSettings() {
  const res = await fetch('/api/products');
  const data = await res.json();
  const s = data.settings;
  if (!s) return;
  document.getElementById('s_siteName').value = s.siteName || '';
  document.getElementById('s_tagline').value = s.tagline || '';
  document.getElementById('s_heroTitle').value = s.heroTitle || '';
  document.getElementById('s_heroSubtitle').value = s.heroSubtitle || '';
}

async function saveSettings() {
  const body = {
    siteName: document.getElementById('s_siteName').value,
    tagline: document.getElementById('s_tagline').value,
    heroTitle: document.getElementById('s_heroTitle').value,
    heroSubtitle: document.getElementById('s_heroSubtitle').value,
  };
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  const msg = document.getElementById('settingsMsg');
  msg.textContent = data.success ? '✅ Settings saved!' : '❌ Failed to save.';
  msg.className = 'form-msg' + (data.success ? '' : ' error');
}

async function changePassword() {
  const currentPassword = document.getElementById('s_currentPwd').value;
  const newPassword = document.getElementById('s_newPwd').value;
  const msg = document.getElementById('pwdMsg');
  if (!newPassword || newPassword.length < 6) {
    msg.textContent = '⚠️ New password must be at least 6 characters.';
    msg.className = 'form-msg error'; return;
  }
  const res = await fetch('/api/admin/password', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPassword, newPassword })
  });
  const data = await res.json();
  msg.textContent = data.success ? '✅ Password changed!' : (data.message || '❌ Failed.');
  msg.className = 'form-msg' + (data.success ? '' : ' error');
  if (data.success) { document.getElementById('s_currentPwd').value = ''; document.getElementById('s_newPwd').value = ''; }
}

// ── Image Preview ─────────────────────────────────────────────────────────
function previewImage(input) {
  if (input.files && input.files[0]) {
    const reader = new FileReader();
    reader.onload = e => {
      document.getElementById('imagePreview').innerHTML = `<img src="${e.target.result}" alt="Preview">`;
      document.getElementById('f_imageUrl').value = '';
    };
    reader.readAsDataURL(input.files[0]);
  }
}

function previewUrl(input) {
  const url = input.value.trim();
  if (url) {
    document.getElementById('imagePreview').innerHTML = `<img src="${url}" alt="Preview" onerror="this.style.display='none'">`;
    document.getElementById('f_imageFile').value = '';
  } else {
    document.getElementById('imagePreview').innerHTML = '';
  }
}

init();
