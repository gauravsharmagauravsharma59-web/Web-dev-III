const Coupon = require('../models/Coupon');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

function calculateCouponDiscount(coupon, subtotal) {
  if (!coupon.isActive) {
    throw new AppError('This promo code is currently inactive.', 400);
  }
  if (new Date(coupon.expiresAt) < new Date()) {
    throw new AppError('This promo code has expired.', 400);
  }
  if (subtotal < coupon.minOrderAmount) {
    throw new AppError(
      `Minimum order amount of ₹${coupon.minOrderAmount} is required for code ${coupon.code}.`,
      400
    );
  }

  const rawDiscount =
    coupon.discountType === 'percent'
      ? Math.round((subtotal * coupon.discountValue) / 100)
      : coupon.discountValue;

  return Math.min(subtotal, Math.max(0, rawDiscount));
}

exports.calculateCouponDiscount = calculateCouponDiscount;

exports.getActivePromos = asyncHandler(async (_req, res) => {
  const promos = await Coupon.find({
    isActive: true,
    expiresAt: { $gt: new Date() },
  })
    .select('code discountType discountValue minOrderAmount expiresAt')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, promos });
});

exports.validateCoupon = asyncHandler(async (req, res) => {
  const { code, subtotal = 0 } = req.body;
  if (!code || !String(code).trim()) {
    throw new AppError('Please enter a coupon code.', 400);
  }

  const coupon = await Coupon.findOne({
    code: String(code).trim().toUpperCase(),
  });
  if (!coupon) {
    throw new AppError('Invalid promo code.', 404);
  }

  const discount = calculateCouponDiscount(coupon, Number(subtotal) || 0);

  res.json({
    success: true,
    message: `Coupon ${coupon.code} applied! You saved ₹${discount}.`,
    coupon: {
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minOrderAmount: coupon.minOrderAmount,
    },
    discount,
  });
});

exports.getCoupons = asyncHandler(async (_req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  res.json({ success: true, coupons });
});

exports.createCoupon = asyncHandler(async (req, res) => {
  const { code, discountType, discountValue, minOrderAmount, expiresAt } =
    req.body;

  if (!code || !discountValue || !expiresAt) {
    throw new AppError(
      'Coupon code, discount value, and expiration date are required.',
      400
    );
  }

  if (discountType === 'percent' && Number(discountValue) > 90) {
    throw new AppError('Percentage discount cannot exceed 90%.', 400);
  }

  const coupon = await Coupon.create({
    code: String(code).trim().toUpperCase(),
    discountType: discountType || 'percent',
    discountValue: Number(discountValue),
    minOrderAmount: Number(minOrderAmount || 0),
    expiresAt: new Date(expiresAt),
  });

  res.status(201).json({
    success: true,
    message: `Coupon ${coupon.code} created.`,
    coupon,
  });
});

exports.toggleCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) {
    throw new AppError('Coupon not found.', 404);
  }

  coupon.isActive = !coupon.isActive;
  await coupon.save();

  res.json({
    success: true,
    message: `Coupon ${coupon.code} is now ${coupon.isActive ? 'active' : 'inactive'}.`,
    coupon,
  });
});

exports.deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) {
    throw new AppError('Coupon not found.', 404);
  }

  await coupon.deleteOne();
  res.json({ success: true, message: 'Coupon deleted.' });
});
