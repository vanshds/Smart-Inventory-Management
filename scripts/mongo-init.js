db = db.getSiblingDB('stocksense');

// Create collections
db.createCollection('products');
db.createCollection('stock_movements');
db.createCollection('purchase_orders');
db.createCollection('users');
db.createCollection('suppliers');
db.createCollection('warehouses');

// Indexes
db.products.createIndex({ sku: 1 }, { unique: true });
db.products.createIndex({ name: "text", sku: "text" });
db.products.createIndex({ category: 1 });

db.stock_movements.createIndex({ product_id: 1, created_at: 1 });
db.stock_movements.createIndex({ type: 1 });

db.purchase_orders.createIndex({ status: 1 });
db.purchase_orders.createIndex({ supplier_id: 1 });

db.users.createIndex({ email: 1 }, { unique: true });

// Seed Data
// 1. Users
db.users.insertMany([
  {
    name: 'Admin User',
    email: 'admin@stocksense.in',
    password: '$2b$12$Z0G/D.OQO.U.7/M86wJ88uH2P8WExq7Lq/QfOHT.V7vW.3OxgR87m', // Admin@123 (bcrypt 12)
    role: 'admin',
    is_active: true,
    created_at: new Date(),
    updated_at: new Date()
  }
]);

// 2. Suppliers
const supplier1 = ObjectId();
const supplier2 = ObjectId();

db.suppliers.insertMany([
  {
    _id: supplier1,
    code: 'SUP-MGP',
    name: 'Mahindra Genuine Parts',
    contact: { name: 'Rahul Sharma', email: 'rahul@mgp.in', phone: '9876543210' },
    address: { street: 'MIDC', city: 'Pune', state: 'Maharashtra', pincode: '411018' },
    lead_time_days: 5,
    payment_terms: 'Net30',
    performance: { on_time_rate: 95, fill_rate: 98, defect_rate: 1, score: 96 },
    is_active: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    _id: supplier2,
    code: 'SUP-BOSCH',
    name: 'Bosch India',
    contact: { name: 'Priya Singh', email: 'priya@bosch.in', phone: '9876543211' },
    address: { street: 'Electronic City', city: 'Bangalore', state: 'Karnataka', pincode: '560100' },
    lead_time_days: 7,
    payment_terms: 'Net45',
    performance: { on_time_rate: 92, fill_rate: 95, defect_rate: 0.5, score: 94 },
    is_active: true,
    createdAt: new Date(),
    updatedAt: new Date()
  }
]);

// 3. Products
// 10 realistic Indian automotive spare parts. Some with low stock for dashboard demo
db.products.insertMany([
  {
    name: 'Mahindra Scorpio Front Brake Pad Set',
    sku: 'MH-BRK-001',
    description: 'Genuine OEM Front Brake Pad Set for Mahindra Scorpio (2014-2022)',
    category: 'Brakes',
    unit: 'set',
    cost_price: 1800,
    selling_price: 2400,
    gst_rate: 18,
    primary_supplier_id: supplier1,
    current_stock: 40,
    reserved_stock: 0,
    min_stock: 10,
    reorder_point: 20,
    reorder_qty: 50,
    lead_time_days: 5,
    avg_daily_sales: 2,
    safety_stock: 10,
    days_to_stockout: 20,
    abc_class: 'A',
    xyz_class: 'X',
    location: { warehouse: 'WH-PUNE-01', bin: 'A-12' },
    is_active: true,
    created_at: new Date(),
    updated_at: new Date()
  },
  {
    name: 'Bosch Oil Filter - Bolero DI',
    sku: 'BO-OIL-001',
    description: 'Bosch Oil Filter for Mahindra Bolero DI Engines',
    category: 'Filters',
    unit: 'piece',
    cost_price: 150,
    selling_price: 250,
    gst_rate: 18,
    primary_supplier_id: supplier2,
    current_stock: 8, // Low Stock! (ROP = 15)
    reserved_stock: 0,
    min_stock: 5,
    reorder_point: 15,
    reorder_qty: 100,
    lead_time_days: 7,
    avg_daily_sales: 3,
    safety_stock: 20,
    days_to_stockout: 2,
    abc_class: 'B',
    xyz_class: 'X',
    location: { warehouse: 'WH-PUNE-01', bin: 'B-04' },
    is_active: true,
    created_at: new Date(),
    updated_at: new Date()
  },
  {
    name: 'Mahindra XUV500 Clutch Assembly',
    sku: 'MH-CLT-001',
    description: 'Complete Clutch Plate and Pressure Plate Assembly',
    category: 'Transmission',
    unit: 'set',
    cost_price: 4500,
    selling_price: 6000,
    gst_rate: 28,
    primary_supplier_id: supplier1,
    current_stock: 2, // Low Stock!
    reserved_stock: 0,
    min_stock: 2,
    reorder_point: 5,
    reorder_qty: 10,
    lead_time_days: 5,
    avg_daily_sales: 0.5,
    safety_stock: 2,
    days_to_stockout: 4,
    abc_class: 'A',
    xyz_class: 'Y',
    location: { warehouse: 'WH-PUNE-01', bin: 'H-01' },
    is_active: true,
    created_at: new Date(),
    updated_at: new Date()
  },
  {
    name: 'Bosch H4 Halogen Headlight Bulb 55/60W',
    sku: 'BO-LGT-001',
    description: 'Standard H4 Halogen Bulb for universal fit',
    category: 'Electrical',
    unit: 'piece',
    cost_price: 80,
    selling_price: 150,
    gst_rate: 18,
    primary_supplier_id: supplier2,
    current_stock: 120,
    reserved_stock: 5,
    min_stock: 20,
    reorder_point: 50,
    reorder_qty: 200,
    lead_time_days: 7,
    avg_daily_sales: 5,
    safety_stock: 35,
    days_to_stockout: 24,
    abc_class: 'C',
    xyz_class: 'X',
    location: { warehouse: 'WH-PUNE-01', bin: 'C-08' },
    is_active: true,
    created_at: new Date(),
    updated_at: new Date()
  },
  {
    name: 'Mahindra Thar CRDe Air Filter',
    sku: 'MH-AIR-001',
    description: 'OEM Air Filter for Thar CRDe',
    category: 'Filters',
    unit: 'piece',
    cost_price: 450,
    selling_price: 650,
    gst_rate: 18,
    primary_supplier_id: supplier1,
    current_stock: 0, // Out of Stock!
    reserved_stock: 0,
    min_stock: 5,
    reorder_point: 10,
    reorder_qty: 40,
    lead_time_days: 5,
    avg_daily_sales: 1,
    safety_stock: 10,
    days_to_stockout: 0,
    abc_class: 'B',
    xyz_class: 'X',
    location: { warehouse: 'WH-PUNE-01', bin: 'B-06' },
    is_active: true,
    created_at: new Date(),
    updated_at: new Date()
  },
  {
    name: 'Bosch Front Wiper Blade 24"',
    sku: 'BO-WPR-024',
    description: 'Bosch Clear Advantage Wiper Blade 24 inch',
    category: 'Accessories',
    unit: 'piece',
    cost_price: 250,
    selling_price: 400,
    gst_rate: 18,
    primary_supplier_id: supplier2,
    current_stock: 45,
    reserved_stock: 0,
    min_stock: 15,
    reorder_point: 25,
    reorder_qty: 100,
    lead_time_days: 7,
    avg_daily_sales: 1.5,
    safety_stock: 20,
    days_to_stockout: 30,
    abc_class: 'B',
    xyz_class: 'Y',
    location: { warehouse: 'WH-PUNE-01', bin: 'D-02' },
    is_active: true,
    created_at: new Date(),
    updated_at: new Date()
  },
  {
    name: 'Mahindra Engine Mount - Scorpio',
    sku: 'MH-MNT-001',
    description: 'Engine Mounting Rubber for Mahindra Scorpio',
    category: 'Engine',
    unit: 'piece',
    cost_price: 1200,
    selling_price: 1800,
    gst_rate: 28,
    primary_supplier_id: supplier1,
    current_stock: 12, // Low stock
    reserved_stock: 0,
    min_stock: 5,
    reorder_point: 15,
    reorder_qty: 30,
    lead_time_days: 5,
    avg_daily_sales: 0.8,
    safety_stock: 10,
    days_to_stockout: 15,
    abc_class: 'A',
    xyz_class: 'Z',
    location: { warehouse: 'WH-PUNE-01', bin: 'F-14' },
    is_active: true,
    created_at: new Date(),
    updated_at: new Date()
  },
  {
    name: 'Bosch Fuel Pump - Universal',
    sku: 'BO-PMP-001',
    description: 'High Pressure Electric Fuel Pump',
    category: 'Fuel System',
    unit: 'piece',
    cost_price: 2200,
    selling_price: 3300,
    gst_rate: 28,
    primary_supplier_id: supplier2,
    current_stock: 25,
    reserved_stock: 2,
    min_stock: 5,
    reorder_point: 10,
    reorder_qty: 20,
    lead_time_days: 7,
    avg_daily_sales: 0.4,
    safety_stock: 8,
    days_to_stockout: 60,
    abc_class: 'B',
    xyz_class: 'Y',
    location: { warehouse: 'WH-PUNE-01', bin: 'E-03' },
    is_active: true,
    created_at: new Date(),
    updated_at: new Date()
  },
  {
    name: 'Mahindra Bolero Rear Bumper',
    sku: 'MH-BMP-002',
    description: 'OEM Rear Bumper Assembly',
    category: 'Body',
    unit: 'piece',
    cost_price: 3500,
    selling_price: 5200,
    gst_rate: 28,
    primary_supplier_id: supplier1,
    current_stock: 5, // Low stock
    reserved_stock: 1,
    min_stock: 2,
    reorder_point: 8,
    reorder_qty: 15,
    lead_time_days: 10,
    avg_daily_sales: 0.2,
    safety_stock: 5,
    days_to_stockout: 25,
    abc_class: 'A',
    xyz_class: 'Z',
    location: { warehouse: 'WH-PUNE-01', bin: 'J-05' },
    is_active: true,
    created_at: new Date(),
    updated_at: new Date()
  },
  {
    name: 'Bosch Spark Plug Super Plus',
    sku: 'BO-SPK-001',
    description: 'Bosch Yttrium Spark Plug',
    category: 'Ignition',
    unit: 'piece',
    cost_price: 60,
    selling_price: 110,
    gst_rate: 18,
    primary_supplier_id: supplier2,
    current_stock: 300,
    reserved_stock: 20,
    min_stock: 50,
    reorder_point: 100,
    reorder_qty: 500,
    lead_time_days: 7,
    avg_daily_sales: 10,
    safety_stock: 70,
    days_to_stockout: 30,
    abc_class: 'C',
    xyz_class: 'X',
    location: { warehouse: 'WH-PUNE-01', bin: 'A-01' },
    is_active: true,
    created_at: new Date(),
    updated_at: new Date()
  }
]);

// Seed some 30-day movement history for the dashboard chart
const products = db.products.find().toArray();
const movements = [];
const now = new Date();

// Generate 50 random movements over the last 30 days
for (let i = 0; i < 50; i++) {
  const product = products[Math.floor(Math.random() * products.length)];
  const isSale = Math.random() > 0.3; // 70% sales, 30% restocks
  const qty = isSale ? Math.floor(Math.random() * 5) + 1 : Math.floor(Math.random() * 50) + 10;
  
  const date = new Date(now);
  date.setDate(date.getDate() - Math.floor(Math.random() * 30));
  
  movements.push({
    product_id: product._id,
    type: isSale ? 'sale' : 'restock',
    quantity: qty,
    stock_before: 0, // Mocked for seed
    stock_after: 0, // Mocked for seed
    unit_price: isSale ? product.selling_price : product.cost_price,
    total_value: qty * (isSale ? product.selling_price : product.cost_price),
    reference_type: isSale ? 'invoice' : 'purchase_order',
    reference_id: `REF-${Math.floor(Math.random() * 10000)}`,
    performed_by: 'seed_script',
    createdAt: date
  });
}

db.stock_movements.insertMany(movements);
print("Database seeding completed!");
