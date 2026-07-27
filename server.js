import dotenv from 'dotenv';
import express from 'express';
import pg from 'pg';
import { fileURLToPath } from 'url';
import path from 'path';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Enable CORS and Request Logging middleware
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

const { Pool } = pg;

// Establish PostgreSQL database connection pool
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL && (process.env.DATABASE_URL.includes('sslmode=') || process.env.DATABASE_URL.includes('neon.tech'))
    ? { rejectUnauthorized: false }
    : false
});

// Test PostgreSQL connection
pool.connect((err, client, release) => {
  if (err) {
    console.error('Error connecting to PostgreSQL database:', err.message);
  } else {
    console.log('Connected to the PostgreSQL database.');
    release();
  }
});

function toCamel(obj) {
  if (!obj) return obj;
  if (Array.isArray(obj)) return obj.map(toCamel);
  const newObj = {};
  for (const key of Object.keys(obj)) {
    let newKey = key;
    if (key === 'createdat') newKey = 'createdAt';
    else if (key === 'customerid') newKey = 'customerId';
    else if (key === 'vehicleid') newKey = 'vehicleId';
    else if (key === 'loadcount') newKey = 'loadCount';
    else if (key === 'workinghours') newKey = 'workingHours';
    else if (key === 'bookingid') newKey = 'bookingId';
    newObj[newKey] = obj[key];
  }
  return newObj;
}

// Database wrapper functions that return Promises using PG Pool
const dbRun = async (sql, params = []) => {
  return await pool.query(sql, params);
};

const dbAll = async (sql, params = []) => {
  const res = await pool.query(sql, params);
  return toCamel(res.rows);
};

const dbGetOne = async (sql, params = []) => {
  const res = await pool.query(sql, params);
  return toCamel(res.rows[0]) || null;
};

// Initialize DB schema and seed data
async function initDb() {
  await dbRun(`CREATE TABLE IF NOT EXISTS vehicles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    number TEXT NOT NULL,
    type TEXT NOT NULL,
    status TEXT NOT NULL,
    createdAt TEXT NOT NULL
  )`);

  await dbRun(`CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    mobile TEXT NOT NULL,
    address TEXT NOT NULL,
    createdAt TEXT NOT NULL
  )`);

  await dbRun(`CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    customerId TEXT NOT NULL,
    vehicleId TEXT NOT NULL,
    date TEXT NOT NULL,
    location TEXT NOT NULL,
    material TEXT NOT NULL,
    loadCount INTEGER NOT NULL,
    workingHours DOUBLE PRECISION NOT NULL,
    amount DOUBLE PRECISION NOT NULL,
    status TEXT NOT NULL,
    createdAt TEXT NOT NULL
  )`);

  await dbRun(`CREATE TABLE IF NOT EXISTS drivers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    mobile TEXT NOT NULL,
    vehicleId TEXT,
    createdAt TEXT NOT NULL
  )`);

  await dbRun(`CREATE TABLE IF NOT EXISTS income (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    customerId TEXT NOT NULL,
    vehicleId TEXT NOT NULL,
    amount DOUBLE PRECISION NOT NULL,
    bookingId TEXT,
    createdAt TEXT NOT NULL
  )`);

  await dbRun(`CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    type TEXT NOT NULL,
    amount DOUBLE PRECISION NOT NULL,
    createdAt TEXT NOT NULL
  )`);

  await dbRun(`CREATE TABLE IF NOT EXISTS admin_users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    username TEXT NOT NULL,
    password TEXT,
    mobile TEXT,
    email TEXT,
    role TEXT NOT NULL,
    status TEXT NOT NULL,
    createdAt TEXT NOT NULL
  )`);

  try { await dbRun(`ALTER TABLE admin_users ADD COLUMN password TEXT`); } catch(e) {}
  try { await dbRun(`ALTER TABLE admin_users ADD COLUMN mobile TEXT`); } catch(e) {}
  try { await dbRun(`ALTER TABLE admin_users ADD COLUMN email TEXT`); } catch(e) {}

  // Check if DB is empty to run seed data
  const vehicleCount = await dbGetOne('SELECT COUNT(*) as count FROM vehicles');
  if (vehicleCount && Number(vehicleCount.count) === 0) {
    console.log('Database empty. Seeding initial data...');
    await seedData();
  } else {
    // Ensure admin_users table has initial admins if empty
    try {
      const adminCount = await dbGetOne('SELECT COUNT(*) as count FROM admin_users');
      if (adminCount && Number(adminCount.count) === 0) {
        console.log('Admin users empty. Seeding default admin accounts...');
        const uid = (prefix) => prefix + '_' + Math.random().toString(36).slice(2, 11);
        const initialAdmins = [
          { id: uid('admin_users'), name: 'Surya Admin', username: 'admin', password: 'admin123', mobile: '9876543210', email: 'admin@suryatransport.com', role: 'Super Admin', status: 'Active', createdAt: new Date().toISOString() },
          { id: uid('admin_users'), name: 'Office Manager', username: 'manager', password: 'manager123', mobile: '9444112233', email: 'manager@suryatransport.com', role: 'Manager', status: 'Active', createdAt: new Date().toISOString() }
        ];
        for (const u of initialAdmins) {
          await dbRun(
            'INSERT INTO admin_users (id, name, username, password, mobile, email, role, status, createdAt) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
            [u.id, u.name, u.username, u.password || '', u.mobile || '', u.email || '', u.role, u.status, u.createdAt]
          );
        }
      }
    } catch (e) {
      console.error('Error seeding admin_users:', e.message);
    }
  }
}

async function seedData() {
  const uid = (prefix) => prefix + '_' + Math.random().toString(36).slice(2, 11);

  // 1. Vehicles
  const vehicles = [
    { id: uid('vehicles'), name: 'Tata Tipper - 1', number: 'TN 09 AX 4521', type: 'Tipper-2', status: 'Available', createdAt: new Date().toISOString() },
    { id: uid('vehicles'), name: 'Tata Tipper - 2', number: 'TN 09 AX 7732', type: 'Tipper-4', status: 'Available', createdAt: new Date().toISOString() },
    { id: uid('vehicles'), name: 'JCB 3DX', number: 'TN 22 BJ 1190', type: 'JCB', status: 'Available', createdAt: new Date().toISOString() },
    { id: uid('vehicles'), name: 'JCB 3DX Backhoe', number: 'TN 22 BJ 5564', type: 'JCB', status: 'Booked', createdAt: new Date().toISOString() },
    { id: uid('vehicles'), name: 'Ashok Leyland Tipper', number: 'TN 09 CK 8843', type: 'Tipper-2', status: 'Available', createdAt: new Date().toISOString() }
  ];

  for (const v of vehicles) {
    await dbRun(
      'INSERT INTO vehicles (id, name, number, type, status, createdAt) VALUES ($1, $2, $3, $4, $5, $6)',
      [v.id, v.name, v.number, v.type, v.status, v.createdAt]
    );
  }

  // 2. Customers
  const customers = [
    { id: uid('customers'), name: 'Murugan Constructions', mobile: '9444112233', address: 'Velachery, Chennai', createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'R. Saravanan', mobile: '9876501234', address: 'Tambaram, Chennai', createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Lakshmi Builders', mobile: '9123456780', address: 'Porur, Chennai', createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Adyar Infrastructure', mobile: '9345678901', address: 'Adyar, Chennai', createdAt: new Date().toISOString() },
    { id: uid('customers'), name: 'Balaji Contractors', mobile: '9456789012', address: 'Guindy, Chennai', createdAt: new Date().toISOString() }
  ];

  for (const c of customers) {
    await dbRun(
      'INSERT INTO customers (id, name, mobile, address, createdAt) VALUES ($1, $2, $3, $4, $5)',
      [c.id, c.name, c.mobile, c.address, c.createdAt]
    );
  }

  // 3. Drivers
  const drivers = [
    { id: uid('drivers'), name: 'Kumar', mobile: '9988776655', vehicleId: vehicles[0].id, createdAt: new Date().toISOString() },
    { id: uid('drivers'), name: 'Selvam', mobile: '9871234560', vehicleId: vehicles[3].id, createdAt: new Date().toISOString() },
    { id: uid('drivers'), name: 'Raja', mobile: '9000011122', vehicleId: '', createdAt: new Date().toISOString() }
  ];

  for (const d of drivers) {
    await dbRun(
      'INSERT INTO drivers (id, name, mobile, vehicleId, createdAt) VALUES ($1, $2, $3, $4, $5)',
      [d.id, d.name, d.mobile, d.vehicleId, d.createdAt]
    );
  }

  // 4. Bookings, Income, and Expenses (dynamic seed matching db.js)
  const locations = [
    'Velachery Site - Phase 2', 'Porur Layout Excavation', 'Tambaram Road Project',
    'Guindy Metro Station Site', 'Adyar Building Groundwork', 'OMR IT Park Extension',
    'ECR Villa Construction', 'Koyambedu Yard Leveling', 'Maduravoyal Flyover Base'
  ];

  const materialsList = [
    'குண்டு கல்', 'பங்கர் வேஸ்ட்', 'டஸ்ட்', 'பிரேம்மரி டஸ்ட்', 'ரேட்மிஸ்',
    '1/4 ஜல்லி', '1/2 ஜல்லி', '3/4 ஜல்லி', '1 1/2ஜல்லி', 'குவாரி வேஸ்ட்',
    'சரல்', 'கருப்பு B M sand', 'கருப்பு P M sand Nice', 'வெள்ளை M sand',
    'வெள்ளை P sand Nice', 'கருப்பு M sand வேஸ்ட்', 'வெள்ளை M sand வேஸ்ட்',
    'செங்கல்', 'ஹாலோ பிளாக் 4,6,8 size', 'பிலே ஆஷ்', 'பேவேர் பிளாக்',
    'வேட் லெஸ் பிளாக்', 'லாக் பிரிக்ஸ்', 'கடப்பா கல்', 'சுடு தலக்கல்',
    'குளிங் தலக்கல்', 'None'
  ];

  const expenseTypes = [
    'Diesel', 'Vehicle Service', 'Driver Salary', 'Spare Parts',
    'Tyre Replacement', 'Insurance', 'Toll / Permit', 'Other'
  ];

  for (let i = 1; i <= 30; i++) {
    const day = (i * 3) % 28 + 1;
    const month = (i % 2 === 0) ? '05' : '06';
    const dateStr = `2026-${month}-${day.toString().padStart(2, '0')}`;

    const customer = customers[i % customers.length];
    const vehicle = vehicles[i % vehicles.length];
    const amount = 5000 + (i * 500);
    const status = (i % 3 === 0) ? 'Pending' : 'Completed';

    const isJCB = vehicle && vehicle.type === 'JCB';
    const bId = uid('bookings');

    await dbRun(
      `INSERT INTO bookings (id, customerId, vehicleId, date, location, material, loadCount, workingHours, amount, status, createdAt)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        bId, customer.id, vehicle.id, dateStr, locations[i % locations.length],
        isJCB ? 'None' : materialsList[i % materialsList.length],
        isJCB ? 0 : (i % 4) + 1,
        isJCB ? (8 + (i % 3) * 0.5) : 0,
        amount, status, new Date(dateStr + 'T10:00:00Z').toISOString()
      ]
    );

    if (status === 'Completed') {
      await dbRun(
        'INSERT INTO income (id, date, customerId, vehicleId, amount, bookingId, createdAt) VALUES ($1, $2, $3, $4, $5, $6, $7)',
        [
          uid('income'), dateStr, customer.id, vehicle.id, amount, bId,
          new Date(dateStr + 'T10:05:00Z').toISOString()
        ]
      );
    }

    const expAmount = 1500 + (i * 250);
    await dbRun(
      'INSERT INTO expenses (id, date, type, amount, createdAt) VALUES ($1, $2, $3, $4, $5)',
      [
        uid('expenses'), dateStr, expenseTypes[i % expenseTypes.length], expAmount,
        new Date(dateStr + 'T12:00:00Z').toISOString()
      ]
    );
  }

  // 5. Admin Users
  const adminUsers = [
    { id: uid('admin_users'), name: 'Surya Admin', username: 'admin', password: 'admin123', mobile: '9876543210', email: 'admin@suryatransport.com', role: 'Super Admin', status: 'Active', createdAt: new Date().toISOString() },
    { id: uid('admin_users'), name: 'Office Manager', username: 'manager', password: 'manager123', mobile: '9444112233', email: 'manager@suryatransport.com', role: 'Manager', status: 'Active', createdAt: new Date().toISOString() }
  ];

  for (const u of adminUsers) {
    await dbRun(
      'INSERT INTO admin_users (id, name, username, password, mobile, email, role, status, createdAt) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)',
      [u.id, u.name, u.username, u.password || '', u.mobile || '', u.email || '', u.role, u.status, u.createdAt]
    );
  }

  console.log('Seeding completed successfully.');
}

// ----------------- GENERIC API CONTROLLER UTILITIES -----------------

function makeRoutes(resource, columns) {
  // GET List
  app.get(`/api/${resource}`, async (req, res) => {
    try {
      const rows = await dbAll(`SELECT * FROM ${resource} ORDER BY createdAt DESC`);
      res.json(rows);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // GET One
  app.get(`/api/${resource}/:id`, async (req, res) => {
    try {
      const row = await dbGetOne(`SELECT * FROM ${resource} WHERE id = $1`, [req.params.id]);
      if (!row) return res.status(404).json({ error: 'Not found' });
      res.json(row);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // POST Insert
  app.post(`/api/${resource}`, async (req, res) => {
    try {
      const record = req.body;
      record.id = record.id || `${resource}_` + Math.random().toString(36).slice(2, 11);
      record.createdAt = record.createdAt || new Date().toISOString();

      const insertCols = ['id', ...columns, 'createdAt'];
      const placeholders = insertCols.map((_, index) => `$${index + 1}`).join(', ');
      const values = insertCols.map(col => record[col] ?? '');

      await dbRun(
        `INSERT INTO ${resource} (${insertCols.join(', ')}) VALUES (${placeholders})`,
        values
      );
      res.status(201).json(record);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // PUT Update
  app.put(`/api/${resource}/:id`, async (req, res) => {
    try {
      const patch = req.body;
      const existing = await dbGetOne(`SELECT * FROM ${resource} WHERE id = $1`, [req.params.id]);
      if (!existing) return res.status(404).json({ error: 'Not found' });

      const updated = { ...existing, ...patch };
      const setClause = columns.map((col, index) => `${col} = $${index + 1}`).join(', ');
      const values = columns.map(col => updated[col] ?? '');

      await dbRun(
        `UPDATE ${resource} SET ${setClause} WHERE id = $${columns.length + 1}`,
        [...values, req.params.id]
      );
      res.json(updated);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  // DELETE
  app.delete(`/api/${resource}/:id`, async (req, res) => {
    try {
      await dbRun(`DELETE FROM ${resource} WHERE id = $1`, [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });
}

// Generate API endpoints for all resources
makeRoutes('vehicles', ['name', 'number', 'type', 'status']);
makeRoutes('customers', ['name', 'mobile', 'address']);
makeRoutes('bookings', ['customerId', 'vehicleId', 'date', 'location', 'material', 'loadCount', 'workingHours', 'amount', 'status']);
makeRoutes('drivers', ['name', 'mobile', 'vehicleId']);
makeRoutes('income', ['date', 'customerId', 'vehicleId', 'amount', 'bookingId']);
makeRoutes('expenses', ['date', 'type', 'amount']);
makeRoutes('admin_users', ['name', 'username', 'password', 'mobile', 'email', 'role', 'status']);

// Debug database endpoint
app.get('/api/debug-db', async (req, res) => {
  try {
    const tables = ['vehicles', 'customers', 'bookings', 'drivers', 'income', 'expenses', 'admin_users'];
    const result = {};
    for (const table of tables) {
      const rows = await dbAll(`SELECT * FROM ${table}`);
      result[table] = {
        count: rows.length,
        rows: rows.slice(0, 5)
      };
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve static frontend assets
app.use(express.static(__dirname));

// Redirect root to index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// Run server initialization
initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Server is running at http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error('Failed to initialize database schema:', err);
  });
