const express = require('express');
const path = require('path');
const fs = require('fs');

// Optional packages - work without npm install
let multer = null;
try { multer = require('multer'); } catch(e) {}
let expressSession = null;
try { expressSession = require('express-session'); } catch(e) {}

const app = express();
const PORT = process.env.PORT || 3000;
const DB_PATH = path.join(__dirname, 'data', 'db.json');

// ─── Helpers ────────────────────────────────────────────────────────────────
function readDB() {
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}
function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}
function generateId() {
  return Date.now().toString();
}

// ─── Multer (optional image upload) ─────────────────────────────────────────
let upload;
if (multer) {
  const imgDir = path.join(__dirname, 'public', 'images');
  if (!fs.existsSync(imgDir)) fs.mkdirSync(imgDir, { recursive: true });
  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, imgDir),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
  });
  upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });
} else {
  // Stub: no file upload, but everything else works
  upload = { single: () => (req, res, next) => next() };
}

// ─── Session (built-in fallback if express-session not installed) ────────────
const _sessions = {};
function builtinSession(req, res, next) {
  const cookies = req.headers.cookie || '';
  let sid = (cookies.match(/dealzone_sid=([^;]+)/) || [])[1];
  if (!sid || !_sessions[sid]) {
    sid = Math.random().toString(36).slice(2) + Date.now().toString(36);
    _sessions[sid] = {};
    res.setHeader('Set-Cookie', `dealzone_sid=${sid}; Path=/; HttpOnly; Max-Age=86400`);
  }
  req.session = _sessions[sid];
  req.session.destroy = (cb) => { delete _sessions[sid]; if (cb) cb(); };
  next();
}

// ─── Middleware ──────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

if (expressSession) {
  app.use(expressSession({
    secret: 'affiliate_secret_key_2024',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }
  }));
} else {
  app.use(builtinSession);
}

// ─── Auth Middleware ─────────────────────────────────────────────────────────
function requireAuth(req, res, next) {
  if (req.session && req.session.isAdmin) return next();
  res.status(401).json({ success: false, message: 'Not authenticated' });
}

// =============================================================================
//  PUBLIC API
// =============================================================================

app.get('/api/products', (req, res) => {
  const db = readDB();
  let products = db.products;
  const { search, category, featured } = req.query;
  if (search) {
    const q = search.toLowerCase();
    products = products.filter(p =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  }
  if (category && category !== 'All') products = products.filter(p => p.category === category);
  if (featured === 'true') products = products.filter(p => p.featured);
  res.json({ success: true, products, settings: db.siteSettings });
});

app.get('/api/categories', (req, res) => {
  const db = readDB();
  const cats = ['All', ...new Set(db.products.map(p => p.category))];
  res.json({ categories: cats });
});

app.post('/api/click/:id', (req, res) => {
  const db = readDB();
  const product = db.products.find(p => p.id === req.params.id);
  if (product) {
    product.clicks = (product.clicks || 0) + 1;
    writeDB(db);
    res.json({ success: true, link: product.affiliateLink });
  } else {
    res.status(404).json({ success: false });
  }
});

app.post('/api/subscribe', (req, res) => {
  const { email } = req.body;
  if (!email || !email.includes('@')) return res.status(400).json({ success: false, message: 'Invalid email' });
  const db = readDB();
  if (db.subscribers.includes(email)) return res.json({ success: false, message: 'Already subscribed!' });
  db.subscribers.push(email);
  writeDB(db);
  res.json({ success: true, message: 'Subscribed successfully!' });
});

// =============================================================================
//  ADMIN AUTH
// =============================================================================

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  const db = readDB();
  if (password === db.adminPassword) {
    req.session.isAdmin = true;
    res.json({ success: true });
  } else {
    res.status(401).json({ success: false, message: 'Wrong password' });
  }
});

app.post('/api/admin/logout', (req, res) => {
  if (req.session) req.session.destroy(() => {});
  res.json({ success: true });
});

app.get('/api/admin/check', (req, res) => {
  res.json({ isAdmin: !!(req.session && req.session.isAdmin) });
});

// =============================================================================
//  ADMIN PRODUCTS (protected)
// =============================================================================

app.post('/api/admin/products', requireAuth, upload.single('image'), (req, res) => {
  try {
    const db = readDB();
    const { name, category, price, originalPrice, discount, description,
            affiliateLink, rating, reviews, badge, featured, imageUrl } = req.body;

    const newProduct = {
      id: generateId(),
      name, category, price,
      originalPrice: originalPrice || '',
      discount: discount || '',
      description,
      affiliateLink,
      image: req.file ? `/images/${req.file.filename}` : (imageUrl || ''),
      rating: parseFloat(rating) || 0,
      reviews: parseInt(reviews) || 0,
      badge: badge || '',
      featured: featured === 'true' || featured === true,
      clicks: 0,
      createdAt: new Date().toISOString().split('T')[0]
    };

    db.products.unshift(newProduct);
    writeDB(db);
    res.json({ success: true, product: newProduct });
  } catch (err) {
    console.error('Add product error:', err);
    res.status(500).json({ success: false, message: err.message });
  }
});

app.put('/api/admin/products/:id', requireAuth, upload.single('image'), (req, res) => {
  try {
    const db = readDB();
    const idx = db.products.findIndex(p => p.id === req.params.id);
    if (idx === -1) return res.status(404).json({ success: false });
    const updated = { ...db.products[idx], ...req.body };
    updated.featured = req.body.featured === 'true' || req.body.featured === true;
    updated.rating = parseFloat(req.body.rating) || 0;
    updated.reviews = parseInt(req.body.reviews) || 0;
    if (req.file) updated.image = `/images/${req.file.filename}`;
    else if (req.body.imageUrl) updated.image = req.body.imageUrl;
    db.products[idx] = updated;
    writeDB(db);
    res.json({ success: true, product: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

app.delete('/api/admin/products/:id', requireAuth, (req, res) => {
  const db = readDB();
  db.products = db.products.filter(p => p.id !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

app.get('/api/admin/stats', requireAuth, (req, res) => {
  const db = readDB();
  const totalClicks = db.products.reduce((sum, p) => sum + (p.clicks || 0), 0);
  res.json({
    totalProducts: db.products.length,
    totalSubscribers: db.subscribers.length,
    totalClicks,
    featured: db.products.filter(p => p.featured).length,
    subscribers: db.subscribers
  });
});

app.put('/api/admin/settings', requireAuth, (req, res) => {
  const db = readDB();
  db.siteSettings = { ...db.siteSettings, ...req.body };
  writeDB(db);
  res.json({ success: true });
});

app.put('/api/admin/password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const db = readDB();
  if (currentPassword !== db.adminPassword) {
    return res.status(400).json({ success: false, message: 'Wrong current password' });
  }
  db.adminPassword = newPassword;
  writeDB(db);
  res.json({ success: true });
});

// =============================================================================
//  SERVE PAGES
// =============================================================================
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('/admin/login', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));

app.listen(PORT, () => {
  console.log(`\n✅ DealZone running at http://localhost:${PORT}`);
  console.log(`🔐 Admin: http://localhost:${PORT}/admin`);
  const deps = [];
  if (!multer) deps.push('multer (image upload)');
  if (!expressSession) deps.push('express-session (persistent login)');
  if (deps.length) {
    console.log(`\n⚠️  Optional packages not installed: ${deps.join(', ')}`);
    console.log(`   Run: npm install   to enable all features\n`);
  }
});
