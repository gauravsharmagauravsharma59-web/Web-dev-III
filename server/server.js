require('dotenv').config();
const app = require('./app');
const connectDB = require('./config/db');
const Product = require('./models/Product');
const { seedDatabase } = require('./scripts/seed');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    console.log('Connected to MongoDB');

    if (process.env.SEED_ON_EMPTY === 'true') {
      const count = await Product.countDocuments();
      if (count === 0) {
        console.log('Empty catalog detected. Seeding initial demo data...');
        await seedDatabase({ closeOnDone: false });
      }
    }

    app.listen(PORT, () => {
      console.log(`CartCraft API server running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
