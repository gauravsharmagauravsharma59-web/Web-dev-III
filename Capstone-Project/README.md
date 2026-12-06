# CartCraft — E-Commerce & Order Management System (Capstone Project)

A full-stack **MERN (MongoDB, Express.js, React.js, Node.js)** E-Commerce and Order Management platform built for the Full Stack Web Development Capstone Project.

---

## Live Deployment & Repository

- **GitHub Repository:** `https://github.com/tusharsharma045/Web-dev-III/tree/main/Capstone-Project`
- **Live Vercel URL:** https://cartcraft-capstone-one.vercel.app

---

## Features

### Core E-Commerce Requirements
- **Authentication & Role-Based Access Control (RBAC):** JWT authentication with `bcryptjs` password hashing (`customer` and `admin` roles), signup, login, and logout.
- **Product Listing & Category Management:** Browse curated products with category pills and admin CRUD for both **Products** and **Categories** (including conflict protection when deleting categories with linked products).
- **Search, Filter & Sort:** Keyword search (product name, description, brand), category filter, min/max price filter, in-stock toggle, and sorting (`newest`, `price_asc`, `price_desc`, `rating`).
- **Persistent Shopping Cart & Wishlist:** MongoDB-backed shopping cart (add, increment/decrement quantity, remove, clear with stock enforcement) and wishlist (save/unsave, move to cart).
- **Order Placement & History:** Full checkout flow with shipping address validation, payment method selection, 5% GST calculation, atomic stock decrement on checkout, customer order history, and self-service cancellation for `Pending` orders (automatically restoring stock).
- **Admin Dashboard:** Manage products, categories, and customer order statuses (`Pending` → `Processing` → `Shipped` → `Delivered` / `Cancelled`).

### Additional Features Beyond the Minimum Requirements
1. **Promo & Coupon Code System:** Admins can create, enable/disable, and delete percentage or flat discount coupons with minimum order thresholds and expiry dates; customers can validate and apply promo codes live during checkout.
2. **Product Reviews & Ratings:** Authenticated customers can submit and update 1–5 star ratings and written reviews on product detail pages, automatically recalculating each product's average rating and review count via MongoDB aggregation.
3. **Admin Revenue Analytics & CSV Order Export:** Real-time KPI summary cards, Revenue-by-Category visual breakdown, Order Status distribution, and one-click CSV export of orders.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, React Router v7, Lucide Icons, Modern CSS (`@container` queries, `:user-invalid`, native `<dialog>`) |
| **Backend** | Node.js, Express.js (RESTful API architecture) |
| **Database** | MongoDB with Mongoose ODM |
| **Auth & Security** | JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, role-based authorization middleware |
| **Deployment** | Vercel (Static Vite SPA + Node.js Serverless API via `/api/index.js`) |

---

## Database Schema Overview

1. **`User`**: `name`, `email` (unique), `password` (hashed), `role` (`customer` | `admin`), `cart` (`[{ product, quantity }]`), `wishlist` (`[ObjectId]`).
2. **`Category`**: `name` (unique), `slug` (unique), `description`.
3. **`Product`**: `name`, `description`, `price`, `originalPrice`, `category` (ref `Category`), `brand`, `stock`, `imageUrl`, `featured`, `rating`, `numReviews`.
4. **`Review`**: `product` (ref `Product`), `user` (ref `User`), `userName`, `rating` (1–5), `comment` (unique compound index on `product + user`).
5. **`Coupon`**: `code` (unique uppercase), `discountType` (`percent` | `flat`), `discountValue`, `minOrderAmount`, `expiresAt`, `isActive`.
6. **`Order`**: `orderNumber` (unique), `user` (ref `User`), `items` (`[{ product, name, imageUrl, price, quantity }]`), `shippingAddress`, `paymentMethod`, `couponCode`, `subtotal`, `discount`, `tax`, `totalAmount`, `status`.

---

## REST API Endpoints

### Auth (`/api/auth`)
- `POST /api/auth/register` — Register a new customer account
- `POST /api/auth/login` — Authenticate and receive JWT token
- `POST /api/auth/logout` — Log out
- `GET /api/auth/me` — Get current authenticated user profile

### Categories (`/api/categories`)
- `GET /api/categories` — List all categories with product counts
- `POST /api/categories` *(Admin)* — Create category
- `PUT /api/categories/:id` *(Admin)* — Update category
- `DELETE /api/categories/:id` *(Admin)* — Delete category (blocked if products exist)

### Products & Reviews (`/api/products`)
- `GET /api/products` — List/search/filter/sort products
- `GET /api/products/:id` — Get single product and reviews
- `POST /api/products` *(Admin)* — Create product
- `PUT /api/products/:id` *(Admin)* — Update product
- `DELETE /api/products/:id` *(Admin)* — Delete product and its reviews
- `POST /api/products/:id/reviews` *(Protected)* — Add or update a product review

### Cart & Wishlist (`/api/store`, Protected)
- `GET /api/store` — Get populated cart and wishlist
- `POST /api/store/cart` — Add item to cart (with stock check)
- `PUT /api/store/cart/:productId` — Update item quantity
- `DELETE /api/store/cart/:productId` — Remove item from cart
- `DELETE /api/store/cart` — Clear entire cart
- `POST /api/store/wishlist/:productId` — Toggle product in wishlist

### Coupons (`/api/coupons`)
- `GET /api/coupons/promos` — Get active non-expired promo codes
- `POST /api/coupons/validate` *(Protected)* — Validate promo code against subtotal
- `GET /api/coupons` *(Admin)* — List all coupons
- `POST /api/coupons` *(Admin)* — Create coupon
- `PATCH /api/coupons/:id/toggle` *(Admin)* — Toggle active/inactive
- `DELETE /api/coupons/:id` *(Admin)* — Delete coupon

### Orders (`/api/orders`, Protected)
- `POST /api/orders` — Place order from cart (atomic stock decrement + optional coupon)
- `GET /api/orders/my` — Get logged-in customer's orders
- `PATCH /api/orders/:id/cancel` — Cancel `Pending` order and restore stock
- `GET /api/orders/admin/all` *(Admin)* — Get all orders and revenue analytics
- `PATCH /api/orders/:id/status` *(Admin)* — Update order fulfillment status

---

## Local Setup Instructions

```bash
# 1. Navigate to Capstone-Project
cd Capstone-Project

# 2. Configure environment variables
cp .env.example .env
# Update MONGODB_URI and JWT_SECRET as needed

# 3. Install dependencies and build frontend
npm install
npm --prefix client install

# 4. Seed sample data (Admin, Customer, Categories, Products, Coupons, Orders)
npm run seed

# 5. Run automated backend integration tests
npm run test:api

# 6. Start backend (port 5000) and frontend (port 5173) concurrently
npm run dev
```

### Demo Accounts (from `npm run seed`)
- **Customer:** `customer@cartcraft.dev` / `Pass@123`
- **Admin:** `admin@cartcraft.dev` / `Admin@123`
- **Promo Codes:** `SAVE15` (15% off, min ₹1000), `WELCOME200` (₹200 off, min ₹800), `FLAT500` (₹500 off, min ₹3500)

---

## Run Everything with Docker

Run the full MERN stack (MongoDB + Express API + built React UI) in one command with automatic seeding on first boot:

```bash
cd Capstone-Project
docker compose up -d --build
```

Then open **http://localhost:5000** in your browser.

---

## Deploying to Vercel

1. Create a free MongoDB cluster on **MongoDB Atlas** and allow network access (`0.0.0.0/0` for Vercel serverless functions).
2. In your Vercel project **Settings → Environment Variables**, add:
   - `MONGODB_URI` = your MongoDB Atlas connection string
   - `JWT_SECRET` = a strong random string
   - `NODE_ENV` = `production`
3. Seed your Atlas cluster once from your terminal:
   ```bash
   MONGODB_URI="your_atlas_uri" npm run seed
   ```
4. Deploy with `vercel --prod`.
