const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const fetch = require('node-fetch');
const { db } = require('../config/database');
const { generateToken } = require('../middleware/auth');

const DEFAULT_CATEGORIES = [
  { name: 'Travel', description: 'Flights, trains, taxis, fuel' },
  { name: 'Accommodation', description: 'Hotels, serviced apartments' },
  { name: 'Meals & Entertainment', description: 'Business meals, client entertainment' },
  { name: 'Office Supplies', description: 'Stationery, equipment' },
  { name: 'Software & Subscriptions', description: 'SaaS tools, licenses' },
  { name: 'Training & Education', description: 'Courses, books, conferences' },
  { name: 'Marketing', description: 'Ads, promotional materials' },
  { name: 'Miscellaneous', description: 'Other business expenses' },
];

async function getCurrencyForCountry(countryName) {
  try {
    const res = await fetch(`https://restcountries.com/v3.1/name/${encodeURIComponent(countryName)}?fields=currencies`);
    if (!res.ok) throw new Error('API error');
    const data = await res.json();
    const currencies = data[0]?.currencies;
    if (!currencies) throw new Error('No currency data');
    const code = Object.keys(currencies)[0];
    const symbol = currencies[code]?.symbol || code;
    return { code, symbol };
  } catch {
    return { code: 'USD', symbol: '$' };
  }
}

async function signup(req, res) {
  const { companyName, country, adminName, adminEmail, adminPassword } = req.body;
  if (!companyName || !country || !adminName || !adminEmail || !adminPassword) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail);
  if (existing) return res.status(409).json({ error: 'Email already registered' });

  const { code: currencyCode, symbol: currencySymbol } = await getCurrencyForCountry(country);

  const companyId = uuidv4();
  const adminId = uuidv4();
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const insertCompany = db.prepare(`
    INSERT INTO companies (id, name, country, currency_code, currency_symbol)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertUser = db.prepare(`
    INSERT INTO users (id, company_id, name, email, password_hash, role)
    VALUES (?, ?, ?, ?, ?, 'admin')
  `);

  const insertCategory = db.prepare(`
    INSERT INTO expense_categories (id, company_id, name, description) VALUES (?, ?, ?, ?)
  `);

  const insertFlow = db.prepare(`
    INSERT INTO approval_flows (id, company_id, name, steps, threshold_percent)
    VALUES (?, ?, ?, ?, ?)
  `);

  const setup = db.transaction(() => {
    insertCompany.run(companyId, companyName, country, currencyCode, currencySymbol);
    insertUser.run(adminId, companyId, adminName, adminEmail, passwordHash);
    for (const cat of DEFAULT_CATEGORIES) {
      insertCategory.run(uuidv4(), companyId, cat.name, cat.description);
    }
    const defaultSteps = JSON.stringify([
      { role: 'manager', label: 'Manager Review' },
      { role: 'finance', label: 'Finance Review' },
      { role: 'director', label: 'Director Approval' },
    ]);
    insertFlow.run(uuidv4(), companyId, 'Standard Flow', defaultSteps, 60);
  });

  setup();

  const token = generateToken(adminId);
  const user = db.prepare('SELECT id, name, email, role, company_id FROM users WHERE id = ?').get(adminId);
  const company = db.prepare('SELECT * FROM companies WHERE id = ?').get(companyId);

  res.status(201).json({ token, user, company });
}

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email and password required' });

  const user = db.prepare('SELECT * FROM users WHERE email = ? AND is_active = 1').get(email);
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return res.status(401).json({ error: 'Invalid credentials' });

  const company = db.prepare('SELECT * FROM companies WHERE id = ?').get(user.company_id);
  const token = generateToken(user.id);

  const { password_hash, ...safeUser } = user;
  res.json({ token, user: safeUser, company });
}

function getMe(req, res) {
  const { password_hash, ...safeUser } = req.user;
  const company = db.prepare('SELECT * FROM companies WHERE id = ?').get(req.user.company_id);
  res.json({ user: safeUser, company });
}

module.exports = { signup, login, getMe };
