const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { calculateCouponDiscount } = require('./couponController');

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  const randPart = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ORD-${datePart}-${randPart}`;
}

async function restoreStock(items) {
  await Promise.all(
    items.map((item) =>
      Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity },
      })
    )
  );
}

exports.placeOrder = asyncHandler(async (req, res) => {
  const { shippingAddress, paymentMethod = 'COD', couponCode } = req.body;

  if (
    !shippingAddress ||
    !shippingAddress.fullName ||
    !shippingAddress.phone ||
    !shippingAddress.street ||
    !shippingAddress.city ||
    !shippingAddress.state
  ) {
    throw new AppError('Complete shipping address details are required.', 400);
  }

  const user = await User.findById(req.user._id).populate('cart.product');
  if (!user || !user.cart.length) {
    throw new AppError('Your cart is empty. Add items before checking out.', 400);
  }

  const orderItems = [];
  const decremented = [];

  try {
    for (const cartEntry of user.cart) {
      const prod = cartEntry.product;
      if (!prod) {
        throw new AppError('One of the items in your cart is no longer available.', 400);
      }

      const updated = await Product.findOneAndUpdate(
        { _id: prod._id, stock: { $gte: cartEntry.quantity } },
        { $inc: { stock: -cartEntry.quantity } },
        { new: true }
      );

      if (!updated) {
        throw new AppError(
          `Insufficient stock for "${prod.name}". Only ${prod.stock} unit(s) left.`,
          400
        );
      }

      decremented.push({ product: prod._id, quantity: cartEntry.quantity });
      orderItems.push({
        product: prod._id,
        name: prod.name,
        imageUrl: prod.imageUrl,
        price: prod.price,
        quantity: cartEntry.quantity,
      });
    }

    const subtotal = orderItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    let discount = 0;
    let appliedCode = null;
    if (couponCode && String(couponCode).trim()) {
      const normalizedCode = String(couponCode).trim().toUpperCase();
      const coupon = await Coupon.findOne({ code: normalizedCode });
      if (!coupon) {
        throw new AppError('Invalid promo code.', 400);
      }
      discount = calculateCouponDiscount(coupon, subtotal);
      appliedCode = coupon.code;
    }

    const taxableAmount = Math.max(0, subtotal - discount);
    const tax = Math.round(taxableAmount * 0.05); // 5% GST/tax
    const totalAmount = taxableAmount + tax;

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: user._id,
      items: orderItems,
      shippingAddress: {
        fullName: String(shippingAddress.fullName).trim(),
        phone: String(shippingAddress.phone).trim(),
        street: String(shippingAddress.street).trim(),
        city: String(shippingAddress.city).trim(),
        state: String(shippingAddress.state).trim(),
        postalCode: shippingAddress.postalCode
          ? String(shippingAddress.postalCode).trim()
          : '',
      },
      paymentMethod,
      couponCode: appliedCode,
      subtotal,
      discount,
      tax,
      totalAmount,
      status: 'Pending',
    });

    user.cart = [];
    await user.save();

    res.status(201).json({
      success: true,
      message: `Order ${order.orderNumber} placed successfully!`,
      order,
    });
  } catch (err) {
    if (decremented.length > 0) {
      await restoreStock(decremented);
    }
    throw err;
  }
});

exports.getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, orders });
});

exports.cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  if (order.status !== 'Pending') {
    throw new AppError(
      `Only Pending orders can be cancelled. Current status: ${order.status}.`,
      400
    );
  }

  order.status = 'Cancelled';
  await order.save();
  await restoreStock(order.items);

  res.json({
    success: true,
    message: `Order ${order.orderNumber} has been cancelled and stock restored.`,
    order,
  });
});

exports.getAllOrders = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== 'All') {
    filter.status = req.query.status;
  }

  const [orders, allOrders, totalProducts, totalCustomers] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .lean(),
    Order.find()
      .populate({
        path: 'items.product',
        select: 'category',
        populate: { path: 'category', select: 'name' },
      })
      .lean(),
    Product.countDocuments(),
    User.countDocuments({ role: 'customer' }),
  ]);

  const statusBreakdown = {
    Pending: 0,
    Processing: 0,
    Shipped: 0,
    Delivered: 0,
    Cancelled: 0,
  };
  let totalRevenue = 0;
  const categoryRevenueMap = new Map();

  for (const ord of allOrders) {
    if (statusBreakdown[ord.status] !== undefined) {
      statusBreakdown[ord.status] += 1;
    }
    if (ord.status !== 'Cancelled') {
      totalRevenue += ord.totalAmount;
      for (const item of ord.items) {
        const catName = item.product?.category?.name || 'Other';
        categoryRevenueMap.set(
          catName,
          (categoryRevenueMap.get(catName) || 0) + item.price * item.quantity
        );
      }
    }
  }

  const revenueByCategory = Array.from(categoryRevenueMap.entries())
    .map(([category, revenue]) => ({ category, revenue }))
    .sort((a, b) => b.revenue - a.revenue);

  res.json({
    success: true,
    orders,
    analytics: {
      totalRevenue,
      totalOrders: allOrders.length,
      totalProducts,
      totalCustomers,
      statusBreakdown,
      revenueByCategory,
    },
  });
});

exports.updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowed = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

  if (!allowed.includes(status)) {
    throw new AppError(`Invalid order status: ${status}`, 400);
  }

  const order = await Order.findById(req.params.id).populate('user', 'name email');
  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  const previousStatus = order.status;
  if (previousStatus === 'Cancelled' && status !== 'Cancelled') {
    throw new AppError('Cancelled orders cannot be reopened.', 400);
  }

  order.status = status;
  await order.save();

  if (previousStatus !== 'Cancelled' && status === 'Cancelled') {
    await restoreStock(order.items);
  }

  res.json({
    success: true,
    message: `Order ${order.orderNumber} updated to ${status}.`,
    order,
  });
});
