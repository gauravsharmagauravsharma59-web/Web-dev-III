const Category = require('../models/Category');
const Product = require('../models/Product');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

exports.getCategories = asyncHandler(async (_req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }).lean(),
    Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  const data = categories.map((cat) => ({
    ...cat,
    productCount: countMap.get(String(cat._id)) || 0,
  }));

  res.json({ success: true, categories: data });
});

exports.createCategory = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  if (!name || !String(name).trim()) {
    throw new AppError('Category name is required.', 400);
  }

  const category = await Category.create({
    name: String(name).trim(),
    description: description ? String(description).trim() : '',
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    category,
  });
});

exports.updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  if (req.body.name !== undefined) {
    if (!String(req.body.name).trim()) {
      throw new AppError('Category name cannot be empty.', 400);
    }
    category.name = String(req.body.name).trim();
  }
  if (req.body.description !== undefined) {
    category.description = String(req.body.description).trim();
  }

  await category.save();

  res.json({
    success: true,
    message: 'Category updated successfully.',
    category,
  });
});

exports.deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  const linkedProducts = await Product.countDocuments({ category: category._id });
  if (linkedProducts > 0) {
    throw new AppError(
      `Cannot delete category "${category.name}" because ${linkedProducts} product(s) belong to it.`,
      409
    );
  }

  await category.deleteOne();

  res.json({
    success: true,
    message: 'Category deleted successfully.',
  });
});
