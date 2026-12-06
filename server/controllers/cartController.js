const User = require('../models/User');
const Product = require('../models/Product');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

async function getPopulatedUserStore(userId) {
  const user = await User.findById(userId)
    .populate({
      path: 'cart.product',
      populate: { path: 'category', select: 'name slug' },
    })
    .populate({
      path: 'wishlist',
      populate: { path: 'category', select: 'name slug' },
    });

  if (!user) {
    throw new AppError('User not found.', 404);
  }

  // Filter out references to deleted products if any
  const validCart = user.cart.filter((item) => item.product !== null);
  const validWishlist = user.wishlist.filter((item) => item !== null);

  if (
    validCart.length !== user.cart.length ||
    validWishlist.length !== user.wishlist.length
  ) {
    user.cart = validCart.map((i) => ({
      product: i.product._id,
      quantity: i.quantity,
    }));
    user.wishlist = validWishlist.map((p) => p._id);
    await user.save();
  }

  return { cart: validCart, wishlist: validWishlist };
}

exports.getCartAndWishlist = asyncHandler(async (req, res) => {
  const store = await getPopulatedUserStore(req.user._id);
  res.json({ success: true, ...store });
});

exports.addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const qty = Math.max(1, Number(quantity) || 1);

  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }
  if (product.stock < 1) {
    throw new AppError('This product is currently out of stock.', 400);
  }

  const user = await User.findById(req.user._id);
  const existingItem = user.cart.find(
    (item) => String(item.product) === String(product._id)
  );

  const nextQty = existingItem ? existingItem.quantity + qty : qty;
  if (nextQty > product.stock) {
    throw new AppError(
      `Only ${product.stock} unit(s) available in stock for ${product.name}.`,
      400
    );
  }

  if (existingItem) {
    existingItem.quantity = nextQty;
  } else {
    user.cart.push({ product: product._id, quantity: nextQty });
  }

  await user.save();
  const store = await getPopulatedUserStore(req.user._id);

  res.json({
    success: true,
    message: `${product.name} added to cart.`,
    ...store,
  });
});

exports.updateCartItem = asyncHandler(async (req, res) => {
  const { quantity } = req.body;
  const qty = Number(quantity);

  if (!Number.isInteger(qty) || qty < 0) {
    throw new AppError('Quantity must be a non-negative integer.', 400);
  }

  const user = await User.findById(req.user._id);
  const index = user.cart.findIndex(
    (item) => String(item.product) === String(req.params.productId)
  );

  if (index === -1) {
    throw new AppError('Item not found in cart.', 404);
  }

  if (qty === 0) {
    user.cart.splice(index, 1);
  } else {
    const product = await Product.findById(req.params.productId);
    if (!product) {
      throw new AppError('Product no longer exists.', 404);
    }
    if (qty > product.stock) {
      throw new AppError(
        `Only ${product.stock} unit(s) available in stock.`,
        400
      );
    }
    user.cart[index].quantity = qty;
  }

  await user.save();
  const store = await getPopulatedUserStore(req.user._id);

  res.json({
    success: true,
    message: 'Cart updated.',
    ...store,
  });
});

exports.removeFromCart = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.cart = user.cart.filter(
    (item) => String(item.product) !== String(req.params.productId)
  );
  await user.save();

  const store = await getPopulatedUserStore(req.user._id);
  res.json({
    success: true,
    message: 'Item removed from cart.',
    ...store,
  });
});

exports.clearCart = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { $set: { cart: [] } });
  const store = await getPopulatedUserStore(req.user._id);
  res.json({
    success: true,
    message: 'Cart cleared.',
    ...store,
  });
});

exports.toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const user = await User.findById(req.user._id);
  const exists = user.wishlist.some((id) => String(id) === String(product._id));

  if (exists) {
    user.wishlist = user.wishlist.filter(
      (id) => String(id) !== String(product._id)
    );
  } else {
    user.wishlist.push(product._id);
  }

  await user.save();
  const store = await getPopulatedUserStore(req.user._id);

  res.json({
    success: true,
    inWishlist: !exists,
    message: exists
      ? `${product.name} removed from wishlist.`
      : `${product.name} saved to wishlist.`,
    ...store,
  });
});
