const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();

const { signup, login, getMe } = require('../controllers/authController');
const { submitExpense, getExpenses, getExpenseById, convertAmount, getCategories, getDashboardStats } = require('../controllers/expenseController');
const { vote, getPendingApprovals } = require('../controllers/approvalController');
const { getUsers, createUser, updateUser, getCompanyStats } = require('../controllers/adminController');
const { authenticateToken, requireRole } = require('../middleware/auth');

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

// Auth
router.post('/auth/signup', signup);
router.post('/auth/login', login);
router.get('/auth/me', authenticateToken, getMe);

// Expenses
router.post('/expenses', authenticateToken, upload.single('receipt'), submitExpense);
router.get('/expenses', authenticateToken, getExpenses);
router.get('/expenses/dashboard', authenticateToken, getDashboardStats);
router.get('/expenses/categories', authenticateToken, getCategories);
router.get('/expenses/convert', authenticateToken, convertAmount);
router.get('/expenses/:id', authenticateToken, getExpenseById);

// Approvals
router.get('/approvals/pending', authenticateToken, getPendingApprovals);
router.post('/approvals/:expenseId/vote', authenticateToken, vote);

// Admin
router.get('/admin/users', authenticateToken, requireRole('admin'), getUsers);
router.post('/admin/users', authenticateToken, requireRole('admin'), createUser);
router.put('/admin/users/:userId', authenticateToken, requireRole('admin'), updateUser);
router.get('/admin/stats', authenticateToken, requireRole('admin'), getCompanyStats);

module.exports = router;
