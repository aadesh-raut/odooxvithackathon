const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const { db } = require('../config/database');

function getUsers(req, res) {
  const users = db.prepare(
    'SELECT id, name, email, role, is_active, created_at FROM users WHERE company_id = ? ORDER BY created_at DESC'
  ).all(req.user.company_id);
  res.json(users);
}

async function createUser(req, res) {
  const { name, email, password, role } = req.body;
  const validRoles = ['admin', 'manager', 'finance', 'director', 'employee'];
  if (!name || !email || !password || !validRoles.includes(role)) {
    return res.status(400).json({ error: 'Invalid user data' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(409).json({ error: 'Email already exists' });

  const userId = uuidv4();
  const passwordHash = await bcrypt.hash(password, 12);
  db.prepare(`
    INSERT INTO users (id, company_id, name, email, password_hash, role)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(userId, req.user.company_id, name, email, passwordHash, role);

  res.status(201).json(db.prepare('SELECT id, name, email, role, is_active FROM users WHERE id = ?').get(userId));
}

function updateUser(req, res) {
  const { role, is_active } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE id = ? AND company_id = ?')
    .get(req.params.userId, req.user.company_id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  db.prepare('UPDATE users SET role = ?, is_active = ? WHERE id = ?')
    .run(role || user.role, is_active !== undefined ? is_active : user.is_active, user.id);

  res.json({ message: 'User updated' });
}

function getCompanyStats(req, res) {
  const { company_id } = req.user;
  const company = db.prepare('SELECT * FROM companies WHERE id = ?').get(company_id);
  const userCount = db.prepare('SELECT COUNT(*) as count FROM users WHERE company_id = ?').get(company_id);
  const expenseStats = db.prepare(`
    SELECT status, COUNT(*) as count, COALESCE(SUM(amount),0) as total
    FROM expenses WHERE company_id = ? GROUP BY status
  `).all(company_id);
  const topSpenders = db.prepare(`
    SELECT u.name, u.role, COUNT(*) as count, COALESCE(SUM(e.amount),0) as total
    FROM expenses e JOIN users u ON e.submitted_by = u.id
    WHERE e.company_id = ? GROUP BY u.id ORDER BY total DESC LIMIT 5
  `).all(company_id);

  res.json({ company, userCount, expenseStats, topSpenders });
}

module.exports = { getUsers, createUser, updateUser, getCompanyStats };
