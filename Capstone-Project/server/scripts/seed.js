require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Coupon = require('../models/Coupon');
const Review = require('../models/Review');
const Order = require('../models/Order');

async function seedDatabase({ closeOnDone = true } = {}) {
  await connectDB();
  console.log('Connected to MongoDB. Resetting collections...');

  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    Coupon.deleteMany({}),
    Review.deleteMany({}),
    Order.deleteMany({}),
  ]);

  const admin = await User.create({
    name: 'Aarav Admin',
    email: 'admin@cartcraft.dev',
    password: 'Admin@123',
    role: 'admin',
  });

  const customer = await User.create({
    name: 'Priya Sharma',
    email: 'customer@cartcraft.dev',
    password: 'Pass@123',
    role: 'customer',
  });

  const categories = await Category.insertMany([
    {
      name: 'Electronics',
      slug: 'electronics',
      description: 'Wireless audio, wearables, and productivity tech.',
    },
    {
      name: 'Fashion',
      slug: 'fashion',
      description: 'Everyday apparel, outerwear, and accessories.',
    },
    {
      name: 'Home & Living',
      slug: 'home-living',
      description: 'Minimalist desk gear, kitchenware, and lighting.',
    },
    {
      name: 'Fitness',
      slug: 'fitness',
      description: 'Running footwear, yoga mats, and active essentials.',
    },
    {
      name: 'Stationery',
      slug: 'stationery',
      description: 'Notebooks, pens, and workspace organizers.',
    },
  ]);

  const catMap = Object.fromEntries(categories.map((c) => [c.slug, c._id]));

  const products = await Product.insertMany([
    {
      name: 'StudioPulse ANC Wireless Headphones',
      description:
        'Active noise-cancelling over-ear headphones with 40-hour battery life, multipoint Bluetooth 5.3, and memory-foam ear cushions.',
      price: 4999,
      originalPrice: 6499,
      category: catMap['electronics'],
      brand: 'SoundCore Pro',
      stock: 25,
      imageUrl: '/products/headphones.jpg',
      featured: true,
      rating: 4.8,
      numReviews: 2,
    },
    {
      name: 'ChronoFit AMOLED Smartwatch',
      description:
        'Crisp 1.43-inch AMOLED display with heart-rate monitoring, GPS tracking, 5ATM water resistance, and 10-day battery.',
      price: 3799,
      originalPrice: 4999,
      category: catMap['electronics'],
      brand: 'ChronoTech',
      stock: 18,
      imageUrl: '/products/smartwatch.jpg',
      featured: true,
      rating: 4.5,
      numReviews: 1,
    },
    {
      name: 'KeyForge Tactile Mechanical Keyboard',
      description:
        'Compact 75% hot-swappable mechanical keyboard with PBT keycaps, aluminum frame, and dual USB-C/wireless connectivity.',
      price: 4299,
      originalPrice: 5299,
      category: catMap['electronics'],
      brand: 'KeyForge',
      stock: 14,
      imageUrl: '/products/keyboard.jpg',
      featured: true,
      rating: 4.9,
      numReviews: 1,
    },
    {
      name: 'UrbanCommute Weatherproof Backpack',
      description:
        '22L minimalist daily backpack with padded 16-inch laptop sleeve, water-repellent canvas, and hidden passport pocket.',
      price: 2199,
      originalPrice: 2899,
      category: catMap['fashion'],
      brand: 'NordPack',
      stock: 30,
      imageUrl: '/products/backpack.jpg',
      featured: true,
      rating: 4.6,
      numReviews: 1,
    },
    {
      name: 'AeroFlex Polarized Sunglasses',
      description:
        'Lightweight acetate frame with UV400 polarized lenses designed for glare-free driving and sunny commutes.',
      price: 1299,
      originalPrice: 1799,
      category: catMap['fashion'],
      brand: 'Solstice',
      stock: 40,
      imageUrl: '/products/sunglasses.jpg',
      featured: false,
      rating: 4.4,
      numReviews: 1,
    },
    {
      name: 'MetroWeave All-Weather Jacket',
      description:
        'Breathable windproof shell jacket with sealed seams, zippered utility pockets, and tailored everyday fit.',
      price: 3299,
      originalPrice: 4199,
      category: catMap['fashion'],
      brand: 'TrailCraft',
      stock: 12,
      imageUrl: '/products/jacket.jpg',
      featured: false,
      rating: 4.7,
      numReviews: 1,
    },
    {
      name: 'BrewCraft Pour-Over Coffee Maker',
      description:
        'Borosilicate glass carafe with precision stainless steel reusable filter for clean, aromatic morning brews.',
      price: 1599,
      originalPrice: 1999,
      category: catMap['home-living'],
      brand: 'BrewCraft',
      stock: 22,
      imageUrl: '/products/coffee-maker.jpg',
      featured: true,
      rating: 4.7,
      numReviews: 1,
    },
    {
      name: 'Lumina Architect LED Desk Lamp',
      description:
        'Stepless dimming and 3 color-temperature modes with CRI 95+ eye-care lighting and articulated aluminum arm.',
      price: 1899,
      originalPrice: 2499,
      category: catMap['home-living'],
      brand: 'Lumina',
      stock: 16,
      imageUrl: '/products/desk-lamp.jpg',
      featured: false,
      rating: 4.5,
      numReviews: 1,
    },
    {
      name: 'MatteStone Insulated Ceramic Mug',
      description:
        'Double-walled 350ml ceramic-lined travel mug with splash-proof lid that keeps beverages hot for 4 hours.',
      price: 699,
      originalPrice: 899,
      category: catMap['home-living'],
      brand: 'Kanso Home',
      stock: 50,
      imageUrl: '/products/mug.jpg',
      featured: false,
      rating: 4.3,
      numReviews: 1,
    },
    {
      name: 'StridePro Cushioned Running Shoes',
      description:
        'Engineered knit upper with responsive nitrogen-infused foam midsole for daily road runs and gym sessions.',
      price: 3499,
      originalPrice: 4499,
      category: catMap['fitness'],
      brand: 'StridePro',
      stock: 20,
      imageUrl: '/products/shoes.jpg',
      featured: true,
      rating: 4.6,
      numReviews: 1,
    },
    {
      name: 'ZenGrip Natural Cork Yoga Mat',
      description:
        '6mm high-density eco-cork and natural rubber mat providing superior non-slip grip during intense flows.',
      price: 1499,
      originalPrice: 1999,
      category: catMap['fitness'],
      brand: 'ZenGrip',
      stock: 28,
      imageUrl: '/products/yoga-mat.jpg',
      featured: false,
      rating: 4.8,
      numReviews: 1,
    },
    {
      name: 'FolioGrid Dot-Matrix Hardcover Notebook',
      description:
        '240 numbered 120gsm fountain-pen friendly ivory pages with lay-flat binding and ribbon bookmark.',
      price: 499,
      originalPrice: 649,
      category: catMap['stationery'],
      brand: 'FolioPress',
      stock: 65,
      imageUrl: '/products/notebook.jpg',
      featured: false,
      rating: 4.9,
      numReviews: 1,
    },
  ]);

  await Coupon.insertMany([
    {
      code: 'SAVE15',
      discountType: 'percent',
      discountValue: 15,
      minOrderAmount: 1000,
      expiresAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
    {
      code: 'WELCOME200',
      discountType: 'flat',
      discountValue: 200,
      minOrderAmount: 800,
      expiresAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
    {
      code: 'FLAT500',
      discountType: 'flat',
      discountValue: 500,
      minOrderAmount: 3500,
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
  ]);

  await Review.insertMany([
    {
      product: products[0]._id,
      user: customer._id,
      userName: customer.name,
      rating: 5,
      comment: 'Crystal clear sound and ANC blocks out metro commute noise completely.',
    },
    {
      product: products[0]._id,
      user: admin._id,
      userName: 'Vikram Mehta',
      rating: 4.6,
      comment: 'Very comfortable earcups for long coding sessions.',
    },
    {
      product: products[2]._id,
      user: customer._id,
      userName: customer.name,
      rating: 5,
      comment: 'Best mechanical keyboard under ₹5000. Tactile switches feel awesome!',
    },
    {
      product: products[3]._id,
      user: customer._id,
      userName: customer.name,
      rating: 5,
      comment: 'Fits my 16-inch laptop and charger effortlessly with zero shoulder strain.',
    },
  ]);

  // Seed customer wishlist and 2 realistic orders so Order History & Admin Analytics are populated
  customer.wishlist = [products[1]._id, products[6]._id];
  await customer.save();

  await Order.insertMany([
    {
      orderNumber: 'ORD-261201-DEMO1',
      user: customer._id,
      items: [
        {
          product: products[0]._id,
          name: products[0].name,
          imageUrl: products[0].imageUrl,
          price: products[0].price,
          quantity: 1,
        },
        {
          product: products[11]._id,
          name: products[11].name,
          imageUrl: products[11].imageUrl,
          price: products[11].price,
          quantity: 2,
        },
      ],
      shippingAddress: {
        fullName: 'Priya Sharma',
        phone: '9876543210',
        street: '42 MG Road, Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
      },
      paymentMethod: 'CARD_DEMO',
      couponCode: 'WELCOME200',
      subtotal: 5997,
      discount: 200,
      tax: 290,
      totalAmount: 6087,
      status: 'Delivered',
    },
    {
      orderNumber: 'ORD-261204-DEMO2',
      user: customer._id,
      items: [
        {
          product: products[3]._id,
          name: products[3].name,
          imageUrl: products[3].imageUrl,
          price: products[3].price,
          quantity: 1,
        },
      ],
      shippingAddress: {
        fullName: 'Priya Sharma',
        phone: '9876543210',
        street: '42 MG Road, Indiranagar',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560038',
      },
      paymentMethod: 'COD',
      couponCode: null,
      subtotal: 2199,
      discount: 0,
      tax: 110,
      totalAmount: 2309,
      status: 'Processing',
    },
  ]);

  console.log('Seed complete!');
  console.log('Admin login:    admin@cartcraft.dev / Admin@123');
  console.log('Customer login: customer@cartcraft.dev / Pass@123');
  if (closeOnDone) {
    await mongoose.connection.close();
  }
}

if (require.main === module) {
  seedDatabase({ closeOnDone: true }).catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  });
}

module.exports = { seedDatabase };
