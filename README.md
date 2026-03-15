# 🛍️ DealZone – Affiliate Marketing Website

A complete affiliate marketing website with admin panel, built with Node.js + Express.

---

## 🚀 Quick Start (3 Steps)

### 1. Install Node.js
Download from: https://nodejs.org (choose "LTS" version)

### 2. Install Dependencies
Open your terminal/command prompt in this folder and run:
```
npm install
```

### 3. Start the Website
```
npm start
```

Then open your browser and go to: **http://localhost:3000**

---

## 🔐 Admin Panel

- **URL:** http://localhost:3000/admin
- **Default Password:** `admin123`
- ⚠️ Change your password in Settings after first login!

---

## ✨ Features

### Public Website
- 🏠 Beautiful homepage with featured deals
- 🔍 Search products in real-time
- 🗂️ Filter by category
- 📱 Mobile-friendly design
- 💌 Newsletter subscription
- 🛒 Click-through to affiliate links (auto-tracked)

### Admin Panel
- 📊 Dashboard with live stats (products, clicks, subscribers)
- ➕ Add new products with image upload or URL
- ✏️ Edit any product
- 🗑️ Delete products
- ⭐ Feature/unfeature products on homepage
- 📬 View all newsletter subscribers
- 📋 Copy all subscriber emails
- ⚙️ Customize site name, tagline, hero text
- 🔑 Change admin password

---

## 📦 Adding a Product (Easy Guide)

1. Go to Admin Panel → **Add Product**
2. Fill in the fields:
   - **Product Name** – e.g. "Sony WH-1000XM5"
   - **Category** – choose from dropdown
   - **Sale Price** – e.g. "₹29,990"
   - **Original Price** – e.g. "₹34,990"
   - **Discount** – e.g. "14% OFF"
   - **Affiliate Link** – paste your Amazon/Flipkart affiliate link
   - **Description** – short product description
   - **Image** – upload a file OR paste an image URL
   - **Badge** – optional highlight (Best Seller, Trending, etc.)
   - **Feature on Homepage** – check to highlight it
3. Click **Save Product** ✅

---

## 🌐 Deploying Online (Optional)

To make your site live, you can use:
- **Railway:** https://railway.app (free tier available)
- **Render:** https://render.com (free tier)
- **VPS/cPanel:** Upload files and run `npm start`

---

## 📁 File Structure

```
affiliate-site/
├── server.js          ← Main backend server
├── package.json       ← Dependencies
├── data/
│   └── db.json        ← All data (products, subscribers, settings)
└── public/
    ├── index.html     ← Public homepage
    ├── admin.html     ← Admin panel
    ├── css/
    │   ├── main.css   ← Homepage styles
    │   └── admin.css  ← Admin styles
    ├── js/
    │   ├── main.js    ← Homepage logic
    │   └── admin.js   ← Admin logic
    └── images/        ← Uploaded product images
```

---

## 💡 Tips

- Data is stored in `data/db.json` — back this up regularly!
- Product images are stored in `public/images/`
- To reset all data, delete `db.json` and restart (a fresh one will be created)
- The affiliate link opens in a new tab and clicks are tracked automatically

---

Made with ❤️ – DealZone Affiliate Platform
