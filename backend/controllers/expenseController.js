const { v4: uuidv4 } = require('uuid');
const fetch = require('node-fetch');
const path = require('path');
const fs = require('fs');
const { db } = require('../config/database');

const EXCHANGE_API_KEY = process.env.EXCHANGE_API_KEY || 'demo';

async function convertCurrency(amount, fromCurrency, toCurrency) {
  if (fromCurrency === toCurrency) return { convertedAmount: amount, rate: 1 };
  try {
    const res = await fetch(
      `https://v6.exchangerate-api.com/v6/${EXCHANGE_API_KEY}/pair/${fromCurrency}/${toCurrency}/${amount}`
    );
    const data = await res.json();
    if (data.result === 'success') {
      return { convertedAmount: data.conversion_result, rate: data.conversion_rate };
    }
    // Fallback: use open.er-api.com (free, no key needed)
    const fallback = await fetch(`https://open.er-api.com/v6/latest/${fromCurrency}`);
    const fdata = await fallback.json();
    const rate = fdata.rates?.[toCurrency] || 1;
    return { convertedAmount: amount * rate, rate };
  } catch {
    return { convertedAmount: amount, rate: 1 };
  }
}

async function submitExpense(req, res) {
  const { amount, currency, category_id, description, expense_date } = req.body;
  const company = db.prepare('SELECT * FROM companies WHERE id = ?').get(req.user.company_id);

  if (!amount || !category_id || !description || !expense_date) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  const fromCurrency = currency || company.currency_code;
  const { convertedAmount } = await convertCurrency(parseFloat(amount), fromCurrency, company.currency_code);

  const expenseId = uuidv4();
  const receiptPath = req.file ? req.file.path : null;
  const ocrText = req.body.ocr_text || null;

  db.prepare(`
    INSERT INTO expenses (id, company_id, submitted_by, amount, original_amount, original_currency,
      base_currency, category_id, description, expense_date, receipt_path, receipt_ocr_text, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
  `).run(expenseId, req.user.company_id, req.user.id, convertedAmount, parseFloat(amount),
    fromCurrency, company.currency_code, category_id, description, expense_date, receiptPath, ocrText);

  // Auto-create approval request
  const flow = db.prepare('SELECT * FROM approval_flows WHERE company_id = ? LIMIT 1').get(req.user.company_id);
  if (flow) {
    const arId = uuidv4();
    db.prepare(`INSERT INTO approval_requests (id, expense_id, flow_id, current_step, status) VALUES (?, ?, ?, 0, 'pending')`)
      .run(arId, expenseId, flow.id);
    db.prepare(`UPDATE expenses SET status = 'in_review' WHERE id = ?`).run(expenseId);
  }

  const expense = db.prepare('SELECT * FROM expenses WHERE id = ?').get(expenseId);
  res.status(201).json(expense);
}

function getExpenses(req, res) {
  const { role, id: userId, company_id } = req.user;
  let expenses;
  if (role === 'admin') {
    expenses = db.prepare(`
      SELECT e.*, u.name as submitter_name, ec.name as category_name
      FROM expenses e
      JOIN users u ON e.submitted_by = u.id
      JOIN expense_categories ec ON e.category_id = ec.id
      WHERE e.company_id = ? ORDER BY e.created_at DESC
    `).all(company_id);
  } else if (['manager', 'finance', 'director'].includes(role)) {
    expenses = db.prepare(`
      SELECT e.*, u.name as submitter_name, ec.name as category_name
      FROM expenses e
      JOIN users u ON e.submitted_by = u.id
      JOIN expense_categories ec ON e.category_id = ec.id
      WHERE e.company_id = ? AND e.status IN ('in_review','approved','rejected')
      ORDER BY e.created_at DESC
    `).all(company_id);
  } else {
    expenses = db.prepare(`
      SELECT e.*, u.name as submitter_name, ec.name as category_name
      FROM expenses e
      JOIN users u ON e.submitted_by = u.id
      JOIN expense_categories ec ON e.category_id = ec.id
      WHERE e.submitted_by = ? ORDER BY e.created_at DESC
    `).all(userId);
  }
  res.json(expenses);
}

function getExpenseById(req, res) {
  const expense = db.prepare(`
    SELECT e.*, u.name as submitter_name, ec.name as category_name
    FROM expenses e
    JOIN users u ON e.submitted_by = u.id
    JOIN expense_categories ec ON e.category_id = ec.id
    WHERE e.id = ?
  `).get(req.params.id);

  if (!expense) return res.status(404).json({ error: 'Expense not found' });
  if (expense.company_id !== req.user.company_id) return res.status(403).json({ error: 'Forbidden' });

  const approvalRequest = db.prepare('SELECT * FROM approval_requests WHERE expense_id = ?').get(expense.id);
  let votes = [];
  if (approvalRequest) {
    votes = db.prepare(`
      SELECT av.*, u.name as approver_name, u.role as approver_role
      FROM approval_votes av JOIN users u ON av.approver_id = u.id
      WHERE av.approval_request_id = ?
    `).all(approvalRequest.id);
  }

  res.json({ expense, approvalRequest, votes });
}

async function convertAmount(req, res) {
  const { amount, from, to } = req.query;
  const result = await convertCurrency(parseFloat(amount), from, to);
  res.json(result);
}

function getCategories(req, res) {
  const categories = db.prepare('SELECT * FROM expense_categories WHERE company_id = ?').all(req.user.company_id);
  res.json(categories);
}

function getDashboardStats(req, res) {
  const { company_id, role, id: userId } = req.user;
  let where = `e.company_id = '${company_id}'`;
  if (role === 'employee') where += ` AND e.submitted_by = '${userId}'`;

  const total = db.prepare(`SELECT COUNT(*) as count, COALESCE(SUM(amount),0) as total FROM expenses e WHERE ${where}`).get();
  const byStatus = db.prepare(`SELECT status, COUNT(*) as count, COALESCE(SUM(amount),0) as total FROM expenses e WHERE ${where} GROUP BY status`).all();
  const byCategory = db.prepare(`SELECT ec.name, COUNT(*) as count, COALESCE(SUM(e.amount),0) as total FROM expenses e JOIN expense_categories ec ON e.category_id = ec.id WHERE ${where} GROUP BY ec.name`).all();
  const recent = db.prepare(`
    SELECT e.*, u.name as submitter_name, ec.name as category_name
    FROM expenses e JOIN users u ON e.submitted_by = u.id JOIN expense_categories ec ON e.category_id = ec.id
    WHERE ${where} ORDER BY e.created_at DESC LIMIT 5
  `).all();

  res.json({ total, byStatus, byCategory, recent });
}

module.exports = { submitExpense, getExpenses, getExpenseById, convertAmount, getCategories, getDashboardStats };
