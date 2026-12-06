require('dotenv').config();
const http = require('http');
const mongoose = require('mongoose');
const app = require('../app');
const connectDB = require('../config/db');

function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

async function runTests() {
  await connectDB();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  async function request(path, options = {}) {
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const data = await res.json();
    return { status: res.status, data };
  }

  try {
    console.log('1. Health check...');
    const health = await request('/health');
    assert(health.status === 200 && health.data.database === 'connected', 'Health endpoint failed');

    console.log('2. Public products & categories listing...');
    const cats = await request('/categories');
    assert(cats.status === 200 && cats.data.categories.length >= 5, 'Expected seeded categories');
    const prods = await request('/products?search=Headphones');
    assert(prods.status === 200 && prods.data.products.length >= 1, 'Search filter failed');

    console.log('3. Customer signup, duplicate check & login...');
    const uniqueEmail = `test_${Date.now()}@example.com`;
    const reg = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: 'Test Buyer', email: uniqueEmail, password: 'Password1' }),
    });
    assert(reg.status === 201 && reg.data.token && reg.data.user.role === 'customer', 'Signup failed');
    const customerToken = reg.data.token;

    const dup = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name: 'Test Buyer', email: uniqueEmail, password: 'Password1' }),
    });
    assert(dup.status === 409, 'Duplicate email should return 409');

    console.log('4. RBAC check (customer blocked from admin routes)...');
    const forbidden = await request('/orders/admin/all', {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert(forbidden.status === 403, 'Customer should receive 403 on admin endpoint');

    console.log('5. Admin login & Product CRUD...');
    const adminLogin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@cartcraft.dev', password: 'Admin@123' }),
    });
    assert(adminLogin.status === 200 && adminLogin.data.user.role === 'admin', 'Admin login failed');
    const adminToken = adminLogin.data.token;

    const createdProd = await request('/products', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'API Test Mouse',
        description: 'Ergonomic wireless mouse created during API test.',
        price: 1499,
        category: cats.data.categories[0]._id,
        stock: 5,
      }),
    });
    assert(createdProd.status === 201, 'Admin product creation failed');
    const testProdId = createdProd.data.product._id;

    console.log('6. Cart, Wishlist, Coupon validation & Order placement...');
    const addCart = await request('/store/cart', {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ productId: testProdId, quantity: 2 }),
    });
    assert(addCart.status === 200 && addCart.data.cart.length === 1, 'Add to cart failed');

    const toggleWish = await request(`/store/wishlist/${testProdId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert(toggleWish.status === 200 && toggleWish.data.inWishlist === true, 'Wishlist toggle failed');

    const couponCheck = await request('/coupons/validate', {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({ code: 'SAVE15', subtotal: 2998 }),
    });
    assert(couponCheck.status === 200 && couponCheck.data.discount > 0, 'Coupon validation failed');

    const orderRes = await request('/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        shippingAddress: {
          fullName: 'Test Buyer',
          phone: '9988776655',
          street: '101 Test Lane',
          city: 'Delhi',
          state: 'Delhi',
          postalCode: '110001',
        },
        paymentMethod: 'COD',
        couponCode: 'SAVE15',
      }),
    });
    assert(orderRes.status === 201 && orderRes.data.order.status === 'Pending', 'Place order failed');
    const orderId = orderRes.data.order._id;

    console.log('7. Verify stock decremented & customer cancellation restores stock...');
    const prodAfterOrder = await request(`/products/${testProdId}`);
    assert(prodAfterOrder.data.product.stock === 3, 'Stock should decrement from 5 to 3');

    const cancelRes = await request(`/orders/${orderId}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert(cancelRes.status === 200 && cancelRes.data.order.status === 'Cancelled', 'Order cancel failed');

    const prodAfterCancel = await request(`/products/${testProdId}`);
    assert(prodAfterCancel.data.product.stock === 5, 'Stock should restore to 5 after cancellation');

    console.log('8. Cleanup test product...');
    const delProd = await request(`/products/${testProdId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(delProd.status === 200, 'Admin delete product failed');

    console.log('ALL BACKEND API TESTS PASSED!');
  } finally {
    server.close();
    await mongoose.connection.close();
  }
}

runTests().catch((err) => {
  console.error('TEST FAILURE:', err);
  process.exit(1);
});
