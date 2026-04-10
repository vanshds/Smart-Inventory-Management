require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const Product = require("../src/models/Product");
const Supplier = require("../src/models/Supplier");
const User = require("../src/models/User");
const Warehouse = require("../src/models/Warehouse");
const StockMovement = require("../src/models/StockMovement");

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to Atlas");

  // Clear existing
  await Promise.all([
    Product.deleteMany({}),
    Supplier.deleteMany({}),
    User.deleteMany({ email: "admin@stocksense.in" }),
    Warehouse.deleteMany({}),
    StockMovement.deleteMany({}),
  ]);

  // Warehouse
  const warehouse = await Warehouse.create({
    code: "WH-PUNE-01",
    name: "Pune Main Warehouse",
    address: "MIDC Industrial Area, Pune, Maharashtra 411019",
    is_active: true,
  });

  // Suppliers
  const [mgp, bosch] = await Supplier.insertMany([
    {
      code: "SUP001",
      name: "Mahindra Genuine Parts",
      contact: { name: "Rajesh Kumar", email: "rajesh@mgp.in", phone: "+91-9876543210" },
      address: { street: "MIDC Area", city: "Pune", state: "Maharashtra", pincode: "411019" },
      lead_time_days: 5,
      payment_terms: "Net30",
      performance: { on_time_rate: 0.95, fill_rate: 0.97, defect_rate: 0.02, score: 95 },
    },
    {
      code: "SUP002",
      name: "Bosch India",
      contact: { name: "Priya Sharma", email: "priya@bosch.in", phone: "+91-9123456789" },
      address: { street: "Hosur Road", city: "Bangalore", state: "Karnataka", pincode: "560068" },
      lead_time_days: 7,
      payment_terms: "Net30",
      performance: { on_time_rate: 0.98, fill_rate: 0.99, defect_rate: 0.01, score: 98 },
    },
  ]);

  // Admin user
  const admin = await User.create({
    name: "Vansh",
    email: "admin@stocksense.in",
    password: "Admin@123",
    role: "admin",
    warehouse_id: warehouse._id,
    is_active: true,
  });

  // Products
  const products = await Product.insertMany([
    { sku: "MH-ENG-001", name: "Scorpio Engine Oil Filter", category: "filters", unit: "piece", cost_price: 180, selling_price: 280, gst_rate: 18, primary_supplier_id: mgp._id, current_stock: 45, reorder_point: 10, reorder_qty: 50, lead_time_days: 5, location: { warehouse: "WH-PUNE-01", bin: "A-1" } },
    { sku: "MH-ENG-002", name: "Bolero Air Filter", category: "filters", unit: "piece", cost_price: 220, selling_price: 350, gst_rate: 18, primary_supplier_id: mgp._id, current_stock: 3, reorder_point: 8, reorder_qty: 30, lead_time_days: 5, location: { warehouse: "WH-PUNE-01", bin: "A-2" } },
    { sku: "MH-BRK-001", name: "Scorpio Brake Pad Set", category: "brakes", unit: "set", cost_price: 850, selling_price: 1200, gst_rate: 18, primary_supplier_id: mgp._id, current_stock: 0, reorder_point: 5, reorder_qty: 20, lead_time_days: 5, location: { warehouse: "WH-PUNE-01", bin: "B-1" } },
    { sku: "MH-SUS-001", name: "Bolero Shock Absorber Front", category: "suspension", unit: "piece", cost_price: 1200, selling_price: 1800, gst_rate: 18, primary_supplier_id: mgp._id, current_stock: 12, reorder_point: 4, reorder_qty: 10, lead_time_days: 7, location: { warehouse: "WH-PUNE-01", bin: "C-1" } },
    { sku: "MH-ELE-001", name: "Scorpio Alternator", category: "electrical", unit: "piece", cost_price: 4500, selling_price: 6500, gst_rate: 18, primary_supplier_id: bosch._id, current_stock: 6, reorder_point: 3, reorder_qty: 8, lead_time_days: 7, location: { warehouse: "WH-PUNE-01", bin: "D-1" } },
    { sku: "MH-ENG-003", name: "Thar Fuel Filter", category: "filters", unit: "piece", cost_price: 320, selling_price: 480, gst_rate: 18, primary_supplier_id: mgp._id, current_stock: 2, reorder_point: 6, reorder_qty: 25, lead_time_days: 5, location: { warehouse: "WH-PUNE-01", bin: "A-3" } },
    { sku: "BS-IGN-001", name: "Spark Plug Bosch Iridium", category: "electrical", unit: "piece", cost_price: 280, selling_price: 420, gst_rate: 18, primary_supplier_id: bosch._id, current_stock: 80, reorder_point: 20, reorder_qty: 100, lead_time_days: 7, location: { warehouse: "WH-PUNE-01", bin: "D-2" } },
    { sku: "MH-TRN-001", name: "Scorpio Clutch Plate", category: "transmission", unit: "piece", cost_price: 2200, selling_price: 3200, gst_rate: 18, primary_supplier_id: mgp._id, current_stock: 8, reorder_point: 3, reorder_qty: 10, lead_time_days: 6, location: { warehouse: "WH-PUNE-01", bin: "E-1" } },
    { sku: "MH-LUB-001", name: "Mahindra Gear Oil 90", category: "lubricants", unit: "litre", cost_price: 120, selling_price: 180, gst_rate: 18, primary_supplier_id: mgp._id, current_stock: 60, reorder_point: 15, reorder_qty: 50, lead_time_days: 4, location: { warehouse: "WH-PUNE-01", bin: "F-1" } },
    { sku: "MH-BOD-001", name: "Bolero Bumper Guard Front", category: "body", unit: "piece", cost_price: 3800, selling_price: 5500, gst_rate: 18, primary_supplier_id: mgp._id, current_stock: 4, reorder_point: 2, reorder_qty: 6, lead_time_days: 10, location: { warehouse: "WH-PUNE-01", bin: "G-1" } },
  ]);

  // Seed 30 days of stock movements for chart
  const movements = [];
  const now = new Date();
  for (let day = 29; day >= 0; day--) {
    const date = new Date(now);
    date.setDate(date.getDate() - day);
    // 1-3 sales per day on random products
    const salesCount = Math.floor(Math.random() * 3) + 1;
    for (let s = 0; s < salesCount; s++) {
      const prod = products[Math.floor(Math.random() * products.length)];
      const qty = Math.floor(Math.random() * 5) + 1;
      movements.push({
        product_id: prod._id,
        warehouse_id: warehouse._id,
        type: "sale",
        quantity: qty,
        stock_before: prod.current_stock + qty,
        stock_after: prod.current_stock,
        unit_price: prod.selling_price,
        total_value: qty * prod.selling_price,
        reference_type: "invoice",
        reference_id: `SO-${Date.now()}-${s}`,
        performed_by: admin._id,
        createdAt: date,
      });
    }
    // restock every 5 days
    if (day % 5 === 0) {
      const prod = products[Math.floor(Math.random() * products.length)];
      const qty = Math.floor(Math.random() * 20) + 10;
      movements.push({
        product_id: prod._id,
        warehouse_id: warehouse._id,
        type: "restock",
        quantity: qty,
        stock_before: prod.current_stock,
        stock_after: prod.current_stock + qty,
        unit_price: prod.cost_price,
        total_value: qty * prod.cost_price,
        reference_type: "purchase_order",
        reference_id: `PO-${Date.now()}`,
        performed_by: admin._id,
        createdAt: date,
      });
    }
  }
  await StockMovement.insertMany(movements);

  console.log("✅ Seeded: 2 suppliers, 1 admin, 10 products, 1 warehouse, movements");
  console.log("Login: admin@stocksense.in / Admin@123");
  process.exit(0);
}

seed().catch((err) => { console.error(err); process.exit(1); });
