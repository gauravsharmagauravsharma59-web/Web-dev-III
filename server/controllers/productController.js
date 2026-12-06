const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Review = require('../models/Review');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

exports.getProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    minPrice,
    maxPrice,
    inStock,
    featured,
    sort = 'newest',
    page = 1,
    limit = 24,
  } = req.query;

  const filter = {};

  if (search && String(search).trim()) {
    const regex = new RegExp(
      String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
      'i'
    );
    filter.$or = [{ name: regex }, { description: regex }, { brand: regex }];
  }

  if (category && category !== 'all') {
    if (mongoose.Types.ObjectId.isValid(category)) {
      filter.category = category;
    } else {
      const catDoc = await Category.findOne({ slug: String(category).toLowerCase() });
      if (catDoc) {
        filter.category = catDoc._id;
      } else {
        return res.json({
          success: true,
          products: [],
          pagination: { page: 1, limit: Number(limit), total: 0, pages: 0 },
        });
      }
    }
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined && minPrice !== '') {
      filter.price.$gte = Number(minPrice);
    }
    if (maxPrice !== undefined && maxPrice !== '') {
      filter.price.$lte = Number(maxPrice);
    }
    if (Object.keys(filter.price).length === 0) delete filter.price;
  }

  if (inStock === 'true') {
    filter.stock = { $gt: 0 };
  }

  if (featured === 'true') {
    filter.featured = true;
  }

  const sortOptions = {
    newest: { createdAt: -1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    rating: { rating: -1, numReviews: -1 },
  };
  const sortQuery = sortOptions[sort] || sortOptions.newest;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 24));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .sort(sortQuery)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    products,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  });
});

exports.getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate('category', 'name slug')
    .lean();

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const reviews = await Review.find({ product: product._id })
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    product,
    reviews,
  });
});

exports.createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    description,
    price,
    originalPrice,
    category,
    brand,
    stock,
    imageUrl,
    featured,
  } = req.body;

  const catDoc = await Category.findById(category);
  if (!catDoc) {
    throw new AppError('Selected category does not exist.', 400);
  }

  const product = await Product.create({
    name,
    description,
    price: Number(price),
    originalPrice: originalPrice ? Number(originalPrice) : 0,
    category: catDoc._id,
    brand: brand || 'CartCraft Originals',
    stock: Number(stock ?? 0),
    imageUrl: imageUrl && String(imageUrl).trim() ? String(imageUrl).trim() : '/products/headphones.jpg',
    featured: Boolean(featured),
  });

  const populated = await product.populate('category', 'name slug');

  res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    product: populated,
  });
});

exports.updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const allowedFields = [
    'name',
    'description',
    'price',
    'originalPrice',
    'category',
    'brand',
    'stock',
    'imageUrl',
    'featured',
  ];

  if (req.body.category) {
    const catDoc = await Category.findById(req.body.category);
    if (!catDoc) {
      throw new AppError('Selected category does not exist.', 400);
    }
  }

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      product[field] = req.body[field];
    }
  }

  await product.save();
  await product.populate('category', 'name slug');

  res.json({
    success: true,
    message: 'Product updated successfully.',
    product,
  });
});

exports.deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  await Promise.all([
    Review.deleteMany({ product: product._id }),
    product.deleteOne(),
  ]);

  res.json({
    success: true,
    message: 'Product deleted successfully.',
  });
});

exports.addProductReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  const productId = req.params.id;

  const product = await Product.findById(productId);
  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  const numericRating = Number(rating);
  if (!numericRating || numericRating < 1 || numericRating > 5) {
    throw new AppError('Please provide a rating between 1 and 5.', 400);
  }
  if (!comment || String(comment).trim().length < 5) {
    throw new AppError('Review comment must be at least 5 characters.', 400);
  }

  await Review.findOneAndUpdate(
    { product: product._id, user: req.user._id },
    {
      product: product._id,
      user: req.user._id,
      userName: req.user.name,
      rating: numericRating,
      comment: String(comment).trim(),
    },
    { upsert: true, new: true, runValidators: true }
  );

  const stats = await Review.aggregate([
    { $match: { product: product._id } },
    {
      $group: {
        _id: '$product',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  product.rating = stats[0] ? Number(stats[0].avgRating.toFixed(1)) : 0;
  product.numReviews = stats[0] ? stats[0].count : 0;
  await product.save();

  const reviews = await Review.find({ product: product._id })
    .sort({ createdAt: -1 })
    .lean();

  res.status(201).json({
    success: true,
    message: 'Review saved successfully.',
    product,
    reviews,
  });
});
