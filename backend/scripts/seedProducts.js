const mongoose = require('mongoose');

const Product = require('../src/models/Product');
const Supplier = require('../src/models/Supplier');
require('dotenv').config();

const categories = ['Electronics', 'Accessories', 'Audio', 'Wearables', 'Gaming', 'Computers', 'Photography', 'Smart Home'];

const generateProduct = (i, primarySupplierId) => {
  const category = categories[Math.floor(Math.random() * categories.length)];
  const selling_price = parseFloat((Math.random() * 4900 + 100).toFixed(2)); // 100 - 5000
  const cost_price = parseFloat((selling_price * (Math.random() * 0.2 + 0.5)).toFixed(2)); // 50-70% of selling price
  const avg_daily_sales = parseFloat((Math.random() * 5).toFixed(2)); // 0 - 5
  const current_stock = Math.floor(Math.random() * 100); // 0 - 100
  const lead_time_days = Math.floor(Math.random() * 10) + 1; // 1 - 10
  const safety_stock = Math.floor(avg_daily_sales * 3); // 3 days safety buffer
  const reorder_point = Math.ceil((avg_daily_sales * lead_time_days) + safety_stock);

  return {
    sku: `SKU-${String(i).padStart(4, '0')}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`,
    name: `Premium ${category} Model ${i}`,
    description: `High quality ${category} product ideal for daily use.`,
    category,
    cost_price,
    selling_price,
    current_stock,
    lead_time_days,
    reorder_point,
    avg_daily_sales,
    safety_stock,
    primary_supplier_id: primarySupplierId,
    days_to_stockout: avg_daily_sales > 0 ? Math.floor(current_stock / avg_daily_sales) : 999,
    is_active: true
  };
};

const seedProducts = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/stocksense';
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB');

    let supplier = await Supplier.findOne();
    if (!supplier) {
        supplier = await Supplier.create({
            name: 'Default Alpha Supplier',
            email: 'alpha@supplier.com',
            phone: '1234567890',
            address: '123 Tech Lane',
            score: { reliability: 95, quality: 90, pricing: 85 }
        });
        console.log('Created missing default supplier');
    }

    const currentCount = await Product.countDocuments();
    if (currentCount >= 100) {
      console.log(`Database already has ${currentCount} products.`);
      // Optionally delete or just append? Let's just create until we have 100
      console.log('Clearing old products to seed 100 clean records...');
      await Product.deleteMany({});
    }

    const productsToInsert = [];
    for (let i = 1; i <= 100; i++) {
        productsToInsert.push(generateProduct(i, supplier._id));
    }

    await Product.insertMany(productsToInsert);
    console.log('Successfully seeded 100 products!');

    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedProducts();
